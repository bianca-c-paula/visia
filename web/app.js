import * as THREE from "three";
import { AfterimagePass } from "three/addons/postprocessing/AfterimagePass.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { GlitchPass } from "three/addons/postprocessing/GlitchPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";

const CHROME = new THREE.Color(0xe6_f0_f7);
const GREEN = new THREE.Color(0x57_ff_3d);
const PURPLE = new THREE.Color(0xb0_26_ff);
const BG = new THREE.Color(0x04_06_0a);

// chrome/green/purple: modos clássicos. psy: 4 cores dos shaders de tela cheia.
const PALETTES = [
  { name: "ácido", chrome: 0xe6_f0_f7, green: 0x57_ff_3d, purple: 0xb0_26_ff, psy: [0xff_1f_d8, 0x00_f0_ff, 0xb6_ff_00, 0xff_8a_00] },
  { name: "rani", chrome: 0xff_d2_7a, green: 0xff_99_33, purple: 0xe4_00_7c, psy: [0xe4_00_7c, 0xff_99_33, 0xff_c4_00, 0x00_a3_a3] },
  { name: "holi", chrome: 0xff_f3_b0, green: 0x00_e6_76, purple: 0xff_00_a8, psy: [0xff_00_a8, 0xff_e6_00, 0x00_e6_76, 0x29_79_ff] },
  { name: "mehndi", chrome: 0xff_d5_6b, green: 0x6f_bf_2e, purple: 0xa0_15_3e, psy: [0xa0_15_3e, 0xff_d5_6b, 0x6f_bf_2e, 0xff_7b_00] },
  { name: "neela", chrome: 0xf5_d7_6e, green: 0x00_d1_c1, purple: 0x3d_2b_ff, psy: [0x3d_2b_ff, 0x00_d1_c1, 0xf5_d7_6e, 0xff_4f_a3] },
  { name: "diwali", chrome: 0xff_f1_c1, green: 0xff_b3_00, purple: 0xff_3d_00, psy: [0xff_3d_00, 0xff_b3_00, 0xff_f1_c1, 0xc2_18_5b] },
  { name: "matrix", chrome: 0xd8_ff_e6, green: 0x39_ff_14, purple: 0x0f_8a_3c, psy: [0x39_ff_14, 0x00_ff_9c, 0xd8_ff_e6, 0x0f_8a_3c] },
  { name: "sangue", chrome: 0xff_e8_e0, green: 0xff_22_33, purple: 0xff_7a_00, psy: [0xff_22_33, 0xff_7a_00, 0xff_d0_00, 0xff_00_66] },
  { name: "gelo", chrome: 0xff_ff_ff, green: 0x35_d4_ff, purple: 0x3f_70_d1, psy: [0x35_d4_ff, 0x3f_70_d1, 0xff_ff_ff, 0x8a_5c_ff] },
  { name: "doll", chrome: 0xff_e6_f7, green: 0xff_5e_c4, purple: 0xb0_26_ff, psy: [0xff_5e_c4, 0xb0_26_ff, 0xff_e6_f7, 0xff_9a_d5] },
];
const PAL = [new THREE.Color(), new THREE.Color(), new THREE.Color(), new THREE.Color()];
let palIdx = 0;
function setPalette(i) {
  palIdx = ((i % PALETTES.length) + PALETTES.length) % PALETTES.length;
  const p = PALETTES[palIdx];
  CHROME.set(p.chrome);
  GREEN.set(p.green);
  PURPLE.set(p.purple);
  p.psy.forEach((c, k) => PAL[k].set(c));
}
setPalette(0);
window.cyclePalette = () => setPalette(palIdx + 1);

const hud = document.getElementById("hud");
// log: app do Mac (WKWebView) ou do Windows (Electron, via preload)
const IS_ELECTRON = Boolean(window.visia && window.visia.platform === "electron");
const nlog = (m) => {
  try {
    if (IS_ELECTRON) window.visia.log(String(m));
    else webkit.messageHandlers.log.postMessage(String(m));
  } catch {}
};
window.onerror = (m, s, l) => nlog(`JSERR ${m} @${l}`);

// ---------- renderer / composer ----------
const renderer = new THREE.WebGLRenderer({
  antialias: false,
  powerPreference: "high-performance",
});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
document.body.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = BG;
scene.fog = new THREE.FogExp2(0x04_06_0a, 0.055);
const camera = new THREE.PerspectiveCamera(
  60,
  innerWidth / innerHeight,
  0.1,
  200
);

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const afterimage = new AfterimagePass(0.78);
afterimage.enabled = false;
composer.addPass(afterimage);
const bloom = new UnrealBloomPass(
  new THREE.Vector2(innerWidth, innerHeight),
  1.1,
  0.55,
  0.12
);
composer.addPass(bloom);
// maestro: os princípios de design aplicados em qualquer modo, guiados pela música
//   simetria  → caleidoscópio (ordem 6 no breakdown, 8 no groove, 12 no drop)
//   ritmo     → zoom-pulso na batida
//   contraste → exposição segue a dinâmica (cai no breakdown, abre no drop)
//   ênfase    → flash na cor da paleta no drop
//   transição → fade entre modos no auto-VJ
const maestro = new ShaderPass({
  uniforms: {
    tDiffuse: { value: null },
    uRes: { value: new THREE.Vector2(innerWidth, innerHeight) },
    uSym: { value: 8 },
    uSymMix: { value: 0 },
    uAngle: { value: 0 },
    uZoom: { value: 1 },
    uExpo: { value: 1 },
    uSat: { value: 1 },
    uFade: { value: 1 },
    uFlash: { value: 0 },
    uFlashCol: { value: new THREE.Color(1, 1, 1) },
    uChroma: { value: 0 },
    uTiles: { value: new THREE.Vector2(1, 1) },
    uTilePop: { value: 0 },
  },
  vertexShader:
    "varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform vec2 uRes;
    uniform float uSym; uniform float uSymMix; uniform float uAngle; uniform float uZoom;
    uniform float uExpo; uniform float uSat; uniform float uFade; uniform float uFlash;
    uniform vec3 uFlashCol; uniform float uChroma;
    uniform vec2 uTiles; uniform float uTilePop;
    varying vec2 vUv;
    // multiplicador: divide a tela em telas menores, vizinhas espelhadas (vira simetria)
    vec2 tileUV(vec2 uv){
      if (uTiles.x * uTiles.y < 1.5) return uv;
      vec2 g = uv * uTiles;
      vec2 id = floor(g);
      vec2 l = fract(g);
      if (mod(id.x, 2.0) > 0.5) l.x = 1.0 - l.x;
      if (mod(id.y, 2.0) > 0.5) l.y = 1.0 - l.y;
      float r = uTiles.y / uTiles.x;
      vec2 sc = r < 1.0 ? vec2(r, 1.0) : vec2(1.0, 1.0 / r);
      return 0.5 + (l - 0.5) * sc * (1.0 + uTilePop * 0.12);
    }
    void main(){
      vec2 asp = vec2(uRes.x / uRes.y, 1.0);
      vec2 tv = tileUV(vUv);
      vec2 c = (tv - 0.5) * asp / uZoom;
      vec2 cuv = c / asp + 0.5;
      vec2 off = (cuv - 0.5) * uChroma;
      vec3 col = vec3(texture2D(tDiffuse, cuv + off).r, texture2D(tDiffuse, cuv).g, texture2D(tDiffuse, cuv - off).b);
      if (uSymMix > 0.002) {
        float r = length(c);
        float a = atan(c.y, c.x) + uAngle;
        float seg = 6.2831853 / uSym;
        a = mod(a, seg);
        a = abs(a - seg * 0.5);
        vec2 k = vec2(cos(a), sin(a)) * r;
        vec3 kal = texture2D(tDiffuse, clamp(k / asp + 0.5, 0.0, 1.0)).rgb;
        col = mix(col, kal, uSymMix);
      }
      float l = dot(col, vec3(0.299, 0.587, 0.114));
      col = mix(vec3(l), col, uSat) * uExpo;
      col += uFlashCol * uFlash * (1.0 - smoothstep(0.0, 0.9, length(c)));
      gl_FragColor = vec4(col * uFade, 1.0);
    }`,
});
composer.addPass(maestro);
// multiplicador de telas: 1, 2, 4 … 4096 (= multiplica, - divide)
const TILE_LAYOUTS = [[1, 1], [2, 1], [2, 2], [4, 2], [4, 4], [8, 4], [8, 8], [16, 8], [16, 16], [32, 16], [32, 32], [64, 32], [64, 64]];
let tileIdx = 0;
function setTiles(i) {
  tileIdx = ((i % TILE_LAYOUTS.length) + TILE_LAYOUTS.length) % TILE_LAYOUTS.length;
  maestro.uniforms.uTiles.value.set(...TILE_LAYOUTS[tileIdx]);
  maestro.uniforms.uTilePop.value = 1;
}
window.setTiles = setTiles;
const glitch = new GlitchPass();
glitch.enabled = false;
composer.addPass(glitch);
composer.addPass(new OutputPass());

addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
  composer.setSize(innerWidth, innerHeight);
  maestro.uniforms.uRes.value.set(innerWidth, innerHeight);
});

// ---------- audio ----------
let analyser, analyserL, analyserR, analyserLow, analyserBand;
let freq = new Uint8Array(1024);
const waveL = new Float32Array(2048);
const waveR = new Float32Array(2048);
const waveLow = new Float32Array(2048);
const waveBand = new Float32Array(2048);
let level = 0;

let hasBlackhole = true;
// Windows (Electron): captura o som do sistema direto (loopback), sem driver
async function systemAudioStream() {
  const st = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
  for (const tr of st.getVideoTracks()) {
    tr.stop();
    st.removeTrack(tr);
  }
  if (!st.getAudioTracks().length) throw new Error("sem faixa de áudio do sistema");
  return st;
}
async function initAudio() {
  if (IS_ELECTRON) {
    const stream = await systemAudioStream();
    return startAnalysers(stream, "som do sistema");
  }
  const devices = await navigator.mediaDevices
    .enumerateDevices()
    .catch(() => []);
  const bh = devices.find(
    (d) => d.kind === "audioinput" && /blackhole/i.test(d.label)
  );
  hasBlackhole = Boolean(bh) || devices.length === 0;
  const stream = await navigator.mediaDevices.getUserMedia({
    audio: {
      deviceId: bh ? { exact: bh.deviceId } : undefined,
      echoCancellation: false,
      noiseSuppression: false,
      autoGainControl: false,
    },
  });
  return startAnalysers(stream, bh ? bh.label : "default");
}
async function startAnalysers(stream, label) {
  const ac = new AudioContext();
  await ac.resume();
  const src = ac.createMediaStreamSource(stream);
  analyser = ac.createAnalyser();
  analyser.fftSize = 2048;
  analyser.smoothingTimeConstant = 0.82;
  src.connect(analyser);
  const split = ac.createChannelSplitter(2);
  src.connect(split);
  analyserL = ac.createAnalyser();
  analyserL.fftSize = 2048;
  analyserR = ac.createAnalyser();
  analyserR.fftSize = 2048;
  split.connect(analyserL, 0);
  split.connect(analyserR, 1);
  const lowF = ac.createBiquadFilter();
  lowF.type = "lowpass";
  lowF.frequency.value = 170;
  lowF.Q.value = 0.7;
  src.connect(lowF);
  analyserLow = ac.createAnalyser();
  analyserLow.fftSize = 2048;
  lowF.connect(analyserLow);
  const bandF = ac.createBiquadFilter();
  bandF.type = "bandpass";
  bandF.frequency.value = 650;
  bandF.Q.value = 0.9;
  src.connect(bandF);
  analyserBand = ac.createAnalyser();
  analyserBand.fftSize = 2048;
  bandF.connect(analyserBand);
  freq = new Uint8Array(analyser.frequencyBinCount);
  nlog(`audio ok input=${label}`);
}
initAudio().catch((e) => {
  nlog(`audio ERRO ${e.name}: ${e.message}`);
  hud.className = "warn";
  hud.textContent = IS_ELECTRON
    ? "sem acesso ao som do sistema — feche e abra o Visia de novo"
    : "sem acesso ao áudio — libera o microfone em Ajustes → Privacidade → Microfone → Visia, e reabre o app";
});

function bassEnergy() {
  let s = 0;
  for (let i = 2; i < 40; i++) {
    s += freq[i];
  }
  return Math.min(1, s / (38 * 200));
}
function highEnergy() {
  let s = 0;
  for (let i = 300; i < 700; i++) {
    s += freq[i];
  }
  return Math.min(1, s / (400 * 110));
}
function midEnergy() {
  let s = 0;
  for (let i = 60; i < 300; i++) {
    s += freq[i];
  }
  return Math.min(1, s / (240 * 160));
}

// ---------- simplex noise GLSL (Ashima, MIT) ----------
const SNOISE = `
vec3 mod289(vec3 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 mod289(vec4 x){return x-floor(x*(1.0/289.0))*289.0;}
vec4 permute(vec4 x){return mod289(((x*34.0)+1.0)*x);}
vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-0.85373472095314*r;}
float snoise(vec3 v){
  const vec2 C=vec2(1.0/6.0,1.0/3.0); const vec4 D=vec4(0.0,0.5,1.0,2.0);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx);
  vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.0-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy;
  i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.0,i1.z,i2.z,1.0))+i.y+vec4(0.0,i1.y,i2.y,1.0))+i.x+vec4(0.0,i1.x,i2.x,1.0));
  float n_=0.142857142857; vec3 ns=n_*D.wyz-D.xzx;
  vec4 j=p-49.0*floor(p*ns.z*ns.z);
  vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.0*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.0-abs(x)-abs(y);
  vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.0+1.0; vec4 s1=floor(b1)*2.0+1.0; vec4 sh=-step(h,vec4(0.0));
  vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3)));
  p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
  vec4 m=max(0.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.0); m=m*m;
  return 42.0*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3)));
}`;

// ---------- modo 1: orb (icosaedro deformado) ----------
const orbGroup = new THREE.Group();
const orbUniforms = {
  uTime: { value: 0 },
  uBass: { value: 0 },
  uMid: { value: 0 },
  uChrome: { value: CHROME },
  uGreen: { value: GREEN },
  uPurple: { value: PURPLE },
};
const orbMat = new THREE.ShaderMaterial({
  uniforms: orbUniforms,
  wireframe: true,
  vertexShader: `
    uniform float uTime; uniform float uBass; uniform float uMid;
    varying float vDisp;
    ${SNOISE}
    void main() {
      float n = snoise(position * 1.6 + uTime * 0.35);
      float n2 = snoise(position * 5.0 + uTime * 0.9);
      float d = n * (0.18 + uBass * 0.75) + n2 * uMid * 0.35;
      vDisp = d;
      vec3 p = position + normal * d;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
    }`,
  fragmentShader: `
    uniform vec3 uChrome; uniform vec3 uGreen; uniform vec3 uPurple;
    varying float vDisp;
    void main() {
      vec3 c = mix(uPurple * 0.6, uChrome, smoothstep(-0.3, 0.25, vDisp));
      c = mix(c, uGreen, smoothstep(0.3, 0.7, vDisp));
      gl_FragColor = vec4(c * 0.8, 1.0);
    }`,
});
orbGroup.add(new THREE.Mesh(new THREE.IcosahedronGeometry(2.2, 11), orbMat));
const orbCore = new THREE.Mesh(
  new THREE.IcosahedronGeometry(1.1, 3),
  new THREE.MeshBasicMaterial({ color: 0x0a_0f_1c, wireframe: true })
);
orbGroup.add(orbCore);
scene.add(orbGroup);

// ---------- modo 5: lissajous ----------
const LN = 1024;
const lisGeo = new THREE.BufferGeometry();
lisGeo.setAttribute(
  "position",
  new THREE.BufferAttribute(new Float32Array(LN * 3), 3)
);
const lisLine = new THREE.Line(
  lisGeo,
  new THREE.LineBasicMaterial({ color: GREEN, transparent: true, opacity: 0.5 })
);
const lisGhost = new THREE.Line(
  lisGeo,
  new THREE.LineBasicMaterial({
    color: CHROME,
    transparent: true,
    opacity: 0.18,
  })
);
lisGhost.scale.setScalar(1.015);
lisLine.material.color = GREEN;
lisGhost.material.color = CHROME;
const lisGroup = new THREE.Group();
lisGroup.add(lisLine, lisGhost);
const lisPrevX = new Float32Array(LN);
const lisPrevY = new Float32Array(LN);
scene.add(lisGroup);

// ---------- modo 4: líquido (feedback milkdrop) ----------
const rtOpts = { type: THREE.HalfFloatType, depthBuffer: false };
const rtA = new THREE.WebGLRenderTarget(512, 512, rtOpts);
const rtB = new THREE.WebGLRenderTarget(512, 512, rtOpts);
let fbSrc = rtA;
let fbDst = rtB;
const fbCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
const fbScene = new THREE.Scene();
const fbUniforms = {
  uPrev: { value: null },
  uBass: { value: 0 },
  uTime: { value: 0 },
};
const fbQuad = new THREE.Mesh(
  new THREE.PlaneGeometry(2, 2),
  new THREE.ShaderMaterial({
    uniforms: fbUniforms,
    vertexShader:
      "varying vec2 vUv; void main(){vUv=uv; gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `
      uniform sampler2D uPrev; uniform float uBass; uniform float uTime;
      varying vec2 vUv;
      void main(){
        vec2 c = vUv - 0.5;
        float ang = 0.006 + uBass * 0.02;
        float zoom = 0.994 - uBass * 0.006;
        float s = sin(ang);
        float co = cos(ang);
        c = mat2(co, -s, s, co) * c * zoom;
        c += 0.0035 * vec2(sin(vUv.y * 9.0 + uTime * 0.7), cos(vUv.x * 9.0 + uTime * 0.6));
        vec3 prev = texture2D(uPrev, c + 0.5).rgb;
        prev *= vec3(0.968, 0.985, 0.99);
        gl_FragColor = vec4(prev, 1.0);
      }`,
  })
);
fbQuad.position.z = -0.5;
fbScene.add(fbQuad);
const fbWaveGeo = new THREE.BufferGeometry();
fbWaveGeo.setAttribute(
  "position",
  new THREE.BufferAttribute(new Float32Array(256 * 3), 3)
);
const fbWaveColor = new THREE.Color(0x57_ff_3d);
const fbWaveMat = new THREE.LineBasicMaterial({ color: fbWaveColor });
fbWaveMat.color = fbWaveColor;
fbScene.add(new THREE.Line(fbWaveGeo, fbWaveMat));
const liquidGroup = new THREE.Group();
const liquidMat = new THREE.MeshBasicMaterial();
const liquidQuad = new THREE.Mesh(new THREE.PlaneGeometry(15, 9.4), liquidMat);
liquidGroup.add(liquidQuad);
scene.add(liquidGroup);

// ---------- modo 5: ferrofluido ----------
const ferroGroup = new THREE.Group();
const ferroRim = new THREE.Color(0xe6_f0_f7);
const ferroSpikeC = new THREE.Color(0xb0_26_ff);
const ferroUniforms = {
  uTime: { value: 0 },
  uSpike: { value: 0 },
  uChrome: { value: ferroRim },
  uPurple: { value: ferroSpikeC },
};
const ferroMat = new THREE.ShaderMaterial({
  uniforms: ferroUniforms,
  vertexShader: `
    uniform float uTime; uniform float uSpike;
    varying vec3 vN; varying vec3 vV; varying float vD;
    ${SNOISE}
    void main(){
      float n = snoise(normalize(position) * 3.0 + uTime * 0.45);
      float sp = pow(max(n, 0.0), 3.0) * uSpike;
      vD = sp;
      vec3 p = position + normal * sp * 1.7;
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      vN = normalMatrix * normal;
      vV = -mv.xyz;
      gl_Position = projectionMatrix * mv;
    }`,
  fragmentShader: `
    uniform vec3 uChrome; uniform vec3 uPurple;
    varying vec3 vN; varying vec3 vV; varying float vD;
    void main(){
      vec3 n = normalize(vN);
      vec3 v = normalize(vV);
      float fres = pow(1.0 - max(dot(n, v), 0.0), 3.6);
      vec3 c = mix(vec3(0.015, 0.02, 0.04), uChrome, fres * 0.65);
      c += uPurple * vD * 0.35;
      gl_FragColor = vec4(c, 1.0);
    }`,
});
ferroGroup.add(new THREE.Mesh(new THREE.IcosahedronGeometry(2.0, 48), ferroMat));
scene.add(ferroGroup);
let ferroX = 0;
let ferroV = 0;

// ---------- modo 11: ambience (plasma zen WMP) ----------
const ambGroup = new THREE.Group();
const ambUniforms = {
  uTime: { value: 0 },
  uBass: { value: 0 },
  uChrome: { value: CHROME },
  uGreen: { value: GREEN },
  uPurple: { value: PURPLE },
};
const ambQuad = new THREE.Mesh(
  new THREE.PlaneGeometry(16, 10),
  new THREE.ShaderMaterial({
    uniforms: ambUniforms,
    vertexShader:
      "varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `
      uniform float uTime; uniform float uBass;
      uniform vec3 uChrome; uniform vec3 uGreen; uniform vec3 uPurple;
      varying vec2 vUv;
      void main(){
        vec2 p = (vUv - 0.5) * 3.0;
        float t2 = uTime * 0.34;
        float v = sin(p.x * 1.8 + t2)
                + sin(p.y * 2.1 - t2 * 0.8)
                + sin((p.x + p.y) * 1.5 + t2 * 0.6)
                + sin(length(p) * 2.6 - t2 * 1.1);
        v *= 0.25;
        vec3 c = mix(uPurple * 0.35, uGreen * 0.8, smoothstep(-0.6, 0.7, v));
        c = mix(c, uChrome, smoothstep(0.55, 0.95, v) * 0.5);
        c *= 0.28 + uBass * 0.55;
        gl_FragColor = vec4(c, 1.0);
      }`,
  })
);
ambGroup.add(ambQuad);
scene.add(ambGroup);

// ---------- detector de batida ----------
let beatCool = 0;
let prevBassFast = 0;
let bassAvg = 0;
let framesSinceBeat = 999;
let beat = false;

// ---------- textura de espectro (shaders leem o FFT direto) ----------
const fftData = new Uint8Array(512);
const fftTex = new THREE.DataTexture(fftData, 512, 1, THREE.RedFormat, THREE.UnsignedByteType);
fftTex.minFilter = THREE.LinearFilter;
fftTex.magFilter = THREE.LinearFilter;
fftTex.needsUpdate = true;
const FS_VERT =
  "varying vec2 vUv; void main(){vUv=uv; gl_Position=vec4(position.xy,0.,1.);}";

// ---------- modo: nebulosa (partículas em campo de curl noise) ----------
const NEB = 150000;
const nebGroup = new THREE.Group();
const nebUniforms = {
  uTime: { value: 0 },
  uBass: { value: 0 },
  uMid: { value: 0 },
  uHigh: { value: 0 },
  uFFT: { value: fftTex },
  uPx: { value: renderer.getPixelRatio() },
  uFlow: { value: 0 },
  uSpinPh: { value: 0 },
  uWaveR: { value: 9 },
  uWaveA: { value: 0 },
  uChrome: { value: CHROME },
  uGreen: { value: GREEN },
  uPurple: { value: PURPLE },
};
{
  const pos = new Float32Array(NEB * 3);
  const rnd = new Float32Array(NEB);
  for (let i = 0; i < NEB; i++) {
    let x, y, z;
    if (i % 3 === 0) {
      // disco fino, cara de galáxia
      const r = 1.2 + Math.random() * 2.6;
      const a = Math.random() * Math.PI * 2;
      x = Math.cos(a) * r;
      y = (Math.random() - 0.5) * 0.15;
      z = Math.sin(a) * r;
    } else {
      // núcleo esférico
      const r = 2.4 * Math.cbrt(Math.random());
      const u = Math.random() * 2 - 1;
      const a = Math.random() * Math.PI * 2;
      const s = Math.sqrt(1 - u * u);
      x = s * Math.cos(a) * r;
      y = u * r;
      z = s * Math.sin(a) * r;
    }
    pos[i * 3] = x;
    pos[i * 3 + 1] = y;
    pos[i * 3 + 2] = z;
    rnd[i] = Math.random();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.BufferAttribute(pos, 3));
  geo.setAttribute("aRnd", new THREE.BufferAttribute(rnd, 1));
  const mat = new THREE.ShaderMaterial({
    uniforms: nebUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      uniform float uTime; uniform float uBass; uniform float uMid; uniform float uHigh;
      uniform sampler2D uFFT; uniform float uPx;
      uniform float uFlow; uniform float uSpinPh; uniform float uWaveR; uniform float uWaveA;
      uniform vec3 uChrome; uniform vec3 uGreen; uniform vec3 uPurple;
      attribute float aRnd;
      varying vec3 vC; varying float vA;
      ${SNOISE}
      vec3 pot(vec3 p){ return vec3(snoise(p), snoise(p + vec3(31.4, 7.1, 0.0)), snoise(p + vec3(0.0, 47.2, 13.7))); }
      vec3 curl(vec3 p){
        const float e = 0.12;
        vec3 dx = vec3(e,0,0), dy = vec3(0,e,0), dz = vec3(0,0,e);
        vec3 px0 = pot(p - dx), px1 = pot(p + dx);
        vec3 py0 = pot(p - dy), py1 = pot(p + dy);
        vec3 pz0 = pot(p - dz), pz1 = pot(p + dz);
        return vec3(
          (py1.z - py0.z) - (pz1.y - pz0.y),
          (pz1.x - pz0.x) - (px1.z - px0.z),
          (px1.y - px0.y) - (py1.x - py0.x)) / (2.0 * e);
      }
      void main(){
        vec3 p = position;
        float r0 = length(p);
        // gira o disco devagar; o centro anda mais rápido
        float ang = uSpinPh / (0.6 + r0 * 0.5);
        float c = cos(ang), s = sin(ang);
        p.xz = mat2(c, -s, s, c) * p.xz;
        vec3 flow = curl(p * 0.42 + vec3(uFlow * 0.12, uFlow * 0.08, aRnd * 0.3));
        p += flow * (0.09 + uBass * 0.32 + uMid * 0.1);
        // onda de choque da batida atravessando o disco
        float wv = exp(-pow(r0 - uWaveR, 2.0) * 5.0) * uWaveA;
        p += normalize(p + 1e-4) * wv * 0.55;
        // o disco ondula com os médios, como tecido
        p.y += sin(r0 * 1.6 - uFlow * 1.4) * (0.06 + uMid * 0.35) + sin(p.x * 1.2 + uFlow) * uBass * 0.12;
        // cada partícula ouve uma faixa do espectro conforme a distância do centro
        float band = clamp(r0 / 3.8, 0.0, 1.0);
        float amp = texture2D(uFFT, vec2(0.01 + band * 0.55, 0.5)).r;
        p *= 1.0 + amp * amp * 0.18;
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        float sz = 0.9 + amp * 2.6 + step(0.985, aRnd) * (1.5 + uHigh * 6.0);
        gl_PointSize = sz * uPx * 7.0 / -mv.z;
        vec3 col = mix(uPurple, uGreen, smoothstep(0.2, 0.9, band + flow.y * 0.15));
        col = mix(col, uChrome, amp * amp);
        vC = col;
        vA = 0.1 + amp * 0.4;
      }`,
    fragmentShader: `
      varying vec3 vC; varying float vA;
      void main(){
        float d = length(gl_PointCoord - 0.5);
        float a = smoothstep(0.5, 0.0, d);
        gl_FragColor = vec4(vC * a * vA, 1.0);
      }`,
  });
  const pts = new THREE.Points(geo, mat);
  pts.frustumCulled = false;
  nebGroup.add(pts);
}
scene.add(nebGroup);

// ---------- modo: portal (túnel de gyroid em raymarching) ----------
const portalGroup = new THREE.Group();
const portalUniforms = {
  uTime: { value: 0 },
  uTravel: { value: 0 },
  uBass: { value: 0 },
  uMid: { value: 0 },
  uHigh: { value: 0 },
  uBeat: { value: 0 },
  uRes: { value: new THREE.Vector2(innerWidth, innerHeight) },
  uFFT: { value: fftTex },
  uPal0: { value: PAL[0] },
  uPal1: { value: PAL[1] },
  uPal2: { value: PAL[2] },
  uPal3: { value: PAL[3] },
};
{
  const quad = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: portalUniforms,
      depthWrite: false,
      depthTest: false,
      vertexShader: FS_VERT,
      fragmentShader: `
        uniform float uTime; uniform float uTravel; uniform float uBass;
        uniform float uMid; uniform float uHigh; uniform float uBeat;
        uniform vec2 uRes; uniform sampler2D uFFT;
        uniform vec3 uPal0; uniform vec3 uPal1; uniform vec3 uPal2; uniform vec3 uPal3;
        varying vec2 vUv;
        vec3 pal(float t){
          t = fract(t) * 4.0;
          vec3 c = mix(uPal0, uPal1, smoothstep(0.0, 1.0, t));
          c = mix(c, uPal2, smoothstep(1.0, 2.0, t));
          c = mix(c, uPal3, smoothstep(2.0, 3.0, t));
          return mix(c, uPal0, smoothstep(3.0, 4.0, t));
        }
        mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
        vec2 path(float z){ return vec2(sin(z * 0.17) * 1.6, cos(z * 0.13) * 1.1); }
        float gyr(vec3 p){ return dot(sin(p), cos(p.yzx)); }
        float side;
        float map(vec3 p){
          vec2 w = p.xy - path(p.z);
          // torção em espiral ao longo do túnel: o que dá o efeito hipnótico
          vec3 q = p;
          q.xy = path(p.z) + rot(p.z * 0.11 + uTime * 0.25) * w;
          float gv = gyr(q * 1.25);
          side = gv;
          float g = abs(gv) / 1.25 - (0.05 + uBass * 0.1);
          return max(g, 1.0 + uBass * 0.25 - length(w));
        }
        void main(){
          vec2 uv = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
          float z = uTravel;
          vec3 ro = vec3(path(z), z);
          vec3 ta = vec3(path(z + 1.5), z + 1.5);
          vec3 fw = normalize(ta - ro);
          vec3 rt = normalize(cross(vec3(sin(uTime * 0.1) * 0.3, 1.0, 0.0), fw));
          vec3 up = cross(fw, rt);
          // a câmera gira devagar em volta do eixo (roll)
          uv *= rot(uTime * 0.06 + sin(uTime * 0.13) * 0.4);
          vec3 rd = normalize(fw * (1.05 - uBass * 0.25) + uv.x * rt + uv.y * up);
          float t = 0.0;
          vec3 glow = vec3(0.0);
          for (int i = 0; i < 90; i++) {
            vec3 p = ro + rd * t;
            float d = map(p);
            // bandas de cor andando pelo túnel; cada uma ouve uma faixa
            float k = p.z * 0.06 - uTime * 0.12;
            float amp = texture2D(uFFT, vec2(0.01 + fract(k) * 0.5, 0.5)).r;
            // as duas folhas da gyroid ganham cores opostas da paleta
            vec3 c = pal(k + (side > 0.0 ? 0.0 : 0.5));
            float stripe = 0.6 + 0.4 * sin(p.z * 3.0 - uTime * 4.0 + atan(p.y - path(p.z).y, p.x - path(p.z).x) * 3.0);
            glow += c * (0.014 + amp * amp * 0.05) * stripe / (1.0 + abs(d) * 22.0);
            if (d < 0.002) break;
            t += d * 0.8;
            if (t > 28.0) break;
          }
          vec3 col = glow * (0.75 + uMid * 0.9);
          col *= exp(-t * 0.07) * 1.5 + 0.2;
          // fim do túnel: núcleo que troca de cor e acende na batida
          col += pal(uTime * 0.05 + 0.25) * (0.03 + uBeat * 0.3) / (0.04 + dot(uv, uv) * 5.0) * 0.06;
          // tonemap que preserva saturação (não lava pro branco)
          float mx = max(max(col.r, col.g), col.b);
          col = col / (1.0 + mx) * 1.35;
          col = pow(col, vec3(0.9));
          gl_FragColor = vec4(col, 1.0);
        }`,
    })
  );
  quad.frustumCulled = false;
  portalGroup.add(quad);
}
scene.add(portalGroup);
let portalBeat = 0;
addEventListener("resize", () => portalUniforms.uRes.value.set(innerWidth, innerHeight));


// ---------- modos psy: shaders de tela cheia ----------
// paleta fluorescente (luz negra); C gira o matiz via uHue
const PSY_HEAD = `
  uniform float uTime; uniform float uTravel; uniform float uBass; uniform float uMid;
  uniform float uHigh; uniform float uBeat; uniform float uHue; uniform vec2 uRes;
  uniform sampler2D uFFT; uniform float uP; uniform float uQ;
  uniform float uSym; uniform float uSpin; uniform float uRipple; uniform float uRippleA;
  uniform float uKick; uniform float uKickA; uniform float uChase; uniform float uArms;
  varying vec2 vUv;
  #define PI 3.14159265
  mat2 rot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
  uniform vec3 uPal0; uniform vec3 uPal1; uniform vec3 uPal2; uniform vec3 uPal3;
  uniform float uSeed;
  vec3 uv3(float t){
    // ciclo pelas 4 cores da paleta atual (C troca)
    t = fract(t + uHue);
    vec3 a = uPal0, b = uPal1, c = uPal2, d = uPal3;
    float k = t * 4.0;
    vec3 col = mix(a, b, smoothstep(0.0, 1.0, k));
    col = mix(col, c, smoothstep(1.0, 2.0, k));
    col = mix(col, d, smoothstep(2.0, 3.0, k));
    col = mix(col, a, smoothstep(3.0, 4.0, k));
    return col;
  }
  float fft(float x){ return texture2D(uFFT, vec2(clamp(x, 0.0, 1.0), 0.5)).r; }
`;
const psyModes = [];
function makePsy(fragBody) {
  const group = new THREE.Group();
  const u = {
    uTime: { value: 0 },
    uTravel: { value: 0 },
    uBass: { value: 0 },
    uMid: { value: 0 },
    uHigh: { value: 0 },
    uBeat: { value: 0 },
    uHue: { value: 0 },
    uSeed: { value: 0 },
    uPal0: { value: PAL[0] },
    uPal1: { value: PAL[1] },
    uPal2: { value: PAL[2] },
    uPal3: { value: PAL[3] },
    uSym: { value: 8 },
    uSpin: { value: 0 },
    uRipple: { value: 0 },
    uRippleA: { value: 0 },
    uKick: { value: 0 },
    uKickA: { value: 0 },
    uChase: { value: 0 },
    uArms: { value: 12 },
    uP: { value: 6 },
    uQ: { value: 4 },
    uRes: { value: new THREE.Vector2(innerWidth, innerHeight) },
    uFFT: { value: fftTex },
  };
  const quad = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: u,
      depthWrite: false,
      depthTest: false,
      vertexShader: FS_VERT,
      fragmentShader: PSY_HEAD + fragBody,
    })
  );
  quad.frustumCulled = false;
  group.add(quad);
  scene.add(group);
  const m = { group, u, speed: 1 };
  psyModes.push(m);
  return m;
}
addEventListener("resize", () => {
  for (const m of psyModes) m.u.uRes.value.set(innerWidth, innerHeight);
});

// goa: voo volumétrico num fractal kaliset (p = |p|/|p|² - k)
const goaMode = makePsy(`
  uniform vec2 uC; uniform float uRot; uniform float uZoom; uniform float uFold; uniform vec2 uPan;
  void main(){
    vec2 uv = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    float r = length(uv);
    float a = atan(uv.y, uv.x) + uRot;
    float sg = 2.0 * PI / floor(uFold + 0.5);
    a = mod(a, sg);
    a = abs(a - sg * 0.5);
    vec2 p = vec2(cos(a), sin(a)) * r;
    p = p * (uZoom - uBeat * 0.1) + uPan;
    vec2 c = uC + vec2(uMid * 0.04, uBass * 0.03);
    vec3 col = vec3(0.0);
    for (int i = 0; i < 11; i++) {
      p = abs(p) / dot(p, p) - c;
      float fi = float(i);
      float dl = min(abs(p.x), abs(p.y));
      float dc = abs(length(p) - 0.45);
      // pesos suaves: filamentos contínuos, sem cintilar
      float w = exp(-dl * 45.0) * 0.16 + exp(-dc * 30.0) * 0.08;
      float amp = fft(0.03 + fi * 0.045);
      float fade = exp(-fi * 0.28);
      col += uv3(fi * 0.09 + uTime * 0.02 + r * 0.4) * w * (0.45 + amp * 1.5) * fade;
    }
    col *= 0.85 + uBass * 0.4;
    // onda de luz saindo do centro a cada batida
    col *= 1.0 + uRippleA * exp(-abs(r - uRipple * 0.08) * 9.0) * 1.4;
    col += uv3(0.5) * (0.04 + uBeat * 0.35) / (0.02 + r * r * 45.0) * 0.07;
    float mx = max(max(col.r, col.g), col.b);
    col = col / (1.0 + mx) * 1.3;
    gl_FragColor = vec4(col, 1.0);
  }`);
goaMode.speed = 1.2;
Object.assign(goaMode.u, {
  uC: { value: new THREE.Vector2(0.56, 0.62) },
  uRot: { value: 0 },
  uZoom: { value: 1.7 },
  uFold: { value: 6 },
  uPan: { value: new THREE.Vector2() },
});
// formas do fractal (constante do kaliset): cada uma é um desenho diferente
const GOA_SHAPES = [[0.56, 0.62], [0.82, 0.48], [0.45, 0.86], [0.7, 0.7], [0.98, 0.36], [0.38, 0.55], [0.62, 0.95]];
const GOA_FOLDS = [6, 8, 5, 12, 7, 10];
const goaSt = { shape: 0, tc: new THREE.Vector2(0.56, 0.62), kick: new THREE.Vector2(), dir: 1, rotV: 0, fold: 6, zoomK: 0 };

// hiperbólico: tesselação {p,q} no disco de Poincaré (Escher/DMT)
const hypMode = makePsy(`
  vec2 cmul(vec2 a, vec2 b){ return vec2(a.x * b.x - a.y * b.y, a.x * b.y + a.y * b.x); }
  vec2 cdiv(vec2 a, vec2 b){ return cmul(a, vec2(b.x, -b.y)) / dot(b, b); }
  vec2 cj(vec2 a){ return vec2(a.x, -a.y); }
  void main(){
    vec2 uv = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    float zoom = 1.7 * (1.0 - uBeat * 0.035);
    vec2 z = uv * zoom;
    float r0 = length(z);
    float px = zoom / uRes.y;
    if (r0 >= 1.0) {
      float rim = exp(-(r0 - 1.0) * 26.0);
      gl_FragColor = vec4(uv3(uTime * 0.05) * rim * (0.2 + uBass * 0.5), 1.0);
      return;
    }
    const vec2 ONE = vec2(1.0, 0.0);
    // giro hiperbólico em volta de um ponto que passeia: o plano inteiro rodopia
    vec2 c0 = 0.4 * vec2(cos(uTime * 0.071), sin(uTime * 0.053));
    float k0 = 1.0 - dot(c0, c0);
    vec2 den = ONE - cmul(cj(c0), z);
    float sc = k0 / dot(den, den);
    z = cdiv(z - c0, den);
    z *= rot(uSpin);
    den = ONE + cmul(cj(c0), z);
    sc *= k0 / dot(den, den);
    z = cdiv(z + c0, den);
    // tranco: translação hiperbólica na batida, cada vez numa direção
    vec2 kw = uKick * 0.32 * vec2(cos(uKickA), sin(uKickA));
    float kk = 1.0 - dot(kw, kw);
    den = ONE - cmul(cj(kw), z);
    sc *= kk / dot(den, den);
    z = cdiv(z - kw, den);
    float a = PI / uP, b = PI / uQ;
    float cx = 1.0 / sqrt(1.0 - pow(sin(a) / cos(b), 2.0));
    float R = cx * sin(a) / cos(b);
    vec2 c = vec2(cx, 0.0);
    float n = 0.0, par = 0.0;
    for (int i = 0; i < 40; i++) {
      float ang = atan(z.y, z.x);
      float m = floor(ang / (2.0 * a));
      ang -= m * 2.0 * a;
      if (ang > a) { ang = 2.0 * a - ang; par += 1.0; }
      par += m;
      z = length(z) * vec2(cos(ang), sin(ang));
      vec2 dz = z - c;
      float d2 = dot(dz, dz);
      if (d2 < R * R) {
        z = c + dz * (R * R / d2);
        sc *= R * R / d2;
        n += 1.0;
        par += 1.0;
      } else break;
    }
    float dEdge = abs(length(z - c) - R) / sc / px;
    float dMir = min(abs(z.y), abs(dot(z, vec2(-sin(a), cos(a))))) / sc / px;
    float amp = fft(0.02 + mod(n, 12.0) * 0.035);
    // onda de cor correndo de geração em geração
    float wave = 0.5 + 0.5 * sin(n * 0.8 - uTravel * 3.0);
    // onda de luz que sai do centro a cada batida
    float rip = exp(-pow(n - uRipple, 2.0) * 0.7) * uRippleA;
    float shade = mod(par, 2.0) < 1.0 ? 1.0 : 0.4;
    vec3 cell = uv3(n * 0.09 + uTime * 0.05) * (0.02 + amp * amp * 0.25 + wave * 0.07 + rip * 0.35) * shade;
    vec3 edge = uv3(n * 0.09 + 0.5 + uTime * 0.05);
    vec3 col = cell;
    col += edge * (0.8 + rip * 2.0 + uBeat * 0.8) / (1.0 + dEdge * dEdge * 1.2);
    col += edge * (0.04 + uHigh * 0.25) / (1.0 + dMir * dMir * 2.0);
    col *= smoothstep(1.0, 0.85, r0) * 0.85 + 0.15;
    col = 1.0 - exp(-col * 1.2);
    gl_FragColor = vec4(col, 1.0);
  }`);
const HYP_SETS = [
  [6, 4],
  [7, 3],
  [5, 5],
  [8, 3],
];
let hypBeats = 0;

// espiral: form constants (favos hexagonais em log-polar, túnel infinito)
const spiMode = makePsy(`
  vec4 hexg(vec2 p){
    const vec2 s = vec2(1.0, 1.7320508);
    vec2 a = mod(p, s) - s * 0.5;
    vec2 b = mod(p - s * 0.5, s) - s * 0.5;
    vec2 g = dot(a, a) < dot(b, b) ? a : b;
    return vec4(g, p - g);
  }
  float hexd(vec2 g){ g = abs(g); return max(dot(g, vec2(0.5, 0.8660254)), g.x); }
  vec3 layer(vec2 uv, float arms, float twist, float spd, float hueOff){
    float r = length(uv);
    float th = atan(uv.y, uv.x);
    vec2 q = vec2(th * arms / (2.0 * PI), log(r) * arms / (2.0 * PI));
    q.x += q.y * twist;
    q.y -= uTravel * spd;
    vec4 h = hexg(q * vec2(1.0, 1.0));
    float e = 0.5 - hexd(h.xy);
    // fileira acesa que avança uma casa por batida (corre pra dentro do túnel)
    float row = floor(h.w / 1.7320508 + 0.5);
    float lit = pow(max(0.0, cos((row + uChase) * 2.0 * PI / 6.0)), 8.0);
    float id = h.z * 0.37 + h.w * 0.21;
    float amp = fft(0.02 + fract(id * 0.13) * 0.45);
    // largura das linhas em pixels: a escala log-polar encolhe perto do centro
    float px = arms / (2.0 * PI) / (r * uRes.y);
    float line = smoothstep(px * 2.5, 0.0, e);
    vec3 base = uv3(id * 0.05 + hueOff + uTime * 0.02);
    vec3 col = base * line * (0.9 + uBeat * 1.2);
    col += base * smoothstep(0.18, 0.5, e) * amp * amp * 0.9;
    col += uv3(id * 0.05 + hueOff + 0.5) * smoothstep(0.05, 0.4, e) * lit * (0.5 + uBass * 0.8);
    col += uv3(id * 0.05 + hueOff + 0.5) * smoothstep(0.08, 0.0, abs(e - 0.22)) * uHigh * 0.8;
    return col * smoothstep(0.0, 0.12, r);
  }
  void main(){
    vec2 uv = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    uv *= rot(uTime * 0.05);
    vec3 col = layer(uv, floor(uArms + 0.5), 1.0 + uBass * 0.6, 0.9, 0.0);
    col += layer(uv * rot(1.3), 7.0, -1.0, 0.55, 0.33) * 0.35;
    // brilho central na batida
    col += uv3(0.75) * (0.04 + uBeat * 0.3) / (0.02 + dot(uv, uv) * 30.0) * 0.06;
    col = 1.0 - exp(-col * 1.3);
    gl_FragColor = vec4(col, 1.0);
  }`);
let psyBeat = 0;
let psyRipple = 0;
let psyKick = 0;
let psyKickA = 0;
let psyChase = 0;
let psyChaseT = 0;
let psyArms = 12;
let psyRippleA = 0;

// yantra: Sri Yantra — 9 triângulos entrelaçados (4 Shiva ▲, 5 Shakti ▼),
// círculos, lótus de 8 e 16 pétalas e bhupura (quadrado com 4 portais).
// Cada camada acende com uma faixa do espectro; bindu pulsa na batida.
const yantraMode = makePsy(`
  float seg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0); return length(pa - ba * h); }
  float tri(vec2 p, float by, float ay){
    float hw = abs(ay - by) * 0.6;
    vec2 A = vec2(0.0, ay), B = vec2(-hw, by), C = vec2(hw, by);
    return min(min(seg(p, A, B), seg(p, B, C)), seg(p, C, A));
  }
  float box(vec2 p, vec2 b){ vec2 d = abs(p) - b; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0); }
  float bhupura(vec2 p, float s){
    float g = 0.16, w = 0.3;
    float d = box(p, vec2(s));
    d = min(d, box(p - vec2(0.0, s + g * 0.5), vec2(w, g)));
    d = min(d, box(p + vec2(0.0, s + g * 0.5), vec2(w, g)));
    d = min(d, box(p - vec2(s + g * 0.5, 0.0), vec2(g, w)));
    d = min(d, box(p + vec2(s + g * 0.5, 0.0), vec2(g, w)));
    return d;
  }
  float petals(vec2 p, float n, float r0, float h, float spin){
    float r = length(p);
    float a = atan(p.y, p.x) + spin;
    float f = r0 + h * pow(1.0 - abs(sin(a * n * 0.5)), 1.6);
    float f2 = r0 + h * 0.55 * pow(1.0 - abs(sin(a * n * 0.5)), 1.6);
    return min(abs(r - f), abs(r - f2)) * 0.8;
  }
  float gpx;
  vec3 ink(float d, vec3 c, float k){
    float core = smoothstep(gpx * 1.6, 0.0, d);
    float halo = exp(-d / (gpx * 9.0)) * 0.22;
    return c * (core + halo) * k;
  }
  vec3 yantra(vec2 p, float pxs, float hue, float spin){
    gpx = pxs;
    vec3 col = vec3(0.0);
    // ▲ (Shiva) e ▼ (Shakti) respiram em contrafase
    float br = sin(uTime * 1.7) * 0.035 * (0.4 + uMid);
    vec2 pu = vec2(p.x, p.y / (1.0 + br));
    vec2 pd = vec2(p.x, p.y / (1.0 - br));
    col += ink(tri(pu, -0.86, 0.78), uv3(hue + 0.00), 0.4 + fft(0.04) * 1.4);
    col += ink(tri(pu, -0.56, 0.62), uv3(hue + 0.06), 0.4 + fft(0.07) * 1.4);
    col += ink(tri(pu, -0.30, 0.44), uv3(hue + 0.12), 0.4 + fft(0.10) * 1.4);
    col += ink(tri(pu, -0.10, 0.26), uv3(hue + 0.18), 0.4 + fft(0.13) * 1.4);
    col += ink(tri(pd, 0.86, -0.82), uv3(hue + 0.25), 0.4 + fft(0.16) * 1.4);
    col += ink(tri(pd, 0.58, -0.66), uv3(hue + 0.31), 0.4 + fft(0.20) * 1.4);
    col += ink(tri(pd, 0.40, -0.46), uv3(hue + 0.37), 0.4 + fft(0.24) * 1.4);
    col += ink(tri(pd, 0.20, -0.30), uv3(hue + 0.43), 0.4 + fft(0.28) * 1.4);
    col += ink(tri(pd, 0.02, -0.14), uv3(hue + 0.49), 0.4 + fft(0.32) * 1.4);
    float r = length(p);
    col += ink(abs(r - 1.0), uv3(hue + 0.55), 0.5 + uBass * 0.8);
    col += ink(abs(r - 1.06), uv3(hue + 0.6), 0.35);
    col += ink(petals(p, 8.0, 1.06, 0.36, spin), uv3(hue + 0.66), 0.45 + fft(0.38) * 1.2);
    col += ink(abs(r - 1.44), uv3(hue + 0.7), 0.35);
    col += ink(petals(p, 16.0, 1.44, 0.26, -spin * 0.8), uv3(hue + 0.76), 0.45 + fft(0.45) * 1.2);
    col += ink(abs(r - 1.72), uv3(hue + 0.8), 0.3 + uMid * 0.6);
    float bh = bhupura(p, 1.9);
    col += ink(abs(bh), uv3(hue + 0.88), 0.5 + uHigh * 0.9);
    col += ink(abs(bh - 0.07), uv3(hue + 0.92), 0.35);
    col += ink(abs(bh - 0.14), uv3(hue + 0.96), 0.25);
    return col;
  }
  void main(){
    vec2 uv = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    vec3 col = vec3(0.0);
    // Droste: cada yantra mora dentro do bindu do anterior; o zoom nunca acaba
    float K = 7.0;
    float f = fract(uTravel * 0.06);
    float base = 0.2 * pow(K, f);
    for (int k = 0; k < 3; k++) {
      float fk = float(k);
      float S = base / pow(K, fk) * (1.0 + uBeat * 0.02);
      float fade = k == 0 ? 1.0 - smoothstep(0.55, 1.0, f) : 1.0;
      // pequenos demais viram borrão: só aparecem conforme crescem
      fade *= smoothstep(0.025, 0.14, S);
      float dir = mod(fk, 2.0) < 1.0 ? 1.0 : -1.0;
      vec2 q = uv * rot(dir * uSpin * 0.3);
      col += yantra(q / S, 1.0 / (uRes.y * S), fk * 0.17 + uTime * 0.02, uSpin) * fade;
    }
    // anel de 8 yantras pequenos orbitando
    float rr = length(uv);
    float ra = atan(uv.y, uv.x) - uSpin * 0.6;
    float segA = 2.0 * PI / 8.0;
    float ai = floor(ra / segA);
    float al = mod(ra, segA) - segA * 0.5;
    vec2 lp = vec2(cos(al), sin(al)) * rr - vec2(0.43, 0.0);
    float s2 = 0.062 * (1.0 + uBeat * 0.25);
    // longe do centro (raio > 0,3) pra não embolar com o yantra principal
    col += yantra(lp * rot(uSpin * 2.0) / s2, 1.0 / (uRes.y * s2), ai * 0.125, -uSpin * 2.0) * (0.12 + uMid * 0.3);
    // bindu
    col += uv3(0.3 + uTime * 0.03) * (0.06 + uBeat * 0.5) / (0.02 + rr * rr * 400.0) * 0.2;
    col = 1.0 - exp(-col * 1.15);
    gl_FragColor = vec4(col, 1.0);
  }`);

// kolam/rangoli: curvas em volta de uma grade de pontos (pulli), em simetria
// de 8. O traçado se reconfigura a cada 16 batidas; luz corre pelas linhas.
const kolamMode = makePsy(`
  float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)) + uSeed * 17.13) * 43758.5453); }
  void main(){
    vec2 uv = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    float r = length(uv);
    // anéis nascem no centro e fluem pra fora
    float ringPos = r * 7.0 - uTravel * 0.35;
    float ring = floor(ringPos);
    float dirR = mod(ring, 2.0) < 1.0 ? 1.0 : -1.0;
    float a = atan(uv.y, uv.x) + dirR * uSpin * (1.0 + mod(ring, 3.0) * 0.35);
    float segA = 2.0 * PI / uSym;
    a = mod(a, segA);
    a = abs(a - segA * 0.5);
    vec2 p = vec2(cos(a), sin(a)) * r;
    float N = 9.0 * (1.0 - uBeat * 0.05 + sin(uTime * 0.31) * 0.05);
    vec2 q = p * N * rot(PI * 0.25);
    vec2 id = floor(q);
    vec2 f = fract(q);
    // as curvas se refazem em ondas que passam pela grade
    if (h21(id) > 0.5 + 0.45 * sin(uTime * 0.9 + length(id) * 0.7)) f.x = 1.0 - f.x;
    float d1 = abs(length(f) - 0.5);
    float d2 = abs(length(f - 1.0) - 0.5);
    float d = min(d1, d2);
    float ang = d1 < d2 ? atan(f.y, f.x) : atan(1.0 - f.y, 1.0 - f.x);
    float px = N / uRes.y;
    float amp = fft(0.03 + mod(ring + 40.0, 8.0) * 0.05);
    vec3 c = uv3(ring * 0.13 + uTime * 0.03);
    float line = smoothstep(px * 2.0, 0.0, d - 0.035);
    float halo = exp(-d / (px * 6.0)) * 0.25;
    float flow = 0.5 + 0.5 * sin(ang * 6.0 - uTravel * 6.0 + ring * 1.7);
    vec3 col = c * (line * (0.5 + amp * 1.4) * flow + halo * (0.35 + amp));
    float dot_ = length(fract(q) - 0.5);
    col += uv3(ring * 0.13 + 0.5) * smoothstep(px * 2.5, 0.0, dot_ - 0.06) * (0.5 + uHigh * 1.2);
    // divisória entre anéis (cara de mostrador girando)
    float sep = abs(fract(ringPos) - 0.5) * 2.0;
    col += uv3(ring * 0.13 + 0.25) * smoothstep(1.0 - 14.0 * px, 1.0, sep) * (0.4 + uBass);
    col *= smoothstep(0.78, 0.6, r);
    col += uv3(0.0) * (0.03 + uBeat * 0.3) / (0.01 + r * r * 60.0) * 0.1;
    col = 1.0 - exp(-col * 1.3);
    gl_FragColor = vec4(col, 1.0);
  }`);



// ---------- texturas desenhadas (GLSL compartilhado) ----------
// cada uma devolve vec2(linhas 0..1, campo 0..1 pra cor). Linhas finas e fundo escuro (projetor).
const TEX_LIB = `
  float txh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  vec2 txh2(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
  mat2 txrot(float a){ float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }
  float txn(vec2 p){
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(txh(i), txh(i + vec2(1.0, 0.0)), f.x), mix(txh(i + vec2(0.0, 1.0)), txh(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float txfbm(vec2 p){
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 4; i++) { v += a * txn(p); p = p * 2.03 + 17.1; a *= 0.5; }
    return v;
  }
  float txr(float x, float w){ return smoothstep(w, 0.0, abs(fract(x + 0.5) - 0.5)); }
  // 0 mármore psicodélico: domain warp com veios
  vec2 texMarmore(vec2 p, float t){
    vec2 q = vec2(txfbm(p * 1.2 + t * 0.05), txfbm(p * 1.2 + 5.2 - t * 0.04));
    vec2 r = vec2(txfbm(p * 1.2 + 3.0 * q + 1.7 + t * 0.08), txfbm(p * 1.2 + 3.0 * q + 9.2));
    float v = txfbm(p * 1.2 + 3.0 * r);
    return vec2(txr(v * 9.0, 0.06) + txr(v * 27.0, 0.05) * 0.25, v);
  }
  // 1 bandhani: pontinhos amarrados do tingimento indiano, em manchas
  vec2 texBandhani(vec2 p, float t, float beat){
    vec2 s = vec2(1.0, 1.7320508);
    vec2 g = p * 9.0;
    vec2 a = mod(g, s) - s * 0.5, b = mod(g - s * 0.5, s) - s * 0.5;
    vec2 c = dot(a, a) < dot(b, b) ? a : b;
    vec2 id = g - c;
    float r = length(c);
    float ring = smoothstep(0.035, 0.0, abs(r - 0.27 - beat * 0.05));
    float dt = smoothstep(0.09, 0.06, r);
    float fld = txfbm(id * 0.12 + t * 0.06);
    float on = smoothstep(0.5, 0.56, fld);
    float ring2 = smoothstep(0.025, 0.0, abs(r - 0.42)) * on;
    return vec2((ring * 1.4 + dt * 2.0 + ring2 * 0.8) * (0.12 + 1.4 * on), fld * 1.6 + on * 0.3);
  }
  // 2 xilogravura: hachuras que engrossam com a sombra, direção muda por faixa
  vec2 texXilo(vec2 p, float t){
    float sh = txfbm(p * 1.4 + t * 0.03);
    sh = 0.5 + 0.5 * sin(length(p) * 6.0 - t * 0.6 + sh * 7.0);
    float ang = floor(sh * 3.0) * 1.047 + 0.6;
    float x = dot(p, vec2(cos(ang), sin(ang))) * 42.0;
    float w = mix(0.015, 0.11, sh);
    return vec2(smoothstep(w + 0.05, w, abs(fract(x) - 0.5)) * 0.38, sh);
  }
  // 3 escamas: voronoi com brilho em cada placa
  vec2 texEscamas(vec2 p, float t, float beat){
    vec2 g = p * 6.0;
    vec2 i = floor(g), f = fract(g);
    float d1 = 8.0, d2 = 8.0;
    vec2 best = i;
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 o = vec2(float(x), float(y));
      vec2 h = txh2(i + o);
      h = 0.5 + 0.4 * sin(t * 0.3 + 6.2831 * h);
      vec2 rr = o + h - f;
      float d = dot(rr, rr);
      if (d < d1) { d2 = d1; d1 = d; best = i + o; } else if (d < d2) d2 = d;
    }
    float e = sqrt(d2) - sqrt(d1);
    float hl = smoothstep(0.45, 0.0, sqrt(d1)) * 0.1 * (0.4 + beat);
    return vec2(smoothstep(0.07, 0.0, e) + hl, txh(best));
  }
  // 4 filigrana: rosetas de 8 pétalas girando em xadrez, losangos entre elas
  vec2 texFiligrana(vec2 p, float t, float spin){
    vec2 g = p * 2.5;
    vec2 id = floor(g);
    vec2 c = fract(g) - 0.5;
    float par = mod(id.x + id.y, 2.0) * 2.0 - 1.0;
    c = txrot(spin * par) * c;
    float r = length(c), a = atan(c.y, c.x);
    float pet = abs(cos(a * 4.0)) * 0.32;
    float l = smoothstep(0.014, 0.0, abs(r - pet)) + smoothstep(0.012, 0.0, abs(r - pet * 0.6)) * 0.7;
    l += smoothstep(0.01, 0.0, abs(r - 0.42)) * 0.5 + smoothstep(0.04, 0.03, r);
    vec2 k = abs(fract(g + 0.5) - 0.5);
    l += smoothstep(0.012, 0.0, abs(k.x + k.y - 0.12));
    return vec2(l, r * 2.0);
  }
  vec2 texK(float k, vec2 p, float t, float beat, float spin){
    if (k < 0.5) return texMarmore(p, t);
    if (k < 1.5) return texBandhani(p, t, beat);
    if (k < 2.5) return texXilo(p, t);
    if (k < 3.5) return texEscamas(p, t, beat);
    return texFiligrana(p, t, spin);
  }
`;
const TEX_NAMES = ["mármore", "bandhani", "xilogravura", "escamas", "filigrana"];


// tecido: as texturas desenhadas em tela cheia, trocando com a música
const tecMode = makePsy(`
  uniform float uTexK; uniform float uTexK2; uniform float uTexMix;
  ${TEX_LIB}
  void main(){
    vec2 uv = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    float r = length(uv);
    vec2 p = uv * (1.0 - uBass * 0.06);
    p *= 1.0 - 0.1 * uBeat * exp(-r * 3.0);
    p = rot(uSpin * 0.12) * p;
    p += vec2(0.0, uTravel * 0.06);
    vec2 A = texK(uTexK, p, uTime, uBeat, uSpin);
    vec2 B = texK(uTexK2, p, uTime, uBeat, uSpin);
    vec2 T = mix(A, B, uTexMix);
    vec3 col = uv3(T.y * 0.8 + uTravel * 0.01) * T.x * (0.5 + uMid * 0.6);
    col += uv3(T.y + 0.5) * 0.02;
    col *= 1.0 + uRippleA * exp(-abs(r - uRipple * 0.1) * 12.0) * 0.9;
    col *= smoothstep(1.2, 0.3, r) * 0.7 + 0.3;
    col = col / (1.0 + max(max(col.r, col.g), col.b) * 0.6);
    gl_FragColor = vec4(col, 1.0);
  }
`);
tecMode.u.uTexK = { value: 0 };
tecMode.u.uTexK2 = { value: 1 };
tecMode.u.uTexMix = { value: 0 };
let tecMixT = 0;
function tecNext() {
  const u = tecMode.u;
  u.uTexK.value = u.uTexMix.value > 0.5 ? u.uTexK2.value : u.uTexK.value;
  let n;
  do n = (Math.random() * TEX_NAMES.length) | 0;
  while (n === u.uTexK.value);
  u.uTexK2.value = n;
  u.uTexMix.value = 0;
  tecMixT = 1;
}

// ---------- modo: tarô psicodélico ----------
// Arcanos Maiores como cenas surreais: figura recortada (estátuas/divindades do
// Cleveland Museum, CC0), céu no arco (sol, lua, estrela, nebulosa/planeta da NASA),
// criaturas do Haeckel espelhadas, moldura ornamentada. A carta vira no ritmo.
// Imagens: web/images (o app do Mac injeta window.VISIA_IMAGES; no Windows vem de images/index.json).
const tarotPools = { any: [] };
// tag = nome da figura no arquivo (cma-<tag>-<acervo>.jpg); outras fontes por família
const FIG_KEYS = ["buddha-seated", "marble-head", "buddha", "shiva", "ganesha", "krishna", "vishnu", "lakshmi", "parvati",
  "tara", "saraswati", "durga", "kali", "surya", "ganga", "devi", "yakshi", "mask", "tiger", "lotus", "butterfly"];
function tagOf(name) {
  for (const k of FIG_KEYS) if (name.startsWith(`cma-${k}-`)) return k === "butterfly" ? "creature" : k;
  if (/haeckel/.test(name)) return "creature";
  if (/nebula|gsfc|carina/.test(name)) return "nebula";
  if (/nasa/.test(name)) return "planet";
  return "other";
}
const texLoader = new THREE.TextureLoader();
// cor de fundo pela borda da imagem → recorte (chroma key) da figura
function analyzeBg(img) {
  const c = document.createElement("canvas");
  c.width = c.height = 32;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.drawImage(img, 0, 0, 32, 32);
  const d = g.getImageData(0, 0, 32, 32).data;
  const px = [];
  for (let i = 0; i < 32; i++) {
    for (const [x, y] of [[i, 0], [i, 31], [0, i], [31, i]]) {
      const k = (y * 32 + x) * 4;
      px.push([d[k] / 255, d[k + 1] / 255, d[k + 2] / 255]);
    }
  }
  const m = [0, 1, 2].map((j) => px.reduce((s, p) => s + p[j], 0) / px.length);
  const v = px.reduce((s, p) => s + (p[0] - m[0]) ** 2 + (p[1] - m[1]) ** 2 + (p[2] - m[2]) ** 2, 0) / px.length;
  return { bg: new THREE.Color(m[0], m[1], m[2]), tol: 0.1 + Math.sqrt(v) * 1.6 };
}
function addImage(url) {
  const name = decodeURIComponent(url.split("/").pop());
  texLoader.load(
    url,
    (tx) => {
      tx.colorSpace = THREE.SRGBColorSpace;
      tx.minFilter = THREE.LinearFilter;
      tx.userData.aspect = tx.image.width / tx.image.height;
      try {
        Object.assign(tx.userData, analyzeBg(tx.image));
      } catch {
        tx.userData.bg = new THREE.Color(0.5, 0.5, 0.5);
        tx.userData.tol = 0.2;
      }
      const tag = tagOf(name);
      (tarotPools[tag] ||= []).push(tx);
      if (tag !== "nebula" && tag !== "planet") tarotPools.any.push(tx);
    },
    undefined,
    () => nlog(`tarô: falhou ${name}`)
  );
}
(async () => {
  // Mac: o app injeta VISIA_IMAGES; Windows/navegador: lê images/index.json
  let list = window.VISIA_IMAGES;
  for (const dir of ["images", "_preview-images"]) {
    if (list) break;
    try {
      const r = await fetch(`${dir}/index.json`);
      if (r.ok) list = (await r.json()).map((n) => `${dir}/${n}`);
    } catch {}
  }
  list ||= [];
  nlog(`tarô: ${list.length} imagens`);
  list.slice(0, 80).forEach(addImage);
})();

// figura: lista de preferência (primeira família que tiver imagem ganha)
const ARCANA = [
  ["0", "O LOUCO", "mask", 0, 3],
  ["I", "O MAGO", "shiva krishna", 4, 0],
  ["II", "A SACERDOTISA", "tara saraswati", 2, 2],
  ["III", "A IMPERATRIZ", "lakshmi parvati devi", 0, 0],
  ["IV", "O IMPERADOR", "vishnu marble-head", 1, 0],
  ["V", "O HIEROFANTE", "buddha", 1, 1],
  ["VI", "OS ENAMORADOS", "parvati lakshmi", 1, 0],
  ["VII", "O CARRO", "surya", 1, 1],
  ["VIII", "A FORÇA", "durga tiger", 1, 0],
  ["IX", "O EREMITA", "buddha-seated buddha", 3, 3],
  ["X", "A RODA DA FORTUNA", "vishnu lotus", 4, 1],
  ["XI", "A JUSTIÇA", "marble-head devi", 3, 2],
  ["XII", "O ENFORCADO", "krishna ganesha", 0, 0],
  ["XIII", "A MORTE", "kali mask", 2, 3],
  ["XIV", "A TEMPERANÇA", "ganga yakshi", 1, 0],
  ["XV", "O DIABO", "mask kali", 0, 2],
  ["XVI", "A TORRE", "marble-head", 0, 0],
  ["XVII", "A ESTRELA", "tara yakshi", 3, 3],
  ["XVIII", "A LUA", "yakshi devi", 2, 2],
  ["XIX", "O SOL", "surya", 1, 0],
  ["XX", "O JULGAMENTO", "marble-head vishnu", 0, 1],
  ["XXI", "O MUNDO", "shiva vishnu ganesha", 4, 1],
];
// céu: 0 nebulosa, 1 sol, 2 lua, 3 estrelas, 4 planeta · motivo: 0 raios, 1 roda, 2 olho, 3 constelação

const tarotGroup = new THREE.Group();
const TU = {
  uTime: { value: 0 },
  uFlow: { value: 0 },
  uBeat: { value: 0 },
  uBass: { value: 0 },
  uMid: { value: 0 },
  uHigh: { value: 0 },
  uRing: { value: 1 },
  uBlink: { value: 0 },
  uSky: { value: 1 },
  uMotif: { value: 0 },
  uSkyTex: { value: null },
  uHasSky: { value: 0 },
  uSkyAspect: { value: 1 },
  uBgTex: { value: 0 },
  uPaperTex: { value: 4 },
  uRes: { value: new THREE.Vector2(innerWidth, innerHeight) },
  uC0: { value: new THREE.Color() },
  uC1: { value: new THREE.Color() },
  uC2: { value: new THREE.Color() },
  uC3: { value: new THREE.Color() },
};
addEventListener("resize", () => TU.uRes.value.set(innerWidth, innerHeight));
const T_PAL = `
  uniform vec3 uC0; uniform vec3 uC1; uniform vec3 uC2; uniform vec3 uC3;
  vec3 pal(float t){
    t = fract(t) * 4.0;
    vec3 c = mix(uC0, uC1, smoothstep(0.0, 1.0, t));
    c = mix(c, uC2, smoothstep(1.0, 2.0, t));
    c = mix(c, uC3, smoothstep(2.0, 3.0, t));
    return mix(c, uC0, smoothstep(3.0, 4.0, t));
  }`;
// fundo: fluxo psicodélico + raios saindo da carta
{
  const bg = new THREE.Mesh(
    new THREE.PlaneGeometry(2, 2),
    new THREE.ShaderMaterial({
      uniforms: TU,
      depthTest: false,
      depthWrite: false,
      vertexShader: FS_VERT,
      fragmentShader: `
        uniform float uTime; uniform float uFlow; uniform float uBeat; uniform float uBass; uniform float uMid; uniform vec2 uRes;
        uniform float uSky; uniform sampler2D uSkyTex; uniform float uHasSky; uniform float uSkyAspect;
        varying vec2 vUv;
        ${T_PAL}
        float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        // o céu da carta continua pra fora dela, mais apagado (a carta vira janela da cena)
        void main(){
          float A = uRes.x / uRes.y;
          vec2 uv = (vUv - 0.5) * vec2(A, 1.0);
          vec3 gold = uC2;
          vec3 col = mix(uC0 * 0.02, uC1 * 0.07, smoothstep(-0.5, 0.5, uv.y));
          if (uHasSky > 0.5 && (uSky < 0.5 || uSky > 3.5)) {
            vec2 tuv = vUv;
            if (uSkyAspect > A) tuv.x = (tuv.x - 0.5) * A / uSkyAspect + 0.5;
            else tuv.y = (tuv.y - 0.5) * uSkyAspect / A + 0.5;
            tuv = (tuv - 0.5) / (1.05 + 0.03 * sin(uFlow * 0.05)) + 0.5;
            vec3 im = texture2D(uSkyTex, tuv).rgb;
            float l = dot(im, vec3(0.299, 0.587, 0.114));
            col = mix(col, mix(uC0 * 0.03, uC3 * 0.3, l) + im * 0.08, 0.85);
          }
          vec2 q = uv - vec2(0.0, 0.12);
          float r = length(q);
          float a = atan(q.y, q.x);
          if (uSky > 0.5 && uSky < 1.5) {
            float ray = pow(max(0.0, sin(a * 12.0 + uFlow * 0.4)), 8.0);
            float ray2 = pow(max(0.0, sin(a * 24.0 - uFlow * 0.7)), 14.0);
            col += gold * (ray * 0.1 + ray2 * 0.05) * smoothstep(1.4, 0.15, r) * (0.6 + uBeat * 0.9);
            col += gold * exp(-r * 3.0) * 0.1;
          }
          if (uSky > 1.5 && uSky < 2.5) {
            col += uC3 * exp(-abs(r - 0.48 - 0.03 * sin(uFlow * 0.2)) * 26.0) * (0.1 + uBeat * 0.1);
            col += uC3 * exp(-abs(r - 0.75) * 26.0) * 0.05;
            col += uC3 * exp(-r * 2.5) * 0.06;
          }
          if (uSky > 2.5 && uSky < 3.5) {
            float sp = pow(abs(cos(a * 4.0 + uFlow * 0.05)), 60.0) + 0.5 * pow(abs(cos(a * 4.0 + 0.785 + uFlow * 0.05)), 90.0);
            col += gold * sp * exp(-r * 1.4) * (0.3 + uBeat * 0.3);
          }
          // estrelas
          for (int k = 0; k < 2; k++) {
            float fk = float(k);
            vec2 g = uv * (10.0 + fk * 9.0) + vec2(uFlow * (0.03 + fk * 0.04), 0.0);
            vec2 id = floor(g);
            float hh = h21(id + fk * 7.3);
            vec2 o = vec2(h21(id + 3.1), h21(id + 8.7)) - 0.5;
            float d = length(fract(g) - 0.5 - o * 0.6);
            float tw = 0.5 + 0.5 * sin(uTime * (1.0 + hh * 2.0) + hh * 30.0);
            col += mix(vec3(1.0), uC3, 0.4) * smoothstep(0.07, 0.0, d) * step(0.92, hh) * tw * (0.3 - fk * 0.12);
          }
          // onda da batida
          float rr = length(uv);
          float wr = 0.45 + (1.0 - uBeat) * 1.1;
          col += gold * exp(-abs(rr - wr) * 30.0) * uBeat * 0.08;
          col *= smoothstep(1.5, 0.3, rr);
          gl_FragColor = vec4(col, 1.0);
        }`,
    })
  );
  bg.frustumCulled = false;
  bg.renderOrder = -10;
  tarotGroup.add(bg);
}
const CARD_H = 7.0;
const CARD_W = CARD_H * 0.58;
const card = new THREE.Group();
tarotGroup.add(card);
// face: moldura, arco, céu, motivo, aura
const cardFace = new THREE.Mesh(
  new THREE.PlaneGeometry(CARD_W, CARD_H),
  new THREE.ShaderMaterial({
    uniforms: TU,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: "varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `
      uniform float uTime; uniform float uFlow; uniform float uBeat; uniform float uBass; uniform float uMid; uniform float uHigh;
      uniform float uRing; uniform float uBlink; uniform float uSky; uniform float uMotif;
      uniform sampler2D uSkyTex; uniform float uHasSky; uniform float uSkyAspect; uniform float uPaperTex;
      varying vec2 vUv;
      ${T_PAL}
      ${TEX_LIB}
      #define PI 3.14159265
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float rbox(vec2 p, vec2 b, float r){ vec2 d = abs(p) - b + r; return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0) - r; }
      float arch(vec2 p){
        return p.y < 0.16 ? max(abs(p.x) - 0.22, -0.33 - p.y) : length(p - vec2(0.0, 0.16)) - 0.22;
      }
      float ln(float d, float w){ return smoothstep(w + 0.0025, w, abs(d)); }
      void main(){
        vec2 p = (vUv - 0.5) * vec2(0.58, 1.0);
        float body = rbox(p, vec2(0.29, 0.5), 0.022);
        if (body > 0.0) discard;
        vec3 gold = uC2;
        // papel escuro com treliça fina
        vec3 col = mix(uC0 * 0.03, uC1 * 0.04, vUv.y);
        vec2 PT = texK(uPaperTex, p * 4.0, uFlow * 0.3, uBeat, uFlow * 0.05);
        col += mix(uC3, uC2, PT.y) * PT.x * 0.09;
        float da = arch(p);
        vec2 C = vec2(0.0, 0.17);
        vec2 q = p - C;
        float r = length(q);
        float a = atan(q.y, q.x);
        if (da < 0.0) {
          // céu
          vec3 sky = mix(uC0 * 0.04, uC1 * 0.14, smoothstep(-0.33, 0.38, p.y));
          if (uHasSky > 0.5 && (uSky < 0.5 || uSky > 3.5)) {
            vec2 tuv = (p - vec2(0.0, 0.025)) / vec2(0.44, 0.71) + 0.5;
            float ca = 0.44 / 0.71;
            if (uSkyAspect > ca) tuv.x = (tuv.x - 0.5) * ca / uSkyAspect + 0.5;
            else tuv.y = (tuv.y - 0.5) * uSkyAspect / ca + 0.5;
            tuv = (tuv - 0.5) / (1.0 + uBass * 0.04) + 0.5;
            vec3 im = texture2D(uSkyTex, tuv).rgb;
            float l = dot(im, vec3(0.299, 0.587, 0.114));
            vec3 duo = mix(uC0 * 0.1, uC3, l);
            im = mix(im * 0.55, duo * 0.5, 0.35);
            sky = uSky > 3.5 ? mix(sky, im, smoothstep(0.03, 0.2, l)) : im;
          }
          // estrelinhas
          vec2 sg = p * 90.0;
          float h = hash(floor(sg));
          float tw = 0.5 + 0.5 * sin(uTime * 3.0 + h * 40.0);
          sky += vec3(1.0) * smoothstep(0.08, 0.0, length(fract(sg) - 0.5)) * step(0.93, h) * tw * (0.4 + uHigh);
          // sol
          if (uSky > 0.5 && uSky < 1.5) {
            float rs = 0.085 * (1.0 + uBass * 0.12);
            sky += gold * smoothstep(rs + 0.004, rs, r) * 1.2;
            float ray = pow(max(0.0, sin(a * 12.0 + uFlow * 0.4)), 6.0);
            float ray2 = pow(max(0.0, sin(a * 24.0 - uFlow * 0.7 + sin(r * 40.0))), 10.0);
            sky += gold * (ray * 0.7 + ray2 * 0.4) * smoothstep(0.32, rs, r) * step(rs, r) * (0.6 + uBeat);
            sky += uC3 * exp(-abs(r - rs - 0.02) * 120.0) * 0.6;
          }
          // lua com fases
          if (uSky > 1.5 && uSky < 2.5) {
            float rm = 0.085;
            float disc = smoothstep(rm + 0.003, rm, r);
            vec2 so = vec2(sin(uFlow * 0.05) * 0.09, 0.0);
            float shadow = smoothstep(rm, rm - 0.006, length(q - so));
            float crat = hash(floor(q * 60.0)) * 0.15;
            sky = mix(sky, uC3 * (0.9 - crat) + 0.15, disc * (1.0 - shadow * 0.92));
            sky += uC3 * exp(-abs(r - rm) * 60.0) * 0.4 * (0.5 + uBeat);
          }
          // estrela de 8 pontas
          if (uSky > 2.5 && uSky < 3.5) {
            float f = 0.028 + 0.085 * pow(abs(cos(a * 4.0 + uFlow * 0.1)), 22.0) + 0.04 * pow(abs(cos(a * 4.0 + PI / 4.0)), 30.0);
            f *= 1.0 + uBeat * 0.25;
            sky += gold * smoothstep(f + 0.004, f, r) * 1.0 + gold * exp(-r * 22.0) * 0.2;
          }
          // motivos
          if (uMotif < 0.5) {
            float rl = smoothstep(0.012, 0.0, abs(sin(a * 16.0 + uFlow * 0.2)) * r);
            sky += gold * rl * 0.12 * step(0.11, r);
          } else if (uMotif < 1.5) {
            float ang = a + uFlow * 0.3;
            float ring = ln(r - 0.17, 0.0025) + ln(r - 0.155, 0.0015) + ln(r - 0.2, 0.0015);
            float spokes = smoothstep(0.006, 0.0, abs(sin(ang * 4.0)) * r) * step(r, 0.17) * step(0.11, r);
            vec2 bc = q - 0.185 * vec2(cos(floor(ang / (PI / 4.0) + 0.5) * PI / 4.0 - uFlow * 0.3), sin(floor(ang / (PI / 4.0) + 0.5) * PI / 4.0 - uFlow * 0.3));
            float beads = ln(length(bc) - 0.01, 0.002);
            sky += gold * (ring + spokes + beads) * (0.5 + uMid);
          } else if (uMotif < 2.5) {
            // olho (providência) com íris que dilata
            vec2 e = p - vec2(0.0, 0.29);
            float lid = mix(0.035, 0.002, uBlink);
            float yy = lid * (1.0 - pow(e.x / 0.075, 2.0));
            float lens = abs(e.y) - yy;
            float inside = step(lens, 0.0) * step(abs(e.x), 0.075);
            float outline = ln(lens, 0.0015) * step(abs(e.x), 0.075);
            float ir = length(e);
            float iris = smoothstep(0.03, 0.026, ir) * inside;
            float pupil = smoothstep(0.012 + uBass * 0.01, 0.01 + uBass * 0.01, ir) * inside;
            float irisLines = pow(abs(sin(atan(e.y, e.x) * 14.0)), 4.0) * iris;
            sky = mix(sky, vec3(0.9), inside * 0.8);
            sky = mix(sky, uC1 * 0.8 + irisLines * uC3 * 0.6, iris);
            sky = mix(sky, vec3(0.0), pupil);
            sky += gold * outline;
            vec2 t1 = p - vec2(0.0, 0.29);
            float tri = max(abs(t1.x) * 0.866 + t1.y * 0.5, -t1.y) - 0.06;
            sky += gold * ln(tri, 0.0015) * 0.8;
            float rays = pow(max(0.0, sin(atan(t1.y, t1.x) * 20.0)), 8.0) * smoothstep(0.2, 0.08, length(t1)) * step(0.0, tri);
            sky += gold * rays * 0.25;
          } else {
            vec2 cg = p * 9.0;
            vec2 ci = floor(cg);
            float hh = hash(ci + 3.1);
            vec2 sp = ci + 0.2 + 0.6 * vec2(hash(ci + 1.7), hash(ci + 9.3));
            float st = smoothstep(0.08, 0.0, length(cg - sp)) * step(0.6, hh);
            sky += gold * st * (0.6 + uHigh * 1.5);
          }
          // aura atrás da figura + anel que expande na batida
          vec2 fa = p - vec2(0.0, -0.08);
          float fr = length(fa);
          sky += uC3 * exp(-fr * 9.0) * (0.08 + uBeat * 0.25);
          sky += gold * exp(-abs(fr - uRing) * 90.0) * 0.6 * (1.0 - uRing / 0.4);
          // colinas psicodélicas no chão
          float hill = p.y + 0.24 + 0.02 * sin(p.x * 30.0 + uFlow * 0.5);
          if (hill < 0.0) {
            float st = fract(hill * 60.0 - uFlow * 0.3);
            sky = mix(sky, mix(uC0 * 0.08, uC1 * 0.35, step(0.5, st)), 0.85);
          }
          col = sky;
        }
        // contorno do arco
        col += gold * (ln(da, 0.0018) + ln(da - 0.01, 0.001) * 0.6) * (0.7 + uBeat * 1.6);
        // molduras
        float b0 = rbox(p, vec2(0.27, 0.48), 0.015);
        col += gold * (ln(b0, 0.0018) + ln(b0 + 0.012, 0.0012) * 0.7) * (0.8 + uBeat * 1.2);
        col += gold * ln(body + 0.004, 0.0015) * 0.5;
        // painéis do numeral e do nome
        col += gold * (ln(p.y - 0.395, 0.0012) + ln(p.y + 0.37, 0.0012)) * step(abs(p.x), 0.255);
        // ornamentos nos cantos
        vec2 cc = abs(p) - vec2(0.235, 0.445);
        col += gold * (ln(length(cc) - 0.016, 0.0015) + smoothstep(0.006, 0.004, length(cc)));
        gl_FragColor = vec4(col, 1.0);
      }`,
  })
);
card.add(cardFace);
// figura central e criaturas (imagem recortada pela cor da borda)
const FIG_FRAG = `
  uniform sampler2D uTex; uniform vec3 uBg; uniform float uTol; uniform float uKey;
  uniform vec3 uA; uniform vec3 uB; uniform float uTreat; uniform float uAlpha; uniform float uGlow;
  varying vec2 vUv;
  void main(){
    vec4 tx = texture2D(uTex, vUv);
    float a = 1.0;
    if (uKey > 0.5) a = smoothstep(uTol, uTol + 0.12, distance(tx.rgb, uBg));
    vec2 m = abs(vUv - 0.5);
    a *= smoothstep(0.5, 0.4, m.x) * smoothstep(0.5, 0.4, m.y);
    float l = dot(tx.rgb, vec3(0.299, 0.587, 0.114));
    vec3 c = uTreat < 0.5
      ? mix(uA * 0.05, uB * 0.9, smoothstep(0.08, 0.9, l))
      : mix(vec3(l), tx.rgb, 1.3) * 0.8;
    c *= 1.0 + uGlow * 0.35;
    gl_FragColor = vec4(c, a * uAlpha);
  }`;
function figMesh(order) {
  const u = {
    uTex: { value: null },
    uBg: { value: new THREE.Color() },
    uTol: { value: 0.2 },
    uKey: { value: 1 },
    uA: { value: new THREE.Color() },
    uB: { value: new THREE.Color() },
    uTreat: { value: 0 },
    uAlpha: { value: 0 },
    uGlow: { value: 0 },
  };
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      side: THREE.DoubleSide,
      vertexShader: "varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: FIG_FRAG,
    })
  );
  mesh.renderOrder = order;
  card.add(mesh);
  return { mesh, u };
}
const crL = figMesh(1);
const crR = figMesh(1);
const fig = figMesh(2);
// numeral e nome (canvas com fonte serifada)
function textPlane(w, h, order) {
  const cv = document.createElement("canvas");
  cv.width = 1024;
  cv.height = 128;
  const tx = new THREE.CanvasTexture(cv);
  tx.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tx, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide })
  );
  mesh.renderOrder = order;
  card.add(mesh);
  return { cv, tx, mesh };
}
const topText = textPlane(CARD_W * 0.7, CARD_W * 0.7 / 8, 3);
topText.mesh.position.y = CARD_H * 0.432;
const botText = textPlane(CARD_W * 0.86, CARD_W * 0.86 / 8, 3);
botText.mesh.position.y = -CARD_H * 0.418;
function drawText(T, str, color, size) {
  const g = T.cv.getContext("2d");
  g.clearRect(0, 0, 1024, 128);
  g.font = `600 ${size}px "Cinzel", "Trajan Pro", "Didot", "Bodoni 72", "Georgia", serif`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  try {
    g.letterSpacing = `${Math.round(size * 0.22)}px`;
  } catch {}
  g.shadowColor = color;
  g.shadowBlur = 18;
  g.fillStyle = color;
  g.fillText(str, 512, 68);
  T.tx.needsUpdate = true;
}
scene.add(tarotGroup);

function pickFrom(tags) {
  for (const t of tags.split(" ")) {
    const pool = tarotPools[t];
    if (pool && pool.length) return pool[(Math.random() * pool.length) | 0];
  }
  const any = tarotPools.any;
  return any.length ? any[(Math.random() * any.length) | 0] : null;
}
function setFig(F, tx, treat) {
  F.u.uTex.value = tx;
  F.u.uAlpha.value = tx ? 1 : 0;
  if (!tx) return;
  F.u.uBg.value.copy(tx.userData.bg);
  F.u.uTol.value = Math.min(tx.userData.tol, 0.32);
  F.u.uKey.value = 1;
  F.u.uTreat.value = treat;
}
let tarotIdx = -1;
let tarotDealt = 0;
function tarotDeal(force) {
  let i = force;
  if (i == null) {
    do {
      i = (Math.random() * ARCANA.length) | 0;
    } while (i === tarotIdx && ARCANA.length > 1);
  }
  tarotIdx = i;
  const [num, name, figTag, sky, motif] = ARCANA[i];
  // cores: a paleta embaralhada, ouro = a mais clara
  const cols = [...PAL].sort((a, b) => a.getHSL({}).l - b.getHSL({}).l);
  TU.uC0.value.copy(cols[0]);
  TU.uC1.value.copy(cols[1]);
  TU.uC3.value.copy(cols[2]);
  TU.uC2.value.copy(cols[3]);
  TU.uSky.value = sky;
  TU.uMotif.value = motif;
  TU.uBgTex.value = (Math.random() * TEX_NAMES.length) | 0;
  TU.uPaperTex.value = Math.random() < 0.6 ? 4 : (Math.random() * TEX_NAMES.length) | 0;
  const skyTx = sky === 0 ? pickFrom("nebula") : sky === 4 ? pickFrom("planet") : null;
  TU.uSkyTex.value = skyTx;
  TU.uHasSky.value = skyTx ? 1 : 0;
  TU.uSkyAspect.value = skyTx ? skyTx.userData.aspect : 1;
  const ftx = pickFrom(figTag);
  setFig(fig, ftx, Math.random() < 0.55 ? 0 : 1);
  fig.u.uA.value.copy(cols[0]);
  fig.u.uB.value.copy(cols[3]);
  const fa = ftx ? ftx.userData.aspect : 0.7;
  const fh = CARD_H * 0.5;
  fig.mesh.scale.set(Math.min(fh * fa, CARD_W * 0.8), Math.min(fh * fa, CARD_W * 0.8) / fa, 1);
  fig.mesh.position.set(0, -CARD_H * 0.08, 0);
  fig.flip = num === "XII";
  const ctx = pickFrom("creature");
  for (const [F, side] of [[crL, -1], [crR, 1]]) {
    setFig(F, ctx, 0);
    F.u.uA.value.copy(cols[1]);
    F.u.uB.value.copy(cols[2]);
    const ca = ctx ? ctx.userData.aspect : 0.7;
    const h = CARD_H * 0.2;
    F.mesh.scale.set(h * ca * side, h, 1);
    F.mesh.position.set(side * CARD_W * 0.27, -CARD_H * 0.27, 0);
  }
  const hex = `#${cols[3].clone().lerp(new THREE.Color(1, 1, 1), 0.55).getHexString()}`;
  drawText(topText, num, hex, 72);
  // sem nome (mistério): só um ornamento no painel de baixo
  drawText(botText, "✦   ✧   ✦", hex, 44);
  tarotDealt = mus.beats;
}
const tFlip = { phase: "none", k: 0 };
function tarotFlip() {
  if (tFlip.phase === "none") tFlip.phase = "out";
}
const tDance = { side: 1, x: 0, vx: 0, tx: 0, rz: 0, vrz: 0, trz: 0, y: 0, vy: 0, s: 0, vs: 0, rx: 0, vrx: 0, spin: 0 };
let tarotStarted = false;
let tarotPop = 0;
let tarotBlinkT = 0;

// ---------- modos ----------
const MODES = [
  { name: "orb", group: orbGroup, after: false, bloomStrength: 0.85, sym: false, calm: false },
  { name: "ferrofluido", group: ferroGroup, after: false, bloomStrength: 0.35, sym: false, calm: false },
  { name: "ambience", group: ambGroup, after: false, bloomStrength: 0.4, sym: true, calm: true },
  { name: "nebulosa", group: nebGroup, after: false, bloomStrength: 0.7, sym: true, calm: true },
  { name: "portal", group: portalGroup, after: false, bloomStrength: 0.6, sym: true, calm: false },
  { name: "goa", group: goaMode.group, after: false, bloomStrength: 0.4, sym: true, calm: false },
  { name: "yantra", group: yantraMode.group, after: false, bloomStrength: 0.5, sym: false, calm: true },
  { name: "kolam", group: kolamMode.group, after: false, bloomStrength: 0.5, sym: false, calm: false },
  { name: "tarô", group: tarotGroup, after: false, bloomStrength: 0.3, sym: false, calm: true },
  { name: "tecido", group: tecMode.group, after: false, bloomStrength: 0.45, sym: true, calm: false },
];
// removidos a pedido: hiperbólico, espiral, lissajous, líquido
for (const g of [hypMode.group, spiMode.group, lisGroup, liquidGroup]) {
  g.visible = false;
  g.parent?.remove(g);
}
let mode = 0;
function setMode(i) {
  mode = ((i % MODES.length) + MODES.length) % MODES.length;
  MODES.forEach((m, k) => (m.group.visible = k === mode));
  afterimage.enabled = MODES[mode].after;
  try {
    if (afterimage.textureComp) {
      renderer.setRenderTarget(afterimage.textureComp);
      renderer.clear();
    }
    if (afterimage.textureOld) {
      renderer.setRenderTarget(afterimage.textureOld);
      renderer.clear();
    }
    renderer.setRenderTarget(null);
  } catch {}
  bloom.strength = MODES[mode].bloomStrength;
  scene.fog.density = 0.0;
}
setMode(0);
window.setMode = setMode;
window.cycleMode = () => setMode(mode + 1);
window.toggleGlitch = () => {
  glitchWanted = !glitchWanted;
};
let glitchWanted = false;

const onboard = document.getElementById("onboard");
let onboarded = false;
try {
  onboarded = localStorage.getItem("visia-onboarded") === "1";
} catch {}
if (!onboarded) {
  onboard.style.display = "flex";
}
function dismissOnboard() {
  if (onboard.style.display !== "none") {
    onboard.style.display = "none";
    try {
      localStorage.setItem("visia-onboarded", "1");
    } catch {}
  }
}

window.pressKey = (k) =>
  dispatchEvent(new KeyboardEvent("keydown", { key: k }));

addEventListener("keydown", (e) => {
  dismissOnboard();
  // 1–9, 0, -, =, ] escolhem o visual; apertar a tecla do tarô de novo vira a carta
  const MODE_KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0"];
  if (e.key === "=") setTiles(tileIdx + 1);
  if (e.key === "-") setTiles(tileIdx - 1);
  const ki = MODE_KEYS.indexOf(e.key);
  if (ki >= 0 && ki < MODES.length) {
    if (ki === mode && MODES[mode].group === tarotGroup) tarotFlip();
    else setMode(ki);
  }
  if (e.key === "m" || e.key === "M") {
    window.cycleMode();
  }
  if (e.key === "g" || e.key === "G") {
    window.toggleGlitch();
  }
  if (e.key === "c" || e.key === "C") {
    window.cyclePalette();
  }
  if (e.key === "p" || e.key === "P") {
    window.toggleFesta();
  }
  if (e.key === "k" || e.key === "K") {
    window.toggleSym();
  }
});


// ---------- análise musical (estrutura → design) ----------
const mus = {
  eS: 0, // energia curta (~0,4 s)
  eL: 0, // energia longa (~8 s)
  state: "groove", // groove | break | drop
  breakT: 0,
  dropT: -99,
  beats: 0,
  lastBeatT: -1,
  intervals: [],
  bpm: 0,
  pulse: 0,
  flash: 0,
};
let festa = false;
let symOn = false;
let symMix = 0;
let lastSwitchBeat = 0;
let lastSwitchT = 0;
const trans = { phase: "none", k: 1, next: 0 };
function goMode(i) {
  // pedido novo no meio de uma transição: troca o destino e volta a apagar
  trans.next = i;
  trans.phase = "out";
}
function pickMode(filter) {
  const pool = MODES.map((m, k) => k).filter((k) => k !== mode && filter(MODES[k]));
  return pool.length ? pool[(Math.random() * pool.length) | 0] : (mode + 1) % MODES.length;
}
function onPhrase() {
  // repetição: a cada frase de 32 batidas, uma nova ideia
  if (festa && mus.beats - lastSwitchBeat >= 32) {
    lastSwitchBeat = mus.beats;
    goMode(pickMode((m) => (mus.state === "break" ? m.calm : true)));
  }
  if (festa && mus.beats % 64 === 0) setPalette(palIdx + 1);
}
function onBreak() {
  // respiro: modo calmo, simetria baixa
  if (festa) {
    lastSwitchBeat = mus.beats;
    goMode(pickMode((m) => m.calm));
  }
}
function onDrop() {
  // ênfase: flash + modo intenso + paleta nova
  mus.flash = 1;
  maestro.uniforms.uFlashCol.value.copy(PAL[(Math.random() * 4) | 0]);
  if (festa) {
    lastSwitchBeat = mus.beats;
    setPalette(palIdx + 1);
    goMode(pickMode((m) => !m.calm));
  }
}
function updateMusic(bass, mid, beat) {
  const e = bass * 0.65 + mid * 0.35;
  mus.eS += (e - mus.eS) * 0.15;
  mus.eL += (e - mus.eL) * 0.0025;
  if (mus.eL > 0.04 && mus.eS < mus.eL * 0.55) mus.breakT += 0.016;
  else mus.breakT = Math.max(0, mus.breakT - 0.008);
  if (mus.state !== "break" && mus.breakT > 2.5) {
    mus.state = "break";
    onBreak();
  } else if (mus.state === "break" && beat && mus.eS > mus.eL * 1.05) {
    mus.state = "drop";
    mus.dropT = t;
    mus.breakT = 0;
    onDrop();
  } else if (mus.state === "drop" && t - mus.dropT > 24) {
    mus.state = "groove";
  }
  if (beat) {
    mus.beats++;
    mus.pulse = 1;
    if (mus.lastBeatT > 0) {
      const dt = t - mus.lastBeatT;
      if (dt > 0.25 && dt < 1.2) {
        mus.intervals.push(dt);
        if (mus.intervals.length > 24) mus.intervals.shift();
        const s = [...mus.intervals].sort((a, b) => a - b);
        mus.bpm = Math.round(60 / s[s.length >> 1]);
      }
    }
    mus.lastBeatT = t;
    if (mus.beats % 32 === 0) onPhrase();
  }
  // sem batida por muito tempo (ambient): troca devagar mesmo assim
  if (festa && t - lastSwitchT > 75 && trans.phase === "none") goMode(pickMode(() => true));
  mus.pulse *= 0.86;
  mus.flash *= 0.9;

  // transição (fade pelo preto)
  if (trans.phase === "out") {
    trans.k -= 0.06;
    if (trans.k <= 0) {
      trans.k = 0;
      setMode(trans.next);
      lastSwitchT = t;
      trans.phase = "in";
    }
  } else if (trans.phase === "in") {
    trans.k += 0.04;
    if (trans.k >= 1) {
      trans.k = 1;
      trans.phase = "none";
    }
  }

  const mu = maestro.uniforms;
  const order = mus.state === "break" ? 6 : mus.state === "drop" ? 12 : 8;
  mu.uSym.value = order;
  const wantSym = symOn && MODES[mode].sym ? 1 : 0;
  symMix += (wantSym - symMix) * 0.05;
  mu.uSymMix.value = symMix;
  mu.uTilePop.value *= 0.9;
  mu.uAngle.value = t * 0.05 + (mus.bpm ? mus.beats * 0.02 : 0);
  mu.uZoom.value = 1 + mus.pulse * 0.022;
  mu.uChroma.value = mus.pulse * 0.006 + mus.flash * 0.02;
  const dyn = mus.eL > 0.01 ? Math.min(1.6, mus.eS / mus.eL) : 1;
  const tExpo = mus.state === "break" ? 0.72 : 0.9 + dyn * 0.12;
  mu.uExpo.value += (tExpo - mu.uExpo.value) * 0.05;
  const tSat = mus.state === "break" ? 0.75 : mus.state === "drop" ? 1.15 : 1;
  mu.uSat.value += (tSat - mu.uSat.value) * 0.05;
  mu.uFlash.value = mus.flash * 0.35;
  mu.uFade.value = trans.k;
}
window.toggleFesta = () => {
  festa = !festa;
  symOn = festa;
  document.body.classList.toggle("festa", festa);
  lastSwitchBeat = mus.beats;
  lastSwitchT = t;
};
window.toggleSym = () => {
  symOn = !symOn;
};
// debug/teste: dispara eventos musicais na mão (console)
window.visiaDebug = { goaSt, goaMode, tecMode, TU, tarotDeal, mus, onDrop, onBreak, onPhrase, goMode, state: () => ({ mode: MODES[mode].name, pal: PALETTES[palIdx].name, festa, symOn, trans: trans.phase }) };

// ---------- loop ----------
let t = 0;
let frame = 0;
function animate() {
  requestAnimationFrame(animate);
  t += 0.016;
  frame++;

  let bass = 0,
    mid = 0,
    high = 0;
  // #demo: espectro sintético pra preview sem áudio (browser/dev)
  if (!analyser && location.hash === "#demo") {
    const kick = Math.max(0, Math.sin(t * Math.PI * 2 * 2)) ** 8;
    for (let i = 0; i < freq.length; i++) {
      const v = (0.55 + 0.45 * Math.sin(t * 1.3 + i * 0.05)) * Math.exp(-i / 260);
      freq[i] = Math.min(255, 255 * (v * 0.8 + (i < 40 ? kick * 0.9 : 0)));
    }
    for (let i = 0; i < 2048; i++) {
      waveL[i] = Math.sin(i * 0.03 + t * 3) * 0.3 * (0.4 + kick);
      waveR[i] = Math.cos(i * 0.021 + t * 2) * 0.3 * (0.4 + kick);
    }
    bass = bassEnergy();
    mid = midEnergy();
    high = highEnergy();
    level = 0.1;
  }
  if (analyser) {
    analyser.getByteFrequencyData(freq);
    analyserL.getFloatTimeDomainData(waveL);
    analyserR.getFloatTimeDomainData(waveR);
    if (analyserLow) {
      analyserLow.getFloatTimeDomainData(waveLow);
      analyserBand.getFloatTimeDomainData(waveBand);
    }
    bass = bassEnergy();
    mid = midEnergy();
    high = highEnergy();
    let s = 0;
    for (let i = 0; i < 512; i += 8) {
      s += waveL[i] * waveL[i];
    }
    level = Math.sqrt(s / 64);
  }

  glitch.enabled = glitchWanted && bass > 0.8 && Math.random() < 0.35;

  beat = false;
  bassAvg += (bass - bassAvg) * 0.02;
  if (beatCool > 0) {
    beatCool--;
  }
  if (
    beatCool === 0 &&
    bass > 0.1 &&
    bass > bassAvg * 1.3 &&
    bass - prevBassFast > 0.03
  ) {
    beat = true;
    beatCool = 10;
    framesSinceBeat = 0;
  } else {
    framesSinceBeat++;
  }
  prevBassFast += (bass - prevBassFast) * 0.4;
  updateMusic(bass, mid, beat);

  for (let i = 0; i < 512; i++) {
    fftData[i] = freq[i];
  }
  fftTex.needsUpdate = true;

  const m = MODES[mode];
  if (m.group === orbGroup) {
    orbUniforms.uTime.value = t;
    orbUniforms.uBass.value += (bass - orbUniforms.uBass.value) * 0.2;
    orbUniforms.uMid.value += (mid - orbUniforms.uMid.value) * 0.25;
    orbGroup.rotation.y = t * 0.12;
    orbGroup.rotation.x = Math.sin(t * 0.07) * 0.3;
    orbCore.rotation.y = -t * 0.3;
    camera.position.set(Math.sin(t * 0.05) * 1.2, 0.4, 6.2 - bass * 0.7);
    camera.lookAt(0, 0, 0);
  } else if (m.group === liquidGroup) {
    fbUniforms.uPrev.value = fbSrc.texture;
    fbUniforms.uTime.value = t;
    fbUniforms.uBass.value += (bass - fbUniforms.uBass.value) * 0.15;
    fbWaveColor.setHSL((t * 0.03) % 1, 0.95, 0.6);
    const wp = fbWaveGeo.attributes.position;
    let trig = 0;
    for (let i = 1; i < 1000; i++) {
      if (waveL[i - 1] < 0 && waveL[i] >= 0) {
        trig = i;
        break;
      }
    }
    for (let j = 0; j < 256; j++) {
      const u = j / 255;
      wp.setXYZ(
        j,
        (u - 0.5) * 1.8,
        waveL[Math.min(trig + Math.floor(u * 1000), 2047)] * 0.8,
        0
      );
    }
    wp.needsUpdate = true;
    renderer.setRenderTarget(fbDst);
    renderer.render(fbScene, fbCam);
    renderer.setRenderTarget(null);
    liquidMat.map = fbDst.texture;
    const tmp = fbSrc;
    fbSrc = fbDst;
    fbDst = tmp;
    camera.position.set(0, 0, 7);
    camera.lookAt(0, 0, 0);
  } else if (m.group === ferroGroup) {
    ferroV += (bass * 1.4 + mid * 0.5 - ferroX) * 0.1;
    ferroV *= 0.8;
    ferroX += ferroV;
    ferroUniforms.uTime.value = t;
    ferroUniforms.uSpike.value = Math.max(0, ferroX);
    ferroRim.setHSL((t * 0.015) % 1, 0.85, 0.45);
    ferroSpikeC.setHSL((t * 0.015 + 0.35) % 1, 0.95, 0.4);
    ferroGroup.rotation.y = t * 0.28;
    ferroGroup.rotation.x = Math.sin(t * 0.12) * 0.35;
    const fs = 1 + bass * 0.12;
    ferroGroup.scale.set(fs, fs, fs);
    camera.position.set(0, 0.3, 6.5);
    camera.lookAt(0, 0, 0);
  } else if (m.group === ambGroup) {
    ambUniforms.uTime.value = t;
    ambUniforms.uBass.value += (bass - ambUniforms.uBass.value) * 0.1;
    camera.position.set(0, 0, 7);
    camera.lookAt(0, 0, 0);
  } else if (m.group === tarotGroup) {
    if (!tarotStarted && tarotPools.any.length > 3) {
      tarotStarted = true;
      tarotDeal();
    }
    TU.uTime.value = t;
    TU.uFlow.value += 0.016 * (0.4 + bass * 2.2 + mid * 1.2);
    TU.uBass.value += (bass - TU.uBass.value) * 0.2;
    TU.uMid.value += (mid - TU.uMid.value) * 0.15;
    TU.uHigh.value += (high - TU.uHigh.value) * 0.3;
    if (beat) {
      tarotPop = 1;
      TU.uRing.value = 0;
      if (mus.beats % 8 === 0) tarotBlinkT = 1;
      // carta nova a cada 32 batidas ou no drop
      if (mus.beats - tarotDealt >= 32 || (mus.state === "drop" && t - mus.dropT < 0.1)) tarotFlip();
    }
    tarotPop *= 0.84;
    TU.uBeat.value = tarotPop;
    TU.uRing.value = Math.min(0.4, TU.uRing.value + 0.006 * (1 + bass));
    tarotBlinkT = Math.max(0, tarotBlinkT - 0.08);
    TU.uBlink.value = Math.sin(tarotBlinkT * Math.PI);
    // virada da carta: gira até a borda, troca, volta
    let flipA = 0;
    if (tFlip.phase === "out") {
      tFlip.k += 0.05;
      flipA = tFlip.k * (Math.PI / 2);
      if (tFlip.k >= 1) {
        tarotDeal();
        tFlip.phase = "in";
      }
    } else if (tFlip.phase === "in") {
      tFlip.k -= 0.05;
      flipA = -tFlip.k * (Math.PI / 2);
      if (tFlip.k <= 0) {
        tFlip.k = 0;
        tFlip.phase = "none";
      }
    }
    // a carta flutua e respira
    const D = tDance;
    if (beat) {
      D.side = -D.side;
      D.tx = D.side * (0.18 + bass * 0.25);
      D.trz = D.side * (0.035 + bass * 0.05);
      D.vy += 0.09 + bass * 0.14;
      if (mus.beats % 4 === 0) D.vrx += (Math.random() < 0.5 ? -1 : 1) * 0.02;
    }
    if (mus.state === "drop" && t - mus.dropT < 0.02) D.spin = 1;
    const spring = (x, v, target, k, d) => v + ((target - x) * k - v * d);
    D.vx = spring(D.x, D.vx, D.tx, 0.06, 0.18);
    D.x += D.vx;
    D.vrz = spring(D.rz, D.vrz, D.trz, 0.07, 0.2);
    D.rz += D.vrz;
    D.vy = spring(D.y, D.vy, 0, 0.09, 0.14);
    D.y += D.vy;
    D.vs = spring(D.s, D.vs, 0, 0.12, 0.2);
    D.s += D.vs;
    D.vrx = spring(D.rx, D.vrx, 0, 0.05, 0.12);
    D.rx += D.vrx;
    // giro de 360° no drop, com desaceleração
    let spinA = 0;
    if (D.spin > 0) {
      D.spin = Math.max(0, D.spin - 0.018);
      spinA = (1 - D.spin) ** 0.5 * Math.PI * 2;
      if (D.spin === 0) spinA = 0;
    }
    card.position.set(D.x + Math.sin(t * 0.21) * 0.08, D.y + Math.sin(t * 0.6) * 0.06, 0);
    card.rotation.set(D.rx + Math.sin(t * 0.37) * 0.04, Math.sin(t * 0.29) * 0.1 + flipA + spinA + mid * D.side * 0.08, D.rz);
    const cs = (Math.min(1, (innerHeight / innerWidth) * 1.6) * 0.98) * (1 + D.s + tarotPop * tarotPop * (0.07 + bass * 0.05) + bass * bass * 0.04);
    card.scale.set(cs, cs, cs);
    fig.u.uGlow.value = tarotPop;
    const breathe = 1 + Math.sin(t * 1.3) * 0.012 + bass * 0.03 + tarotPop * tarotPop * 0.08;
    fig.mesh.rotation.z = (fig.flip ? Math.PI : 0) - D.rz * 0.8 + Math.sin(t * 1.7) * 0.02 * (0.3 + mid);
    fig.mesh.position.y = -CARD_H * 0.08 + Math.sin(t * 0.9) * 0.05;
    fig.mesh.scale.y = Math.abs(fig.mesh.scale.y) * 0 + (fig.mesh.scale.x / (fig.u.uTex.value ? fig.u.uTex.value.userData.aspect : 0.7)) * breathe;
    for (const [F, side] of [[crL, -1], [crR, 1]]) {
      const flap = 1 + Math.sin(t * 3.1 + side) * 0.05 * (0.5 + mid * 2);
      const h = CARD_H * 0.2;
      const ca = F.u.uTex.value ? F.u.uTex.value.userData.aspect : 0.7;
      F.mesh.scale.set(h * ca * side * flap, h * (2 - flap), 1);
      F.mesh.position.y = -CARD_H * 0.27 + Math.sin(t * 0.8 + side * 1.3) * 0.08;
      F.u.uGlow.value = tarotPop * 0.5;
    }
    camera.position.set(0, 0, 7);
    camera.lookAt(0, 0, 0);
  } else if (psyModes.some((p) => p.group === m.group)) {
    const pm = psyModes.find((p) => p.group === m.group);
    const u = pm.u;
    psyBeat = beat ? 1 : psyBeat * 0.88;
    if (beat) {
      psyRipple = 0;
      psyRippleA = 1;
    }
    psyRipple += 0.22 * (1 + bass);
    psyRippleA *= 0.965;
    u.uTime.value = t;
    u.uTravel.value += (0.02 + bass * 0.09) * pm.speed;
    u.uBass.value += (bass - u.uBass.value) * 0.2;
    u.uMid.value += (mid - u.uMid.value) * 0.12;
    u.uHigh.value += (high - u.uHigh.value) * 0.3;
    u.uBeat.value = psyBeat;
    u.uHue.value = 0;
    u.uSeed.value = Math.floor(mus.beats / 16);
    u.uSym.value = maestro.uniforms.uSym.value;
    u.uSpin.value += 0.003 + bass * 0.02 + mid * 0.008;
    u.uRipple.value = psyRipple;
    u.uRippleA.value = psyRippleA;
    if (beat) {
      psyKickA += 2.4;
      psyChaseT += 1;
      if (mus.beats % 32 === 0) psyArms = [12, 8, 16, 6][(mus.beats / 32) % 4];
    }
    psyKick = beat ? 1 : psyKick * 0.9;
    psyChase += (psyChaseT - psyChase) * 0.25;
    u.uKick.value = psyKick;
    u.uKickA.value = psyKickA;
    u.uChase.value = psyChase;
    u.uArms.value += (psyArms - u.uArms.value) * 0.05;
    if (pm === goaMode) {
      const G = goaSt;
      if (beat) {
        // tranco: a forma treme pra um lado a cada batida
        const ang = Math.random() * Math.PI * 2;
        G.kick.set(Math.cos(ang), Math.sin(ang)).multiplyScalar(0.025 + bass * 0.05);
        G.zoomK = 0.18 + bass * 0.25;
        G.rotV += G.dir * (0.02 + bass * 0.04);
        if (mus.beats % 16 === 0) {
          let n;
          do n = (Math.random() * GOA_SHAPES.length) | 0;
          while (n === G.shape);
          G.shape = n;
          G.tc.set(...GOA_SHAPES[n]);
        }
        if (mus.beats % 32 === 0) {
          G.dir = -G.dir;
          G.fold = GOA_FOLDS[(mus.beats / 32) % GOA_FOLDS.length];
        }
      }
      if (mus.state === "drop" && t - mus.dropT < 0.02) {
        G.shape = (G.shape + 3) % GOA_SHAPES.length;
        G.tc.set(...GOA_SHAPES[G.shape]);
        G.zoomK = 0.6;
      }
      G.kick.multiplyScalar(0.9);
      G.zoomK *= 0.9;
      G.rotV *= 0.94;
      u.uC.value.lerp(G.tc, 0.025);
      u.uC.value.add(G.kick.clone().multiplyScalar(0.12));
      u.uRot.value += G.dir * (0.0015 + mid * 0.004) + G.rotV * 0.1;
      u.uZoom.value = 1.7 + 0.35 * Math.sin(u.uTravel.value * 0.05) - G.zoomK;
      u.uFold.value += (G.fold - u.uFold.value) * 0.5;
      u.uPan.value.set(Math.sin(t * 0.13) * 0.08, Math.cos(t * 0.1) * 0.08);
    }
    if (pm === tecMode) {
      // troca de textura a cada 16 batidas (fundido) e na hora do drop
      if (beat && mus.beats % 16 === 0) tecNext();
      if (mus.state === "drop" && t - mus.dropT < 0.02) tecNext();
      if (tecMixT > 0) u.uTexMix.value = Math.min(1, u.uTexMix.value + 0.02);
      if (u.uTexMix.value >= 1) tecMixT = 0;
    }
    if (pm === hypMode && beat) {
      hypBeats++;
      if (hypBeats % 8 === 0) {
        const [p, q] = HYP_SETS[(hypBeats / 8) % HYP_SETS.length];
        u.uP.value = p;
        u.uQ.value = q;
      }
    }
  } else if (m.group === nebGroup) {
    nebUniforms.uTime.value = t;
    // o tempo do fluxo corre na velocidade da música: dança no som, respira no silêncio
    nebUniforms.uFlow.value += 0.016 * (0.35 + bass * 2.6 + mid * 1.4);
    nebUniforms.uSpinPh.value += 0.016 * (0.12 + mid * 0.7 + bass * 0.5);
    if (beat) {
      nebUniforms.uWaveR.value = 0;
      nebUniforms.uWaveA.value = 0.6 + bass;
    }
    nebUniforms.uWaveR.value += 0.07 * (1 + bass);
    nebUniforms.uWaveA.value *= 0.96;
    nebUniforms.uBass.value += (bass - nebUniforms.uBass.value) * 0.15;
    nebUniforms.uMid.value += (mid - nebUniforms.uMid.value) * 0.15;
    nebUniforms.uHigh.value += (high - nebUniforms.uHigh.value) * 0.3;
    nebGroup.rotation.x = 0.35 + Math.sin(t * 0.06) * 0.15;
    nebGroup.rotation.z = Math.sin(t * 0.04) * 0.1;
    camera.position.set(Math.sin(t * 0.05) * 1.5, 1.2, 9.5 - bass * 0.8);
    camera.lookAt(0, 0, 0);
  } else if (m.group === portalGroup) {
    portalUniforms.uTime.value = t;
    portalUniforms.uTravel.value += 0.035 + bass * 0.14;
    portalUniforms.uBass.value += (bass - portalUniforms.uBass.value) * 0.2;
    portalUniforms.uMid.value += (mid - portalUniforms.uMid.value) * 0.15;
    portalUniforms.uHigh.value += (high - portalUniforms.uHigh.value) * 0.3;
    portalBeat = beat ? 1 : portalBeat * 0.9;
    portalUniforms.uBeat.value = portalBeat;
  } else {
    const pos = lisGeo.attributes.position;
    const amp = 6.4 * (0.9 + bass * 0.6);
    let dead = true;
    for (let i = 0; i < 64; i++) {
      if (Math.abs(waveR[i * 8]) > 0.001) {
        dead = false;
        break;
      }
    }
    for (let i = 0; i < LN; i++) {
      const yv = dead ? waveL[(i + 350) % 2048] : waveR[(i * 2 + 350) % 2048];
      const tx = waveL[i * 2] * amp;
      const ty = yv * amp;
      lisPrevX[i] += (tx - lisPrevX[i]) * 0.14;
      lisPrevY[i] += (ty - lisPrevY[i]) * 0.14;
      pos.setXYZ(i, lisPrevX[i], lisPrevY[i], 0);
    }
    pos.needsUpdate = true;
    lisGroup.rotation.z = t * 0.15 + Math.sin(t * 0.23) * 0.4;
    const ls = 1 + bass * 0.22;
    lisGroup.scale.set(ls, ls, ls);
    camera.position.set(0, 0, 6);
    camera.lookAt(0, 0, 0);
  }

  composer.render();

  if (frame % 30 === 0) {
    const silent = level < 0.001;
    hud.className = silent ? "warn" : "";
    hud.textContent =
      `modo: ${m.name} · cor: ${PALETTES[palIdx].name} · 1-9 0 escolhe · = multiplica telas · - divide · M cicla · C cor · K simetria · P performance · G glitch · F fullscreen · Q sai\n` +
      `seção: ${mus.state} · bpm: ${mus.bpm || "…"} · batida ${mus.beats} · nível: ${level.toFixed(4)}${
        silent
          ? hasBlackhole
            ? "  · silêncio… dá o play em algo ✧"
            : "  · sem BlackHole instalado — capturando pelo microfone (veja o LEIA-ME)"
          : ""
      }`;
    if (frame % 300 === 0) {
      nlog(`mode=${m.name} level=${level.toFixed(4)} sec=${mus.state} bpm=${mus.bpm} festa=${festa}`);
    }
  }
}
animate();
