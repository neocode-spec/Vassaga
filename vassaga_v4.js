// =========================================================
// VASSAGA v4 — UNIQUE FILE (vassaga_v4.js)
// Pitch-Black Space + Real Earth/Saturn/Moon +
// 72-Piece Shattering/Reforming 3D Frostflake + Falling Crystals +
// Compact Right User Pill + Full Libra Reply Toolbar
// =========================================================
import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

console.log("❄️ Vassaga v4 loaded — Planets + Pitch-Black Shattering Frostflake + Libra Toolbar");

// =========================================================
// CONFIG, STORAGE & THEME TOKENS
// =========================================================
const DEFAULT_BACKEND_URL = "";

const KEY_THREADS  = "vassaga_threads_v6";
const KEY_MEM      = "vassaga_memories_v6";
const KEY_PROJECTS = "vassaga_projects_v6";
const KEY_FILES    = "vassaga_files_v6";
const KEY_SECRETS  = "vassaga_secrets_v6";
const KEY_URL      = "vassaga_backend_url";
const KEY_NAME     = "vassaga_user_name";
const KEY_BIO      = "vassaga_user_bio";
const KEY_THEME    = "vassaga_theme_v6";
const KEY_POT      = "vassaga_potential_v6";
const KEY_STYLE    = "vassaga_style_v6";
const KEY_MODEL    = "vassaga_model_v6";

const VOICES = ["PIDGIN", "INFORMAL", "FORMAL"];
const VOICE_LABELS = { PIDGIN: "Pidgin", INFORMAL: "Casual", FORMAL: "Formal" };
const VALID_MODELS = ["Cryo-1", "Cryo-1 Deep"];

const THEMES = {
  blue: {
    name: "Cryo Blue", metaColor: "#000000",
    swatch: "linear-gradient(135deg, #e6f6ff, #38bdf8, #0284c7)",
    accent: "#7dd3fc", accentBright: "#e6f6ff", accentDeep: "#0284c7", accentCore: "#38bdf8",
    glow: "rgba(56, 189, 248, 0.38)", soft: "rgba(56, 189, 248, 0.14)", borderAccent: "rgba(125, 211, 252, 0.44)",
    iconDark: "#032645", iconMid: "#138cd4", iconLit: "#dcf4ff",
    webgl: { primary: 0xbfeaff, deep: 0x0b4c7a, rim: 0xffffff, core: 0x38bdf8, emissive: 0x0c426e, atmo: 0x58b8ff },
  },
  crimson: {
    name: "Crimson Frost", metaColor: "#000000",
    swatch: "linear-gradient(135deg, #ffe4e6, #fb7185, #be123c)",
    accent: "#fb7185", accentBright: "#ffe4e6", accentDeep: "#be123c", accentCore: "#f43f5e",
    glow: "rgba(244, 63, 94, 0.42)", soft: "rgba(244, 63, 94, 0.14)", borderAccent: "rgba(251, 113, 133, 0.46)",
    iconDark: "#3b0818", iconMid: "#d4204c", iconLit: "#ffe6ea",
    webgl: { primary: 0xffc2ce, deep: 0x9f1239, rim: 0xfff1f2, core: 0xf43f5e, emissive: 0x5c0b22, atmo: 0xff6b8a },
  },
  silver: {
    name: "Platinum Silver", metaColor: "#000000",
    swatch: "linear-gradient(135deg, #ffffff, #cbd5e1, #475569)",
    accent: "#e2e8f0", accentBright: "#ffffff", accentDeep: "#64748b", accentCore: "#f8fafc",
    glow: "rgba(226, 232, 240, 0.34)", soft: "rgba(226, 232, 240, 0.12)", borderAccent: "rgba(226, 232, 240, 0.46)",
    iconDark: "#1c2633", iconMid: "#7d8fa3", iconLit: "#ffffff",
    webgl: { primary: 0xf8fafc, deep: 0x475569, rim: 0xffffff, core: 0xcbd5e1, emissive: 0x263242, atmo: 0xdbeafe },
  },
  violet: {
    name: "Astral Violet", metaColor: "#000000",
    swatch: "linear-gradient(135deg, #f3e8ff, #c084fc, #6d28d9)",
    accent: "#c084fc", accentBright: "#f3e8ff", accentDeep: "#6d28d9", accentCore: "#a855f7",
    glow: "rgba(168, 85, 247, 0.42)", soft: "rgba(168, 85, 247, 0.14)", borderAccent: "rgba(192, 132, 252, 0.46)",
    iconDark: "#240a4a", iconMid: "#7e3af2", iconLit: "#f5ecff",
    webgl: { primary: 0xe9d5ff, deep: 0x6d28d9, rim: 0xffffff, core: 0xa855f7, emissive: 0x3b1380, atmo: 0xc084fc },
  },
};

function safeGet(k, fb = "") { try { return localStorage.getItem(k) ?? fb; } catch { return fb; } }
function safeSet(k, v) { try { localStorage.setItem(k, v); } catch {} }
function loadJSON(k, fb) { try { return JSON.parse(localStorage.getItem(k) || "null") ?? fb; } catch { return fb; } }
function saveJSON(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} }

const savedStyle = safeGet(KEY_STYLE, "PIDGIN");
const savedStyleIdx = Math.max(0, VOICES.indexOf(savedStyle));
const savedModel = safeGet(KEY_MODEL, "Cryo-1");
const savedPotRaw = safeGet(KEY_POT, "65");
const savedPot = savedPotRaw !== "" && Number.isFinite(Number(savedPotRaw))
  ? Math.max(0, Math.min(100, Math.round(Number(savedPotRaw))))
  : 65;

const state = {
  styleIndex: savedStyleIdx,
  style: VOICES[savedStyleIdx],
  model: VALID_MODELS.includes(savedModel) ? savedModel : "Cryo-1",
  depth: "Balanced",
  potential: savedPot,
  theme: THEMES[safeGet(KEY_THEME, "blue")] ? safeGet(KEY_THEME, "blue") : "blue",
  webEnabled: true,
  userName: safeGet(KEY_NAME, ""),
  userBio: safeGet(KEY_BIO, ""),
  backendUrl: safeGet(KEY_URL, DEFAULT_BACKEND_URL),
  threads: loadJSON(KEY_THREADS, []),
  activeThreadId: null,
  memories: loadJSON(KEY_MEM, []),
  projects: loadJSON(KEY_PROJECTS, []),
  files: loadJSON(KEY_FILES, []),
  secrets: loadJSON(KEY_SECRETS, []),
  activePin: null,
  activeSettingsTab: "thinking",
  isStreaming: false,
  streamToken: 0,
  streamTimer: null,
  abortCtrl: null,
  speakingBtn: null,
};

const ICONS = {
  copy: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"/></svg>`,
  check: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><polyline points="20 6 9 17 4 12"/></svg>`,
  edit: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/></svg>`,
  speak: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a9.5 9.5 0 0 1 0 14"/></svg>`,
  up: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M7 10v12"/><path d="M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"/></svg>`,
  down: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M17 14V2"/><path d="M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z"/></svg>`,
  regen: `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/><path d="M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16"/><path d="M16 16h5v5"/></svg>`,
  doc: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="14" y2="17"/></svg>`,
  slide: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="3" width="20" height="14" rx="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>`,
  pdf: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>`,
};

// =========================================================
// DYNAMIC 180×180 FACETED ICE PAGE ICON
// =========================================================
function updateIcePageIcon(themeKey) {
  const t = THEMES[themeKey] || THEMES.blue;
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute("content", t.metaColor);
  const c = document.createElement("canvas");
  c.width = c.height = 180;
  const ctx = c.getContext("2d");
  if (!ctx) return;

  ctx.beginPath(); ctx.arc(90, 90, 88, 0, Math.PI * 2);
  ctx.fillStyle = "#000000"; ctx.fill();
  ctx.lineWidth = 3; ctx.strokeStyle = t.accent; ctx.stroke();

  const halo = ctx.createRadialGradient(90, 90, 4, 90, 90, 72);
  halo.addColorStop(0, t.accentCore); halo.addColorStop(0.45, t.soft); halo.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = halo; ctx.fillRect(0, 0, 180, 180);

  const lit = ctx.createLinearGradient(0, -82, 16, 0);
  lit.addColorStop(0, "#ffffff"); lit.addColorStop(0.55, t.iconLit); lit.addColorStop(1, t.accent);
  const shd = ctx.createLinearGradient(-4, -82, 20, 0);
  shd.addColorStop(0, t.accent); shd.addColorStop(0.55, t.iconMid); shd.addColorStop(1, t.iconDark);
  const poly = (pts, f) => {
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath(); ctx.fillStyle = f; ctx.fill();
  };
  ctx.save(); ctx.translate(90, 90);
  for (let i = 0; i < 6; i++) {
    ctx.save(); ctx.rotate((i * Math.PI) / 3);
    poly([[0, 0], [-8.5, -42], [0, -80]], lit);
    poly([[0, 0], [8.5, -42], [0, -80]], shd);
    poly([[0, -45], [-26, -64], [-22, -52], [0, -34]], lit);
    poly([[0, -45], [26, -64], [22, -52], [0, -34]], shd);
    poly([[0, -24], [-34, -42], [-27, -28], [0, -11]], lit);
    poly([[0, -24], [34, -42], [27, -28], [0, -11]], shd);
    ctx.restore();
  }
  poly([[0, -9.5], [7.5, 0], [0, 9.5], [-7.5, 0]], "#ffffff");
  ctx.restore();

  const url = c.toDataURL("image/png");
  const fav = document.getElementById("faviconLink");
  const apple = document.getElementById("appleIconLink");
  if (fav) { fav.type = "image/png"; fav.href = url; }
  if (apple) apple.href = url;
}

// =========================================================
// THREE.JS r170 — PURE PITCH-BLACK SPACE + REAL PLANETS
// (Earth, Saturn, Moon) + 72-PIECE SHATTERING/REFORMING
// 3D FROSTFLAKE + GIANT FALLING/TWISTING ICE CRYSTALS
// =========================================================
let cosmosAPI = { setThinking() {}, setHeroVisible() {}, setPotential() {}, setTheme() {}, triggerBurst() {} };

function initPhotorealPitchBlackWorld() {
  const canvas = document.getElementById("cosmosCanvas");
  if (!canvas) return;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", alpha: false });
  } catch { return; }

  let heroActive = true, isThinking = false, contextLost = false;
  let burstTime = -99;
  let potential = state.potential / 100;
  let curTheme = (THEMES[state.theme] || THEMES.blue).webgl;

  canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); contextLost = true; });
  canvas.addEventListener("webglcontextrestored", () => { contextLost = false; });

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.24;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x000000); // Pure pitch black — NO hazy purple nebula dome!

  const camera = new THREE.PerspectiveCamera(44, Math.max(0.1, window.innerWidth / Math.max(1, window.innerHeight)), 0.1, 200);
  camera.position.set(0, 0.1, 10.6);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(Math.max(1, window.innerWidth / 2), Math.max(1, window.innerHeight / 2)),
    0.4, 0.54, 0.78
  );
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  const sunDir = new THREE.Vector3(0.76, 0.34, 0.55).normalize();

  // Studio high-contrast HDR reflection strips so ice shards blaze against pitch black
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x000000);
  const addEnvPanel = (pos, rot, scale, color, intensity) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide })
    );
    m.position.set(...pos); m.rotation.set(...rot); m.scale.set(...scale);
    envScene.add(m);
  };
  addEnvPanel([12, 10, 8], [0.4, -0.8, 0.3], [11, 2.2, 1], 0xffffff, 10.0);
  addEnvPanel([-11, -5, 7], [-0.3, 0.9, -0.2], [9, 2.6, 1], 0xbfeaff, 7.0);
  addEnvPanel([0, 14, -6], [1.4, 0, 0.4], [15, 1.8, 1], 0xe6f6ff, 8.5);
  addEnvPanel([9, -9, -9], [-0.6, -0.6, 0], [9, 2.0, 1], 0xffffff, 5.8);
  scene.environment = pmrem.fromScene(envScene, 0.015).texture;
  pmrem.dispose();

  const sunKey = new THREE.DirectionalLight(0xf8fbff, 3.6);
  sunKey.position.copy(sunDir).multiplyScalar(18);
  const coolFill = new THREE.DirectionalLight(0x9bd2ff, 0.65);
  coolFill.position.set(-10, -4, 6);
  const rimLight = new THREE.PointLight(curTheme.core, 18.0, 38, 1.3);
  rimLight.position.set(-5.0, 2.6, 5.0);
  const coreGlowLight = new THREE.PointLight(curTheme.rim, 11.0, 28, 1.4);
  coreGlowLight.position.set(4.5, -2.5, 4.2);
  scene.add(sunKey, coolFill, rimLight, coreGlowLight);

  // Voronoi Cracked-Ice Normal + Roughness Maps
  function generateCrackedIceMaps(size = 512) {
    const pts = []; let s = 4219;
    const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    for (let i = 0; i < 42; i++) pts.push({ x: rnd(), y: rnd() });
    const heightData = new Float32Array(size * size);
    const roughCanvas = document.createElement("canvas"); roughCanvas.width = roughCanvas.height = size;
    const rCtx = roughCanvas.getContext("2d"); const rImg = rCtx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size, v = y / size;
        const ju = u + Math.sin(v * Math.PI * 10) * 0.011;
        const jv = v + Math.cos(u * Math.PI * 12) * 0.011;
        let d1 = 999, d2 = 999;
        for (let i = 0; i < pts.length; i++) {
          let dx = Math.abs(ju - pts[i].x), dy = Math.abs(jv - pts[i].y);
          if (dx > 0.5) dx = 1 - dx; if (dy > 0.5) dy = 1 - dy;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) { d2 = d; }
        }
        const crack = Math.max(0, 1 - (d2 - d1) / 0.016);
        heightData[y * size + x] = 0.78 - crack * 0.62 + d1 * 0.25;
        const rough = Math.min(255, Math.max(10, Math.round((0.05 + crack * 0.54) * 255)));
        const idx = (y * size + x) * 4;
        rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rough; rImg.data[idx + 3] = 255;
      }
    }
    rCtx.putImageData(rImg, 0, 0);
    const normCanvas = document.createElement("canvas"); normCanvas.width = normCanvas.height = size;
    const nCtx = normCanvas.getContext("2d"); const nImg = nCtx.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const dx = (heightData[y * size + ((x + 1) % size)] - heightData[y * size + ((x - 1 + size) % size)]) * 5.0;
        const dy = (heightData[((y + 1) % size) * size + x] - heightData[((y - 1 + size) % size) * size + x]) * 5.0;
        const inv = 1 / Math.sqrt(dx * dx + dy * dy + 1);
        const idx = (y * size + x) * 4;
        nImg.data[idx] = Math.round((-dx * inv * 0.5 + 0.5) * 255);
        nImg.data[idx + 1] = Math.round((-dy * inv * 0.5 + 0.5) * 255);
        nImg.data[idx + 2] = Math.round((inv * 0.5 + 0.5) * 255); nImg.data[idx + 3] = 255;
      }
    }
    nCtx.putImageData(nImg, 0, 0);
    const roughTex = new THREE.CanvasTexture(roughCanvas), normTex = new THREE.CanvasTexture(normCanvas);
    [roughTex, normTex].forEach((tx) => { tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(1.2, 1.2); });
    return { roughTex, normTex };
  }
  const { roughTex: iceRoughTex, normTex: iceNormTex } = generateCrackedIceMaps(512);

  // Crisp Spectral Starfield directly on pure #000000
  const spC = document.createElement("canvas"); spC.width = spC.height = 64;
  const spG = spC.getContext("2d");
  const rg = spG.createRadialGradient(32, 32, 0, 32, 32, 32);
  rg.addColorStop(0, "rgba(255,255,255,1)"); rg.addColorStop(0.18, "rgba(235,246,255,0.85)");
  rg.addColorStop(0.4, "rgba(180,220,255,0.18)"); rg.addColorStop(1, "rgba(0,0,0,0)");
  spG.fillStyle = rg; spG.fillRect(0, 0, 64, 64);
  const starSprite = new THREE.CanvasTexture(spC);

  const spectralHex = [0x9bb8ff, 0xcad8ff, 0xffffff, 0xfff4ea, 0xd4ebff];
  const starCount = 2100;
  const starPos = new Float32Array(starCount * 3), starCol = new Float32Array(starCount * 3);
  const tmpCol = new THREE.Color();
  for (let i = 0; i < starCount; i++) {
    const theta = Math.random() * Math.PI * 2, phi = Math.acos(Math.random() * 2 - 1), r = 34 + Math.random() * 62;
    starPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
    starPos[i * 3 + 1] = r * Math.cos(phi);
    starPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
    tmpCol.setHex(spectralHex[Math.floor(Math.random() * spectralHex.length)]);
    const br = Math.pow(Math.random(), 2.3) * 0.9 + 0.25;
    starCol[i * 3] = tmpCol.r * br; starCol[i * 3 + 1] = tmpCol.g * br; starCol[i * 3 + 2] = tmpCol.b * br;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute("color", new THREE.BufferAttribute(starCol, 3));
  const starField = new THREE.Points(starGeo, new THREE.PointsMaterial({ size: 0.36, map: starSprite, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  scene.add(starField);

  // Texture helpers
  const texLoader = new THREE.TextureLoader(); texLoader.setCrossOrigin("anonymous");
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const loadTex = (url, isColor = true) => new Promise((res) => {
    texLoader.load(url, (tx) => { tx.anisotropy = maxAniso; if (isColor) tx.colorSpace = THREE.SRGBColorSpace; tx.needsUpdate = true; res(tx); }, undefined, () => res(null));
  });
  const solidTex = (r, g, b) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.needsUpdate = true; return t; };

  // PLANET A: Real Earth (bottom-left outer lane)
  const earthGroup = new THREE.Group();
  earthGroup.position.set(-6.7, -2.05, -4.4);
  earthGroup.rotation.z = -0.32;
  const earthUniforms = {
    uDayMap: { value: solidTex(22, 64, 112) }, uNightMap: { value: solidTex(0, 0, 0) },
    uNormalMap: { value: solidTex(128, 128, 255) }, uSpecMap: { value: solidTex(180, 180, 180) },
    uHasMaps: { value: 0.0 }, uHasSpec: { value: 0.0 },
    uSunDir: { value: sunDir.clone() }, uAtmoColor: { value: new THREE.Color(curTheme.atmo) },
  };
  const earthSphere = new THREE.Mesh(new THREE.SphereGeometry(2.05, 72, 72), new THREE.ShaderMaterial({
    uniforms: earthUniforms,
    vertexShader: `varying vec2 vUv; varying vec3 vNormalW; varying vec3 vPosW; void main(){ vUv=uv; vec4 wp=modelMatrix*vec4(position,1.0); vPosW=wp.xyz; vNormalW=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*wp; }`,
    fragmentShader: `
      precision mediump float; varying vec2 vUv; varying vec3 vNormalW; varying vec3 vPosW;
      uniform sampler2D uDayMap; uniform sampler2D uNightMap; uniform sampler2D uNormalMap; uniform sampler2D uSpecMap;
      uniform float uHasMaps; uniform float uHasSpec; uniform vec3 uSunDir; uniform vec3 uAtmoColor;
      void main(){
        vec3 N=normalize(vNormalW+vec3(1e-5)), V=normalize(cameraPosition-vPosW+vec3(1e-5)), L=normalize(uSunDir);
        vec3 texDay=pow(max(texture2D(uDayMap,vUv).rgb,vec3(0.0)),vec3(2.2));
        vec3 texNight=pow(max(texture2D(uNightMap,vUv).rgb,vec3(0.0)),vec3(2.2));
        vec3 albedo=mix(vec3(0.04,0.12,0.28),texDay*0.92,uHasMaps);
        vec3 nm=texture2D(uNormalMap,vUv).rgb*2.0-1.0;
        float ndl=dot(N,L), relief=clamp(ndl+(nm.x*0.2+nm.y*0.16)*uHasMaps,-1.0,1.0);
        float isOcean=mix(0.5,texture2D(uSpecMap,vUv).r,uHasSpec);
        float spec=pow(max(dot(N,normalize(L+V)),0.0),52.0)*isOcean*max(ndl,0.0)*1.2;
        vec3 cityLights=texNight*vec3(1.15,0.84,0.52)*1.35*smoothstep(0.10,-0.24,ndl)*uHasMaps;
        float fresnel=pow(max(1.0-max(dot(N,V),0.0),0.0),3.6);
        vec3 scatter=uAtmoColor*fresnel*(0.14+0.78*smoothstep(-0.28,0.45,ndl));
        gl_FragColor=vec4(clamp(albedo*(0.01+max(relief,0.0)*1.3)+vec3(0.95,0.98,1.0)*spec*0.6+cityLights+scatter*0.8,0.0,2.2),1.0);
      }`,
  }));
  earthGroup.add(earthSphere);
  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, transparent: true, opacity: 0.0, depthWrite: false, roughness: 0.92 });
  const earthClouds = new THREE.Mesh(new THREE.SphereGeometry(2.085, 64, 64), cloudMat);
  earthGroup.add(earthClouds);
  const earthAtmoUniforms = { uSunDir: { value: sunDir.clone() }, uAtmoColor: { value: new THREE.Color(curTheme.atmo) } };
  earthGroup.add(new THREE.Mesh(new THREE.SphereGeometry(2.3, 56, 56), new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: earthAtmoUniforms,
    vertexShader: `varying vec3 vNormalW; varying vec3 vPosW; void main(){ vec4 wp=modelMatrix*vec4(position,1.0); vPosW=wp.xyz; vNormalW=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*wp; }`,
    fragmentShader: `precision mediump float; varying vec3 vNormalW; varying vec3 vPosW; uniform vec3 uSunDir; uniform vec3 uAtmoColor;
      void main(){ vec3 N=normalize(vNormalW+vec3(1e-5)), V=normalize(cameraPosition-vPosW+vec3(1e-5));
      float rim=pow(max(0.66-dot(-N,V),0.0),3.4), sunSide=smoothstep(-0.32,0.55,dot(N,normalize(uSunDir)));
      gl_FragColor=vec4(clamp(uAtmoColor*rim*sunSide*1.15,0.0,1.8),clamp(rim*sunSide,0.0,0.95)); }`,
  })));
  scene.add(earthGroup);

  // PLANET B: Real Saturn + Ring Shadow (top-right outer lane)
  const saturnGroup = new THREE.Group();
  saturnGroup.position.set(5.8, 2.0, -6.2);
  saturnGroup.rotation.set(0.32, -0.2, -0.34);
  const satRadius = 1.44, satInner = satRadius * 1.28, satOuter = satRadius * 2.52;
  const satUniforms = { uMap: { value: solidTex(196, 178, 148) }, uHasMap: { value: 0.0 }, uSunDir: { value: sunDir.clone() }, uTint: { value: new THREE.Color(0xffffff) } };
  const saturnSphere = new THREE.Mesh(new THREE.SphereGeometry(satRadius, 64, 64), new THREE.ShaderMaterial({
    uniforms: satUniforms,
    vertexShader: `varying vec2 vUv; varying vec3 vNormalW; varying vec3 vPosW; void main(){ vUv=uv; vec4 wp=modelMatrix*vec4(position,1.0); vPosW=wp.xyz; vNormalW=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*wp; }`,
    fragmentShader: `precision mediump float; varying vec2 vUv; varying vec3 vNormalW; varying vec3 vPosW;
      uniform sampler2D uMap; uniform float uHasMap; uniform vec3 uSunDir; uniform vec3 uTint;
      void main(){ vec3 N=normalize(vNormalW+vec3(1e-5)), V=normalize(cameraPosition-vPosW+vec3(1e-5)), L=normalize(uSunDir);
      vec3 satTex=pow(max(texture2D(uMap,vUv).rgb,vec3(0.0)),vec3(2.2));
      vec3 albedo=mix(vec3(0.58,0.51,0.41),satTex,uHasMap)*mix(vec3(1.0),uTint,0.12);
      float ndl=max(dot(N,L),0.0), limb=pow(max(1.0-max(dot(N,V),0.0),0.0),3.8);
      gl_FragColor=vec4(clamp(albedo*(0.015+pow(ndl,0.88)*1.18)+vec3(0.84,0.78,0.66)*limb*ndl*0.22,0.0,1.8),1.0); }`,
  }));
  saturnGroup.add(saturnSphere);
  const ringGeo = new THREE.RingGeometry(satInner, satOuter, 128, 2);
  const rPos = ringGeo.attributes.position, rUv = ringGeo.attributes.uv;
  for (let i = 0; i < rPos.count; i++) {
    const rad = Math.sqrt(rPos.getX(i) ** 2 + rPos.getY(i) ** 2);
    rUv.setXY(i, Math.max(0, Math.min(1, (rad - satInner) / (satOuter - satInner))), 0.5);
  }
  ringGeo.rotateX(-Math.PI / 2);
  const ringUniforms = { uColorMap: { value: solidTex(210, 198, 178) }, uAlphaMap: { value: solidTex(255, 255, 255) }, uHasMap: { value: 0.0 }, uInvertAlpha: { value: 0.0 }, uSunDir: { value: sunDir.clone() }, uPlanetCenter: { value: new THREE.Vector3() }, uPlanetRadius: { value: satRadius * 0.99 } };
  saturnGroup.add(new THREE.Mesh(ringGeo, new THREE.ShaderMaterial({
    side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: ringUniforms,
    vertexShader: `varying vec2 vUv; varying vec3 vPosW; void main(){ vUv=uv; vec4 wp=modelMatrix*vec4(position,1.0); vPosW=wp.xyz; gl_Position=projectionMatrix*viewMatrix*wp; }`,
    fragmentShader: `precision mediump float; varying vec2 vUv; varying vec3 vPosW;
      uniform sampler2D uColorMap; uniform sampler2D uAlphaMap; uniform float uHasMap; uniform float uInvertAlpha;
      uniform vec3 uSunDir; uniform vec3 uPlanetCenter; uniform float uPlanetRadius;
      void main(){ float u=vUv.x;
      vec3 texCol=pow(max(texture2D(uColorMap,vec2(u,0.5)).rgb,vec3(0.0)),vec3(2.2));
      float rawA=texture2D(uAlphaMap,vec2(u,0.5)).r;
      float alpha=mix(0.75, mix(rawA,1.0-rawA,uInvertAlpha)*0.92, uHasMap);
      vec3 col=mix(vec3(0.75,0.7,0.6),texCol,uHasMap);
      vec3 oc=vPosW-uPlanetCenter, L=normalize(uSunDir); float tProj=dot(oc,L), shadow=1.0;
      if(tProj<0.0) shadow=smoothstep(uPlanetRadius*0.96,uPlanetRadius*1.04,length(oc-L*tProj));
      col*=(0.04+0.98*shadow); if(alpha<0.02) discard; gl_FragColor=vec4(clamp(col,0.0,1.5),alpha); }`,
  })));
  scene.add(saturnGroup);

  // PLANET C: Real Apollo Cratered Moon (upper-left background)
  const moonUniforms = { uMap: { value: solidTex(130, 134, 140) }, uHasMap: { value: 0.0 }, uSunDir: { value: sunDir.clone() } };
  const moonMesh = new THREE.Mesh(new THREE.SphereGeometry(0.42, 48, 48), new THREE.ShaderMaterial({
    uniforms: moonUniforms,
    vertexShader: `varying vec2 vUv; varying vec3 vNormalW; varying vec3 vPosW; void main(){ vUv=uv; vec4 wp=modelMatrix*vec4(position,1.0); vPosW=wp.xyz; vNormalW=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*wp; }`,
    fragmentShader: `precision mediump float; varying vec2 vUv; varying vec3 vNormalW; varying vec3 vPosW;
      uniform sampler2D uMap; uniform float uHasMap; uniform vec3 uSunDir;
      void main(){ vec3 N=normalize(vNormalW+vec3(1e-5)), V=normalize(cameraPosition-vPosW+vec3(1e-5)), L=normalize(uSunDir);
      vec3 albedo=mix(vec3(0.5),pow(max(texture2D(uMap,vUv).rgb,vec3(0.0)),vec3(2.2)),uHasMap);
      float mu0=max(dot(N,L),0.0), mu=max(dot(N,V),0.0);
      gl_FragColor=vec4(clamp(albedo*(0.004+(mu0/max(mu0+mu,0.14))*1.45),0.0,1.4),1.0); }`,
  }));
  moonMesh.position.set(-3.4, 2.7, -7.8);
  scene.add(moonMesh);

  // Async high-res NASA / Three.js textures
  (async () => {
    const [earthDay, earthNorm, earthSpec, earthCloudsTex, earthNight, satMap, satRingCol, satRingAlpha, moonMap] = await Promise.all([
      loadTex("https://cdn.jsdelivr.net/gh/mrdoob/three.js@r170/examples/textures/planets/earth_atmos_2048.jpg", true),
      loadTex("https://cdn.jsdelivr.net/gh/mrdoob/three.js@r170/examples/textures/planets/earth_normal_2048.jpg", false),
      loadTex("https://cdn.jsdelivr.net/gh/mrdoob/three.js@r170/examples/textures/planets/earth_specular_2048.jpg", false),
      loadTex("https://cdn.jsdelivr.net/gh/mrdoob/three.js@r170/examples/textures/planets/earth_clouds_1024.png", true),
      loadTex("https://cdn.jsdelivr.net/gh/mrdoob/three.js@r170/examples/textures/planets/earth_lights_2048.png", true),
      loadTex("https://cdn.jsdelivr.net/gh/jeromeetienne/threex.planets@master/images/saturnmap.jpg", true),
      loadTex("https://cdn.jsdelivr.net/gh/jeromeetienne/threex.planets@master/images/saturnringcolor.jpg", true),
      loadTex("https://cdn.jsdelivr.net/gh/jeromeetienne/threex.planets@master/images/saturnringpattern.gif", false),
      loadTex("https://cdn.jsdelivr.net/gh/mrdoob/three.js@r170/examples/textures/planets/moon_1024.jpg", true),
    ]);
    if (earthDay) { earthUniforms.uDayMap.value = earthDay; if (earthNorm) earthUniforms.uNormalMap.value = earthNorm; if (earthNight) earthUniforms.uNightMap.value = earthNight; earthUniforms.uHasMaps.value = 1.0; }
    if (earthSpec) { earthUniforms.uSpecMap.value = earthSpec; earthUniforms.uHasSpec.value = 1.0; }
    if (earthCloudsTex) { cloudMat.map = earthCloudsTex; cloudMat.opacity = 0.56; cloudMat.needsUpdate = true; }
    if (satMap) { satUniforms.uMap.value = satMap; satUniforms.uHasMap.value = 1.0; }
    if (satRingCol && satRingAlpha) {
      try {
        const probe = document.createElement("canvas"); probe.width = 64; probe.height = 4;
        const pCtx = probe.getContext("2d"); pCtx.drawImage(satRingAlpha.image, 0, 0, 64, 4);
        ringUniforms.uInvertAlpha.value = pCtx.getImageData(63, 2, 1, 1).data[0] > pCtx.getImageData(24, 2, 1, 1).data[0] ? 1.0 : 0.0;
      } catch { ringUniforms.uInvertAlpha.value = 0.0; }
      ringUniforms.uColorMap.value = satRingCol; ringUniforms.uAlphaMap.value = satRingAlpha; ringUniforms.uHasMap.value = 1.0;
    }
    if (moonMap) { moonUniforms.uMap.value = moonMap; moonUniforms.uHasMap.value = 1.0; }
  })();

  // =========================================================
  // 72-PIECE SHATTERING & REFORMING 3D FROSTFLAKE
  // (Gleams brightly on pitch-black space using cracked-ice maps!)
  // =========================================================
  const iceMat = new THREE.MeshPhysicalMaterial({
    color: curTheme.primary,
    emissive: new THREE.Color(curTheme.emissive),
    emissiveIntensity: 0.72,
    metalness: 0.24,
    roughness: 0.12,
    roughnessMap: iceRoughTex,
    normalMap: iceNormTex,
    normalScale: new THREE.Vector2(0.5, 0.5),
    transparent: true,
    opacity: 0.9,
    transmission: 0.26,
    ior: 1.31,
    thickness: 1.2,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    iridescence: 0.85,
    envMapIntensity: 3.4,
    side: THREE.DoubleSide,
  });
  const platinumMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: new THREE.Color(curTheme.core),
    emissiveIntensity: 0.32,
    metalness: 0.96,
    roughness: 0.12,
    envMapIntensity: 2.8,
  });
  const fallingCrystalMat = new THREE.MeshPhysicalMaterial({
    color: curTheme.primary,
    emissive: new THREE.Color(curTheme.emissive),
    emissiveIntensity: 0.42,
    metalness: 0.2,
    roughness: 0.14,
    transparent: true,
    opacity: 0.72,
    clearcoat: 1.0,
    iridescence: 0.7,
    envMapIntensity: 2.8,
  });

  const makeBlade = (pts, depth = 0.085, bevel = 0.038) => {
    const sh = new THREE.Shape(); sh.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: bevel, bevelThickness: bevel * 1.25 });
    g.center(); return g;
  };

  const flakeRoot = new THREE.Group();
  const pieces = [];
  const registerPiece = (mesh, homePos, homeRot, explodeDist = 2.4, swirl = 0) => {
    mesh.position.copy(homePos); mesh.rotation.copy(homeRot); flakeRoot.add(mesh);
    const out = homePos.clone(); if (out.lengthSq() < 0.001) out.set(Math.random() - 0.5, Math.random() - 0.5, 0.8);
    out.normalize();
    const c = Math.cos(swirl), s = Math.sin(swirl);
    const explodePos = homePos.clone().add(new THREE.Vector3(out.x * c - out.y * s, out.x * s + out.y * c, (Math.random() - 0.5) * 1.9).normalize().multiplyScalar(explodeDist * (0.78 + Math.random() * 0.58)));
    pieces.push({
      mesh, homePos: homePos.clone(), homeRot: homeRot.clone(), explodePos,
      spinAxis: new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).normalize(),
      spinSpeed: 2.4 + Math.random() * 4.4, lag: Math.random() * 0.2, bobPhase: Math.random() * Math.PI * 2,
    });
  };

  const hexPts = [];
  for (let i = 0; i < 6; i++) hexPts.push([Math.cos((i * Math.PI) / 3) * 0.48, Math.sin((i * Math.PI) / 3) * 0.48]);
  registerPiece(new THREE.Mesh(makeBlade(hexPts, 0.16, 0.06), iceMat), new THREE.Vector3(0, 0, 0), new THREE.Euler(0, 0, 0), 0.72);
  const coreGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), platinumMat); coreGem.scale.set(1, 1, 0.75);
  registerPiece(coreGem, new THREE.Vector3(0, 0, 0.24), new THREE.Euler(0, 0, 0), 1.45);

  const mainGeo = makeBlade([[0, -0.82], [0.12, -0.36], [0.08, 0.58], [0, 1.02], [-0.08, 0.58], [-0.12, -0.36]], 0.085, 0.04);
  const upGeo   = makeBlade([[0, -0.28], [0.095, -0.05], [0.01, 0.42], [-0.07, 0.28], [-0.04, -0.08]], 0.055, 0.026);
  const loGeo   = makeBlade([[0, -0.32], [0.115, -0.06], [0.01, 0.48], [-0.08, 0.32], [-0.05, -0.09]], 0.06, 0.03);
  const tipGeo  = new THREE.OctahedronGeometry(0.105, 0);
  const railGeo = new THREE.BoxGeometry(0.024, 0.54, 0.024);
  const spineGeo = new THREE.CylinderGeometry(0.018, 0.03, 1.62, 6);

  for (let i = 0; i < 6; i++) {
    const ang = (i * Math.PI) / 3, ca = Math.cos(ang), sa = Math.sin(ang);
    const toW = (lx, ly, lz = 0) => new THREE.Vector3(lx * ca - ly * sa, lx * sa + ly * ca, lz);
    registerPiece(new THREE.Mesh(mainGeo, iceMat), toW(0, 1.22, 0), new THREE.Euler(0, 0, ang), 2.4, 0.3);
    registerPiece(new THREE.Mesh(spineGeo, platinumMat), toW(0, 1.15, 0.06), new THREE.Euler(0, 0, ang), 2.9, -0.22);
    const tip = new THREE.Mesh(tipGeo, platinumMat); tip.scale.set(0.72, 1.55, 0.56);
    registerPiece(tip, toW(0, 2.34, 0.02), new THREE.Euler(0, 0, ang), 3.4, 0.35);
    [-1, 1].forEach((s) => {
      registerPiece(new THREE.Mesh(upGeo, iceMat), toW(s * 0.33, 1.42, 0.02), new THREE.Euler(0, 0, ang - s * 0.96), 3.0, s * 0.38);
      registerPiece(new THREE.Mesh(loGeo, iceMat), toW(s * 0.39, 0.9, -0.02), new THREE.Euler(0, 0, ang - s * 1.02), 2.7, -s * 0.32);
      registerPiece(new THREE.Mesh(railGeo, platinumMat), toW(s * 0.26, 0.74, 0.07), new THREE.Euler(0, 0, ang - s * 1.02), 3.2, s * 0.45);
    });
  }
  const looseGeo = new THREE.OctahedronGeometry(0.11, 0);
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2, rad = 2.52 + (i % 3) * 0.28;
    const m = new THREE.Mesh(looseGeo, i % 3 === 0 ? platinumMat : iceMat); m.scale.set(0.54, 1.7, 0.44);
    registerPiece(m, new THREE.Vector3(Math.cos(a) * rad, Math.sin(a) * rad, (Math.random() - 0.5) * 0.5), new THREE.Euler(0, 0, a + Math.PI / 2), 2.0, 0.55);
  }
  flakeRoot.position.set(0, 0.25, 0.7);
  scene.add(flakeRoot);

  // Giant falling, twisting 3D ice crystals drifting in the dark void around the planets
  const fallingCrystals = [];
  const prismGeo = new THREE.OctahedronGeometry(0.5, 0);
  const shardLongGeo = makeBlade([[0, -0.92], [0.22, -0.14], [0.16, 0.66], [0, 1.15], [-0.16, 0.66], [-0.22, -0.14]], 0.14, 0.05);
  for (let i = 0; i < 18; i++) {
    const isLong = i % 2 === 0;
    const m = new THREE.Mesh(isLong ? shardLongGeo : prismGeo, fallingCrystalMat);
    const sc = 0.58 + Math.random() * 1.3;
    m.scale.set(sc * (isLong ? 0.72 : 0.62), sc * (isLong ? 1.12 : 1.65), sc * 0.62);
    const side = Math.random() < 0.5 ? -1 : 1;
    const x = side * (3.1 + Math.random() * 9.0);
    m.position.set(x, (Math.random() - 0.5) * 20, -1.6 - Math.random() * 13);
    m.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
    m.userData = { fallSpeed: 0.46 + Math.random() * 0.85, rx: (Math.random() - 0.5) * 0.9, ry: (Math.random() - 0.5) * 1.1, rz: (Math.random() - 0.5) * 0.7, baseX: x, phase: Math.random() * Math.PI * 2 };
    scene.add(m); fallingCrystals.push(m);
  }

  const mouse = { x: 0, y: 0 };
  window.addEventListener("pointermove", (e) => {
    mouse.x = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    mouse.y = -(e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
  });
  window.addEventListener("resize", () => {
    const w = Math.max(1, window.innerWidth), h = Math.max(1, window.innerHeight);
    camera.aspect = w / h; camera.updateProjectionMatrix();
    renderer.setSize(w, h); composer.setSize(w, h); bloomPass.setSize(Math.max(1, w / 2), Math.max(1, h / 2));
  });

  let paused = false;
  document.addEventListener("visibilitychange", () => { paused = document.hidden; });

  const smoothstep = (x) => { const c = Math.max(0, Math.min(1, x)); return c * c * (3 - 2 * c); };
  const tmpQuat = new THREE.Quaternion(), homeQuat = new THREE.Quaternion();
  const satWorldCenter = new THREE.Vector3();
  const clock = new THREE.Clock();

  cosmosAPI = {
    setThinking(v) { isThinking = !!v; },
    setHeroVisible(v) { heroActive = !!v; },
    setPotential(pct) { potential = Math.max(0, Math.min(1, Number(pct) / 100)); },
    triggerBurst() { burstTime = clock.elapsedTime; },
    setTheme(key) {
      curTheme = (THEMES[key] || THEMES.blue).webgl;
      rimLight.color.setHex(curTheme.core);
      coreGlowLight.color.setHex(curTheme.rim);
      iceMat.color.setHex(curTheme.primary);
      iceMat.emissive.setHex(curTheme.emissive);
      platinumMat.emissive.setHex(curTheme.core);
      fallingCrystalMat.color.setHex(curTheme.primary);
      fallingCrystalMat.emissive.setHex(curTheme.emissive);
      earthUniforms.uAtmoColor.value.setHex(curTheme.atmo);
      earthAtmoUniforms.uAtmoColor.value.setHex(curTheme.atmo);
      satUniforms.uTint.value.setHex(curTheme.rim);
    },
  };

  const animate = () => {
    requestAnimationFrame(animate);
    if (paused || contextLost) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    const pace = (isThinking ? 2.0 : 1.0) * (0.72 + potential * 0.55);

    const bt = t - burstTime;
    let baseBreak = 0;
    if (bt >= 0 && bt < 2.2) {
      if (bt < 0.72) baseBreak = smoothstep(bt / 0.72);
      else if (bt < 1.32) baseBreak = 1;
      else baseBreak = 1 - smoothstep((bt - 1.32) / 0.88);
    } else {
      const cycleLen = 9.8, cyc = ((t * (0.9 + potential * 0.22)) % cycleLen) / cycleLen;
      if (cyc < 0.22) baseBreak = 0;
      else if (cyc < 0.46) baseBreak = smoothstep((cyc - 0.22) / 0.24);
      else if (cyc < 0.68) baseBreak = 1;
      else baseBreak = 1 - smoothstep((cyc - 0.68) / 0.32);
    }

    camera.position.x += (mouse.x * 0.55 - camera.position.x) * 0.04;
    camera.position.y += (0.1 + mouse.y * 0.35 - camera.position.y) * 0.04;
    camera.lookAt(0, 0.15, -2.0);

    const isMob = window.innerWidth <= 680;
    const targetY = Math.sin(t * 0.68) * 0.34 + (heroActive ? 0.36 : 0.08);
    const targetScale = heroActive ? (isMob ? 0.64 : 1.0) : (isThinking ? (isMob ? 0.66 : 0.96) : (isMob ? 0.56 : 0.84));
    flakeRoot.position.y += (targetY - flakeRoot.position.y) * 0.07;
    flakeRoot.scale.setScalar(flakeRoot.scale.x + (targetScale - flakeRoot.scale.x) * 0.07);
    // Gentle angled 360° presentation so the Frostflake reads boldly instead of vanishing edge-on
    flakeRoot.rotation.y += dt * 0.44 * pace;
    flakeRoot.rotation.x = 0.22 + Math.sin(t * 0.45) * 0.36 + mouse.y * 0.14;
    flakeRoot.rotation.z += dt * 0.14 * pace;

    for (let i = 0; i < pieces.length; i++) {
      const p = pieces[i];
      const localK = smoothstep(Math.max(0, Math.min(1, baseBreak * 1.18 - p.lag * 0.85)));
      p.mesh.position.lerpVectors(p.homePos, p.explodePos, localK);
      p.mesh.position.y += Math.sin(t * 1.8 + p.bobPhase) * 0.12 * localK;
      homeQuat.setFromEuler(p.homeRot);
      tmpQuat.setFromAxisAngle(p.spinAxis, localK * p.spinSpeed * (1.2 + Math.sin(t * 0.9 + p.bobPhase) * 0.25));
      p.mesh.quaternion.copy(homeQuat).premultiply(tmpQuat);
    }

    iceMat.emissiveIntensity = 0.56 + baseBreak * 0.42 + (isThinking ? 0.48 : 0) + potential * 0.2;

    for (let i = 0; i < fallingCrystals.length; i++) {
      const fc = fallingCrystals[i], d = fc.userData;
      fc.position.y -= dt * d.fallSpeed * (isThinking ? 1.5 : 1.0);
      fc.position.x = d.baseX + Math.sin(t * 0.52 + d.phase) * 0.78;
      fc.rotation.x += dt * d.rx; fc.rotation.y += dt * d.ry; fc.rotation.z += dt * d.rz;
      if (fc.position.y < -12) { fc.position.y = 12; d.baseX = (Math.random() < 0.5 ? -1 : 1) * (3.1 + Math.random() * 9.0); }
    }

    earthSphere.rotation.y += dt * 0.026;
    earthClouds.rotation.y += dt * 0.036;
    saturnSphere.rotation.y += dt * 0.032;
    saturnGroup.getWorldPosition(satWorldCenter);
    ringUniforms.uPlanetCenter.value.copy(satWorldCenter);
    moonMesh.rotation.y += dt * 0.015;
    starField.rotation.y += dt * 0.003;

    composer.render();
  };
  animate();
}

// =========================================================
// EXPORT HELPERS (Word .doc, Slides .pptx, Print PDF)
// =========================================================
function exportWordDoc(promptText, replyText) {
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><title>Vassaga Report</title></head>
  <body style="font-family:Calibri,Arial,sans-serif;line-height:1.6;padding:24px;">
    <h1 style="color:#0284c7;">Vassaga — Sovereign Cryo Report</h1>
    <p style="color:#64748b;font-size:12px;">Generated ${watNow()}</p><hr/>
    <h3>Prompt</h3><p>${escapeHTML(promptText)}</p>
    <h3>Response</h3><div>${formatEditorialHTML(replyText)}</div></body></html>`;
  const blob = new Blob(["\ufeff", html], { type: "application/msword" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a"); a.href = url; a.download = `Vassaga_${Date.now()}.doc`; a.click();
  URL.revokeObjectURL(url);
}
async function exportSlidesPptx(promptText, replyText) {
  try {
    if (!window.PptxGenJS) {
      await new Promise((resolve, reject) => {
        const sc = document.createElement("script");
        sc.src = "https://cdn.jsdelivr.net/npm/pptxgenjs@3.12.0/dist/pptxgen.bundle.js";
        sc.onload = resolve; sc.onerror = reject; document.head.appendChild(sc);
      });
    }
    const pptx = new window.PptxGenJS();
    const s1 = pptx.addSlide(); s1.background = { color: "050A14" };
    s1.addText("VASSAGA", { x: 0.6, y: 1.5, w: 8.8, h: 0.9, fontSize: 40, bold: true, color: "7DD3FC" });
    s1.addText(promptText.slice(0, 120), { x: 0.6, y: 2.5, w: 8.8, h: 1.2, fontSize: 18, color: "FFFFFF" });
    const chunks = replyText.split(/\n{2,}/).filter(Boolean);
    for (let i = 0; i < Math.max(1, chunks.length); i += 2) {
      const s = pptx.addSlide(); s.background = { color: "070E1A" };
      s.addText(`Vassaga Insight ${Math.floor(i / 2) + 1}`, { x: 0.5, y: 0.35, w: 9, h: 0.5, fontSize: 20, bold: true, color: "7DD3FC" });
      s.addText(chunks.slice(i, i + 2).join("\n\n").slice(0, 900), { x: 0.5, y: 1.05, w: 9, h: 4.2, fontSize: 14, color: "F1F5F9", valign: "top" });
    }
    await pptx.writeFile({ fileName: `Vassaga_${Date.now()}.pptx` });
  } catch { exportWordDoc(promptText, replyText); }
}
function exportPDF(promptText, replyText) {
  const w = window.open("", "_blank", "width=860,height=680");
  if (!w) { window.print(); return; }
  w.document.write(`<!DOCTYPE html><html><head><meta charset="utf-8"><title>Vassaga PDF</title>
    <style>body{font-family:system-ui,sans-serif;max-width:740px;margin:40px auto;line-height:1.65;color:#0f172a}h1{color:#0284c7}.q{background:#f1f5f9;padding:12px 16px;border-radius:10px;border-left:4px solid #0284c7;margin:18px 0}</style></head>
    <body><h1>Vassaga</h1><div>${watNow()}</div><div class="q"><strong>Prompt:</strong><br/>${escapeHTML(promptText)}</div><div>${formatEditorialHTML(replyText)}</div></body></html>`);
  w.document.close(); w.focus(); setTimeout(() => w.print(), 250);
}

// =========================================================
// UI HELPERS, SETTINGS & VAULTS
// =========================================================
const potentialToDepth = (p) => (p <= 25 ? "Quick" : p <= 65 ? "Balanced" : p <= 85 ? "Deep" : "Celestial");
const depthToPotential = (d) => (d === "Quick" ? 22 : d === "Deep" ? 78 : d === "Celestial" ? 100 : 65);
const potentialTierLabel = (p) => p === 0 ? "Dormant — Raw instant impulse" : p <= 25 ? "Quick — Crisp reflex replies" : p <= 65 ? "Balanced — Measured Threads reasoning" : p <= 85 ? "Deep — Multi-step reflection" : "Celestial — Maximum reasoning & web synthesis";

function applyTheme(key) {
  const t = THEMES[key] || THEMES.blue; state.theme = THEMES[key] ? key : "blue";
  const r = document.documentElement.style;
  r.setProperty("--accent", t.accent); r.setProperty("--accent-bright", t.accentBright); r.setProperty("--accent-deep", t.accentDeep);
  r.setProperty("--accent-core", t.accentCore); r.setProperty("--accent-glow", t.glow); r.setProperty("--accent-soft", t.soft);
  r.setProperty("--border-accent", t.borderAccent);
  safeSet(KEY_THEME, state.theme); updateIcePageIcon(state.theme); cosmosAPI.setTheme(state.theme);
}
function applyPotential(pct, syncDepthBar = true) {
  const c = Math.max(0, Math.min(100, Math.round(Number(pct) || 0))); state.potential = c; safeSet(KEY_POT, String(c));
  const el = document.getElementById("flakeCenterPct"); if (el) el.textContent = `${c}%`;
  if (syncDepthBar) { state.depth = potentialToDepth(c); document.querySelectorAll(".depth-btn").forEach((b) => b.classList.toggle("active", b.dataset.depth === state.depth)); }
  cosmosAPI.setPotential(c);
}
function applyVoice(k) { const idx = VOICES.indexOf(k); state.styleIndex = idx >= 0 ? idx : 0; state.style = VOICES[state.styleIndex]; safeSet(KEY_STYLE, state.style); if (voiceLabel) voiceLabel.textContent = VOICE_LABELS[state.style]; }
function applyModel(m) { state.model = VALID_MODELS.includes(m) ? m : "Cryo-1"; safeSet(KEY_MODEL, state.model); if (activeModelLabel) activeModelLabel.textContent = state.model; document.querySelectorAll(".model-opt").forEach((o) => o.classList.toggle("active", o.dataset.model === state.model)); updateEngineStatus(); }
function updateEngineStatus() { const el = document.getElementById("engineStatusLabel"); if (el) el.textContent = state.backendUrl.trim() ? `${state.model} • Live` : `${state.model} Local`; }
function updatePinnacleCounts() {
  const s = (id, v) => { const e = document.getElementById(id); if (e) e.textContent = String(v); };
  s("countChats", state.threads.length); s("countMemories", state.memories.filter((m) => m.active !== false).length);
  s("countProjects", state.projects.length); s("countFiles", state.files.length); s("countSecrets", state.secrets.length);
}
function watNow() { return new Date(Date.now() + 3600 * 1000).toISOString().slice(0, 16).replace("T", " ") + " WAT"; }
function updateHeroGreeting() {
  const el = document.getElementById("heroGreet"); if (!el) return;
  const h = new Date(Date.now() + 3600 * 1000).getUTCHours();
  el.textContent = `${h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"}${state.userName.trim() ? `, ${state.userName.trim()}` : ""}.`;
}
function escapeHTML(str) { return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;"); }
function formatEditorialHTML(raw) {
  const esc = escapeHTML(raw), inl = (l) => l.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>").replace(/`([^`]+)`/g, "<code>$1</code>");
  return esc.split(/\n{2,}/).map((block) => {
    const lines = block.split("\n").map((l) => l.trim()).filter(Boolean); if (!lines.length) return "";
    if (lines.every((l) => /^([•\-*]|\d+\.)\s+/.test(l))) return `<ul>${lines.map((l) => `<li>${inl(l.replace(/^([•\-*]|\d+\.)\s+/, ""))}</li>`).join("")}</ul>`;
    return `<p>${lines.map(inl).join("<br />")}</p>`;
  }).join("");
}

const frostOverlay = document.getElementById("frostOverlay"), semiFrostHub = document.getElementById("semiFrostHub");
const vaultPanel = document.getElementById("vaultPanel"), vaultTitle = document.getElementById("vaultTitle"), vaultBody = document.getElementById("vaultBody");
const settingsSanctuary = document.getElementById("settingsSanctuary"), sanctuaryInspector = document.getElementById("sanctuaryInspector");
const chatScroll = document.getElementById("chatScroll"), hero = document.getElementById("hero"), messagesEl = document.getElementById("messages");
const thinkingRow = document.getElementById("thinkingRow"), thinkingLabel = document.getElementById("thinkingLabel");
const msgInput = document.getElementById("msgInput"), chatForm = document.getElementById("chatForm");
const sendBtn = document.getElementById("sendBtn"), sendIcon = document.getElementById("sendIcon"), stopIcon = document.getElementById("stopIcon");
const modelChipBtn = document.getElementById("modelChipBtn"), modelMenu = document.getElementById("modelMenu"), activeModelLabel = document.getElementById("activeModelLabel");
const webToggleBtn = document.getElementById("webToggleBtn"), voiceCycleBtn = document.getElementById("voiceCycleBtn"), voiceLabel = document.getElementById("voiceLabel");

function setBusyUI(active) {
  state.isStreaming = active;
  sendBtn?.classList.toggle("stopping", active);
  sendIcon?.classList.toggle("hidden", active);
  stopIcon?.classList.toggle("hidden", !active);
  cosmosAPI.setThinking(active);
}
function cancelActiveStream() {
  state.streamToken += 1;
  if (state.abortCtrl) { state.abortCtrl.abort(); state.abortCtrl = null; }
  if (state.streamTimer) { clearTimeout(state.streamTimer); state.streamTimer = null; }
  if (window.speechSynthesis) window.speechSynthesis.cancel();
  if (state.speakingBtn) { state.speakingBtn.classList.remove("active"); state.speakingBtn = null; }
  thinkingRow?.classList.add("hidden"); setBusyUI(false);
}
function setReplyMode(active) { document.body.classList.toggle("reply-mode", active); cosmosAPI.setHeroVisible(!active); }

function openSettingsSanctuary(tab = "thinking") {
  closeFrostHub(); state.activeSettingsTab = tab; settingsSanctuary?.classList.remove("hidden");
  const el = document.getElementById("flakeCenterPct"); if (el) el.textContent = `${state.potential}%`;
  document.querySelectorAll(".star-pointer").forEach((b) => b.classList.toggle("active", b.dataset.tab === tab));
  renderSettingsInspector(tab);
}
function closeSettingsSanctuary() { settingsSanctuary?.classList.add("hidden"); }
document.getElementById("topSettingsBtn")?.addEventListener("click", () => openSettingsSanctuary(state.activeSettingsTab));
document.getElementById("closeSanctuaryBtn")?.addEventListener("click", closeSettingsSanctuary);
document.querySelectorAll(".star-pointer").forEach((btn) => btn.addEventListener("click", () => {
  state.activeSettingsTab = btn.dataset.tab;
  document.querySelectorAll(".star-pointer").forEach((b) => b.classList.remove("active"));
  btn.classList.add("active"); renderSettingsInspector(state.activeSettingsTab);
}));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (settingsSanctuary && !settingsSanctuary.classList.contains("hidden")) closeSettingsSanctuary();
    else if (semiFrostHub && !semiFrostHub.classList.contains("hidden")) closeFrostHub();
  }
});

function renderSettingsInspector(tab) {
  if (!sanctuaryInspector) return;
  if (tab === "thinking") {
    sanctuaryInspector.innerHTML = `<div class="insp-kicker">Pointer I • Cognitive Depth</div><div class="insp-title">Thinking Potential</div><p class="insp-desc">Control reasoning depth and shatter rotation speed of the 3D Frostflake.</p><div class="slider-box"><div class="slider-head"><span>Potential Allocation</span><span class="slider-val" id="potReadout">${state.potential}%</span></div><input id="potSlider" class="cryo-range" type="range" min="0" max="100" value="${state.potential}" /><div class="slider-ticks"><span>0% Reflex</span><span>50% Balanced</span><span>100% Celestial</span></div><p class="mini-note" id="potDesc">${potentialTierLabel(state.potential)}</p></div>`;
    const sl = document.getElementById("potSlider");
    sl?.addEventListener("input", () => { const v = Number(sl.value); applyPotential(v, true); document.getElementById("potReadout").textContent = `${v}%`; document.getElementById("potDesc").textContent = potentialTierLabel(v); });
  } else if (tab === "theme") {
    const cards = Object.entries(THEMES).map(([k, t]) => `<button type="button" class="theme-card ${state.theme === k ? "active" : ""}" data-theme-key="${k}"><span class="swatch" style="background:${t.swatch}"></span><span>${t.name}</span></button>`).join("");
    sanctuaryInspector.innerHTML = `<div class="insp-kicker">Pointer II • Crystal Refraction</div><div class="insp-title">Ice &amp; Core Theme</div><p class="insp-desc">Shift every crystal shard, falling ice prism, planet atmosphere rim, and glow tint live.</p><div class="theme-grid">${cards}</div>`;
    sanctuaryInspector.querySelectorAll(".theme-card").forEach((c) => c.addEventListener("click", () => { applyTheme(c.dataset.themeKey); renderSettingsInspector("theme"); }));
  } else if (tab === "model") {
    sanctuaryInspector.innerHTML = `<div class="insp-kicker">Pointer III • Intelligence Core</div><div class="insp-title">Active Model</div><p class="insp-desc">Choose the active Cryo core.</p><div class="vault-form" style="gap:10px;"><button type="button" class="theme-card ${state.model === "Cryo-1" ? "active" : ""}" data-pick-model="Cryo-1"><span class="swatch" style="background:linear-gradient(135deg,#fff,var(--accent))"></span><span><strong>Cryo-1</strong><br/><span style="font-size:0.74rem;color:var(--muted);font-weight:400;">Fast Threads reasoning</span></span></button><button type="button" class="theme-card ${state.model === "Cryo-1 Deep" ? "active" : ""}" data-pick-model="Cryo-1 Deep"><span class="swatch" style="background:linear-gradient(135deg,#fff,var(--accent-deep))"></span><span><strong>Cryo-1 Deep</strong><br/><span style="font-size:0.74rem;color:var(--muted);font-weight:400;">Extended reflection &amp; web synthesis</span></span></button></div>`;
    sanctuaryInspector.querySelectorAll("[data-pick-model]").forEach((btn) => btn.addEventListener("click", () => { applyModel(btn.dataset.pickModel); renderSettingsInspector("model"); }));
  } else if (tab === "function") {
    sanctuaryInspector.innerHTML = `<div class="insp-kicker">Pointer IV • Live Runtime</div><div class="insp-title">Function &amp; Endpoint</div><p class="insp-desc">Connect your Render FastAPI ONNX backend URL or switch speaking voice.</p><div class="toggle-row"><span>Live Web Search</span><button type="button" id="sanctWebBtn" class="switch-btn ${state.webEnabled ? "on" : ""}">${state.webEnabled ? "ON" : "OFF"}</button></div><div class="toggle-row"><span>Voice / Tone</span><button type="button" id="sanctVoiceBtn" class="switch-btn on">${VOICE_LABELS[state.style]}</button></div><div class="vault-form"><input id="sanctUrlInput" class="field-input" placeholder="https://vassaga-api.onrender.com" value="${escapeHTML(state.backendUrl)}" /><div class="btn-row"><button type="button" id="sanctLocalBtn" class="btn-secondary">Local Mode</button><button type="button" id="sanctSaveUrlBtn" class="btn-primary">Save Endpoint</button></div><p class="mini-note" id="sanctFnNote"></p></div>`;
    document.getElementById("sanctWebBtn")?.addEventListener("click", () => { state.webEnabled = !state.webEnabled; webToggleBtn?.classList.toggle("active", state.webEnabled); renderSettingsInspector("function"); });
    document.getElementById("sanctVoiceBtn")?.addEventListener("click", () => { applyVoice(VOICES[(state.styleIndex + 1) % VOICES.length]); renderSettingsInspector("function"); });
    document.getElementById("sanctSaveUrlBtn")?.addEventListener("click", () => { state.backendUrl = document.getElementById("sanctUrlInput")?.value.trim() || ""; safeSet(KEY_URL, state.backendUrl); updateEngineStatus(); document.getElementById("sanctFnNote").textContent = state.backendUrl ? "Endpoint locked." : "Running in Local Mode."; });
    document.getElementById("sanctLocalBtn")?.addEventListener("click", () => { state.backendUrl = ""; safeSet(KEY_URL, ""); document.getElementById("sanctUrlInput").value = ""; updateEngineStatus(); document.getElementById("sanctFnNote").textContent = "Switched back to Local Mode."; });
  } else if (tab === "memory") {
    const activeCount = state.memories.filter((m) => m.active !== false).length;
    const preview = [...state.memories].reverse().slice(0, 4).map((m) => `<div class="vault-card ${m.active === false ? "archived" : ""}"><div class="vault-card-top">${escapeHTML(m.ts)}</div><div>${escapeHTML(m.text)}</div></div>`).join("") || `<p class="modal-sub">No memories yet.</p>`;
    sanctuaryInspector.innerHTML = `<div class="insp-kicker">Pointer V • Threads Recall</div><div class="insp-title">Memory &amp; Regret</div><p class="insp-desc">${activeCount} active memories • ${state.memories.length - activeCount} archived.</p><div class="vault-list" style="max-height:190px;">${preview}</div><div class="btn-row"><button type="button" id="sanctOpenMemVault" class="btn-secondary">Open Full Vault</button><button type="button" id="sanctClearMem" class="btn-danger">Clear All</button></div>`;
    document.getElementById("sanctOpenMemVault")?.addEventListener("click", () => { closeSettingsSanctuary(); openFrostHub("memories"); });
    document.getElementById("sanctClearMem")?.addEventListener("click", (e) => { if (e.target.dataset.armed !== "1") { e.target.dataset.armed = "1"; e.target.textContent = "Confirm Clear"; return; } state.memories = []; saveJSON(KEY_MEM, []); updatePinnacleCounts(); renderSettingsInspector("memory"); });
  } else if (tab === "identity") {
    sanctuaryInspector.innerHTML = `<div class="insp-kicker">Pointer VI • Personalization</div><div class="insp-title">Identity &amp; Presence</div><p class="insp-desc">Shape how Vassaga addresses you.</p><div class="vault-form"><input id="sanctNameInput" class="field-input" placeholder="Your name" value="${escapeHTML(state.userName)}" /><textarea id="sanctBioInput" class="field-area" placeholder="Optional note...">${escapeHTML(state.userBio)}</textarea><div class="btn-row"><button type="button" id="sanctSaveIdBtn" class="btn-primary">Save Identity</button></div><p class="mini-note" id="sanctIdNote"></p></div>`;
    document.getElementById("sanctSaveIdBtn")?.addEventListener("click", () => { state.userName = document.getElementById("sanctNameInput")?.value.trim() || ""; state.userBio = document.getElementById("sanctBioInput")?.value.trim() || ""; safeSet(KEY_NAME, state.userName); safeSet(KEY_BIO, state.userBio); updateHeroGreeting(); document.getElementById("sanctIdNote").textContent = "Identity updated."; });
  }
}

function openFrostHub(initialPin = null) { updatePinnacleCounts(); frostOverlay?.classList.remove("hidden"); semiFrostHub?.classList.remove("hidden"); if (initialPin) initialPin === "settings" ? openSettingsSanctuary("thinking") : openVaultForPin(initialPin); }
function closeFrostHub() { frostOverlay?.classList.add("hidden"); semiFrostHub?.classList.add("hidden"); vaultPanel?.classList.add("hidden"); state.activePin = null; document.querySelectorAll(".pinnacle-btn").forEach((b) => b.classList.remove("active")); }
document.getElementById("openHubBtn")?.addEventListener("click", () => openFrostHub());
document.getElementById("closeHubBtn")?.addEventListener("click", closeFrostHub);
document.getElementById("closeVaultBtn")?.addEventListener("click", () => { vaultPanel?.classList.add("hidden"); document.querySelectorAll(".pinnacle-btn").forEach((b) => b.classList.remove("active")); });
frostOverlay?.addEventListener("click", closeFrostHub);
document.querySelectorAll(".pinnacle-btn").forEach((btn) => btn.addEventListener("click", () => {
  const pin = btn.dataset.pin; if (pin === "new") { createNewThread(); closeFrostHub(); return; }
  if (pin === "settings") { openSettingsSanctuary("thinking"); return; }
  document.querySelectorAll(".pinnacle-btn").forEach((b) => b.classList.remove("active")); btn.classList.add("active"); openVaultForPin(pin);
}));
function makeVaultDelBtn(onDelete) { const b = document.createElement("button"); b.type = "button"; b.className = "copy-btn"; b.style.padding = "1px 7px"; b.textContent = "×"; b.addEventListener("click", (e) => { e.stopPropagation(); onDelete(); }); return b; }
function openVaultForPin(pin) {
  if (!vaultPanel || !vaultTitle || !vaultBody) return;
  state.activePin = pin; vaultPanel.classList.remove("hidden"); vaultBody.innerHTML = "";
  const list = document.createElement("div"); list.className = "vault-list";
  if (pin === "chats") {
    vaultTitle.textContent = "Past Chats"; if (!state.threads.length) list.innerHTML = `<p class="modal-sub">No conversations yet.</p>`;
    state.threads.forEach((th, idx) => { const c = document.createElement("div"); c.className = "vault-card"; const top = document.createElement("div"); top.className = "vault-card-top"; top.innerHTML = `<span>${escapeHTML(th.ts || "Thread")} • ${th.messages.length} msgs</span>`; top.appendChild(makeVaultDelBtn(() => { state.threads.splice(idx, 1); saveJSON(KEY_THREADS, state.threads); if (state.activeThreadId === th.id) createNewThread(); updatePinnacleCounts(); openVaultForPin("chats"); })); const t = document.createElement("div"); t.textContent = th.title; c.append(top, t); c.addEventListener("click", () => { openThread(th.id); closeFrostHub(); }); list.appendChild(c); });
    vaultBody.appendChild(list);
  } else if (pin === "memories") {
    vaultTitle.textContent = "Memories"; if (!state.memories.length) list.innerHTML = `<p class="modal-sub">Nothing yet.</p>`;
    [...state.memories].reverse().forEach((m) => { const c = document.createElement("div"); c.className = `vault-card ${m.active === false ? "archived" : ""}`; c.innerHTML = `<div class="vault-card-top">${escapeHTML(m.ts)}${m.active === false ? " • ARCHIVED" : ""}</div><div>${escapeHTML(m.text)}</div>`; list.appendChild(c); });
    const row = document.createElement("div"); row.className = "btn-row"; const clr = document.createElement("button"); clr.className = "btn-danger"; clr.textContent = "Clear Memories";
    clr.addEventListener("click", () => { if (clr.dataset.armed !== "1") { clr.dataset.armed = "1"; clr.textContent = "Confirm Clear"; return; } state.memories = []; saveJSON(KEY_MEM, []); updatePinnacleCounts(); openVaultForPin("memories"); });
    row.appendChild(clr); vaultBody.append(list, row);
  } else if (pin === "projects") {
    vaultTitle.textContent = "Projects";
    state.projects.forEach((p, idx) => { const c = document.createElement("div"); c.className = "vault-card"; const top = document.createElement("div"); top.className = "vault-card-top"; top.innerHTML = `<span>${escapeHTML(p.ts)}</span>`; top.appendChild(makeVaultDelBtn(() => { state.projects.splice(idx, 1); saveJSON(KEY_PROJECTS, state.projects); updatePinnacleCounts(); openVaultForPin("projects"); })); const nm = document.createElement("div"); nm.style.fontWeight = "600"; nm.textContent = p.name; const nt = document.createElement("div"); nt.style.color = "var(--muted)"; nt.textContent = p.note; c.append(top, nm, nt); c.addEventListener("click", () => { closeFrostHub(); if (msgInput) { msgInput.value = `About my project "${p.name}": `; msgInput.focus(); } }); list.appendChild(c); });
    const form = document.createElement("div"); form.className = "vault-form"; form.innerHTML = `<input id="projName" class="field-input" placeholder="Project name..." /><input id="projNote" class="field-input" placeholder="Goal or note..." /><div class="btn-row"><button id="addProjBtn" class="btn-primary">Save Project</button></div>`;
    vaultBody.append(list, form);
    document.getElementById("addProjBtn")?.addEventListener("click", () => { const n = document.getElementById("projName")?.value.trim(); if (!n) return; state.projects.unshift({ name: n, note: document.getElementById("projNote")?.value.trim() || "", ts: watNow() }); saveJSON(KEY_PROJECTS, state.projects); updatePinnacleCounts(); openVaultForPin("projects"); });
  } else if (pin === "files") {
    vaultTitle.textContent = "Files Vault";
    state.files.forEach((f, idx) => { const c = document.createElement("div"); c.className = "vault-card"; const top = document.createElement("div"); top.className = "vault-card-top"; top.innerHTML = `<span>${escapeHTML(f.ts)} • ${f.content.length} chars</span>`; top.appendChild(makeVaultDelBtn(() => { state.files.splice(idx, 1); saveJSON(KEY_FILES, state.files); updatePinnacleCounts(); openVaultForPin("files"); })); const fn = document.createElement("div"); fn.textContent = f.name; c.append(top, fn); c.addEventListener("click", () => { closeFrostHub(); handleSend(`Analyze my saved file "${f.name}": ${f.content.slice(0, 260)}`); }); list.appendChild(c); });
    const form = document.createElement("div"); form.className = "vault-form"; form.innerHTML = `<input id="filePickInput" type="file" accept=".txt,.md,.json,.csv" class="field-input" /><textarea id="filePasteArea" class="field-area" placeholder="Or paste text..."></textarea><div class="btn-row"><button id="saveFileBtn" class="btn-primary">Store File</button></div>`;
    vaultBody.append(list, form);
    document.getElementById("filePickInput")?.addEventListener("change", (e) => { const file = e.target.files?.[0]; if (!file) return; const r = new FileReader(); r.onload = () => { state.files.unshift({ name: file.name, content: String(r.result || ""), ts: watNow() }); saveJSON(KEY_FILES, state.files); updatePinnacleCounts(); openVaultForPin("files"); }; r.readAsText(file); });
    document.getElementById("saveFileBtn")?.addEventListener("click", () => { const t = document.getElementById("filePasteArea")?.value.trim(); if (!t) return; state.files.unshift({ name: `Note_${state.files.length + 1}.txt`, content: t, ts: watNow() }); saveJSON(KEY_FILES, state.files); updatePinnacleCounts(); openVaultForPin("files"); });
  } else if (pin === "secrets") {
    vaultTitle.textContent = "Secrets Vault";
    state.secrets.forEach((s, idx) => { const c = document.createElement("div"); c.className = "vault-card"; const top = document.createElement("div"); top.className = "vault-card-top"; top.innerHTML = `<span>${escapeHTML(s.ts)} • Tap to reveal</span>`; top.appendChild(makeVaultDelBtn(() => { state.secrets.splice(idx, 1); saveJSON(KEY_SECRETS, state.secrets); updatePinnacleCounts(); openVaultForPin("secrets"); })); const txt = document.createElement("div"); txt.textContent = "••••••••••••"; let shown = false; c.addEventListener("click", () => { shown = !shown; txt.textContent = shown ? s.text : "••••••••••••"; }); c.append(top, txt); list.appendChild(c); });
    const form = document.createElement("div"); form.className = "vault-form"; form.innerHTML = `<input id="secretInput" type="password" class="field-input" placeholder="Lock a private note..." /><div class="btn-row"><button id="addSecretBtn" class="btn-primary">Lock Secret</button></div>`;
    vaultBody.append(list, form);
    document.getElementById("addSecretBtn")?.addEventListener("click", () => { const v = document.getElementById("secretInput")?.value.trim(); if (!v) return; state.secrets.unshift({ text: v, ts: watNow() }); saveJSON(KEY_SECRETS, state.secrets); updatePinnacleCounts(); openVaultForPin("secrets"); });
  }
}

document.querySelectorAll(".depth-btn").forEach((btn) => btn.addEventListener("click", () => applyPotential(depthToPotential(btn.dataset.depth), true)));
webToggleBtn?.addEventListener("click", () => { state.webEnabled = !state.webEnabled; webToggleBtn.classList.toggle("active", state.webEnabled); });
voiceCycleBtn?.addEventListener("click", () => applyVoice(VOICES[(state.styleIndex + 1) % VOICES.length]));
modelChipBtn?.addEventListener("click", (e) => { e.stopPropagation(); modelMenu?.classList.toggle("hidden"); });
document.addEventListener("click", () => modelMenu?.classList.add("hidden"));
document.querySelectorAll(".model-opt").forEach((opt) => opt.addEventListener("click", () => { applyModel(opt.dataset.model); modelMenu?.classList.add("hidden"); }));

// =========================================================
// CHAT ENGINE (Compact Right Pill + Edit/Copy + Full Toolbar)
// =========================================================
const getActiveThread = () => state.threads.find((t) => t.id === state.activeThreadId) || null;
const scrollToBottom = () => { if (chatScroll) chatScroll.scrollTop = chatScroll.scrollHeight; };

function createNewThread() { cancelActiveStream(); state.activeThreadId = null; if (messagesEl) messagesEl.innerHTML = ""; hero?.classList.remove("hidden"); setReplyMode(false); }
function openThread(id) {
  const th = state.threads.find((t) => t.id === id); if (!th) return;
  cancelActiveStream(); state.activeThreadId = id; hero?.classList.add("hidden"); setReplyMode(true);
  if (!messagesEl) return; messagesEl.innerHTML = "";
  for (let i = 0; i < th.messages.length; i++) {
    const m = th.messages[i];
    if (m.role === "user") {
      const turnEl = renderPromptTurn(m.text);
      const next = th.messages[i + 1];
      if (next && next.role === "assistant") { attachOracleReply(turnEl, m.text, next.text, next.source, next.model || state.model, false); i++; }
    }
  }
  scrollToBottom();
}

function renderPromptTurn(userText) {
  const turn = document.createElement("article"); turn.className = "turn-block";
  turn.innerHTML = `
    <div class="prompt-wrap">
      <div class="prompt-inscription"><div class="prompt-query">${escapeHTML(userText)}</div></div>
      <div class="prompt-actions">
        <button type="button" class="mini-icon-btn copy-prompt-btn" title="Copy">${ICONS.copy}</button>
        <button type="button" class="mini-icon-btn edit-prompt-btn" title="Edit">${ICONS.edit}</button>
      </div>
    </div>`;
  turn.querySelector(".copy-prompt-btn")?.addEventListener("click", (e) => {
    const b = e.currentTarget; navigator.clipboard?.writeText(userText); b.innerHTML = ICONS.check; b.classList.add("active");
    setTimeout(() => { b.innerHTML = ICONS.copy; b.classList.remove("active"); }, 1400);
  });
  turn.querySelector(".edit-prompt-btn")?.addEventListener("click", () => {
    if (!msgInput) return; msgInput.value = userText; msgInput.style.height = "auto";
    msgInput.style.height = Math.min(msgInput.scrollHeight, 120) + "px"; msgInput.focus();
  });
  messagesEl?.appendChild(turn); return turn;
}

function attachOracleReply(turnEl, promptText, text, sourceTag = null, modelName = state.model, stream = true) {
  turnEl.querySelector(".oracle-response")?.remove();
  const resp = document.createElement("section"); resp.className = "oracle-response";
  resp.innerHTML = `
    <div class="oracle-meta">
      <svg class="oracle-sigil"><use href="#vassaga-flake" /></svg>
      <span class="oracle-name">Vassaga</span>
      <span class="oracle-model-tag">${escapeHTML(modelName)} • ${escapeHTML(VOICE_LABELS[state.style])}</span>
    </div>
    <div class="oracle-prose"></div>
    <div class="reply-tools hidden">
      <div class="export-row">
        <span class="export-label">EXPORT</span>
        <button type="button" class="export-pill exp-word">${ICONS.doc}<span>Word (.docx)</span></button>
        <button type="button" class="export-pill exp-slides">${ICONS.slide}<span>Slides (.pptx)</span></button>
        <button type="button" class="export-pill exp-pdf">${ICONS.pdf}<span>PDF</span></button>
      </div>
      <div class="reply-icon-bar">
        <button type="button" class="reply-icon-btn act-copy" title="Copy reply">${ICONS.copy}</button>
        <button type="button" class="reply-icon-btn act-speak" title="Read aloud">${ICONS.speak}</button>
        <button type="button" class="reply-icon-btn act-up" title="Good response">${ICONS.up}</button>
        <button type="button" class="reply-icon-btn down act-down" title="Poor response">${ICONS.down}</button>
        <button type="button" class="reply-icon-btn act-regen" title="Regenerate">${ICONS.regen}</button>
        ${sourceTag ? `<span class="source-chip">${escapeHTML(sourceTag)}</span>` : ""}
      </div>
    </div>`;
  turnEl.appendChild(resp);
  const proseEl = resp.querySelector(".oracle-prose"), toolsEl = resp.querySelector(".reply-tools");

  resp.querySelector(".exp-word")?.addEventListener("click", () => exportWordDoc(promptText, text));
  resp.querySelector(".exp-slides")?.addEventListener("click", () => exportSlidesPptx(promptText, text));
  resp.querySelector(".exp-pdf")?.addEventListener("click", () => exportPDF(promptText, text));
  resp.querySelector(".act-copy")?.addEventListener("click", (e) => {
    const b = e.currentTarget; navigator.clipboard?.writeText(text); b.innerHTML = ICONS.check; b.classList.add("active");
    setTimeout(() => { b.innerHTML = ICONS.copy; b.classList.remove("active"); }, 1400);
  });
  resp.querySelector(".act-speak")?.addEventListener("click", (e) => {
    if (!("speechSynthesis" in window)) return; const b = e.currentTarget;
    if (state.speakingBtn === b && window.speechSynthesis.speaking) { window.speechSynthesis.cancel(); b.classList.remove("active"); state.speakingBtn = null; return; }
    window.speechSynthesis.cancel(); if (state.speakingBtn) state.speakingBtn.classList.remove("active");
    const u = new SpeechSynthesisUtterance(text.replace(/[*`#]/g, "")); u.onend = () => { b.classList.remove("active"); state.speakingBtn = null; };
    state.speakingBtn = b; b.classList.add("active"); window.speechSynthesis.speak(u);
  });
  const upBtn = resp.querySelector(".act-up"), downBtn = resp.querySelector(".act-down");
  upBtn?.addEventListener("click", () => { upBtn.classList.toggle("active"); downBtn?.classList.remove("active"); });
  downBtn?.addEventListener("click", () => { downBtn.classList.toggle("active"); upBtn?.classList.remove("active"); });
  resp.querySelector(".act-regen")?.addEventListener("click", () => regenerateTurn(turnEl, promptText));

  if (!stream || text.length < 18) { proseEl.innerHTML = formatEditorialHTML(text); toolsEl?.classList.remove("hidden"); return Promise.resolve(); }
  const myToken = ++state.streamToken; setBusyUI(true);
  return new Promise((resolve) => {
    const words = text.split(/(\s+)/); let built = "", idx = 0;
    const step = () => {
      if (myToken !== state.streamToken) { resolve(); return; }
      built += words.slice(idx, idx + 3).join(""); idx += 3;
      const done = idx >= words.length;
      proseEl.innerHTML = formatEditorialHTML(built) + (done ? "" : `<span class="stream-cursor"></span>`);
      scrollToBottom();
      if (!done) state.streamTimer = setTimeout(step, 20);
      else { state.streamTimer = null; setBusyUI(false); toolsEl?.classList.remove("hidden"); resolve(); }
    };
    step();
  });
}

function saveAndRegretCheck(userText) {
  const low = userText.toLowerCase();
  if (/\b(actually|correction|instead|not\s+\d+|change\s+to|updated?)\b/i.test(low)) {
    const words = low.split(/\W+/).filter((w) => w.length >= 4 && !["actually", "instead", "change"].includes(w));
    state.memories.forEach((m) => { if (m.active !== false && words.some((w) => m.text.toLowerCase().includes(w))) m.active = false; });
  }
  state.memories.push({ id: Date.now(), ts: watNow(), text: userText, active: true });
  saveJSON(KEY_MEM, state.memories.slice(-150)); updatePinnacleCounts();
}

function localResponse(userMsg) {
  const low = userMsg.toLowerCase();
  if (/\b(remember|earlier|told you|what did i say)\b/.test(low)) {
    const recent = state.memories.filter((m) => m.active !== false).slice(-5, -1);
    return recent.length ? "Here is what I held inside your Threads memory:\n\n" + recent.map((m) => `• ${m.text} (${m.ts})`).join("\n") : (state.style === "PIDGIN" ? "Nothing dey memory yet — drop something make I lock am." : "No saved memories yet.");
  }
  if (/\b(hafa|afa|how far|hi|hello|hey)\b/.test(low)) {
    if (state.style === "PIDGIN") return "Body dey inside cloth, I dey kampe! Earth, Saturn and the shattering ice flake dey live behind this message — wetin we dey build?";
    if (state.style === "INFORMAL") return "Hey! All systems sharp and clear. What are we shaping or exploring right now?";
    return "Good day. Everything is standing ready — how may I assist you?";
  }
  return `Logged in **${state.model}** at **${state.potential}% potential**.\n\nPitch-black deep space, real Earth/Saturn/Moon, and the shattering 3D Frostflake stay live right behind your words. Link your FastAPI endpoint inside **Settings → Function** when ready.`;
}

async function fetchReplyFor(clean, thread) {
  const apiBase = state.backendUrl.trim().replace(/\/+$/, "");
  if (apiBase) {
    try {
      const controller = new AbortController(); state.abortCtrl = controller;
      const timer = setTimeout(() => controller.abort(), 65000);
      const resp = await fetch(`${apiBase}/chat`, {
        method: "POST", headers: { "Content-Type": "application/json" }, signal: controller.signal,
        body: JSON.stringify({
          message: clean, style: state.style, model: state.model, depth: state.depth, potential: state.potential,
          web: state.webEnabled, loc: "Nigeria", user_name: state.userName, user_bio: state.userBio,
          memories: state.memories.filter((m) => m.active !== false).slice(-15),
          history: thread ? thread.messages.slice(-8) : [],
        }),
      });
      clearTimeout(timer); state.abortCtrl = null;
      if (!resp.ok) throw new Error(`HTTP ${resp.status}`);
      const data = await resp.json();
      return { replyText: data.reply || "No response received.", sourceTag: data.searched ? `Web: ${data.searched}` : null };
    } catch (err) {
      if (err?.name === "AbortError") return null;
      return { replyText: localResponse(clean), sourceTag: null };
    }
  }
  await new Promise((r) => setTimeout(r, 1800));
  return { replyText: localResponse(clean), sourceTag: null };
}

async function regenerateTurn(turnEl, promptText) {
  cancelActiveStream(); turnEl.querySelector(".oracle-response")?.remove();
  const reqToken = state.streamToken; setBusyUI(true); cosmosAPI.triggerBurst();
  thinkingRow?.classList.remove("hidden");
  if (thinkingLabel) thinkingLabel.textContent = "Re-shaping crystalline shards...";
  scrollToBottom();
  const res = await fetchReplyFor(promptText, getActiveThread());
  if (!res || reqToken !== state.streamToken) return;
  thinkingRow?.classList.add("hidden");
  await attachOracleReply(turnEl, promptText, res.replyText, res.sourceTag, state.model, true);
  scrollToBottom();
}

async function handleSend(rawText) {
  const clean = rawText.trim(); if (!clean) return;
  cancelActiveStream(); hero?.classList.add("hidden"); setReplyMode(true);
  if (msgInput) { msgInput.value = ""; msgInput.style.height = "auto"; }
  const ts = watNow(); let thread = getActiveThread();
  if (!thread) { thread = { id: "th_" + Date.now(), title: clean.slice(0, 38) + (clean.length > 38 ? "..." : ""), ts, messages: [] }; state.threads.unshift(thread); state.activeThreadId = thread.id; }
  thread.messages.push({ role: "user", text: clean, ts }); saveJSON(KEY_THREADS, state.threads.slice(0, 40));
  const turnEl = renderPromptTurn(clean); saveAndRegretCheck(clean);
  const reqToken = state.streamToken; setBusyUI(true); cosmosAPI.triggerBurst();
  thinkingRow?.classList.remove("hidden");
  if (thinkingLabel) thinkingLabel.textContent = state.potential >= 86 || state.model === "Cryo-1 Deep" ? "Shattering deep lattice..." : "Shattering & shaping shards...";
  scrollToBottom();
  const res = await fetchReplyFor(clean, thread);
  if (!res || reqToken !== state.streamToken) return;
  thinkingRow?.classList.add("hidden");
  thread.messages.push({ role: "assistant", text: res.replyText, source: res.sourceTag, model: state.model });
  saveJSON(KEY_THREADS, state.threads.slice(0, 40)); updatePinnacleCounts();
  await attachOracleReply(turnEl, clean, res.replyText, res.sourceTag, state.model, true);
  scrollToBottom();
}

chatForm?.addEventListener("submit", (e) => { e.preventDefault(); if (state.isStreaming) { cancelActiveStream(); return; } handleSend(msgInput ? msgInput.value : ""); });
msgInput?.addEventListener("input", () => { msgInput.style.height = "auto"; msgInput.style.height = Math.min(msgInput.scrollHeight, 120) + "px"; });
msgInput?.addEventListener("keydown", (e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); if (!state.isStreaming) handleSend(msgInput.value); } });
document.querySelectorAll(".orbit-chip").forEach((c) => c.addEventListener("click", () => handleSend(c.dataset.msg || "")));
document.getElementById("homeBtn")?.addEventListener("click", createNewThread);
document.getElementById("plusBtn")?.addEventListener("click", createNewThread);

initPhotorealPitchBlackWorld();
applyTheme(state.theme);
applyPotential(state.potential, true);
applyVoice(state.style);
applyModel(state.model);
updateHeroGreeting();
updatePinnacleCounts();
updateEngineStatus();
