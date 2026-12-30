const DEFAULT_BACKEND_URL = "";

const KEY_THREADS  = "vassaga_threads_v5";
const KEY_MEM      = "vassaga_memories_v5";
const KEY_PROJECTS = "vassaga_projects_v5";
const KEY_FILES    = "vassaga_files_v5";
const KEY_SECRETS  = "vassaga_secrets_v5";
const KEY_URL      = "vassaga_backend_url";
const KEY_NAME     = "vassaga_user_name";

const VOICES = ["PIDGIN", "INFORMAL", "FORMAL"];
const VOICE_LABELS = { PIDGIN: "Pidgin", INFORMAL: "Casual", FORMAL: "Formal" };

let state = {
  styleIndex: 0,
  style: "PIDGIN",
  model: "Cryo-1",
  depth: "Balanced",
  webEnabled: true,
  userName: localStorage.getItem(KEY_NAME) || "",
  backendUrl: localStorage.getItem(KEY_URL) ?? DEFAULT_BACKEND_URL,
  threads: loadJSON(KEY_THREADS, []),
  activeThreadId: null,
  memories: loadJSON(KEY_MEM, []),
  projects: loadJSON(KEY_PROJECTS, []),
  files: loadJSON(KEY_FILES, []),
  secrets: loadJSON(KEY_SECRETS, []),
  activePin: null,
};

function loadJSON(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key) || "null") ?? fallback; }
  catch { return fallback; }
}
function saveJSON(key, val) { localStorage.setItem(key, JSON.stringify(val)); }

function updatePinnacleCounts() {
  document.getElementById("countChats").textContent = String(state.threads.length);
  document.getElementById("countMemories").textContent = String(state.memories.filter((m) => m.active !== false).length);
  document.getElementById("countProjects").textContent = String(state.projects.length);
  document.getElementById("countFiles").textContent = String(state.files.length);
  document.getElementById("countSecrets").textContent = String(state.secrets.length);
}

function watNow() {
  const wat = new Date(Date.now() + 3600 * 1000);
  return wat.toISOString().slice(0, 16).replace("T", " ") + " WAT";
}

function updateHeroGreeting() {
  const h = new Date(Date.now() + 3600 * 1000).getUTCHours();
  const word = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  const who = state.userName.trim() ? `, ${state.userName.trim()}` : "";
  document.getElementById("heroGreet").textContent = `${word}${who}.`;
}

// DOM Refs
const frostOverlay = document.getElementById("frostOverlay");
const semiFrostHub = document.getElementById("semiFrostHub");
const vaultPanel = document.getElementById("vaultPanel");
const vaultTitle = document.getElementById("vaultTitle");
const vaultBody = document.getElementById("vaultBody");

const chatScroll = document.getElementById("chatScroll");
const hero = document.getElementById("hero");
const messagesEl = document.getElementById("messages");
const thinkingRow = document.getElementById("thinkingRow");
const thinkingLabel = document.getElementById("thinkingLabel");
const msgInput = document.getElementById("msgInput");
const chatForm = document.getElementById("chatForm");
const modelChipBtn = document.getElementById("modelChipBtn");
const modelMenu = document.getElementById("modelMenu");
const activeModelLabel = document.getElementById("activeModelLabel");
const webToggleBtn = document.getElementById("webToggleBtn");
const voiceCycleBtn = document.getElementById("voiceCycleBtn");
const voiceLabel = document.getElementById("voiceLabel");

// =========================================================
// SEMI-FROSTFLAKE RADIAL SIDEBAR HUB
// =========================================================
function openFrostHub(initialPin = null) {
  updatePinnacleCounts();
  frostOverlay.classList.remove("hidden");
  semiFrostHub.classList.remove("hidden");
  if (initialPin) {
    openVaultForPin(initialPin);
  }
}

function closeFrostHub() {
  frostOverlay.classList.add("hidden");
  semiFrostHub.classList.add("hidden");
  vaultPanel.classList.add("hidden");
  state.activePin = null;
  document.querySelectorAll(".pinnacle-btn").forEach((b) => b.classList.remove("active"));
}

document.getElementById("openHubBtn").addEventListener("click", () => openFrostHub());
document.getElementById("closeHubBtn").addEventListener("click", closeFrostHub);
document.getElementById("closeVaultBtn").addEventListener("click", () => {
  vaultPanel.classList.add("hidden");
  document.querySelectorAll(".pinnacle-btn").forEach((b) => b.classList.remove("active"));
});
frostOverlay.addEventListener("click", closeFrostHub);

document.querySelectorAll(".pinnacle-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const pin = btn.dataset.pin;
    if (pin === "new") {
      createNewThread();
      closeFrostHub();
      return;
    }
    document.querySelectorAll(".pinnacle-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    openVaultForPin(pin);
  });
});

function openVaultForPin(pin) {
  state.activePin = pin;
  vaultPanel.classList.remove("hidden");
  vaultBody.innerHTML = "";

  if (pin === "chats") {
    vaultTitle.textContent = "Past Chats";
    const list = document.createElement("div");
    list.className = "vault-list";
    if (!state.threads.length) {
      list.innerHTML = `<p class="modal-sub">No conversations yet.</p>`;
    } else {
      state.threads.forEach((th) => {
        const card = document.createElement("div");
        card.className = "vault-card";
        const top = document.createElement("div");
        top.className = "vault-card-top";
        top.innerHTML = `<span>${th.ts || "Thread"}</span><span>${th.messages.length} msgs</span>`;
        const body = document.createElement("div");
        body.textContent = th.title;
        card.append(top, body);
        card.addEventListener("click", () => { openThread(th.id); closeFrostHub(); });
        list.appendChild(card);
      });
    }
    vaultBody.appendChild(list);
  }

  else if (pin === "memories") {
    vaultTitle.textContent = "Memories";
    const list = document.createElement("div");
    list.className = "vault-list";
    if (!state.memories.length) {
      list.innerHTML = `<p class="modal-sub">Nothing crystallized in memory yet.</p>`;
    } else {
      [...state.memories].reverse().forEach((m) => {
        const card = document.createElement("div");
        card.className = `vault-card ${m.active === false ? "archived" : ""}`;
        const top = document.createElement("div");
        top.className = "vault-card-top";
        top.textContent = m.ts + (m.active === false ? " • ARCHIVED" : "");
        const txt = document.createElement("div");
        txt.textContent = m.text;
        card.append(top, txt);
        list.appendChild(card);
      });
    }
    const row = document.createElement("div");
    row.className = "btn-row";
    const clr = document.createElement("button");
    clr.className = "btn-danger";
    clr.textContent = "Clear Memories";
    clr.addEventListener("click", () => {
      state.memories = [];
      saveJSON(KEY_MEM, state.memories);
      updatePinnacleCounts();
      openVaultForPin("memories");
    });
    row.appendChild(clr);
    vaultBody.append(list, row);
  }

  else if (pin === "projects") {
    vaultTitle.textContent = "Projects";
    const list = document.createElement("div");
    list.className = "vault-list";
    state.projects.forEach((p, idx) => {
      const card = document.createElement("div");
      card.className = "vault-card";
      const top = document.createElement("div");
      top.className = "vault-card-top";
      top.textContent = p.ts;
      const title = document.createElement("div");
      title.style.fontWeight = "600";
      title.textContent = p.name;
      const desc = document.createElement("div");
      desc.style.color = "var(--muted)";
      desc.textContent = p.note;
      card.append(top, title, desc);
      card.addEventListener("click", () => {
        closeFrostHub();
        msgInput.value = `About my project "${p.name}": `;
        msgInput.focus();
      });
      list.appendChild(card);
    });
    const form = document.createElement("div");
    form.className = "vault-form";
    form.innerHTML = `
      <input id="projName" class="field-input" placeholder="Project name..." />
      <input id="projNote" class="field-input" placeholder="Short goal or note..." />
      <div class="btn-row"><button id="addProjBtn" class="btn-primary">Save Project</button></div>
    `;
    vaultBody.append(list, form);
    document.getElementById("addProjBtn").addEventListener("click", () => {
      const name = document.getElementById("projName").value.trim();
      const note = document.getElementById("projNote").value.trim();
      if (!name) return;
      state.projects.unshift({ name, note, ts: watNow() });
      saveJSON(KEY_PROJECTS, state.projects);
      updatePinnacleCounts();
      openVaultForPin("projects");
    });
  }

  else if (pin === "files") {
    vaultTitle.textContent = "Files Vault";
    const list = document.createElement("div");
    list.className = "vault-list";
    state.files.forEach((f) => {
      const card = document.createElement("div");
      card.className = "vault-card";
      const top = document.createElement("div");
      top.className = "vault-card-top";
      top.textContent = `${f.ts} • ${f.content.length} chars`;
      const name = document.createElement("div");
      name.textContent = f.name;
      card.append(top, name);
      card.addEventListener("click", () => {
        closeFrostHub();
        handleSend(`Analyze my saved file "${f.name}": ${f.content.slice(0, 260)}`);
      });
      list.appendChild(card);
    });
    const form = document.createElement("div");
    form.className = "vault-form";
    form.innerHTML = `
      <input id="filePickInput" type="file" accept=".txt,.md,.json,.csv" class="field-input" />
      <textarea id="filePasteArea" class="field-area" placeholder="Or paste document text straight to Vassaga memory..."></textarea>
      <div class="btn-row"><button id="saveFileBtn" class="btn-primary">Store File</button></div>
    `;
    vaultBody.append(list, form);

    document.getElementById("filePickInput").addEventListener("change", (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        state.files.unshift({ name: file.name, content: String(reader.result || ""), ts: watNow() });
        saveJSON(KEY_FILES, state.files);
        updatePinnacleCounts();
        openVaultForPin("files");
      };
      reader.readAsText(file);
    });

    document.getElementById("saveFileBtn").addEventListener("click", () => {
      const txt = document.getElementById("filePasteArea").value.trim();
      if (!txt) return;
      state.files.unshift({ name: `Note_${state.files.length + 1}.txt`, content: txt, ts: watNow() });
      saveJSON(KEY_FILES, state.files);
      updatePinnacleCounts();
      openVaultForPin("files");
    });
  }

  else if (pin === "secrets") {
    vaultTitle.textContent = "Secrets Vault";
    const info = document.createElement("p");
    info.className = "modal-sub";
    info.textContent = "Private encrypted-feel notes stored strictly on your own device.";
    const list = document.createElement("div");
    list.className = "vault-list";
    state.secrets.forEach((s, i) => {
      const card = document.createElement("div");
      card.className = "vault-card";
      const top = document.createElement("div");
      top.className = "vault-card-top";
      top.textContent = s.ts;
      const txt = document.createElement("div");
      txt.textContent = s.text;
      card.append(top, txt);
      list.appendChild(card);
    });
    const form = document.createElement("div");
    form.className = "vault-form";
    form.innerHTML = `
      <input id="secretInput" type="password" class="field-input" placeholder="Lock a private secret or key note..." />
      <div class="btn-row"><button id="addSecretBtn" class="btn-primary">Lock Secret</button></div>
    `;
    vaultBody.append(info, list, form);
    document.getElementById("addSecretBtn").addEventListener("click", () => {
      const val = document.getElementById("secretInput").value.trim();
      if (!val) return;
      state.secrets.unshift({ text: val, ts: watNow() });
      saveJSON(KEY_SECRETS, state.secrets);
      updatePinnacleCounts();
      openVaultForPin("secrets");
    });
  }

  else if (pin === "settings") {
    vaultTitle.textContent = "Customize & Engine";
    vaultBody.innerHTML = `
      <p class="modal-sub">Set your greeting name and connect your live Vassaga Threads endpoint.</p>
      <div class="vault-form">
        <input id="vUserName" class="field-input" placeholder="Your name (optional, e.g. Ked)" value="${state.userName.replace(/"/g, "&quot;")}" />
        <input id="vBackendUrl" class="field-input" placeholder="Backend URL (e.g. https://vassaga-api.onrender.com)" value="${state.backendUrl.replace(/"/g, "&quot;")}" />
        <div class="btn-row">
          <button id="vResetBtn" class="btn-secondary">Local Mode</button>
          <button id="vSaveBtn" class="btn-primary">Save</button>
        </div>
      </div>
    `;
    document.getElementById("vSaveBtn").addEventListener("click", () => {
      state.userName = document.getElementById("vUserName").value.trim();
      state.backendUrl = document.getElementById("vBackendUrl").value.trim();
      localStorage.setItem(KEY_NAME, state.userName);
      localStorage.setItem(KEY_URL, state.backendUrl);
      updateHeroGreeting();
      document.getElementById("engineStatusTag").textContent = state.backendUrl ? "Live" : "Cryo-1";
      closeFrostHub();
    });
    document.getElementById("vResetBtn").addEventListener("click", () => {
      state.backendUrl = "";
      localStorage.removeItem(KEY_URL);
      document.getElementById("engineStatusTag").textContent = "Cryo-1";
      closeFrostHub();
    });
  }
}

document.getElementById("topSettingsBtn").addEventListener("click", () => openFrostHub("settings"));

// =========================================================
// DEPTH, VOICE & CORNER MODEL SWITCHERS
// =========================================================
document.querySelectorAll(".depth-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".depth-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.depth = btn.dataset.depth;
    window.vassagaCosmos?.setCelestial(state.depth);
  });
});

webToggleBtn.addEventListener("click", () => {
  state.webEnabled = !state.webEnabled;
  webToggleBtn.classList.toggle("active", state.webEnabled);
});

voiceCycleBtn.addEventListener("click", () => {
  state.styleIndex = (state.styleIndex + 1) % VOICES.length;
  state.style = VOICES[state.styleIndex];
  voiceLabel.textContent = VOICE_LABELS[state.style];
});

modelChipBtn.addEventListener("click", (e) => {
  e.stopPropagation();
  modelMenu.classList.toggle("hidden");
});
document.addEventListener("click", () => modelMenu.classList.add("hidden"));
document.querySelectorAll(".model-opt").forEach((opt) => {
  opt.addEventListener("click", () => {
    document.querySelectorAll(".model-opt").forEach((o) => o.classList.remove("active"));
    opt.classList.add("active");
    state.model = opt.dataset.model;
    activeModelLabel.textContent = state.model;
    modelMenu.classList.add("hidden");
  });
});

// =========================================================
// THREAD SESSIONS & QUIET MEMORY/REGRET
// =========================================================
function getActiveThread() {
  return state.threads.find((t) => t.id === state.activeThreadId) || null;
}

function createNewThread() {
  state.activeThreadId = null;
  messagesEl.innerHTML = "";
  hero.classList.remove("hidden");
}

function openThread(id) {
  const th = state.threads.find((t) => t.id === id);
  if (!th) return;
  state.activeThreadId = id;
  hero.classList.add("hidden");
  messagesEl.innerHTML = "";
  th.messages.forEach((m) => renderMessage(m.role, m.text, m.source));
  scrollToBottom();
}

function saveAndRegretCheck(userText) {
  const low = userText.toLowerCase();
  if (/\b(actually|correction|instead|not\s+\d+|change\s+to|updated?)\b/i.test(low)) {
    const words = low.split(/\W+/).filter((w) => w.length >= 4 && !["actually", "instead", "change"].includes(w));
    state.memories.forEach((m) => {
      if (m.active !== false && words.some((w) => m.text.toLowerCase().includes(w))) {
        m.active = false;
      }
    });
  }
  state.memories.push({ id: Date.now(), ts: watNow(), text: userText, active: true });
  saveJSON(KEY_MEM, state.memories.slice(-150));
  updatePinnacleCounts();
}

function localResponse(userMsg) {
  const low = userMsg.toLowerCase();
  if (/\b(remember|earlier|told you|what did i say)\b/.test(low)) {
    const recent = state.memories.filter((m) => m.active !== false).slice(-5, -1);
    if (recent.length) {
      return "Here is what I kept in memory:\n" + recent.map((m) => `• ${m.text} (${m.ts})`).join("\n");
    }
    return state.style === "PIDGIN"
      ? "Nothing dey memory yet — talk with me first!"
      : "No saved memories from earlier chats yet.";
  }

  if (low.includes("rivers") && low.includes("lga")) {
    return "Rivers State has 23 LGAs: Abua/Odual, Ahoada East, Ahoada West, Akuku-Toru, Andoni, Asari-Toru, Bonny, Degema, Eleme, Emuoha, Etche, Gokana, Ikwerre, Khana, Obio/Akpor, Ogba/Egbema/Ndoni, Ogu/Bolo, Okrika, Omuma, Opobo/Nkoro, Oyigbo, Port Harcourt, and Tai.";
  }

  if (/\b(president|rules nigeria|lead.*nigeria)\b/.test(low)) {
    return state.style === "PIDGIN"
      ? "Na Bola Ahmed Tinubu be President of Nigeria for 2026, and Kashim Shettima na Vice President."
      : "Bola Ahmed Tinubu is the President of Nigeria in 2026, with Kashim Shettima as Vice President.";
  }

  if (/\b(hafa|afa|how far|how ur body|hi|hello|hey)\b/.test(low)) {
    if (state.style === "PIDGIN") return "Body dey inside cloth, I dey kampe! How your side na?";
    if (state.style === "INFORMAL") return "Hey! Doing great — what are we building or exploring today?";
    return "Good day. How may I assist you today?";
  }

  return state.style === "PIDGIN"
    ? `I don lock that one inside ${state.model}. Link your live server inside the Frost Wheel → Settings when ready for full web & deep replies.`
    : `Saved in ${state.model}. Connect your live endpoint inside the Frost Wheel → Settings when ready for live neural & web responses.`;
}

async function handleSend(rawText) {
  const clean = rawText.trim();
  if (!clean) return;

  hero.classList.add("hidden");
  msgInput.value = "";
  msgInput.style.height = "auto";

  let thread = getActiveThread();
  if (!thread) {
    thread = {
      id: "th_" + Date.now(),
      title: clean.slice(0, 34) + (clean.length > 34 ? "..." : ""),
      ts: watNow(),
      messages: [],
    };
    state.threads.unshift(thread);
    state.activeThreadId = thread.id;
  }

  thread.messages.push({ role: "user", text: clean });
  saveJSON(KEY_THREADS, state.threads.slice(0, 40));
  renderMessage("user", clean);
  saveAndRegretCheck(clean);

  window.vassagaCosmos?.setThinking(true);
  thinkingRow.classList.remove("hidden");
  thinkingLabel.textContent =
    state.depth === "Celestial" || state.model === "Cryo-1 Deep"
      ? "Weaving celestial threads..."
      : "Vassaga is thinking...";
  scrollToBottom();

  let replyText = "";
  let sourceTag = null;
  const apiBase = state.backendUrl.trim().replace(/\/+$/, "");

  if (apiBase) {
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
          model: state.model,
          depth: state.depth,
          web: state.webEnabled,
          loc: "Nigeria",
          memories: state.memories.filter((m) => m.active !== false).slice(-15),
          history: thread.messages.slice(-8),
        }),
      });
      clearTimeout(timer);
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      replyText = data.reply || "No response received.";
      if (data.searched) sourceTag = `Web: ${data.searched}`;
    } catch {
      replyText = localResponse(clean);
    }
  } else {
    await new Promise((r) => setTimeout(r, 520));
    replyText = localResponse(clean);
  }

  window.vassagaCosmos?.setThinking(false);
  thinkingRow.classList.add("hidden");
  thread.messages.push({ role: "assistant", text: replyText, source: sourceTag });
  saveJSON(KEY_THREADS, state.threads.slice(0, 40));
  updatePinnacleCounts();
  renderMessage("assistant", replyText, sourceTag);
  scrollToBottom();
}

function renderMessage(role, text, sourceTag = null) {
  const row = document.createElement("div");
  row.className = `msg ${role}`;
  if (role === "user") {
    const bubble = document.createElement("div");
    bubble.className = "msg-bubble";
    bubble.textContent = text;
    row.appendChild(bubble);
  } else {
    const icon = document.createElement("div");
    icon.className = "bot-crest";
    icon.innerHTML = `<svg><use href="#vassaga-flake" /></svg>`;

    const glass = document.createElement("div");
    glass.className = "bot-glass";
    const body = document.createElement("div");
    body.className = "bot-text";
    body.textContent = text;

    const actions = document.createElement("div");
    actions.className = "msg-actions";
    const copyBtn = document.createElement("button");
    copyBtn.className = "copy-btn";
    copyBtn.textContent = "Copy";
    copyBtn.addEventListener("click", () => {
      navigator.clipboard?.writeText(text);
      copyBtn.textContent = "Copied";
      setTimeout(() => (copyBtn.textContent = "Copy"), 1500);
    });
    actions.appendChild(copyBtn);

    if (sourceTag) {
      const tag = document.createElement("span");
      tag.className = "source-chip";
      tag.textContent = sourceTag;
      actions.appendChild(tag);
    }

    glass.append(body, actions);
    row.append(icon, glass);
  }
  messagesEl.appendChild(row);
}

function scrollToBottom() { chatScroll.scrollTop = chatScroll.scrollHeight; }

// Events
chatForm.addEventListener("submit", (e) => { e.preventDefault(); handleSend(msgInput.value); });
msgInput.addEventListener("input", () => {
  msgInput.style.height = "auto";
  msgInput.style.height = Math.min(msgInput.scrollHeight, 110) + "px";
});
msgInput.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(msgInput.value); }
});

document.querySelectorAll(".orbit-chip").forEach((c) => {
  c.addEventListener("click", () => handleSend(c.dataset.msg));
});
document.getElementById("homeBtn").addEventListener("click", createNewThread);
document.getElementById("plusBtn").addEventListener("click", createNewThread);

// Init
updateHeroGreeting();
updatePinnacleCounts();
document.getElementById("engineStatusTag").textContent = state.backendUrl ? "Live" : "Cryo-1";
