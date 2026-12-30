import * as THREE from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";

// =========================================================
// CONFIG, STORAGE & THEME TOKENS
// (Shared across CSS, Dynamic Ice Favicon & 3D WebGL Engine)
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
    name: "Cryo Blue",
    metaColor: "#020713",
    swatch: "linear-gradient(135deg, #e6f6ff, #38bdf8, #0284c7)",
    accent: "#7dd3fc",
    accentBright: "#e6f6ff",
    accentDeep: "#0284c7",
    accentCore: "#38bdf8",
    glow: "rgba(56, 189, 248, 0.38)",
    soft: "rgba(56, 189, 248, 0.13)",
    borderAccent: "rgba(125, 211, 252, 0.44)",
    iconDark: "#032645",
    iconMid: "#138cd4",
    iconLit: "#dcf4ff",
    webgl: { primary: 0x7dd3fc, deep: 0x0284c7, rim: 0xe6f6ff, core: 0x38bdf8, nebA: 0x0b3a66, nebB: 0x162447, atmo: 0x58b8ff },
  },
  crimson: {
    name: "Crimson Frost",
    metaColor: "#14040a",
    swatch: "linear-gradient(135deg, #ffe4e6, #fb7185, #be123c)",
    accent: "#fb7185",
    accentBright: "#ffe4e6",
    accentDeep: "#be123c",
    accentCore: "#f43f5e",
    glow: "rgba(244, 63, 94, 0.42)",
    soft: "rgba(244, 63, 94, 0.14)",
    borderAccent: "rgba(251, 113, 133, 0.46)",
    iconDark: "#3b0818",
    iconMid: "#d4204c",
    iconLit: "#ffe6ea",
    webgl: { primary: 0xfb7185, deep: 0xbe123c, rim: 0xffe4e6, core: 0xf43f5e, nebA: 0x5a1026, nebB: 0x2a1028, atmo: 0xff6b8a },
  },
  silver: {
    name: "Platinum Silver",
    metaColor: "#0a0e16",
    swatch: "linear-gradient(135deg, #ffffff, #cbd5e1, #475569)",
    accent: "#e2e8f0",
    accentBright: "#ffffff",
    accentDeep: "#64748b",
    accentCore: "#f8fafc",
    glow: "rgba(226, 232, 240, 0.35)",
    soft: "rgba(226, 232, 240, 0.12)",
    borderAccent: "rgba(226, 232, 240, 0.46)",
    iconDark: "#1c2633",
    iconMid: "#7d8fa3",
    iconLit: "#ffffff",
    webgl: { primary: 0xe2e8f0, deep: 0x475569, rim: 0xffffff, core: 0xf8fafc, nebA: 0x1f2d3d, nebB: 0x111827, atmo: 0xdbeafe },
  },
  violet: {
    name: "Astral Violet",
    metaColor: "#0e051d",
    swatch: "linear-gradient(135deg, #f3e8ff, #c084fc, #6d28d9)",
    accent: "#c084fc",
    accentBright: "#f3e8ff",
    accentDeep: "#6d28d9",
    accentCore: "#a855f7",
    glow: "rgba(168, 85, 247, 0.42)",
    soft: "rgba(168, 85, 247, 0.14)",
    borderAccent: "rgba(192, 132, 252, 0.46)",
    iconDark: "#240a4a",
    iconMid: "#7e3af2",
    iconLit: "#f5ecff",
    webgl: { primary: 0xc084fc, deep: 0x6d28d9, rim: 0xf3e8ff, core: 0xa855f7, nebA: 0x341561, nebB: 0x19123a, atmo: 0xc084fc },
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
};

// =========================================================
// PART A: HIGH-RES 180×180 FACETED ICE FROSTFLAKE PAGE ICON
// (Updates favicon, apple-touch-icon & browser theme-color live)
// =========================================================
function updateIcePageIcon(themeKey) {
  const t = THEMES[themeKey] || THEMES.blue;
  const metaTheme = document.querySelector('meta[name="theme-color"]');
  if (metaTheme) metaTheme.setAttribute("content", t.metaColor);

  const size = 180;
  const cx = size / 2;
  const cy = size / 2;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d");
  if (!ctx) return;

  // Deep obsidian-cryo glass disc so faceted ice pops on light & dark browser tabs
  const bg = ctx.createRadialGradient(cx * 0.8, cy * 0.65, 6, cx, cy, cx);
  bg.addColorStop(0, t.iconDark);
  bg.addColorStop(0.68, "#030b1a");
  bg.addColorStop(1, "#010308");
  ctx.beginPath();
  ctx.arc(cx, cy, cx - 2, 0, Math.PI * 2);
  ctx.fillStyle = bg;
  ctx.fill();

  ctx.lineWidth = 3.2;
  ctx.strokeStyle = t.accent;
  ctx.globalAlpha = 0.58;
  ctx.stroke();
  ctx.globalAlpha = 1;

  // Subsurface icy bloom halo behind crystal arms
  const halo = ctx.createRadialGradient(cx, cy, 4, cx, cy, 76);
  halo.addColorStop(0, t.accentCore);
  halo.addColorStop(0.45, t.soft);
  halo.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, size, size);

  const litGrad = ctx.createLinearGradient(0, -82, 16, 0);
  litGrad.addColorStop(0, "#ffffff");
  litGrad.addColorStop(0.55, t.iconLit);
  litGrad.addColorStop(1, t.accent);

  const shadeGrad = ctx.createLinearGradient(-4, -82, 20, 0);
  shadeGrad.addColorStop(0, t.accent);
  shadeGrad.addColorStop(0.55, t.iconMid);
  shadeGrad.addColorStop(1, t.iconDark);

  const poly = (pts, fill) => {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };

  ctx.save();
  ctx.translate(cx, cy);

  // Subtle outer hexagonal frost ring
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 - Math.PI / 2;
    const x = Math.cos(a) * 56;
    const y = Math.sin(a) * 56;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.strokeStyle = "rgba(230,246,255,0.28)";
  ctx.lineWidth = 2;
  ctx.stroke();

  // 6 beveled double-faceted glacial crystal arms
  for (let i = 0; i < 6; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 3);

    // Central spear blade (sunlit left facet / refracted right facet)
    poly([[0, 0], [-8.5, -42], [0, -81]], litGrad);
    poly([[0, 0], [8.5, -42], [0, -81]], shadeGrad);

    // Upper chevron blade
    poly([[0, -45], [-26, -64], [-22, -52], [0, -34]], litGrad);
    poly([[0, -45], [26, -64], [22, -52], [0, -34]], shadeGrad);

    // Lower chevron blade
    poly([[0, -24], [-34, -42], [-27, -28], [0, -11]], litGrad);
    poly([[0, -24], [34, -42], [27, -28], [0, -11]], shadeGrad);

    // Specular ridge gleam
    ctx.beginPath();
    ctx.moveTo(0, -4);
    ctx.lineTo(0, -79);
    ctx.strokeStyle = "rgba(255,255,255,0.92)";
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Tip crystal glint
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(0, -76, 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Faceted hexagonal center crown jewel
  const hexPts = [];
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 - Math.PI / 2;
    hexPts.push([Math.cos(a) * 18, Math.sin(a) * 18]);
  }
  poly(hexPts, shadeGrad);
  poly([hexPts[5], hexPts[0], hexPts[1], [0, 0]], litGrad);
  ctx.beginPath();
  hexPts.forEach((p, idx) => (idx === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
  ctx.closePath();
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 2;
  ctx.stroke();

  // Brilliant diamond heart
  poly([[0, -9.5], [7.5, 0], [0, 9.5], [-7.5, 0]], "#ffffff");
  ctx.restore();

  const dataUrl = c.toDataURL("image/png");
  const fav = document.getElementById("faviconLink");
  const apple = document.getElementById("appleIconLink");
  if (fav) { fav.type = "image/png"; fav.href = dataUrl; }
  if (apple) apple.href = dataUrl;
}

// =========================================================
// PART B: THREE.JS r170 PHOTOREALISTIC COSMOS & DISPERSIVE ICE
// =========================================================
let cosmosAPI = { setThinking() {}, setHeroVisible() {}, setPotential() {}, setTheme() {} };

function initPhotorealCosmos() {
  const canvas = document.getElementById("cosmosCanvas");
  if (!canvas) return;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance", alpha: false });
  } catch {
    return;
  }

  let heroActive = true;
  let isThinking = false;
  let contextLost = false;
  let potential = state.potential / 100;
  let curTheme = (THEMES[state.theme] || THEMES.blue).webgl;

  canvas.addEventListener("webglcontextlost", (e) => {
    e.preventDefault();
    contextLost = true;
  });
  canvas.addEventListener("webglcontextrestored", () => {
    contextLost = false;
  });

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x010308);

  const camera = new THREE.PerspectiveCamera(
    44,
    Math.max(0.1, window.innerWidth / Math.max(1, window.innerHeight)),
    0.1,
    200
  );
  camera.position.set(0, 0.15, 11.4);

  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  const bloomPass = new UnrealBloomPass(
    new THREE.Vector2(Math.max(1, window.innerWidth / 2), Math.max(1, window.innerHeight / 2)),
    0.34,
    0.52,
    0.92
  );
  composer.addPass(bloomPass);
  composer.addPass(new OutputPass());

  const sunDir = new THREE.Vector3(0.76, 0.34, 0.55).normalize();

  // High-contrast Studio + Cosmos Procedural HDR Environment Map (key to realistic glass/ice!)
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(0x02060f);
  const addEnvPanel = (pos, rot, scale, color, intensity) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(intensity), side: THREE.DoubleSide })
    );
    m.position.set(...pos);
    m.rotation.set(...rot);
    m.scale.set(...scale);
    envScene.add(m);
  };
  addEnvPanel([12, 10, 8], [0.4, -0.8, 0.3], [9, 1.8, 1], 0xffffff, 7.5);
  addEnvPanel([-11, -5, 7], [-0.3, 0.9, -0.2], [7, 2.2, 1], 0xbfeaff, 5.2);
  addEnvPanel([0, 14, -6], [1.4, 0, 0.4], [14, 1.2, 1], 0xe6f6ff, 6.0);
  addEnvPanel([-6, 7, -12], [0.2, 0.4, 0], [5, 5, 1], 0x38bdf8, 3.8);
  addEnvPanel([9, -9, -9], [-0.6, -0.6, 0], [8, 1.4, 1], 0xf0f9ff, 4.4);
  for (let i = 0; i < 24; i++) {
    const phi = Math.acos(2 * Math.random() - 1);
    const theta = Math.random() * Math.PI * 2;
    const bulb = new THREE.Mesh(
      new THREE.SphereGeometry(0.18 + Math.random() * 0.25, 8, 8),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffffff).multiplyScalar(6 + Math.random() * 6) })
    );
    bulb.position.set(18 * Math.sin(phi) * Math.cos(theta), 18 * Math.cos(phi), 18 * Math.sin(phi) * Math.sin(theta));
    envScene.add(bulb);
  }
  scene.environment = pmrem.fromScene(envScene, 0.015).texture;
  pmrem.dispose();

  const sunKey = new THREE.DirectionalLight(0xf8fbff, 3.4);
  sunKey.position.copy(sunDir).multiplyScalar(18);
  const coolFill = new THREE.DirectionalLight(0x8ec5ff, 0.55);
  coolFill.position.set(-10, -4, 6);
  const rimLight = new THREE.PointLight(curTheme.core, 9.0, 28, 1.5);
  rimLight.position.set(-4.5, 2.2, 4.8);
  const coreGlowLight = new THREE.PointLight(curTheme.rim, 6.5, 18, 1.6);
  coreGlowLight.position.set(0, 1.5, -1.8);
  scene.add(sunKey, coolFill, rimLight, coreGlowLight);

  // Seamless Procedural Voronoi Cracked-Ice Normal + Roughness Maps
  function generateCrackedIceMaps(size = 512) {
    const pts = [];
    let s = 4219;
    const rnd = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
    for (let i = 0; i < 42; i++) pts.push({ x: rnd(), y: rnd() });

    const heightData = new Float32Array(size * size);
    const roughCanvas = document.createElement("canvas");
    roughCanvas.width = roughCanvas.height = size;
    const rCtx = roughCanvas.getContext("2d");
    const rImg = rCtx.createImageData(size, size);

    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const u = x / size;
        const v = y / size;
        const ju = u + Math.sin(v * Math.PI * 10) * 0.011 + Math.cos((u + v) * Math.PI * 16) * 0.006;
        const jv = v + Math.cos(u * Math.PI * 12) * 0.011 + Math.sin((u - v) * Math.PI * 14) * 0.006;
        let d1 = 999;
        let d2 = 999;
        for (let i = 0; i < pts.length; i++) {
          let dx = Math.abs(ju - pts[i].x);
          let dy = Math.abs(jv - pts[i].y);
          if (dx > 0.5) dx = 1 - dx;
          if (dy > 0.5) dy = 1 - dy;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < d1) { d2 = d1; d1 = d; }
          else if (d < d2) { d2 = d; }
        }
        const crack = Math.max(0, 1 - (d2 - d1) / 0.016);
        const fineFrost = 0.5 + 0.5 * Math.sin(u * 90 + Math.sin(v * 70) * 2.2) * Math.cos(v * 82);
        const microAbs = Math.abs((Math.sin(x * 12.9898 + y * 78.233) * 43758.5453) % 1);
        heightData[y * size + x] = 0.78 - crack * 0.62 - fineFrost * 0.05 + d1 * 0.25;
        const rough = Math.min(255, Math.max(10, Math.round((0.045 + crack * 0.56 + fineFrost * 0.08 + microAbs * 0.04) * 255)));
        const idx = (y * size + x) * 4;
        rImg.data[idx] = rImg.data[idx + 1] = rImg.data[idx + 2] = rough;
        rImg.data[idx + 3] = 255;
      }
    }
    rCtx.putImageData(rImg, 0, 0);

    const normCanvas = document.createElement("canvas");
    normCanvas.width = normCanvas.height = size;
    const nCtx = normCanvas.getContext("2d");
    const nImg = nCtx.createImageData(size, size);
    const strength = 5.2;
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const xm = (x - 1 + size) % size;
        const xp = (x + 1) % size;
        const ym = (y - 1 + size) % size;
        const yp = (y + 1) % size;
        const dx = (heightData[y * size + xp] - heightData[y * size + xm]) * strength;
        const dy = (heightData[yp * size + x] - heightData[ym * size + x]) * strength;
        const inv = 1 / Math.sqrt(dx * dx + dy * dy + 1);
        const idx = (y * size + x) * 4;
        nImg.data[idx]     = Math.round((-dx * inv * 0.5 + 0.5) * 255);
        nImg.data[idx + 1] = Math.round((-dy * inv * 0.5 + 0.5) * 255);
        nImg.data[idx + 2] = Math.round((inv * 0.5 + 0.5) * 255);
        nImg.data[idx + 3] = 255;
      }
    }
    nCtx.putImageData(nImg, 0, 0);

    const roughTex = new THREE.CanvasTexture(roughCanvas);
    const normTex = new THREE.CanvasTexture(normCanvas);
    [roughTex, normTex].forEach((tx) => {
      tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
      tx.repeat.set(1.2, 1.2);
    });
    return { roughTex, normTex };
  }
  const { roughTex: iceRoughTex, normTex: iceNormTex } = generateCrackedIceMaps(512);

  // Domain-warped Milky Way Sky Dome (Dust Rifts + Interstellar Gas)
  const skyUniforms = {
    uTime: { value: 0 },
    uNebA: { value: new THREE.Color(curTheme.nebA) },
    uNebB: { value: new THREE.Color(curTheme.nebB) },
    uCoreCol: { value: new THREE.Color(curTheme.primary) },
  };
  scene.add(new THREE.Mesh(
    new THREE.SphereGeometry(110, 40, 28),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: skyUniforms,
      vertexShader: `varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `
        precision mediump float;
        varying vec3 vDir;
        uniform float uTime;
        uniform vec3 uNebA;
        uniform vec3 uNebB;
        uniform vec3 uCoreCol;
        float hash31(vec3 p){ p = fract(p * vec3(443.897,441.423,437.195)); p += dot(p,p.yzx+19.19); return fract((p.x+p.y)*p.z); }
        float vnoise(vec3 p){
          vec3 i = floor(p); vec3 f = fract(p); f = f*f*(3.0-2.0*f);
          return mix(
            mix(mix(hash31(i),hash31(i+vec3(1,0,0)),f.x), mix(hash31(i+vec3(0,1,0)),hash31(i+vec3(1,1,0)),f.x), f.y),
            mix(mix(hash31(i+vec3(0,0,1)),hash31(i+vec3(1,0,1)),f.x), mix(hash31(i+vec3(0,1,1)),hash31(i+vec3(1,1,1)),f.x), f.y),
            f.z
          );
        }
        float fbm(vec3 p){ float s=0.0, a=0.5; for(int i=0;i<5;i++){ s+=a*vnoise(p); p=p*2.04+vec3(1.7,9.2,4.1); a*=0.5; } return s; }
        void main(){
          vec3 d = normalize(vDir + vec3(1e-5));
          float galY = d.y*0.82 + d.x*0.51 - d.z*0.14;
          float band = exp(-galY*galY*14.5);
          float warp = fbm(d*2.6 + vec3(uTime*0.004,0.0,0.0));
          float gas = fbm(d*4.2 + warp*1.45);
          float rift = smoothstep(0.36, 0.72, fbm(d*6.4 - warp*1.1));
          vec3 col = vec3(0.002,0.004,0.009);
          vec3 coolNeb = uNebA * pow(max(gas,0.0),1.7) * (0.28 + band*1.15);
          vec3 warmDust = vec3(0.24,0.18,0.14) * pow(max(band*gas,0.0),2.3) * 0.52;
          vec3 farGlow = uNebB * pow(max(vnoise(d*1.9 + warp),0.0),2.0) * 0.36;
          col += (coolNeb + warmDust + farGlow) * (1.0 - rift*0.68);
          vec3 bDir = normalize(vec3(-0.32,0.24,-0.9));
          float coreBulge = exp(-dot(d-bDir,d-bDir)*4.6);
          col += mix(vec3(0.18,0.22,0.30), uCoreCol*0.45, 0.4) * coreBulge * band * 0.45;
          gl_FragColor = vec4(clamp(col,0.0,1.4), 1.0);
        }
      `,
    })
  ));

  // Spectral Starfield (O/B/A/F/G/K blackbody hues + diffraction sprite)
  const spC = document.createElement("canvas");
  spC.width = spC.height = 64;
  const spG = spC.getContext("2d");
  const rg = spG.createRadialGradient(32, 32, 0, 32, 32, 32);
  rg.addColorStop(0, "rgba(255,255,255,1)");
  rg.addColorStop(0.14, "rgba(240,248,255,0.92)");
  rg.addColorStop(0.32, "rgba(180,220,255,0.22)");
  rg.addColorStop(1, "rgba(0,0,0,0)");
  spG.fillStyle = rg;
  spG.fillRect(0, 0, 64, 64);
  spG.strokeStyle = "rgba(255,255,255,0.28)";
  spG.lineWidth = 1;
  spG.beginPath();
  spG.moveTo(32, 6); spG.lineTo(32, 58);
  spG.moveTo(6, 32); spG.lineTo(58, 32);
  spG.stroke();
  const starSprite = new THREE.CanvasTexture(spC);

  const spectralHex = [0x9bb8ff, 0xcad8ff, 0xf8f7ff, 0xfff4ea, 0xffe4be, 0xd4ebff];
  const starCount = 3400;
  const starPos = new Float32Array(starCount * 3);
  const starCol = new Float32Array(starCount * 3);
  const tmpCol = new THREE.Color();
  for (let i = 0; i < starCount; i++) {
    const inBand = Math.random() < 0.45;
    const theta = Math.random() * Math.PI * 2;
    const u = inBand ? (Math.random() - 0.5) * 0.48 : Math.random() * 2 - 1;
    const r = 34 + Math.random() * 58;
    const phi = Math.acos(Math.max(-1, Math.min(1, u)));
    let x = r * Math.sin(phi) * Math.cos(theta);
    let y = r * Math.cos(phi);
    let z = r * Math.sin(phi) * Math.sin(theta);
    if (inBand) {
      const ty = y * 0.82 - x * 0.51;
      x = y * 0.51 + x * 0.82;
      y = ty;
    }
    starPos[i * 3] = x;
    starPos[i * 3 + 1] = y;
    starPos[i * 3 + 2] = z;
    tmpCol.setHex(spectralHex[Math.floor(Math.random() * spectralHex.length)]);
    const br = Math.pow(Math.random(), 2.2) * 0.9 + 0.32;
    starCol[i * 3] = tmpCol.r * br;
    starCol[i * 3 + 1] = tmpCol.g * br;
    starCol[i * 3 + 2] = tmpCol.b * br;
  }
  const starGeo = new THREE.BufferGeometry();
  starGeo.setAttribute("position", new THREE.BufferAttribute(starPos, 3));
  starGeo.setAttribute("color", new THREE.BufferAttribute(starCol, 3));
  const starField = new THREE.Points(
    starGeo,
    new THREE.PointsMaterial({ size: 0.42, map: starSprite, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })
  );
  scene.add(starField);

  // Texture Loader Helpers
  const texLoader = new THREE.TextureLoader();
  texLoader.setCrossOrigin("anonymous");
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const loadTex = (url, isColor = true) =>
    new Promise((res) => {
      texLoader.load(
        url,
        (tx) => {
          tx.anisotropy = maxAniso;
          if (isColor) tx.colorSpace = THREE.SRGBColorSpace;
          tx.needsUpdate = true;
          res(tx);
        },
        undefined,
        () => res(null)
      );
    });
  const solidTex = (r, g, b) => {
    const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1);
    t.needsUpdate = true;
    return t;
  };

  // PLANET A: Real Earth (Ocean Specular Mask + Normal Relief + City Lights + Clouds + Rayleigh Shell)
  const earthGroup = new THREE.Group();
  earthGroup.position.set(-6.3, -2.05, -3.6);
  earthGroup.rotation.z = -0.32;

  const earthUniforms = {
    uDayMap: { value: solidTex(22, 64, 112) },
    uNightMap: { value: solidTex(0, 0, 0) },
    uNormalMap: { value: solidTex(128, 128, 255) },
    uSpecMap: { value: solidTex(180, 180, 180) },
    uHasMaps: { value: 0.0 },
    uHasSpec: { value: 0.0 },
    uSunDir: { value: sunDir.clone() },
    uAtmoColor: { value: new THREE.Color(curTheme.atmo) },
  };
  const earthSphere = new THREE.Mesh(
    new THREE.SphereGeometry(2.15, 72, 72),
    new THREE.ShaderMaterial({
      uniforms: earthUniforms,
      vertexShader: `
        varying vec2 vUv; varying vec3 vNormalW; varying vec3 vPosW;
        void main(){ vUv=uv; vec4 wp=modelMatrix*vec4(position,1.0); vPosW=wp.xyz; vNormalW=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*wp; }
      `,
      fragmentShader: `
        precision mediump float;
        varying vec2 vUv; varying vec3 vNormalW; varying vec3 vPosW;
        uniform sampler2D uDayMap; uniform sampler2D uNightMap; uniform sampler2D uNormalMap; uniform sampler2D uSpecMap;
        uniform float uHasMaps; uniform float uHasSpec; uniform vec3 uSunDir; uniform vec3 uAtmoColor;
        float hash2(vec2 p){ return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453); }
        float noise2(vec2 p){ vec2 i=floor(p); vec2 f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(hash2(i),hash2(i+vec2(1,0)),f.x), mix(hash2(i+vec2(0,1)),hash2(i+vec2(1,1)),f.x), f.y); }
        float fbm2(vec2 p){ float s=0.0, a=0.5; for(int i=0;i<5;i++){ s+=a*noise2(p); p*=2.05; a*=0.5; } return s; }
        void main(){
          vec3 N = normalize(vNormalW + vec3(1e-5));
          vec3 V = normalize(cameraPosition - vPosW + vec3(1e-5));
          vec3 L = normalize(uSunDir);
          float proc = fbm2(vUv*vec2(10.0,5.5)+vec2(1.4,0.5));
          vec3 procDay = mix(vec3(0.015,0.065,0.16), vec3(0.14,0.19,0.16), smoothstep(0.49,0.56,proc));
          procDay = mix(procDay, vec3(0.68,0.78,0.86), smoothstep(0.76,0.90,abs(vUv.y*2.0-1.0)));
          vec3 texDay = pow(max(texture2D(uDayMap,vUv).rgb,vec3(0.0)),vec3(2.2));
          vec3 texNight = pow(max(texture2D(uNightMap,vUv).rgb,vec3(0.0)),vec3(2.2));
          vec3 albedo = mix(procDay, texDay*0.92, uHasMaps);
          vec3 nm = texture2D(uNormalMap,vUv).rgb*2.0 - 1.0;
          float ndl = dot(N,L);
          float relief = clamp(ndl + (nm.x*0.22 + nm.y*0.18)*uHasMaps, -1.0, 1.0);
          vec3 H = normalize(L+V);
          float oceanFallback = 1.0 - smoothstep(0.09, 0.22, albedo.g - albedo.b*0.78 + albedo.r*0.3);
          float isOcean = mix(oceanFallback, texture2D(uSpecMap,vUv).r, uHasSpec);
          float spec = pow(max(dot(N,H),0.0), 52.0) * isOcean * max(ndl,0.0) * 1.25;
          float nightMask = smoothstep(0.10,-0.24,ndl) * uHasMaps;
          vec3 cityLights = texNight * vec3(1.15,0.84,0.52) * 1.35 * nightMask;
          float fresnel = pow(max(1.0 - max(dot(N,V),0.0),0.0), 3.6);
          float twilight = exp(-pow((ndl+0.02)/0.12,2.0)) * fresnel;
          vec3 scatter = uAtmoColor*fresnel*(0.14+0.78*smoothstep(-0.28,0.45,ndl)) + vec3(0.95,0.42,0.22)*twilight*0.25;
          vec3 col = albedo*(0.008 + max(relief,0.0)*1.32) + vec3(0.95,0.98,1.0)*spec*0.65 + cityLights + scatter*0.82;
          gl_FragColor = vec4(clamp(col,0.0,2.2), 1.0);
        }
      `,
    })
  );
  earthGroup.add(earthSphere);

  const cloudMat = new THREE.MeshStandardMaterial({ color: 0xf4f8ff, transparent: true, opacity: 0.0, depthWrite: false, roughness: 0.92, metalness: 0.0 });
  const earthClouds = new THREE.Mesh(new THREE.SphereGeometry(2.185, 64, 64), cloudMat);
  earthGroup.add(earthClouds);

  const earthAtmoUniforms = { uSunDir: { value: sunDir.clone() }, uAtmoColor: { value: new THREE.Color(curTheme.atmo) } };
  earthGroup.add(new THREE.Mesh(
    new THREE.SphereGeometry(2.42, 56, 56),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: earthAtmoUniforms,
      vertexShader: `varying vec3 vNormalW; varying vec3 vPosW; void main(){ vec4 wp=modelMatrix*vec4(position,1.0); vPosW=wp.xyz; vNormalW=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*wp; }`,
      fragmentShader: `
        precision mediump float; varying vec3 vNormalW; varying vec3 vPosW; uniform vec3 uSunDir; uniform vec3 uAtmoColor;
        void main(){
          vec3 N=normalize(vNormalW+vec3(1e-5)); vec3 V=normalize(cameraPosition-vPosW+vec3(1e-5));
          float rim=pow(max(0.66-dot(-N,V),0.0),3.4); float sunSide=smoothstep(-0.32,0.55,dot(N,normalize(uSunDir)));
          gl_FragColor=vec4(clamp(uAtmoColor*rim*sunSide*1.15,0.0,1.8), clamp(rim*sunSide,0.0,0.95));
        }
      `,
    })
  ));
  scene.add(earthGroup);

  // PLANET B: Real Saturn + Radial Ring Shader with Auto Alpha Polarity & Ray-Sphere Shadow
  const saturnGroup = new THREE.Group();
  saturnGroup.position.set(5.4, 2.0, -5.8);
  saturnGroup.rotation.set(0.32, -0.2, -0.34);

  const satRadius = 1.48;
  const satInner = satRadius * 1.28;
  const satOuter = satRadius * 2.52;
  const satUniforms = {
    uMap: { value: solidTex(196, 178, 148) },
    uHasMap: { value: 0.0 },
    uSunDir: { value: sunDir.clone() },
    uTint: { value: new THREE.Color(0xffffff) },
  };
  const saturnSphere = new THREE.Mesh(
    new THREE.SphereGeometry(satRadius, 64, 64),
    new THREE.ShaderMaterial({
      uniforms: satUniforms,
      vertexShader: `varying vec2 vUv; varying vec3 vNormalW; varying vec3 vPosW; void main(){ vUv=uv; vec4 wp=modelMatrix*vec4(position,1.0); vPosW=wp.xyz; vNormalW=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*wp; }`,
      fragmentShader: `
        precision mediump float; varying vec2 vUv; varying vec3 vNormalW; varying vec3 vPosW;
        uniform sampler2D uMap; uniform float uHasMap; uniform vec3 uSunDir; uniform vec3 uTint;
        void main(){
          vec3 N=normalize(vNormalW+vec3(1e-5)); vec3 V=normalize(cameraPosition-vPosW+vec3(1e-5)); vec3 L=normalize(uSunDir);
          float band=sin(vUv.y*42.0)*0.08+sin(vUv.y*19.0)*0.1+sin(vUv.y*85.0)*0.03;
          vec3 proc=mix(vec3(0.42,0.36,0.28),vec3(0.66,0.59,0.48),clamp(0.5+band*2.2,0.0,1.0));
          vec3 satTex=pow(max(texture2D(uMap,vUv).rgb,vec3(0.0)),vec3(2.2));
          vec3 albedo=mix(proc,satTex,uHasMap)*mix(vec3(1.0),uTint,0.16);
          float ndl=max(dot(N,L),0.0); float limb=pow(max(1.0-max(dot(N,V),0.0),0.0),3.8);
          vec3 col=albedo*(0.012+pow(ndl,0.88)*1.18)+vec3(0.84,0.78,0.66)*limb*ndl*0.22;
          gl_FragColor=vec4(clamp(col,0.0,1.8),1.0);
        }
      `,
    })
  );
  saturnGroup.add(saturnSphere);

  const ringGeo = new THREE.RingGeometry(satInner, satOuter, 128, 2);
  const rPos = ringGeo.attributes.position;
  const rUv = ringGeo.attributes.uv;
  for (let i = 0; i < rPos.count; i++) {
    const rad = Math.sqrt(rPos.getX(i) ** 2 + rPos.getY(i) ** 2);
    rUv.setXY(i, Math.max(0, Math.min(1, (rad - satInner) / (satOuter - satInner))), 0.5);
  }
  ringGeo.rotateX(-Math.PI / 2);

  const ringUniforms = {
    uColorMap: { value: solidTex(210, 198, 178) },
    uAlphaMap: { value: solidTex(255, 255, 255) },
    uHasMap: { value: 0.0 },
    uInvertAlpha: { value: 0.0 },
    uSunDir: { value: sunDir.clone() },
    uPlanetCenter: { value: new THREE.Vector3() },
    uPlanetRadius: { value: satRadius * 0.99 },
  };
  saturnGroup.add(new THREE.Mesh(
    ringGeo,
    new THREE.ShaderMaterial({
      side: THREE.DoubleSide,
      transparent: true,
      depthWrite: false,
      uniforms: ringUniforms,
      vertexShader: `varying vec2 vUv; varying vec3 vPosW; void main(){ vUv=uv; vec4 wp=modelMatrix*vec4(position,1.0); vPosW=wp.xyz; gl_Position=projectionMatrix*viewMatrix*wp; }`,
      fragmentShader: `
        precision mediump float; varying vec2 vUv; varying vec3 vPosW;
        uniform sampler2D uColorMap; uniform sampler2D uAlphaMap; uniform float uHasMap; uniform float uInvertAlpha;
        uniform vec3 uSunDir; uniform vec3 uPlanetCenter; uniform float uPlanetRadius;
        void main(){
          float u=vUv.x;
          float cassini=1.0-smoothstep(0.56,0.59,u)*(1.0-smoothstep(0.64,0.67,u));
          float encke=1.0-smoothstep(0.86,0.875,u)*(1.0-smoothstep(0.89,0.905,u));
          float fineRings=0.65+0.35*sin(u*140.0)*cos(u*47.0);
          float procAlpha=smoothstep(0.0,0.08,u)*(1.0-smoothstep(0.94,1.0,u))*cassini*encke*fineRings*0.78;
          vec3 procCol=mix(vec3(0.56,0.52,0.46),vec3(0.86,0.82,0.74),fineRings);
          vec3 texCol=pow(max(texture2D(uColorMap,vec2(u,0.5)).rgb,vec3(0.0)),vec3(2.2));
          float rawA=texture2D(uAlphaMap,vec2(u,0.5)).r;
          float texAlpha=mix(rawA, 1.0-rawA, uInvertAlpha)*0.92;
          vec3 col=mix(procCol,texCol,uHasMap); float alpha=mix(procAlpha,texAlpha,uHasMap);
          vec3 oc=vPosW-uPlanetCenter; vec3 L=normalize(uSunDir); float tProj=dot(oc,L); float shadow=1.0;
          if(tProj<0.0){ shadow=smoothstep(uPlanetRadius*0.96,uPlanetRadius*1.04,length(oc-L*tProj)); }
          col*=(0.04+0.98*shadow);
          if(alpha<0.02) discard;
          gl_FragColor=vec4(clamp(col,0.0,1.5),alpha);
        }
      `,
    })
  ));

  const rpGeo = new THREE.BufferGeometry();
  const rpArr = new Float32Array(1100 * 3);
  for (let i = 0; i < 1100; i++) {
    const a = Math.random() * Math.PI * 2;
    const rad = satInner + Math.random() * (satOuter - satInner);
    if (rad > satInner + (satOuter - satInner) * 0.57 && rad < satInner + (satOuter - satInner) * 0.65) continue;
    rpArr[i * 3] = Math.cos(a) * rad;
    rpArr[i * 3 + 1] = (Math.random() - 0.5) * 0.025;
    rpArr[i * 3 + 2] = Math.sin(a) * rad;
  }
  rpGeo.setAttribute("position", new THREE.BufferAttribute(rpArr, 3));
  saturnGroup.add(new THREE.Points(rpGeo, new THREE.PointsMaterial({ color: 0xeee8dc, size: 0.032, transparent: true, opacity: 0.72 })));
  scene.add(saturnGroup);

  // PLANET C: Real Apollo Cratered Moon (Matte dusty Lommel-Seeliger terminator)
  const moonUniforms = { uMap: { value: solidTex(130, 134, 140) }, uHasMap: { value: 0.0 }, uSunDir: { value: sunDir.clone() } };
  const moonMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.46, 48, 48),
    new THREE.ShaderMaterial({
      uniforms: moonUniforms,
      vertexShader: `varying vec2 vUv; varying vec3 vNormalW; varying vec3 vPosW; void main(){ vUv=uv; vec4 wp=modelMatrix*vec4(position,1.0); vPosW=wp.xyz; vNormalW=normalize(mat3(modelMatrix)*normal); gl_Position=projectionMatrix*viewMatrix*wp; }`,
      fragmentShader: `
        precision mediump float; varying vec2 vUv; varying vec3 vNormalW; varying vec3 vPosW;
        uniform sampler2D uMap; uniform float uHasMap; uniform vec3 uSunDir;
        void main(){
          vec3 N=normalize(vNormalW+vec3(1e-5)); vec3 V=normalize(cameraPosition-vPosW+vec3(1e-5)); vec3 L=normalize(uSunDir);
          vec3 tex=pow(max(texture2D(uMap,vUv).rgb,vec3(0.0)),vec3(2.2));
          vec3 albedo=mix(vec3(0.42+0.25*sin(vUv.x*48.0)*cos(vUv.y*32.0)),tex,uHasMap);
          float mu0=max(dot(N,L),0.0); float mu=max(dot(N,V),0.0);
          gl_FragColor=vec4(clamp(albedo*(0.004+(mu0/max(mu0+mu,0.14))*1.45),0.0,1.4),1.0);
        }
      `,
    })
  );
  moonMesh.position.set(-2.95, 2.75, -7.2);
  scene.add(moonMesh);

  // Asynchronous High-Res NASA / Three.js / threex Satellite Texture Upgrade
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
    if (earthDay) {
      earthUniforms.uDayMap.value = earthDay;
      if (earthNorm) earthUniforms.uNormalMap.value = earthNorm;
      if (earthNight) earthUniforms.uNightMap.value = earthNight;
      earthUniforms.uHasMaps.value = 1.0;
    }
    if (earthSpec) { earthUniforms.uSpecMap.value = earthSpec; earthUniforms.uHasSpec.value = 1.0; }
    if (earthCloudsTex) { cloudMat.map = earthCloudsTex; cloudMat.opacity = 0.56; cloudMat.needsUpdate = true; }
    if (satMap) { satUniforms.uMap.value = satMap; satUniforms.uHasMap.value = 1.0; }
    if (satRingCol && satRingAlpha) {
      try {
        const probe = document.createElement("canvas");
        probe.width = 64; probe.height = 4;
        const pCtx = probe.getContext("2d");
        pCtx.drawImage(satRingAlpha.image, 0, 0, 64, 4);
        const outerEdge = pCtx.getImageData(63, 2, 1, 1).data[0];
        const midBand = pCtx.getImageData(24, 2, 1, 1).data[0];
        ringUniforms.uInvertAlpha.value = outerEdge > midBand ? 1.0 : 0.0;
      } catch {
        ringUniforms.uInvertAlpha.value = 0.0;
      }
      ringUniforms.uColorMap.value = satRingCol;
      ringUniforms.uAlphaMap.value = satRingAlpha;
      ringUniforms.uHasMap.value = 1.0;
    }
    if (moonMap) { moonUniforms.uMap.value = moonMap; moonUniforms.uHasMap.value = 1.0; }
  })();

  // Hero 3D Carved Dispersive Glacial Ice Frostflake
  const iceMat = new THREE.MeshPhysicalMaterial({
    color: 0xeaf7ff,
    metalness: 0.04,
    roughness: 0.22,
    roughnessMap: iceRoughTex,
    normalMap: iceNormTex,
    normalScale: new THREE.Vector2(0.55, 0.55),
    transmission: 0.94,
    ior: 1.31,
    thickness: 1.65,
    attenuationColor: new THREE.Color(curTheme.deep),
    attenuationDistance: 1.9,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    iridescence: 0.42,
    iridescenceIOR: 1.33,
    envMapIntensity: 2.8,
    dispersion: 1.6,
    side: THREE.FrontSide,
  });
  const platinumMat = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, metalness: 0.96, roughness: 0.14, envMapIntensity: 2.2 });

  const innerCoreUniforms = { uTime: { value: 0 }, uColor: { value: new THREE.Color(curTheme.core) }, uIntensity: { value: 0.65 } };
  const innerCoreMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: innerCoreUniforms,
    vertexShader: `varying vec3 vNormal; varying vec3 vView; varying vec3 vLocal; void main(){ vLocal=position; vec4 mv=modelViewMatrix*vec4(position,1.0); vNormal=normalize(normalMatrix*normal); vView=normalize(-mv.xyz); gl_Position=projectionMatrix*mv; }`,
    fragmentShader: `
      precision mediump float; varying vec3 vNormal; varying vec3 vView; varying vec3 vLocal;
      uniform float uTime; uniform vec3 uColor; uniform float uIntensity;
      void main(){
        float fres=pow(max(1.0-abs(dot(normalize(vNormal+vec3(1e-5)),normalize(vView+vec3(1e-5)))),0.0),2.4);
        float vein=0.55+0.45*sin(vLocal.y*18.0-uTime*1.4)*cos(vLocal.x*16.0);
        gl_FragColor=vec4(clamp(mix(uColor,vec3(0.95,0.98,1.0),vein*0.45)*(0.28+fres*1.25)*uIntensity,0.0,2.0), clamp(0.28+fres*0.65,0.0,0.9));
      }
    `,
  });

  const makeCrystalBlade = (pts, depth = 0.09, bevel = 0.045) => {
    const sh = new THREE.Shape();
    sh.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) sh.lineTo(pts[i][0], pts[i][1]);
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth, bevelEnabled: true, bevelSegments: 2, steps: 1, bevelSize: bevel, bevelThickness: bevel * 1.25 });
    g.center();
    return g;
  };

  const flakeGroup = new THREE.Group();
  const hexPts = [];
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3;
    hexPts.push([Math.cos(a) * 0.44, Math.sin(a) * 0.44]);
  }
  flakeGroup.add(new THREE.Mesh(makeCrystalBlade(hexPts, 0.14, 0.07), iceMat));
  const heart = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), innerCoreMat);
  heart.scale.set(1, 1, 0.72);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.46, 0.016, 12, 6), platinumMat);
  collar.rotation.z = Math.PI / 6;
  flakeGroup.add(heart, collar);

  const mainBladeGeo = makeCrystalBlade([[0, 0], [0.095, 0.35], [0.065, 1.32], [0, 1.72], [-0.065, 1.32], [-0.095, 0.35]], 0.07, 0.042);
  mainBladeGeo.translate(0, 1.02, 0);
  const upperChev = makeCrystalBlade([[0, 0], [0.075, 0.2], [0.01, 0.62], [-0.055, 0.48], [-0.035, 0.14]], 0.045, 0.028);
  upperChev.translate(0, 0.28, 0);
  const lowerChev = makeCrystalBlade([[0, 0], [0.09, 0.24], [0.01, 0.74], [-0.065, 0.56], [-0.04, 0.16]], 0.05, 0.03);
  lowerChev.translate(0, 0.34, 0);
  const spineCore = new THREE.CylinderGeometry(0.012, 0.022, 1.48, 6);
  spineCore.translate(0, 0.96, 0);

  for (let i = 0; i < 6; i++) {
    const arm = new THREE.Group();
    arm.rotation.z = (i * Math.PI) / 3;
    const tip = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), platinumMat);
    tip.scale.set(0.65, 1.4, 0.5);
    tip.position.set(0, 1.24, 0.07);
    arm.add(new THREE.Mesh(mainBladeGeo, iceMat), new THREE.Mesh(spineCore, innerCoreMat), tip);
    [-1, 1].forEach((s) => {
      const up = new THREE.Mesh(upperChev, iceMat);
      up.position.set(s * 0.04, 1.02, 0);
      up.rotation.z = -s * 0.96;
      const lo = new THREE.Mesh(lowerChev, iceMat);
      lo.position.set(s * 0.05, 0.6, 0);
      lo.rotation.z = -s * 1.02;
      const edge = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.44, 0.012), platinumMat);
      edge.position.set(s * 0.24, 0.76, 0.06);
      edge.rotation.z = -s * 1.02;
      arm.add(up, lo, edge);
    });
    flakeGroup.add(arm);
  }

  const shards = [];
  const shardGeo = new THREE.OctahedronGeometry(0.075, 0);
  for (let i = 0; i < 16; i++) {
    const sm = new THREE.Mesh(shardGeo, i % 3 === 0 ? platinumMat : iceMat);
    sm.scale.set(0.55, 1.5 + Math.random() * 0.8, 0.45);
    sm.userData = { ang: (i / 16) * Math.PI * 2, rad: 2.05 + (i % 4) * 0.24, speed: 0.18 + Math.random() * 0.22, yAmp: 0.14 + Math.random() * 0.25, phase: Math.random() * Math.PI * 2 };
    flakeGroup.add(sm);
    shards.push(sm);
  }
  const astrolabeRing = new THREE.Mesh(new THREE.TorusGeometry(2.26, 0.011, 10, 128), platinumMat);
  astrolabeRing.rotation.set(1.24, 0.22, 0);
  flakeGroup.add(astrolabeRing);
  flakeGroup.position.set(0, 1.25, 1.35);
  flakeGroup.scale.setScalar(0.84);
  scene.add(flakeGroup);

  const dustPos = new Float32Array(260 * 3);
  for (let i = 0; i < 260; i++) {
    const rad = 0.8 + Math.random() * 4.2;
    const theta = Math.random() * Math.PI * 2;
    dustPos[i * 3] = Math.cos(theta) * rad;
    dustPos[i * 3 + 1] = (Math.random() - 0.5) * 3.8 + 1.1;
    dustPos[i * 3 + 2] = (Math.random() - 0.5) * 3.2 + 0.5;
  }
  const dustGeo = new THREE.BufferGeometry();
  dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
  const dustMat = new THREE.PointsMaterial({ size: 0.12, map: starSprite, color: curTheme.rim, transparent: true, opacity: 0.68, depthWrite: false, blending: THREE.AdditiveBlending });
  const iceDust = new THREE.Points(dustGeo, dustMat);
  scene.add(iceDust);

  const mouse = { x: 0, y: 0 };
  window.addEventListener("pointermove", (e) => {
    mouse.x = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
    mouse.y = -(e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
  });
  window.addEventListener("resize", () => {
    const w = Math.max(1, window.innerWidth);
    const h = Math.max(1, window.innerHeight);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    composer.setSize(w, h);
    bloomPass.setSize(Math.max(1, w / 2), Math.max(1, h / 2));
  });

  let paused = false;
  document.addEventListener("visibilitychange", () => { paused = document.hidden; });

  cosmosAPI = {
    setThinking(v) { isThinking = !!v; },
    setHeroVisible(v) { heroActive = !!v; },
    setPotential(pct) { potential = Math.max(0, Math.min(1, Number(pct) / 100)); },
    setTheme(key) {
      curTheme = (THEMES[key] || THEMES.blue).webgl;
      rimLight.color.setHex(curTheme.core);
      coreGlowLight.color.setHex(curTheme.rim);
      iceMat.attenuationColor.setHex(curTheme.deep);
      iceMat.color.setHex(curTheme.rim);
      innerCoreUniforms.uColor.value.setHex(curTheme.core);
      skyUniforms.uNebA.value.setHex(curTheme.nebA);
      skyUniforms.uNebB.value.setHex(curTheme.nebB);
      skyUniforms.uCoreCol.value.setHex(curTheme.primary);
      earthUniforms.uAtmoColor.value.setHex(curTheme.atmo);
      earthAtmoUniforms.uAtmoColor.value.setHex(curTheme.atmo);
      satUniforms.uTint.value.setHex(curTheme.rim);
      dustMat.color.setHex(curTheme.rim);
    },
  };

  const clock = new THREE.Clock();
  const satWorldCenter = new THREE.Vector3();
  const animate = () => {
    requestAnimationFrame(animate);
    if (paused || contextLost) return;
    const dt = Math.min(clock.getDelta(), 0.05);
    const t = clock.elapsedTime;
    const speed = (isThinking ? 2.5 : 1.0) * (0.55 + potential * 0.9);
    const lf = (rate) => 1 - Math.pow(1 - rate, dt * 60);

    skyUniforms.uTime.value = t;
    innerCoreUniforms.uTime.value = t;
    innerCoreUniforms.uIntensity.value = 0.42 + potential * 0.9 + (isThinking ? 0.55 : 0);

    camera.position.x += (mouse.x * 0.68 - camera.position.x) * lf(0.04);
    camera.position.y += (0.15 + mouse.y * 0.42 - camera.position.y) * lf(0.04);
    camera.lookAt(0, 0.25, -2.5);

    const isMob = window.innerWidth <= 680;
    const tY = heroActive ? (isMob ? 1.85 : 1.25) : 0.35;
    const tZ = heroActive ? 1.35 : -3.8;
    const tS = heroActive ? (isMob ? 0.62 : 0.84) : 0.58;
    flakeGroup.position.y += (tY - flakeGroup.position.y) * lf(0.06);
    flakeGroup.position.z += (tZ - flakeGroup.position.z) * lf(0.06);
    flakeGroup.scale.setScalar(flakeGroup.scale.x + (tS - flakeGroup.scale.x) * lf(0.06));
    flakeGroup.rotation.y += dt * 0.32 * speed + mouse.x * 0.0025;
    flakeGroup.rotation.x = Math.sin(t * 0.62) * 0.14 + mouse.y * 0.15;
    flakeGroup.rotation.z = Math.cos(t * 0.38) * 0.04;
    astrolabeRing.rotation.z += dt * 0.36 * speed;

    shards.forEach((s) => {
      const d = s.userData;
      const a = d.ang + t * d.speed * speed;
      s.position.set(Math.cos(a) * d.rad, Math.sin(t * 0.9 + d.phase) * d.yAmp, Math.sin(a) * d.rad * 0.55);
      s.rotation.x += dt * 0.6;
      s.rotation.y += dt * 0.8;
    });
    iceDust.rotation.y += dt * 0.025 * speed;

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
// PART C: UI LOGIC, STANDALONE 6-POINT SETTINGS, VAULTS & EXPANSE
// =========================================================
const potentialToDepth = (p) => (p <= 25 ? "Quick" : p <= 65 ? "Balanced" : p <= 85 ? "Deep" : "Celestial");
const depthToPotential = (d) => (d === "Quick" ? 22 : d === "Deep" ? 78 : d === "Celestial" ? 100 : 65);
const potentialTierLabel = (p) =>
  p === 0 ? "Dormant — Zero deliberation, raw instant impulse"
  : p <= 25 ? "Quick — Crisp reflex replies & direct facts"
  : p <= 65 ? "Balanced — Measured Threads reasoning & clean tone"
  : p <= 85 ? "Deep — Multi-step reflection & careful verification"
  : "Celestial — Maximum internal reasoning & full web synthesis";

function applyTheme(key) {
  const t = THEMES[key] || THEMES.blue;
  state.theme = THEMES[key] ? key : "blue";
  const r = document.documentElement.style;
  r.setProperty("--accent", t.accent);
  r.setProperty("--accent-bright", t.accentBright);
  r.setProperty("--accent-deep", t.accentDeep);
  r.setProperty("--accent-core", t.accentCore);
  r.setProperty("--accent-glow", t.glow);
  r.setProperty("--accent-soft", t.soft);
  r.setProperty("--border-accent", t.borderAccent);
  safeSet(KEY_THEME, state.theme);
  updateIcePageIcon(state.theme);
  cosmosAPI.setTheme(state.theme);
}

function applyPotential(pct, syncDepthBar = true) {
  const c = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
  state.potential = c;
  safeSet(KEY_POT, String(c));
  const centerEl = document.getElementById("flakeCenterPct");
  if (centerEl) centerEl.textContent = `${c}%`;
  if (syncDepthBar) {
    state.depth = potentialToDepth(c);
    document.querySelectorAll(".depth-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.depth === state.depth);
    });
  }
  cosmosAPI.setPotential(c);
}

function applyVoice(styleKey) {
  const idx = VOICES.indexOf(styleKey);
  state.styleIndex = idx >= 0 ? idx : 0;
  state.style = VOICES[state.styleIndex];
  safeSet(KEY_STYLE, state.style);
  if (voiceLabel) voiceLabel.textContent = VOICE_LABELS[state.style];
}

function applyModel(modelName) {
  state.model = VALID_MODELS.includes(modelName) ? modelName : "Cryo-1";
  safeSet(KEY_MODEL, state.model);
  if (activeModelLabel) activeModelLabel.textContent = state.model;
  document.querySelectorAll(".model-opt").forEach((o) => {
    o.classList.toggle("active", o.dataset.model === state.model);
  });
  updateEngineStatus();
}

function updateEngineStatus() {
  const el = document.getElementById("engineStatusLabel");
  if (el) el.textContent = state.backendUrl.trim() ? `${state.model} • Live` : `${state.model} Local`;
}

function updatePinnacleCounts() {
  const set = (id, v) => { const el = document.getElementById(id); if (el) el.textContent = String(v); };
  set("countChats", state.threads.length);
  set("countMemories", state.memories.filter((m) => m.active !== false).length);
  set("countProjects", state.projects.length);
  set("countFiles", state.files.length);
  set("countSecrets", state.secrets.length);
}

function watNow() {
  return new Date(Date.now() + 3600 * 1000).toISOString().slice(0, 16).replace("T", " ") + " WAT";
}

function updateHeroGreeting() {
  const el = document.getElementById("heroGreet");
  if (!el) return;
  const h = new Date(Date.now() + 3600 * 1000).getUTCHours();
  const word = h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
  const who = state.userName.trim() ? `, ${state.userName.trim()}` : "";
  el.textContent = `${word}${who}.`;
}

function escapeHTML(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatEditorialHTML(raw) {
  const esc = escapeHTML(raw);
  const inlineFmt = (line) =>
    line
      .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
      .replace(/`([^`]+)`/g, "<code>$1</code>");
  return esc.split(/\n{2,}/).map((block) => {
    const lines = block.split("\n").map((l) => l.trim()).filter(Boolean);
    if (!lines.length) return "";
    if (lines.every((l) => /^([•\-*]|\d+\.)\s+/.test(l))) {
      return `<ul>${lines.map((l) => `<li>${inlineFmt(l.replace(/^([•\-*]|\d+\.)\s+/, ""))}</li>`).join("")}</ul>`;
    }
    return `<p>${lines.map(inlineFmt).join("<br />")}</p>`;
  }).join("");
}

function cancelActiveStream() {
  state.streamToken += 1;
  if (state.streamTimer) {
    clearTimeout(state.streamTimer);
    state.streamTimer = null;
  }
  state.isStreaming = false;
}

// DOM Refs
const frostOverlay       = document.getElementById("frostOverlay");
const semiFrostHub       = document.getElementById("semiFrostHub");
const vaultPanel         = document.getElementById("vaultPanel");
const vaultTitle         = document.getElementById("vaultTitle");
const vaultBody          = document.getElementById("vaultBody");
const settingsSanctuary  = document.getElementById("settingsSanctuary");
const sanctuaryInspector = document.getElementById("sanctuaryInspector");
const chatScroll         = document.getElementById("chatScroll");
const hero               = document.getElementById("hero");
const messagesEl         = document.getElementById("messages");
const thinkingRow        = document.getElementById("thinkingRow");
const thinkingLabel      = document.getElementById("thinkingLabel");
const msgInput           = document.getElementById("msgInput");
const chatForm           = document.getElementById("chatForm");
const modelChipBtn       = document.getElementById("modelChipBtn");
const modelMenu          = document.getElementById("modelMenu");
const activeModelLabel   = document.getElementById("activeModelLabel");
const webToggleBtn       = document.getElementById("webToggleBtn");
const voiceCycleBtn      = document.getElementById("voiceCycleBtn");
const voiceLabel         = document.getElementById("voiceLabel");

function setReplyMode(active) {
  document.body.classList.toggle("reply-mode", active);
  cosmosAPI.setHeroVisible(!active);
}

// =========================================================
// STANDALONE FULL-SCREEN SETTINGS SANCTUARY
// =========================================================
function openSettingsSanctuary(tab = "thinking") {
  closeFrostHub();
  state.activeSettingsTab = tab;
  settingsSanctuary?.classList.remove("hidden");
  const pctEl = document.getElementById("flakeCenterPct");
  if (pctEl) pctEl.textContent = `${state.potential}%`;
  document.querySelectorAll(".star-pointer").forEach((b) => {
    b.classList.toggle("active", b.dataset.tab === tab);
  });
  renderSettingsInspector(tab);
}

function closeSettingsSanctuary() {
  settingsSanctuary?.classList.add("hidden");
}

document.getElementById("topSettingsBtn")?.addEventListener("click", () => openSettingsSanctuary(state.activeSettingsTab));
document.getElementById("closeSanctuaryBtn")?.addEventListener("click", closeSettingsSanctuary);
document.querySelectorAll(".star-pointer").forEach((btn) => {
  btn.addEventListener("click", () => {
    state.activeSettingsTab = btn.dataset.tab;
    document.querySelectorAll(".star-pointer").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    renderSettingsInspector(state.activeSettingsTab);
  });
});

document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") {
    if (settingsSanctuary && !settingsSanctuary.classList.contains("hidden")) closeSettingsSanctuary();
    else if (semiFrostHub && !semiFrostHub.classList.contains("hidden")) closeFrostHub();
  }
});

function renderSettingsInspector(tab) {
  if (!sanctuaryInspector) return;

  if (tab === "thinking") {
    sanctuaryInspector.innerHTML = `
      <div class="insp-kicker">Pointer I • Cognitive Depth</div>
      <div class="insp-title">Thinking Potential</div>
      <p class="insp-desc">Dial how deeply Vassaga deliberates before crystallizing a reply. Higher potential intensifies crystal radiance and internal Threads reasoning.</p>
      <div class="slider-box">
        <div class="slider-head">
          <span>Potential Allocation</span>
          <span class="slider-val" id="potReadout">${state.potential}%</span>
        </div>
        <input id="potSlider" class="cryo-range" type="range" min="0" max="100" value="${state.potential}" />
        <div class="slider-ticks"><span>0% Reflex</span><span>50% Balanced</span><span>100% Celestial</span></div>
        <p class="mini-note" id="potDesc">${potentialTierLabel(state.potential)}</p>
      </div>
    `;
    const slider = document.getElementById("potSlider");
    slider?.addEventListener("input", () => {
      const val = Number(slider.value);
      applyPotential(val, true);
      const readout = document.getElementById("potReadout");
      const desc = document.getElementById("potDesc");
      if (readout) readout.textContent = `${val}%`;
      if (desc) desc.textContent = potentialTierLabel(val);
    });
  } else if (tab === "theme") {
    const cards = Object.entries(THEMES).map(([k, t]) => `
      <button type="button" class="theme-card ${state.theme === k ? "active" : ""}" data-theme-key="${k}">
        <span class="swatch" style="background:${t.swatch}"></span>
        <span>${t.name}</span>
      </button>`).join("");
    sanctuaryInspector.innerHTML = `
      <div class="insp-kicker">Pointer II • Refraction &amp; Core</div>
      <div class="insp-title">Ice &amp; Core Theme</div>
      <p class="insp-desc">Shift the glacial crystal attenuation, glowing core, page logo icon, nebula dust lanes, and interface frost tint live.</p>
      <div class="theme-grid">${cards}</div>
    `;
    sanctuaryInspector.querySelectorAll(".theme-card").forEach((c) => {
      c.addEventListener("click", () => {
        applyTheme(c.dataset.themeKey);
        renderSettingsInspector("theme");
      });
    });
  } else if (tab === "model") {
    sanctuaryInspector.innerHTML = `
      <div class="insp-kicker">Pointer III • Intelligence Core</div>
      <div class="insp-title">Active Model</div>
      <p class="insp-desc">Choose which Cryo core answers inside your open full-screen reading expanse.</p>
      <div class="vault-form" style="gap:10px;">
        <button type="button" class="theme-card ${state.model === "Cryo-1" ? "active" : ""}" data-pick-model="Cryo-1">
          <span class="swatch" style="background:linear-gradient(135deg,#fff,var(--accent))"></span>
          <span><strong>Cryo-1</strong><br/><span style="font-size:0.74rem;color:var(--muted);font-weight:400;">Fast Threads reasoning &amp; everyday dialogue</span></span>
        </button>
        <button type="button" class="theme-card ${state.model === "Cryo-1 Deep" ? "active" : ""}" data-pick-model="Cryo-1 Deep">
          <span class="swatch" style="background:linear-gradient(135deg,#fff,var(--accent-deep))"></span>
          <span><strong>Cryo-1 Deep</strong><br/><span style="font-size:0.74rem;color:var(--muted);font-weight:400;">Extended reflection &amp; grounded web synthesis</span></span>
        </button>
      </div>
    `;
    sanctuaryInspector.querySelectorAll("[data-pick-model]").forEach((btn) => {
      btn.addEventListener("click", () => {
        applyModel(btn.dataset.pickModel);
        renderSettingsInspector("model");
      });
    });
  } else if (tab === "function") {
    sanctuaryInspector.innerHTML = `
      <div class="insp-kicker">Pointer IV • Live Runtime</div>
      <div class="insp-title">Function &amp; Endpoint</div>
      <p class="insp-desc">Control live web search, default speaking style, and connect your FastAPI ONNX backend URL.</p>
      <div class="toggle-row">
        <span>Live Web Search</span>
        <button type="button" id="sanctWebBtn" class="switch-btn ${state.webEnabled ? "on" : ""}">${state.webEnabled ? "ON" : "OFF"}</button>
      </div>
      <div class="toggle-row">
        <span>Voice / Tone</span>
        <button type="button" id="sanctVoiceBtn" class="switch-btn on">${VOICE_LABELS[state.style]}</button>
      </div>
      <div class="vault-form">
        <input id="sanctUrlInput" class="field-input" placeholder="Backend URL (e.g. https://vassaga-api.onrender.com)" value="${escapeHTML(state.backendUrl)}" />
        <div class="btn-row">
          <button type="button" id="sanctLocalBtn" class="btn-secondary">Local Mode</button>
          <button type="button" id="sanctSaveUrlBtn" class="btn-primary">Save Endpoint</button>
        </div>
        <p class="mini-note" id="sanctFnNote"></p>
      </div>
    `;
    document.getElementById("sanctWebBtn")?.addEventListener("click", () => {
      state.webEnabled = !state.webEnabled;
      webToggleBtn?.classList.toggle("active", state.webEnabled);
      renderSettingsInspector("function");
    });
    document.getElementById("sanctVoiceBtn")?.addEventListener("click", () => {
      applyVoice(VOICES[(state.styleIndex + 1) % VOICES.length]);
      renderSettingsInspector("function");
    });
    document.getElementById("sanctSaveUrlBtn")?.addEventListener("click", () => {
      const inp = document.getElementById("sanctUrlInput");
      state.backendUrl = inp ? inp.value.trim() : "";
      safeSet(KEY_URL, state.backendUrl);
      updateEngineStatus();
      const note = document.getElementById("sanctFnNote");
      if (note) note.textContent = state.backendUrl ? "Endpoint locked." : "Running in Local Mode.";
    });
    document.getElementById("sanctLocalBtn")?.addEventListener("click", () => {
      state.backendUrl = "";
      safeSet(KEY_URL, "");
      const inp = document.getElementById("sanctUrlInput");
      if (inp) inp.value = "";
      updateEngineStatus();
      const note = document.getElementById("sanctFnNote");
      if (note) note.textContent = "Switched back to Local Mode.";
    });
  } else if (tab === "memory") {
    const activeCount = state.memories.filter((m) => m.active !== false).length;
    const archivedCount = state.memories.length - activeCount;
    const preview = [...state.memories].reverse().slice(0, 4)
      .map((m) => `<div class="vault-card ${m.active === false ? "archived" : ""}"><div class="vault-card-top">${escapeHTML(m.ts)}</div><div>${escapeHTML(m.text)}</div></div>`)
      .join("") || `<p class="modal-sub">No memories crystallized yet.</p>`;
    sanctuaryInspector.innerHTML = `
      <div class="insp-kicker">Pointer V • Threads Recall</div>
      <div class="insp-title">Memory &amp; Regret</div>
      <p class="insp-desc">${activeCount} active memories • ${archivedCount} archived by Regret correction checks.</p>
      <div class="vault-list" style="max-height:190px;">${preview}</div>
      <div class="btn-row">
        <button type="button" id="sanctOpenMemVault" class="btn-secondary">Open Full Vault</button>
        <button type="button" id="sanctClearMem" class="btn-danger">Clear All</button>
      </div>
    `;
    document.getElementById("sanctOpenMemVault")?.addEventListener("click", () => {
      closeSettingsSanctuary();
      openFrostHub("memories");
    });
    document.getElementById("sanctClearMem")?.addEventListener("click", (e) => {
      if (e.target.dataset.armed !== "1") {
        e.target.dataset.armed = "1";
        e.target.textContent = "Click again to confirm";
        return;
      }
      state.memories = [];
      saveJSON(KEY_MEM, []);
      updatePinnacleCounts();
      renderSettingsInspector("memory");
    });
  } else if (tab === "identity") {
    sanctuaryInspector.innerHTML = `
      <div class="insp-kicker">Pointer VI • Personalization</div>
      <div class="insp-title">Identity &amp; Presence</div>
      <p class="insp-desc">Shape how Vassaga addresses you and what context travels with every session.</p>
      <div class="vault-form">
        <input id="sanctNameInput" class="field-input" placeholder="Your name (e.g. Ked)" value="${escapeHTML(state.userName)}" />
        <textarea id="sanctBioInput" class="field-area" placeholder="Optional personalization note (interests, city, preferred style)...">${escapeHTML(state.userBio)}</textarea>
        <div class="btn-row"><button type="button" id="sanctSaveIdBtn" class="btn-primary">Save Identity</button></div>
        <p class="mini-note" id="sanctIdNote"></p>
      </div>
    `;
    document.getElementById("sanctSaveIdBtn")?.addEventListener("click", () => {
      const nameEl = document.getElementById("sanctNameInput");
      const bioEl = document.getElementById("sanctBioInput");
      state.userName = nameEl ? nameEl.value.trim() : "";
      state.userBio = bioEl ? bioEl.value.trim() : "";
      safeSet(KEY_NAME, state.userName);
      safeSet(KEY_BIO, state.userBio);
      updateHeroGreeting();
      const note = document.getElementById("sanctIdNote");
      if (note) note.textContent = "Identity updated.";
    });
  }
}

// =========================================================
// SEMI-FROSTFLAKE RADIAL SIDEBAR & VAULTS
// =========================================================
function openFrostHub(initialPin = null) {
  updatePinnacleCounts();
  frostOverlay?.classList.remove("hidden");
  semiFrostHub?.classList.remove("hidden");
  if (initialPin) {
    if (initialPin === "settings") { openSettingsSanctuary("thinking"); return; }
    openVaultForPin(initialPin);
  }
}

function closeFrostHub() {
  frostOverlay?.classList.add("hidden");
  semiFrostHub?.classList.add("hidden");
  vaultPanel?.classList.add("hidden");
  state.activePin = null;
  document.querySelectorAll(".pinnacle-btn").forEach((b) => b.classList.remove("active"));
}

document.getElementById("openHubBtn")?.addEventListener("click", () => openFrostHub());
document.getElementById("closeHubBtn")?.addEventListener("click", closeFrostHub);
document.getElementById("closeVaultBtn")?.addEventListener("click", () => {
  vaultPanel?.classList.add("hidden");
  document.querySelectorAll(".pinnacle-btn").forEach((b) => b.classList.remove("active"));
});
frostOverlay?.addEventListener("click", closeFrostHub);

document.querySelectorAll(".pinnacle-btn").forEach((btn) => {
  btn.addEventListener("click", () => {
    const pin = btn.dataset.pin;
    if (pin === "new") { createNewThread(); closeFrostHub(); return; }
    if (pin === "settings") { openSettingsSanctuary("thinking"); return; }
    document.querySelectorAll(".pinnacle-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
    openVaultForPin(pin);
  });
});

function makeVaultDelBtn(onDelete) {
  const b = document.createElement("button");
  b.type = "button";
  b.className = "copy-btn";
  b.style.padding = "1px 7px";
  b.textContent = "×";
  b.title = "Delete item";
  b.addEventListener("click", (e) => {
    e.stopPropagation();
    onDelete();
  });
  return b;
}

function openVaultForPin(pin) {
  if (!vaultPanel || !vaultTitle || !vaultBody) return;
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
      state.threads.forEach((th, idx) => {
        const card = document.createElement("div");
        card.className = "vault-card";
        const top = document.createElement("div");
        top.className = "vault-card-top";
        top.innerHTML = `<span>${escapeHTML(th.ts || "Thread")} • ${th.messages.length} msgs</span>`;
        top.appendChild(makeVaultDelBtn(() => {
          state.threads.splice(idx, 1);
          saveJSON(KEY_THREADS, state.threads);
          if (state.activeThreadId === th.id) createNewThread();
          updatePinnacleCounts();
          openVaultForPin("chats");
        }));
        const title = document.createElement("div");
        title.textContent = th.title;
        card.append(top, title);
        card.addEventListener("click", () => { openThread(th.id); closeFrostHub(); });
        list.appendChild(card);
      });
    }
    vaultBody.appendChild(list);
  } else if (pin === "memories") {
    vaultTitle.textContent = "Memories";
    const list = document.createElement("div");
    list.className = "vault-list";
    if (!state.memories.length) {
      list.innerHTML = `<p class="modal-sub">Nothing crystallized in memory yet.</p>`;
    } else {
      [...state.memories].reverse().forEach((m) => {
        const card = document.createElement("div");
        card.className = `vault-card ${m.active === false ? "archived" : ""}`;
        card.innerHTML = `<div class="vault-card-top">${escapeHTML(m.ts)}${m.active === false ? " • ARCHIVED" : ""}</div><div>${escapeHTML(m.text)}</div>`;
        list.appendChild(card);
      });
    }
    const row = document.createElement("div");
    row.className = "btn-row";
    const clr = document.createElement("button");
    clr.className = "btn-danger";
    clr.textContent = "Clear Memories";
    clr.addEventListener("click", () => {
      if (clr.dataset.armed !== "1") {
        clr.dataset.armed = "1";
        clr.textContent = "Confirm Clear";
        return;
      }
      state.memories = [];
      saveJSON(KEY_MEM, []);
      updatePinnacleCounts();
      openVaultForPin("memories");
    });
    row.appendChild(clr);
    vaultBody.append(list, row);
  } else if (pin === "projects") {
    vaultTitle.textContent = "Projects";
    const list = document.createElement("div");
    list.className = "vault-list";
    state.projects.forEach((p, idx) => {
      const card = document.createElement("div");
      card.className = "vault-card";
      const top = document.createElement("div");
      top.className = "vault-card-top";
      top.innerHTML = `<span>${escapeHTML(p.ts)}</span>`;
      top.appendChild(makeVaultDelBtn(() => {
        state.projects.splice(idx, 1);
        saveJSON(KEY_PROJECTS, state.projects);
        updatePinnacleCounts();
        openVaultForPin("projects");
      }));
      const name = document.createElement("div");
      name.style.fontWeight = "600";
      name.textContent = p.name;
      const note = document.createElement("div");
      note.style.color = "var(--muted)";
      note.textContent = p.note;
      card.append(top, name, note);
      card.addEventListener("click", () => {
        closeFrostHub();
        if (msgInput) {
          msgInput.value = `About my project "${p.name}": `;
          msgInput.focus();
        }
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
    document.getElementById("addProjBtn")?.addEventListener("click", () => {
      const name = document.getElementById("projName")?.value.trim() || "";
      const note = document.getElementById("projNote")?.value.trim() || "";
      if (!name) return;
      state.projects.unshift({ name, note, ts: watNow() });
      saveJSON(KEY_PROJECTS, state.projects);
      updatePinnacleCounts();
      openVaultForPin("projects");
    });
  } else if (pin === "files") {
    vaultTitle.textContent = "Files Vault";
    const list = document.createElement("div");
    list.className = "vault-list";
    state.files.forEach((f, idx) => {
      const card = document.createElement("div");
      card.className = "vault-card";
      const top = document.createElement("div");
      top.className = "vault-card-top";
      top.innerHTML = `<span>${escapeHTML(f.ts)} • ${f.content.length} chars</span>`;
      top.appendChild(makeVaultDelBtn(() => {
        state.files.splice(idx, 1);
        saveJSON(KEY_FILES, state.files);
        updatePinnacleCounts();
        openVaultForPin("files");
      }));
      const fname = document.createElement("div");
      fname.textContent = f.name;
      card.append(top, fname);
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
    document.getElementById("filePickInput")?.addEventListener("change", (e) => {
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
    document.getElementById("saveFileBtn")?.addEventListener("click", () => {
      const txt = document.getElementById("filePasteArea")?.value.trim() || "";
      if (!txt) return;
      state.files.unshift({ name: `Note_${state.files.length + 1}.txt`, content: txt, ts: watNow() });
      saveJSON(KEY_FILES, state.files);
      updatePinnacleCounts();
      openVaultForPin("files");
    });
  } else if (pin === "secrets") {
    vaultTitle.textContent = "Secrets Vault";
    const info = document.createElement("p");
    info.className = "modal-sub";
    info.textContent = "Private local-only notes masked until tapped. Stored strictly inside this browser.";
    const list = document.createElement("div");
    list.className = "vault-list";
    state.secrets.forEach((s, idx) => {
      const card = document.createElement("div");
      card.className = "vault-card";
      const top = document.createElement("div");
      top.className = "vault-card-top";
      top.innerHTML = `<span>${escapeHTML(s.ts)} • Tap to reveal</span>`;
      top.appendChild(makeVaultDelBtn(() => {
        state.secrets.splice(idx, 1);
        saveJSON(KEY_SECRETS, state.secrets);
        updatePinnacleCounts();
        openVaultForPin("secrets");
      }));
      const txt = document.createElement("div");
      txt.textContent = "••••••••••••";
      let shown = false;
      card.addEventListener("click", () => {
        shown = !shown;
        txt.textContent = shown ? s.text : "••••••••••••";
      });
      card.append(top, txt);
      list.appendChild(card);
    });
    const form = document.createElement("div");
    form.className = "vault-form";
    form.innerHTML = `
      <input id="secretInput" type="password" class="field-input" placeholder="Lock a private secret or note..." />
      <div class="btn-row"><button id="addSecretBtn" class="btn-primary">Lock Secret</button></div>
    `;
    vaultBody.append(info, list, form);
    document.getElementById("addSecretBtn")?.addEventListener("click", () => {
      const val = document.getElementById("secretInput")?.value.trim() || "";
      if (!val) return;
      state.secrets.unshift({ text: val, ts: watNow() });
      saveJSON(KEY_SECRETS, state.secrets);
      updatePinnacleCounts();
      openVaultForPin("secrets");
    });
  }
}

// =========================================================
// TOP DEPTH, VOICE & MODEL CONTROLS
// =========================================================
document.querySelectorAll(".depth-btn").forEach((btn) => {
  btn.addEventListener("click", () => applyPotential(depthToPotential(btn.dataset.depth), true));
});
webToggleBtn?.addEventListener("click", () => {
  state.webEnabled = !state.webEnabled;
  webToggleBtn.classList.toggle("active", state.webEnabled);
});
voiceCycleBtn?.addEventListener("click", () => applyVoice(VOICES[(state.styleIndex + 1) % VOICES.length]));
modelChipBtn?.addEventListener("click", (e) => {
  e.stopPropagation();
  modelMenu?.classList.toggle("hidden");
});
document.addEventListener("click", () => modelMenu?.classList.add("hidden"));
document.querySelectorAll(".model-opt").forEach((opt) => {
  opt.addEventListener("click", () => {
    applyModel(opt.dataset.model);
    modelMenu?.classList.add("hidden");
  });
});

// =========================================================
// FULL-SCREEN SOVEREIGN REPLY EXPANSE (Cancel-Safe Streaming)
// =========================================================
const getActiveThread = () => state.threads.find((t) => t.id === state.activeThreadId) || null;

function createNewThread() {
  cancelActiveStream();
  state.activeThreadId = null;
  if (messagesEl) messagesEl.innerHTML = "";
  hero?.classList.remove("hidden");
  thinkingRow?.classList.add("hidden");
  cosmosAPI.setThinking(false);
  setReplyMode(false);
}

function openThread(id) {
  const th = state.threads.find((t) => t.id === id);
  if (!th) return;
  cancelActiveStream();
  state.activeThreadId = id;
  hero?.classList.add("hidden");
  thinkingRow?.classList.add("hidden");
  cosmosAPI.setThinking(false);
  setReplyMode(true);
  if (!messagesEl) return;
  messagesEl.innerHTML = "";
  for (let i = 0; i < th.messages.length; i++) {
    const m = th.messages[i];
    if (m.role === "user") {
      const turnEl = renderPromptTurn(m.text, m.ts || th.ts);
      const next = th.messages[i + 1];
      if (next && next.role === "assistant") {
        attachOracleReply(turnEl, next.text, next.source, next.model || state.model, false);
        i++;
      }
    }
  }
  scrollToBottom();
}

function renderPromptTurn(userText, timestamp = watNow()) {
  const turn = document.createElement("article");
  turn.className = "turn-block";
  turn.innerHTML = `
    <div class="prompt-inscription">
      <div class="prompt-eyebrow">${escapeHTML(timestamp)} • ${escapeHTML(state.depth.toUpperCase())} (${state.potential}%)</div>
      <div class="prompt-query">${escapeHTML(userText)}</div>
    </div>
  `;
  messagesEl?.appendChild(turn);
  return turn;
}

function attachOracleReply(turnEl, text, sourceTag = null, modelName = state.model, stream = true) {
  const resp = document.createElement("section");
  resp.className = "oracle-response";
  resp.innerHTML = `
    <div class="oracle-meta">
      <svg class="oracle-sigil"><use href="#vassaga-flake" /></svg>
      <span class="oracle-name">Vassaga</span>
      <span class="oracle-model-tag">${escapeHTML(modelName)} • ${escapeHTML(VOICE_LABELS[state.style])}</span>
    </div>
    <div class="oracle-prose"></div>
    <div class="oracle-footer hidden">
      <button type="button" class="copy-btn">Copy response</button>
      ${sourceTag ? `<span class="source-chip">${escapeHTML(sourceTag)}</span>` : ""}
    </div>
  `;
  turnEl.appendChild(resp);

  const proseEl = resp.querySelector(".oracle-prose");
  const footerEl = resp.querySelector(".oracle-footer");
  const copyBtn = resp.querySelector(".copy-btn");

  copyBtn?.addEventListener("click", () => {
    navigator.clipboard?.writeText(text);
    copyBtn.textContent = "Copied";
    setTimeout(() => { copyBtn.textContent = "Copy response"; }, 1600);
  });

  if (!stream || text.length < 18) {
    proseEl.innerHTML = formatEditorialHTML(text);
    footerEl?.classList.remove("hidden");
    return Promise.resolve();
  }

  const myToken = ++state.streamToken;
  state.isStreaming = true;
  return new Promise((resolve) => {
    const words = text.split(/(\s+)/);
    let built = "";
    let idx = 0;
    const step = () => {
      if (myToken !== state.streamToken) {
        resolve();
        return;
      }
      built += words.slice(idx, idx + 3).join("");
      idx += 3;
      const done = idx >= words.length;
      proseEl.innerHTML = formatEditorialHTML(built) + (done ? "" : `<span class="stream-cursor"></span>`);
      scrollToBottom();
      if (!done) {
        state.streamTimer = setTimeout(step, 22);
      } else {
        state.streamTimer = null;
        state.isStreaming = false;
        footerEl?.classList.remove("hidden");
        resolve();
      }
    };
    step();
  });
}

function saveAndRegretCheck(userText) {
  const low = userText.toLowerCase();
  if (/\b(actually|correction|instead|not\s+\d+|change\s+to|updated?)\b/i.test(low)) {
    const words = low.split(/\W+/).filter((w) => w.length >= 4 && !["actually", "instead", "change"].includes(w));
    state.memories.forEach((m) => {
      if (m.active !== false && words.some((w) => m.text.toLowerCase().includes(w))) m.active = false;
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
      return "Here is what I held inside your Threads memory:\n\n" + recent.map((m) => `• ${m.text} (${m.ts})`).join("\n");
    }
    return state.style === "PIDGIN"
      ? "Nothing dey memory yet — drop something first make I lock am down."
      : "No saved memories from earlier exchanges yet.";
  }
  if (low.includes("rivers") && low.includes("lga")) {
    return "**Rivers State** contains **23 Local Government Areas**:\n\n• Abua/Odual, Ahoada East, Ahoada West, Akuku-Toru, Andoni\n• Asari-Toru, Bonny, Degema, Eleme, Emuoha, Etche, Gokana\n• Ikwerre, Khana, Obio/Akpor, Ogba/Egbema/Ndoni, Ogu/Bolo\n• Okrika, Omuma, Opobo/Nkoro, Oyigbo, Port Harcourt, and Tai";
  }
  if (/\b(president|rules nigeria|lead.*nigeria)\b/.test(low)) {
    return state.style === "PIDGIN"
      ? "Na **Bola Ahmed Tinubu** be President of Nigeria for 2026, and **Kashim Shettima** na Vice President."
      : "**Bola Ahmed Tinubu** is the President of Nigeria in 2026, with **Kashim Shettima** serving as Vice President.";
  }
  if (/\b(hafa|afa|how far|how ur body|hi|hello|hey)\b/.test(low)) {
    if (state.style === "PIDGIN") return "Body dey inside cloth, I dey kampe! How your side today — wetin we dey build?";
    if (state.style === "INFORMAL") return "Hey! All systems sharp and clear. What are we shaping or exploring right now?";
    return "Good day. Everything is standing ready — how may I assist you?";
  }
  return state.style === "PIDGIN"
    ? `I don lock that thought inside **${state.model}** at **${state.potential}% potential**.\n\nThe reply now claims the entire open cosmic canvas with zero chat bubbles. When you're ready for live neural & web replies, drop your FastAPI URL inside **Settings → Function**.`
    : `Recorded in **${state.model}** at **${state.potential}% Thinking Potential**.\n\nThis full-screen open expanse is ready for live neural synthesis — open the standalone **Cryo Sanctuary (Settings)** and link your Render FastAPI endpoint inside **Function** when deployed.`;
}

async function handleSend(rawText) {
  const clean = rawText.trim();
  if (!clean) return;

  cancelActiveStream();
  hero?.classList.add("hidden");
  setReplyMode(true);
  if (msgInput) {
    msgInput.value = "";
    msgInput.style.height = "auto";
  }

  const ts = watNow();
  let thread = getActiveThread();
  if (!thread) {
    thread = { id: "th_" + Date.now(), title: clean.slice(0, 38) + (clean.length > 38 ? "..." : ""), ts, messages: [] };
    state.threads.unshift(thread);
    state.activeThreadId = thread.id;
  }
  thread.messages.push({ role: "user", text: clean, ts });
  saveJSON(KEY_THREADS, state.threads.slice(0, 40));

  const turnEl = renderPromptTurn(clean, ts);
  saveAndRegretCheck(clean);

  const reqToken = state.streamToken;
  cosmosAPI.setThinking(true);
  thinkingRow?.classList.remove("hidden");
  if (thinkingLabel) {
    thinkingLabel.textContent = state.potential >= 86 || state.model === "Cryo-1 Deep"
      ? "Weaving celestial threads across the lattice..."
      : "Crystallizing response...";
  }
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
          potential: state.potential,
          web: state.webEnabled,
          loc: "Nigeria",
          user_name: state.userName,
          user_bio: state.userBio,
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
    await new Promise((r) => setTimeout(r, 480));
    replyText = localResponse(clean);
  }

  if (reqToken !== state.streamToken) return;

  cosmosAPI.setThinking(false);
  thinkingRow?.classList.add("hidden");
  thread.messages.push({ role: "assistant", text: replyText, source: sourceTag, model: state.model });
  saveJSON(KEY_THREADS, state.threads.slice(0, 40));
  updatePinnacleCounts();
  await attachOracleReply(turnEl, replyText, sourceTag, state.model, true);
  scrollToBottom();
}

const scrollToBottom = () => { if (chatScroll) chatScroll.scrollTop = chatScroll.scrollHeight; };

chatForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  handleSend(msgInput ? msgInput.value : "");
});
msgInput?.addEventListener("input", () => {
  msgInput.style.height = "auto";
  msgInput.style.height = Math.min(msgInput.scrollHeight, 120) + "px";
});
msgInput?.addEventListener("keydown", (e) => {
  if (e.key === "Enter" && !e.shiftKey) {
    e.preventDefault();
    handleSend(msgInput.value);
  }
});
document.querySelectorAll(".orbit-chip").forEach((c) => c.addEventListener("click", () => handleSend(c.dataset.msg || "")));
document.getElementById("homeBtn")?.addEventListener("click", createNewThread);
document.getElementById("plusBtn")?.addEventListener("click", createNewThread);

// =========================================================
// BOOT SEQUENCE
// =========================================================
initPhotorealCosmos();
applyTheme(state.theme);
applyPotential(state.potential, true);
applyVoice(state.style);
applyModel(state.model);
updateHeroGreeting();
updatePinnacleCounts();
updateEngineStatus();
