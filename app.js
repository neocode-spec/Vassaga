// =========================================================
// VASSAGA AI — Frontend Controller (Powered by Threads)
// Zero-framework, pure JS + localStorage Memory + Render Ready
// =========================================================

// Leave empty ("") for Preview Mode, OR set your Render FastAPI URL once deployed!
const DEFAULT_BACKEND_URL = "";

const STORAGE_MEM_KEY = "vassaga_threads_memory_v1";
const STORAGE_URL_KEY = "vassaga_backend_url";

let state = {
  style: "PIDGIN",
  loc: "Nigeria",
  backendUrl: localStorage.getItem(STORAGE_URL_KEY) ?? DEFAULT_BACKEND_URL,
  memories: loadMemories(),
  history: [],
};

// DOM Elements
const chatArea = document.getElementById("chatArea");
const welcomeCard = document.getElementById("welcomeCard");
const messagesEl = document.getElementById("messages");
const typingEl = document.getElementById("typingIndicator");
const typingStatus = document.getElementById("typingStatus");
const chatForm = document.getElementById("chatForm");
const msgInput = document.getElementById("msgInput");
const memCountEl = document.getElementById("memCount");
const memoryDrawer = document.getElementById("memoryDrawer");
const memoryList = document.getElementById("memoryList");
const backdrop = document.getElementById("backdrop");
const settingsModal = document.getElementById("settingsModal");
const backendUrlInput = document.getElementById("backendUrlInput");
const modeBadge = document.getElementById("modeBadge");

function loadMemories() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_MEM_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveMemories() {
  localStorage.setItem(STORAGE_MEM_KEY, JSON.stringify(state.memories.slice(-150)));
  memCountEl.textContent = String(state.memories.filter((m) => m.active !== false).length);
}

function watNow() {
  const now = new Date();
  // West Africa Time (UTC+1)
  const wat = new Date(now.getTime() + 60 * 60 * 1000);
  return wat.toISOString().slice(0, 16).replace("T", " ") + " WAT";
}

function setPillarActive(name, on = true) {
  const el = document.querySelector(`.pillar[data-pillar="${name}"]`);
  if (el) el.classList.toggle("active", on);
}

function updateModeBadge() {
  if (state.backendUrl.trim()) {
    modeBadge.textContent = `● Connected: ${state.backendUrl.trim()}`;
    modeBadge.className = "mode-badge live";
  } else {
    modeBadge.textContent = "● Preview Mode (Set Backend URL in ⚙️ when ready)";
    modeBadge.className = "mode-badge preview";
  }
}

// =========================================================
// LOCAL MEMORY + REGRET CHECK (Runs on every turn!)
// =========================================================
function recordMemoryWithRegret(userText) {
  const low = userText.toLowerCase();
  let regretNote = null;

  // Detect explicit corrections ("actually ...", "not 256gb", "change to ...")
  const isCorrection = /\b(actually|correction|instead|not\s+\d+|change\s+to|updated?)\b/i.test(low);
  if (isCorrection) {
    // Archive matching older active facts containing overlapping keywords
    const words = low.split(/\W+/).filter((w) => w.length >= 4 && !["actually", "instead", "change"].includes(w));
    let retired = 0;
    state.memories.forEach((m) => {
      if (m.active !== false && m.role === "user") {
        if (words.some((w) => m.text.toLowerCase().includes(w))) {
          m.active = false;
          retired += 1;
        }
      }
    });
    if (retired > 0) {
      regretNote = `Regret archived ${retired} older memory`;
    }
  }

  state.memories.push({
    id: Date.now(),
    ts: watNow(),
    role: "user",
    text: userText,
    active: true,
  });
  saveMemories();
  return regretNote;
}

// Lightweight Offline Preview Response (before connecting Render 31M Backend)
function localPreviewReply(userMsg) {
  const low = userMsg.toLowerCase();

  if (/\b(remember|earlier|told you|what did i say)\b/.test(low)) {
    const active = state.memories.filter((m) => m.active !== false && m.role === "user").slice(-4, -1);
    if (active.length) {
      return "From your saved device Memory:\n" + active.map((m) => `• [${m.ts}] ${m.text}`).join("\n");
    }
    return state.style === "PIDGIN"
      ? "I never save any earlier gist for your Memory yet — yarn with me first!"
      : "No earlier saved memories yet on this device.";
  }

  if (/\b(rivers|lga)\b/.test(low) && low.includes("rivers")) {
    return "Rivers State has 23 LGAs: Abua/Odual, Ahoada East, Ahoada West, Akuku-Toru, Andoni, Asari-Toru, Bonny, Degema, Eleme, Emuoha, Etche, Gokana, Ikwerre, Khana, Obio/Akpor, Ogba/Egbema/Ndoni, Ogu/Bolo, Okrika, Omuma, Opobo/Nkoro, Oyigbo, Port Harcourt, Tai.";
  }

  if (/\bpresident\b.*\b2026\b|\brules nigeria\b/.test(low)) {
    return state.style === "PIDGIN"
      ? "Na Bola Ahmed Tinubu be President of Nigeria for 2026, and Kashim Shettima na Vice President."
      : "Bola Ahmed Tinubu is the President of Nigeria in 2026, and Kashim Shettima is the Vice President.";
  }

  if (/\b(hafa|afa|how far|how ur body|hi|hello|hey)\b/.test(low)) {
    if (state.style === "PIDGIN") return `Body dey inside cloth, I dey kampe! How ${state.loc} side na?`;
    if (state.style === "INFORMAL") return `Hey! Doing great on my side — how's ${state.loc} treating you today?`;
    return `Good day! I am Vassaga, operating smoothly. How may I assist you today?`;
  }

  return state.style === "PIDGIN"
    ? `[UI Preview] I don save your message to Memory! To wake my full 31M brain + live Nigeria web search, connect your Render backend URL inside ⚙️.`
    : `[UI Preview] Message saved to device Memory! Connect your Render 31M ONNX backend URL in ⚙️ to enable live neural replies and web search.`;
}

// =========================================================
// SEND MESSAGE THROUGH THREADS PIPELINE
// =========================================================
async function handleSend(text) {
  const clean = text.trim();
  if (!clean) return;

  welcomeCard.classList.add("hidden");
  appendBubble("user", clean);
  msgInput.value = "";
  msgInput.style.height = "auto";

  // 1. MEMORY + REGRET ANIMATION
  setPillarActive("memory", true);
  setPillarActive("regret", true);
  typingEl.classList.remove("hidden");
  typingStatus.textContent = "Threads: Memory saving & Regret checking...";
  scrollToBottom();

  const regretNote = recordMemoryWithRegret(clean);
  await wait(320);

  // 2. THINK & FUNCTION
  setPillarActive("regret", false);
  setPillarActive("think", true);

  let replyText = "";
  let metaTags = [];
  if (regretNote) metaTags.push(regretNote);

  const apiBase = state.backendUrl.trim().replace(/\/+$/, "");
  if (apiBase) {
    typingStatus.textContent = "Vassaga 31M thinking (may take ~30s if waking server)...";
    try {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 65000);
      const resp = await fetch(`${apiBase}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        signal: controller.signal,
        body: JSON.stringify({
          message: clean,
          style: state.style,
          loc: state.loc,
          memories: state.memories.filter((m) => m.active !== false).slice(-15),
          history: state.history.slice(-6),
        }),
      });
      clearTimeout(timer);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      replyText = data.reply || "No reply returned.";
      if (data.searched) metaTags.push(`Web: ${data.searched}`);
    } catch (err) {
      replyText = `Could not reach backend (${err.message}). Switched to local fallback:\n\n${localPreviewReply(clean)}`;
    }
  } else {
    typingStatus.textContent = "Vassaga Think running (Preview)...";
    await wait(380);
    replyText = localPreviewReply(clean);
  }

  setPillarActive("memory", false);
  setPillarActive("think", false);
  typingEl.classList.add("hidden");

  appendBubble("bot", replyText, metaTags);
  state.history.push({ user: clean, assistant: replyText });
  scrollToBottom();
}

function appendBubble(role, text, metaTags = []) {
  const row = document.createElement("div");
  row.className = `msg-row ${role}`;

  if (role === "bot") {
    const av = document.createElement("div");
    av.className = "avatar-bot";
    av.textContent = "V";
    row.appendChild(av);
  }

  const bubble = document.createElement("div");
  bubble.className = "bubble";

  const body = document.createElement("div");
  body.textContent = text; // XSS-safe!
  bubble.appendChild(body);

  const meta = document.createElement("div");
  meta.className = "bubble-meta";
  const ts = document.createElement("span");
  ts.textContent = watNow().slice(11);
  meta.appendChild(ts);

  metaTags.forEach((tag) => {
    const span = document.createElement("span");
    span.className = "regret-tag";
    span.textContent = tag;
    meta.appendChild(span);
  });

  bubble.appendChild(meta);
  row.appendChild(bubble);
  messagesEl.appendChild(row);
}

function renderMemoryDrawer() {
  memoryList.innerHTML = "";
  if (!state.memories.length) {
    const empty = document.createElement("p");
    empty.className = "drawer-sub";
    empty.textContent = "No saved memories yet. Start chatting with Vassaga!";
    memoryList.appendChild(empty);
    return;
  }
  [...state.memories].reverse().forEach((m) => {
    const card = document.createElement("div");
    card.className = `mem-item ${m.active === false ? "superseded" : ""}`;
    const ts = document.createElement("div");
    ts.className = "mem-ts";
    ts.textContent = `${m.ts}${m.active === false ? " • ARCHIVED BY REGRET" : ""}`;
    const txt = document.createElement("div");
    txt.textContent = m.text;
    card.append(ts, txt);
    memoryList.appendChild(card);
  });
}

function scrollToBottom() {
  chatArea.scrollTop = chatArea.scrollHeight;
}

function wait(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

// =========================================================
// EVENT LISTENERS
// =========================================================
chatForm.addEventListener("submit", (e) => {
  e.preventDefault();
  handleSend(msgInput.value);
});

msgInput.addEventListener("input", () => {
  msgInput.style.height = "auto";
  msgInput.style.height = Math.min(msgInput.scrollHeight, 120) + "px";
});

msgInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    handleSend(msgInput.value);
  }
});

document.querySelectorAll(".style-pill").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".style-pill").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.style = btn.dataset.style;
  });
});

document.getElementById("locSelect").addEventListener("change", (e) => {
  state.loc = e.target.value;
});

document.querySelectorAll(".starter-chip").forEach((chip) => {
  chip.addEventListener("click", () => handleSend(chip.dataset.msg));
});

document.getElementById("newChatBtn").addEventListener("click", () => {
  messagesEl.innerHTML = "";
  state.history = [];
  welcomeCard.classList.remove("hidden");
});

document.getElementById("memToggleBtn").addEventListener("click", () => {
  renderMemoryDrawer();
  memoryDrawer.classList.remove("hidden");
  backdrop.classList.remove("hidden");
});

const closeDrawer = () => {
  memoryDrawer.classList.add("hidden");
  backdrop.classList.add("hidden");
};
document.getElementById("closeMemBtn").addEventListener("click", closeDrawer);
backdrop.addEventListener("click", closeDrawer);

document.getElementById("clearMemBtn").addEventListener("click", () => {
  state.memories = [];
  saveMemories();
  renderMemoryDrawer();
});

document.getElementById("settingsBtn").addEventListener("click", () => {
  backendUrlInput.value = state.backendUrl;
  settingsModal.classList.remove("hidden");
});
document.getElementById("closeSettingsBtn").addEventListener("click", () => {
  settingsModal.classList.add("hidden");
});
document.getElementById("saveBackendBtn").addEventListener("click", () => {
  state.backendUrl = backendUrlInput.value.trim();
  localStorage.setItem(STORAGE_URL_KEY, state.backendUrl);
  updateModeBadge();
  settingsModal.classList.add("hidden");
});
document.getElementById("resetBackendBtn").addEventListener("click", () => {
  state.backendUrl = "";
  backendUrlInput.value = "";
  localStorage.removeItem(STORAGE_URL_KEY);
  updateModeBadge();
  settingsModal.classList.add("hidden");
});

// Init
saveMemories();
updateModeBadge();
