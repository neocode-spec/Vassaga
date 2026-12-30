const DEFAULT_BACKEND_URL = "";

const KEY_THREADS = "vassaga_threads_sessions_v4";
const KEY_MEM = "vassaga_device_memory_v4";
const KEY_URL = "vassaga_backend_url";
const KEY_NAME = "vassaga_user_name";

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
};

function loadJSON(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key) || "null") ?? fallback;
  } catch {
    return fallback;
  }
}

function saveThreads() {
  localStorage.setItem(KEY_THREADS, JSON.stringify(state.threads.slice(0, 40)));
}

function saveMemories() {
  localStorage.setItem(KEY_MEM, JSON.stringify(state.memories.slice(-150)));
  document.getElementById("memCount").textContent = String(
    state.memories.filter((m) => m.active !== false).length
  );
}

function watNow() {
  const wat = new Date(Date.now() + 3600 * 1000);
  return wat.toISOString().slice(0, 16).replace("T", " ") + " WAT";
}

function updateHeroGreeting() {
  const watHour = new Date(Date.now() + 3600 * 1000).getUTCHours();
  let timeWord = "Good evening";
  if (watHour < 12) timeWord = "Good morning";
  else if (watHour < 17) timeWord = "Good afternoon";
  const namePart = state.userName.trim() ? `, ${state.userName.trim()}` : "";
  document.getElementById("heroGreet").textContent = `${timeWord}${namePart}.`;
}

// DOM Refs
const frostDrawer = document.getElementById("frostDrawer");
const drawerBackdrop = document.getElementById("drawerBackdrop");
const threadList = document.getElementById("threadList");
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
const engineStatusTag = document.getElementById("engineStatusTag");
const webToggleBtn = document.getElementById("webToggleBtn");
const voiceCycleBtn = document.getElementById("voiceCycleBtn");
const voiceLabel = document.getElementById("voiceLabel");

// Frosted Drawer Open/Close
function openDrawer() {
  frostDrawer.classList.remove("hidden");
  drawerBackdrop.classList.remove("hidden");
}
function closeDrawer() {
  frostDrawer.classList.add("hidden");
  drawerBackdrop.classList.add("hidden");
}
document.getElementById("openDrawerBtn").addEventListener("click", openDrawer);
document.getElementById("closeDrawerBtn").addEventListener("click", closeDrawer);
drawerBackdrop.addEventListener("click", closeDrawer);

// Top-Right Depth Pills (Quick | Balanced | Deep | Celestial)
document.querySelectorAll(".depth-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll(".depth-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    state.depth = btn.dataset.depth;
    window.vassagaCosmos?.setCelestial(state.depth);
  });
});

// Web Toggle Pill
webToggleBtn.addEventListener("click", () => {
  state.webEnabled = !state.webEnabled;
  webToggleBtn.classList.toggle("active", state.webEnabled);
});

// Voice Style Cycle Pill (Pidgin -> Casual -> Formal)
voiceCycleBtn.addEventListener("click", () => {
  state.styleIndex = (state.styleIndex + 1) % VOICES.length;
  state.style = VOICES[state.styleIndex];
  voiceLabel.textContent = VOICE_LABELS[state.style];
});

// Model Dropdown (Cryo-1 / Cryo-1 Deep)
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

// Thread Sessions
function getActiveThread() {
  return state.threads.find((t) => t.id === state.activeThreadId) || null;
}

function createNewThread() {
  state.activeThreadId = null;
  messagesEl.innerHTML = "";
  hero.classList.remove("hidden");
  renderThreadList();
  closeDrawer();
}

function openThread(id) {
  const th = state.threads.find((t) => t.id === id);
  if (!th) return;
  state.activeThreadId = id;
  hero.classList.add("hidden");
  messagesEl.innerHTML = "";
  th.messages.forEach((m) => renderMessage(m.role, m.text, m.source));
  renderThreadList();
  scrollToBottom();
  closeDrawer();
}

function deleteThread(id, e) {
  e.stopPropagation();
  state.threads = state.threads.filter((t) => t.id !== id);
  saveThreads();
  if (state.activeThreadId === id) createNewThread();
  else renderThreadList();
}

function renderThreadList() {
  threadList.innerHTML = "";
  if (!state.threads.length) {
    const empty = document.createElement("div");
    empty.style.cssText = "padding: 8px; font-size: 0.78rem; color: var(--muted);";
    empty.textContent = "No saved threads yet.";
    threadList.appendChild(empty);
    return;
  }
  state.threads.forEach((th) => {
    const item = document.createElement("div");
    item.className = `thread-item ${th.id === state.activeThreadId ? "active" : ""}`;
    item.addEventListener("click", () => openThread(th.id));

    const title = document.createElement("span");
    title.className = "thread-title";
    title.textContent = th.title;

    const del = document.createElement("button");
    del.className = "thread-del";
    del.title = "Delete";
    del.innerHTML = `<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>`;
    del.addEventListener("click", (e) => deleteThread(th.id, e));

    item.append(title, del);
    threadList.appendChild(item);
  });
}

// Quiet Under-the-Hood Memory + Regret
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
  saveMemories();
}

function localResponse(userMsg) {
  const low = userMsg.toLowerCase();
  if (/\b(remember|earlier|told you|what did i say)\b/.test(low)) {
    const recent = state.memories.filter((m) => m.active !== false).slice(-5, -1);
    if (recent.length) {
      return "Here is what I kept in memory:\n" + recent.map((m) => `• ${m.text} (${m.ts})`).join("\n");
    }
    return state.style === "PIDGIN"
      ? "Nothing dey memory yet — yarn with me first!"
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
    if (state.style === "INFORMAL") return "Hey! All good on my side — what are we building or exploring today?";
    return "Good day. How may I assist you today?";
  }

  return state.style === "PIDGIN"
    ? `Saved inside ${state.model} (${state.depth}). Link your Render backend inside Settings to unleash full 31M responses and live web search.`
    : `Saved inside ${state.model} (${state.depth}). Link your Render 31M backend URL in Settings for live neural responses and web search.`;
}

// Send Message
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
      messages: [],
    };
    state.threads.unshift(thread);
    state.activeThreadId = thread.id;
    renderThreadList();
  }

  thread.messages.push({ role: "user", text: clean });
  saveThreads();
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
    await new Promise((r) => setTimeout(r, 550));
    replyText = localResponse(clean);
  }

  window.vassagaCosmos?.setThinking(false);
  thinkingRow.classList.add("hidden");
  thread.messages.push({ role: "assistant", text: replyText, source: sourceTag });
  saveThreads();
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

function scrollToBottom() {
  chatScroll.scrollTop = chatScroll.scrollHeight;
}

// Form & Controls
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

document.querySelectorAll(".orbit-chip").forEach((chip) => {
  chip.addEventListener("click", () => handleSend(chip.dataset.msg));
});

document.getElementById("newChatBtn").addEventListener("click", createNewThread);
document.getElementById("homeBtn").addEventListener("click", createNewThread);
document.getElementById("plusBtn").addEventListener("click", createNewThread);

// Memory Modal
const memoryModal = document.getElementById("memoryModal");
function openMemoryModal() {
  closeDrawer();
  const list = document.getElementById("memoryList");
  list.innerHTML = "";
  if (!state.memories.length) {
    list.innerHTML = `<p class="modal-sub">No saved memories yet.</p>`;
  } else {
    [...state.memories].reverse().forEach((m) => {
      const card = document.createElement("div");
      card.className = `mem-card ${m.active === false ? "archived" : ""}`;
      const ts = document.createElement("div");
      ts.className = "ts";
      ts.textContent = m.ts + (m.active === false ? " • Archived" : "");
      const txt = document.createElement("div");
      txt.textContent = m.text;
      card.append(ts, txt);
      list.appendChild(card);
    });
  }
  memoryModal.classList.remove("hidden");
}
document.getElementById("openMemoryBtn").addEventListener("click", openMemoryModal);
document.getElementById("closeMemoryBtn").addEventListener("click", () => memoryModal.classList.add("hidden"));
document.getElementById("doneMemoryBtn").addEventListener("click", () => memoryModal.classList.add("hidden"));
document.getElementById("clearMemBtn").addEventListener("click", () => {
  state.memories = [];
  saveMemories();
  openMemoryModal();
});

// Customize & Engine Modal
const settingsModal = document.getElementById("settingsModal");
const backendInput = document.getElementById("backendUrlInput");
const userNameInput = document.getElementById("userNameInput");

function updateEngineTag() {
  engineStatusTag.textContent = state.backendUrl.trim() ? "Live" : "Local";
}
function openSettings() {
  closeDrawer();
  backendInput.value = state.backendUrl;
  userNameInput.value = state.userName;
  settingsModal.classList.remove("hidden");
}
document.getElementById("openSettingsBtn").addEventListener("click", openSettings);
document.getElementById("topSettingsBtn").addEventListener("click", openSettings);
document.getElementById("closeSettingsBtn").addEventListener("click", () => settingsModal.classList.add("hidden"));
document.getElementById("saveBackendBtn").addEventListener("click", () => {
  state.backendUrl = backendInput.value.trim();
  state.userName = userNameInput.value.trim();
  localStorage.setItem(KEY_URL, state.backendUrl);
  localStorage.setItem(KEY_NAME, state.userName);
  updateHeroGreeting();
  updateEngineTag();
  settingsModal.classList.add("hidden");
});
document.getElementById("resetBackendBtn").addEventListener("click", () => {
  state.backendUrl = "";
  backendInput.value = "";
  localStorage.removeItem(KEY_URL);
  updateEngineTag();
  settingsModal.classList.add("hidden");
});

// Init
updateHeroGreeting();
saveMemories();
renderThreadList();
updateEngineTag();
