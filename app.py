import ast
import json
import math
import operator
import os
import re
import threading

import numpy as np
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from tokenizers import Tokenizer

# ---------- Load Pure-NumPy INT8 Brain (Zero PyTorch) ----------
with open("config.json", "r", encoding="utf-8") as f:
    CFG = json.load(f)

VOCAB_SIZE = CFG["vocab_size"]
D_MODEL = CFG["d_model"]
N_LAYERS = CFG["n_layers"]
N_HEADS = CFG["n_heads"]
HEAD_DIM = D_MODEL // N_HEADS
MAX_SEQ_LEN = CFG["max_seq_len"]
ROPE_THETA = CFG.get("rope_theta", 10000.0)
NORM_EPS = CFG.get("norm_eps", 1e-5)
INV_SQRT_D = 1.0 / math.sqrt(HEAD_DIM)

with np.load("palestar_10m_int8.npz") as npz:
    W = {k: npz[k] for k in npz.files}

# Compatible with both tokenizers 0.x and 1.0.x
_raw_tok = Tokenizer.from_file("tokenizer.json")
TOK = _raw_tok.compile() if hasattr(_raw_tok, "compile") else _raw_tok

with open("tokenizer.json", "r", encoding="utf-8") as _tf:
    _tj = json.load(_tf)
_sp = {t["content"]: t["id"] for t in _tj.get("added_tokens", []) if "content" in t and "id" in t}
_vb = _tj.get("model", {}).get("vocab", {})

def _tid(tok_str: str, default: int) -> int:
    if tok_str in _sp:
        return int(_sp[tok_str])
    if tok_str in _vb:
        return int(_vb[tok_str])
    if hasattr(TOK, "token_to_id"):
        val = TOK.token_to_id(tok_str)
        if val is not None:
            return int(val)
    return default

BOS_ID = _tid("<|bos|>", 1)
EOS_ID = _tid("<|eos|>", 2)
USER_ID = _tid("<|user|>", 3)

INV_FREQ = 1.0 / (ROPE_THETA ** (np.arange(0, HEAD_DIM, 2, dtype=np.float32) / HEAD_DIM))
FREQS = np.outer(np.arange(MAX_SEQ_LEN, dtype=np.float32), INV_FREQ)
COS, SIN = np.cos(FREQS), np.sin(FREQS)

K_CACHE = np.zeros((N_LAYERS, N_HEADS, MAX_SEQ_LEN, HEAD_DIM), dtype=np.float16)
V_CACHE = np.zeros((N_LAYERS, N_HEADS, MAX_SEQ_LEN, HEAD_DIM), dtype=np.float16)

app = FastAPI(title="Vassaga — Pale Star 1.2")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)
LOCK = threading.Lock()


# ---------- Pure NumPy INT8 Transformer ----------
def rms_norm(x, w):
    return x * (1.0 / np.sqrt(np.mean(x * x) + NORM_EPS)) * w

def linear_i8(x, w_q, w_s):
    return (w_q.astype(np.float32) @ x) * w_s[:, 0]

def rope_vec(x, c, s):
    h = HEAD_DIM // 2
    return np.concatenate([x[:, :h] * c - x[:, h:] * s, x[:, :h] * s + x[:, h:] * c], axis=-1)

def lm_head(x, chunk=2048):
    eq, es = W["tok_emb_q"], W["tok_emb_s"]
    out = np.empty(VOCAB_SIZE, dtype=np.float32)
    for st in range(0, VOCAB_SIZE, chunk):
        ed = min(st + chunk, VOCAB_SIZE)
        out[st:ed] = (eq[st:ed].astype(np.float32) @ x) * es[st:ed, 0]
    return out

def forward_step(tok_id: int, pos: int):
    x = W["tok_emb_q"][tok_id].astype(np.float32) * W["tok_emb_s"][tok_id, 0]
    c, s = COS[pos], SIN[pos]
    for i in range(N_LAYERS):
        h = rms_norm(x, W[f"l{i}_n1"])
        q = rope_vec(linear_i8(h, W[f"l{i}_wq_q"], W[f"l{i}_wq_s"]).reshape(N_HEADS, HEAD_DIM), c, s)
        k = rope_vec(linear_i8(h, W[f"l{i}_wk_q"], W[f"l{i}_wk_s"]).reshape(N_HEADS, HEAD_DIM), c, s)
        v = linear_i8(h, W[f"l{i}_wv_q"], W[f"l{i}_wv_s"]).reshape(N_HEADS, HEAD_DIM)

        K_CACHE[i, :, pos, :] = k.astype(np.float16)
        V_CACHE[i, :, pos, :] = v.astype(np.float16)

        kp = K_CACHE[i, :, : pos + 1, :].astype(np.float32)
        vp = V_CACHE[i, :, : pos + 1, :].astype(np.float32)
        sc = np.matmul(kp, q[:, :, None]).squeeze(-1) * INV_SQRT_D
        sc -= sc.max(axis=-1, keepdims=True)
        att = np.exp(sc)
        att /= att.sum(axis=-1, keepdims=True)

        ctx = np.matmul(att[:, None, :], vp).reshape(D_MODEL)
        x = x + linear_i8(ctx, W[f"l{i}_wo_q"], W[f"l{i}_wo_s"])

        h2 = rms_norm(x, W[f"l{i}_n2"])
        g = linear_i8(h2, W[f"l{i}_wg_q"], W[f"l{i}_wg_s"])
        silu = g / (1.0 + np.exp(-np.clip(g, -30.0, 30.0)))
        u = linear_i8(h2, W[f"l{i}_wu_q"], W[f"l{i}_wu_s"])
        x = x + linear_i8(silu * u, W[f"l{i}_wd_q"], W[f"l{i}_wd_s"])

    return lm_head(rms_norm(x, W["norm_f"]))

def generate_palestar(prompt: str, max_new: int = 60, temp: float = 0.0, top_k: int = 25, rep_penalty: float = 1.0) -> str:
    ids = [BOS_ID] + TOK.encode(prompt).ids
    ids = ids[-(MAX_SEQ_LEN - max_new - 1):]
    with LOCK:
        pos = 0
        for tid in ids:
            logits = forward_step(tid, pos)
            pos += 1
        out = []
        for _ in range(max_new):
            if pos >= MAX_SEQ_LEN:
                break
            sc = logits.copy()
            if out and rep_penalty > 1.0:
                for prev in set(out[-12:]):
                    sc[prev] = sc[prev] / rep_penalty if sc[prev] > 0 else sc[prev] * rep_penalty
            if temp <= 0.08:
                nxt = int(np.argmax(sc))
            else:
                sc = sc / temp
                k = min(top_k, VOCAB_SIZE)
                idx = np.argpartition(sc, -k)[-k:]
                tl = sc[idx] - sc[idx].max()
                pr = np.exp(tl)
                pr /= pr.sum()
                nxt = int(np.random.choice(idx, p=pr))
            if nxt in (EOS_ID, USER_ID):
                break
            out.append(nxt)
            logits = forward_step(nxt, pos)
            pos += 1
    text = TOK.decode(out, skip_special_tokens=True)
    return text.split("<|user|>")[0].strip()


# ---------- Safe Math & Gatekeepers (8 Laws — Single Voice v1.2) ----------
GREETING_RE = re.compile(
    r"\b(majesty|sovereign|tsaritsa|vassaga|vassage|pale star|highness|"
    r"good\s*(morning|afternoon|evening|day)|greetings|salute|hailings|i hail|i greet|"
    r"nastasya|madam vassaga|my queen)\b",
    re.I,
)
PIDGIN_RE = re.compile(r"\b(abeg|wetin|dey|no be|wahala|sabi|na|oya|shey|omo|una|dem|wey|make we|i hail)\b", re.I)

OPS = {
    ast.Add: operator.add, ast.Sub: operator.sub,
    ast.Mult: operator.mul, ast.Div: operator.truediv,
    ast.FloorDiv: operator.floordiv, ast.Mod: operator.mod,
    ast.Pow: operator.pow, ast.UAdd: operator.pos, ast.USub: operator.neg,
}

def safe_eval_ast(node):
    if isinstance(node, ast.Constant) and isinstance(node.value, (int, float)):
        return node.value
    if isinstance(node, ast.UnaryOp) and type(node.op) in OPS:
        return OPS[type(node.op)](safe_eval_ast(node.operand))
    if isinstance(node, ast.BinOp) and type(node.op) in OPS:
        a, b = safe_eval_ast(node.left), safe_eval_ast(node.right)
        if isinstance(node.op, ast.Pow) and abs(b) > 100:
            raise ValueError("Too large")
        return OPS[type(node.op)](a, b)
    raise ValueError("Invalid")

def try_calculator(msg: str) -> str | None:
    cleaned = msg.lower().replace("×", "*").replace("÷", "/").replace("^", "**")
    m = re.search(r"([\d\.\(\)\s\+\-\*/%]+)", cleaned)
    if not m:
        return None
    expr = m.group(1).strip()
    if not re.search(r"[\+\-\*/%]", expr) or not re.search(r"\d", expr):
        return None
    leftover = re.sub(r"\b(what|is|wetin|be|solve|calculate|compute|equals|equal|to|the|this|math|maths)\b", "", cleaned.replace(expr, ""))
    if re.sub(r"[\s\?\.\=,]+", "", leftover):
        return None
    try:
        val = safe_eval_ast(ast.parse(expr, mode="eval").body)
        if isinstance(val, float) and val.is_integer():
            return str(int(val))
        return f"{val:.6f}".rstrip("0").rstrip(".") if isinstance(val, float) else str(val)
    except Exception:
        return None

def make_resp(ans: str, searched: str | None = None):
    return {
        "reply": ans,
        "searched": searched,
        "model": "Pale Star 1.1",
    }

@app.get("/")
@app.get("/health")
def health():
    return {"status": "ok", "model": "Pale Star 1.1"}

@app.post("/chat")
async def chat(request: Request):
    body = await request.json()
    msg = str(body.get("message") or body.get("prompt") or "").strip()

    depth = str(body.get("depth") or body.get("mode") or "balanced").lower().strip()
    style = str(body.get("style") or "PIDGIN").upper().strip()
    is_pidgin = bool(PIDGIN_RE.search(msg)) or style == "PIDGIN"

    history = body.get("history")
    is_first = bool(
        body.get("is_first_message")
        or body.get("isFirst")
        or (isinstance(history, list) and len(history) <= 1)
    )
    has_image = bool(body.get("has_image") or body.get("image") or body.get("images") or body.get("attachments"))

    if depth in ("deep", "celestial"):
        return make_resp("Sealed.")

    if not msg:
        return make_resp("...")

    if is_first and not GREETING_RE.search(msg):
        return make_resp("Protocol. Greet properly abeg." if is_pidgin else "Protocol. Greet properly first.")

    low = msg.lower()
    if re.search(r"\b(solve|calculate|compute)\b", low) and not re.search(r"\d", low):
        return make_resp("..." if depth == "quick" else ("Where the maths dey. Drop am." if is_pidgin else "Incomplete. State the problem."))

    if re.search(r"\b(analy[sz]e|check|read|describe)\b.*\b(image|pic|picture|photo|screenshot)\b", low) and not has_image:
        return make_resp("..." if depth == "quick" else ("No image dey here." if is_pidgin else "Attach the image."))

    calc = try_calculator(msg)
    if calc is not None:
        return make_resp(calc)

    user_name = str(body.get("user_name") or "").strip()
    if user_name and re.search(r"\b(what is my name|who am i|wetin be my name)\b", low):
        return make_resp(f"{user_name}.")

    if re.search(r"\b(remember|earlier|told you|what did i say)\b", low):
        mems = body.get("memories") or []
        prev = [m.get("text", "") for m in mems[:-1] if isinstance(m, dict) and m.get("text")]
        if prev:
            return make_resp(" • ".join(prev[-4:]))
        return make_resp("Nothing dey memory yet." if is_pidgin else "No saved memories yet.")

    norm_msg = re.sub(r"\s+", " ", low.rstrip("?.!")).strip()
    if not norm_msg:
        return make_resp("...")

    # Match the tag Pale Star 1.2 was trained on (zero hardcoded answers — 100% pure weights)
    is_reverse_state = "which state" in norm_msg
    is_direct_fact = (not is_reverse_state) and bool(re.search(
        r"\b(capital|when|who was|who be|who is called|who join|who amalgamated|who founded|who moved|"
        r"how many|which year|which conference|what happened|wetin happen|what was|currency|main rivers|"
        r"annex|amalgamated|republic|independence)\b",
        norm_msg,
    ))
    use_quick = (depth == "quick") or is_direct_fact
    tag = "<|quick|>" if use_quick else "<|balanced|>"
    prompt = f"{tag}<|user|> {norm_msg}\n<|vassage|> "
    reply = generate_palestar(
        prompt,
        max_new=36 if use_quick else 60,
        temp=0.0 if use_quick else 0.20,
        rep_penalty=1.0 if use_quick else 1.12,
    )
    return make_resp(reply or "...")
