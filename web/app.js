import * as THREE from "three";
import { AfterimagePass } from "three/addons/postprocessing/AfterimagePass.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { GlitchPass } from "three/addons/postprocessing/GlitchPass.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { FullScreenQuad, Pass } from "three/addons/postprocessing/Pass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";

const CHROME = new THREE.Color(0xe6_f0_f7);
const GREEN = new THREE.Color(0x57_ff_3d);
const PURPLE = new THREE.Color(0xb0_26_ff);
const BG = new THREE.Color(0x04_06_0a);

// chrome/green/purple: modos clássicos. psy: 4 cores dos shaders de tela cheia.
// Paletas como rampas: cada uma é um degradê cíclico com hierarquia (um ou dois
// matizes dominantes, com seus tons escuros e claros, e um acento pequeno), em vez
// de quatro cores puras de peso igual. Referências: flyers de rave (duas cores +
// preto), pôsteres psicodélicos dos anos 60 (pares que vibram), Y2K cromado.
const PALETTES = [
  // pôr do sol: âmbar → coral → magenta → ameixa (tons vizinhos)
  { name: "goa", ramp: [0xffb648, 0xff6a3d, 0xd9347a, 0x7a1f6b, 0x2a0f3d, 0x7a1f6b, 0xd9347a, 0xff6a3d], psy: [0xff6a3d, 0xd9347a, 0xffb648, 0x3b1658] },
  // flyer de rave: amarelo ácido e magenta sobre preto
  { name: "ácido", ramp: [0xfaff00, 0xfeffb0, 0xfaff00, 0x6b6e00, 0x1a1a05, 0x5a0030, 0xff007a, 0xff7ab8, 0xff007a, 0x3a2a00], psy: [0xfaff00, 0xff007a, 0xfeffb0, 0x5a0030] },
  // pôster dos anos 60: laranja e rosa vibrando contra azul-cobalto
  { name: "fillmore", ramp: [0xff7a1a, 0xff3f8e, 0xff7a1a, 0xffd0a0, 0xff3f8e, 0x1f3fd6, 0x0d1557, 0x1f3fd6], psy: [0xff7a1a, 0xff3f8e, 0xffd0a0, 0x1f3fd6] },
  // ouro e lápis-lazúli, um toque de turquesa
  { name: "egito", ramp: [0xe8b23a, 0xf6dc8a, 0xe8b23a, 0x8a5a12, 0x14227a, 0x2440c8, 0x2fb8a6, 0x2440c8, 0x14227a, 0x8a5a12], psy: [0xe8b23a, 0x2440c8, 0xf6dc8a, 0x14227a] },
  // luz negra: violeta fundo → magenta → lilás
  { name: "uv", ramp: [0x2a0a6b, 0x6a2bff, 0xe01cff, 0xf0a8ff, 0xd9c8ff, 0xe01cff, 0x6a2bff, 0x14043a], psy: [0x6a2bff, 0xe01cff, 0xd9c8ff, 0x2a0a6b] },
  // Y2K: prata e aço com azul elétrico
  { name: "cromo", ramp: [0xc0c0c0, 0xffffff, 0x8f9bab, 0x3d4a5c, 0x7df9ff, 0xe9feff, 0x7df9ff, 0x3d4a5c, 0xbc13fe, 0x5c6b80], psy: [0x7df9ff, 0xbc13fe, 0xe8eef5, 0x3d4a5c] },
  // floresta: esmeralda e lima, acento âmbar
  { name: "selva", ramp: [0x0c3b2a, 0x1fa56b, 0xc6e04a, 0xf0f7a8, 0xc6e04a, 0x1fa56b, 0x0c3b2a, 0xe89b3c, 0x7a4a10], psy: [0x1fa56b, 0xc6e04a, 0xf0f7a8, 0x0c3b2a] },
  // vermelho, brasa e creme
  { name: "sangue", ramp: [0x2a0008, 0x9a0a1e, 0xe0102a, 0xff6a00, 0xffe9c9, 0xff6a00, 0xe0102a, 0x9a0a1e], psy: [0xe0102a, 0xff6a00, 0xffe9c9, 0x4a000f] },
  // azul-marinho → ciano → branco
  { name: "gelo", ramp: [0x0a1b4d, 0x2f6bff, 0x6fe3ff, 0xbfe9ff, 0x6fe3ff, 0x2f6bff, 0x0a1b4d, 0x050d26], psy: [0x2f6bff, 0x6fe3ff, 0xbfe9ff, 0x0a1b4d] },
  // petróleo e laranja queimado, tons de barro
  { name: "terra", ramp: [0x2f6259, 0x58a8a4, 0x9bc6af, 0x58a8a4, 0x2f6259, 0xae6c12, 0xdb8715, 0xe26c58, 0xdb8715, 0x5a3a0c], psy: [0xdb8715, 0x58a8a4, 0x9bc6af, 0x2f6259] },
  // índigo e açafrão, cinza de templo
  { name: "shiva", ramp: [0x1c1470, 0x3a2fb0, 0x6a5ff0, 0x3a2fb0, 0x1c1470, 0xa3520f, 0xf28c28, 0xdcd3c0, 0xf28c28, 0xa3520f], psy: [0x3a2fb0, 0xf28c28, 0xdcd3c0, 0x1c1470] },
  // duotom: rosa-choque sobre preto, clareando até rosa pálido
  { name: "neon", ramp: [0x14000c, 0x7a0a45, 0xff1493, 0xff9ad1, 0xffd0e8, 0xff9ad1, 0xff1493, 0x7a0a45], psy: [0xff1493, 0xff9ad1, 0xffd0e8, 0x5a0030] },
  // verde fósforo
  { name: "matrix", ramp: [0x001a08, 0x00a83a, 0x39ff14, 0xd8ffe6, 0x39ff14, 0x00a83a, 0x001a08, 0x000a03], psy: [0x39ff14, 0x00a83a, 0xd8ffe6, 0x003a14] },
  // pastel: rosa, creme, lavanda, céu
  { name: "sakura", ramp: [0xff8fc7, 0xfff0c2, 0xff8fc7, 0xb99cff, 0x8fd3ff, 0xe8f6ff, 0x8fd3ff, 0xb99cff], psy: [0xff8fc7, 0x8fd3ff, 0xfff0c2, 0xb99cff] },
];
const PAL = [new THREE.Color(), new THREE.Color(), new THREE.Color(), new THREE.Color()];
// a rampa vira uma textura 256×1 que os shaders consultam (uv3)
const palData = new Uint8Array(256 * 4);
const palTex = new THREE.DataTexture(palData, 256, 1, THREE.RGBAFormat);
palTex.colorSpace = THREE.SRGBColorSpace;
palTex.wrapS = THREE.RepeatWrapping;
palTex.minFilter = THREE.LinearFilter;
palTex.magFilter = THREE.LinearFilter;
let palIdx = 0;
// a troca de paleta derrete de uma cor pra outra (palStep, todo quadro)
const palCur = new Float32Array(256 * 3);
const palTgt = new Float32Array(256 * 3);
const PAL_T = [new THREE.Color(), new THREE.Color(), new THREE.Color(), new THREE.Color()];
let palMoving = false;
function setPalette(i, instant = false) {
  palIdx = ((i % PALETTES.length) + PALETTES.length) % PALETTES.length;
  const p = PALETTES[palIdx];
  CHROME.set(p.psy[2]);
  GREEN.set(p.psy[0]);
  PURPLE.set(p.psy[1]);
  p.psy.forEach((c, k) => PAL_T[k].set(c));
  const n = p.ramp.length;
  for (let i = 0; i < 256; i++) {
    const f = (i / 256) * n;
    const a = p.ramp[Math.floor(f) % n];
    const b = p.ramp[(Math.floor(f) + 1) % n];
    let k = f - Math.floor(f);
    k = k * k * (3 - 2 * k);
    for (let ch = 0; ch < 3; ch++) {
      const sh = 16 - ch * 8;
      palTgt[i * 3 + ch] = ((a >> sh) & 255) * (1 - k) + ((b >> sh) & 255) * k;
    }
  }
  palMoving = true;
  if (instant) palStep(1);
}
function palStep(rate) {
  if (!palMoving) return;
  let diff = 0;
  for (let i = 0; i < 768; i++) {
    palCur[i] += (palTgt[i] - palCur[i]) * rate;
    diff = Math.max(diff, Math.abs(palTgt[i] - palCur[i]));
  }
  for (let i = 0; i < 256; i++) {
    palData[i * 4] = Math.round(palCur[i * 3]);
    palData[i * 4 + 1] = Math.round(palCur[i * 3 + 1]);
    palData[i * 4 + 2] = Math.round(palCur[i * 3 + 2]);
    palData[i * 4 + 3] = 255;
  }
  PAL.forEach((c, k) => c.lerp(PAL_T[k], rate));
  palTex.needsUpdate = true;
  if (diff < 0.5) palMoving = false;
}
setPalette(0, true);
window.cyclePalette = () => setPalette(palIdx + 1);

const hud = document.getElementById("hud");
const HUD_KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "[", "]", "Z", "X", "V", "B", "N", "Y", "U", "I", "L", "J", "O", "R"];
let hudHtml = "";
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
// celular ou tablet no navegador (toque, sem teclado): menos resolução, menos imagens,
// controles na tela e som pelo microfone a partir do primeiro toque
const IS_TOUCH = !IS_ELECTRON && (matchMedia("(pointer: coarse)").matches || /[?&]touch\b/.test(location.search));
if (IS_TOUCH) document.documentElement.classList.add("touch");
const perf = { max: Math.min(devicePixelRatio, IS_TOUCH ? 1.25 : 1.5), ratio: Math.min(devicePixelRatio, IS_TOUCH ? 1.0 : 1.2), avg: 16.7, last: 0 };
renderer.setPixelRatio(perf.ratio);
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
// rastros: cada quadro deixa um eco do anterior, que cresce, gira e muda de cor.
// Vira um túnel infinito de qualquer visual (o "tracer" clássico).
class TrailPass extends Pass {
  constructor() {
    super();
    this.uniforms = {
      tNew: { value: null },
      tOld: { value: null },
      uAmt: { value: 0 },
      uIn: { value: 1 },
      uZoom: { value: 1.02 },
      uRot: { value: 0 },
      uHue: { value: 0.03 },
      uDecay: { value: 0.93 },
      uAsp: { value: innerWidth / innerHeight },
    };
    const vs = "varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}";
    this.quad = new FullScreenQuad(
      new THREE.ShaderMaterial({
        uniforms: this.uniforms,
        vertexShader: vs,
        fragmentShader: `
          uniform sampler2D tNew; uniform sampler2D tOld;
          uniform float uIn; uniform float uAmt; uniform float uZoom; uniform float uRot; uniform float uHue; uniform float uDecay; uniform float uAsp;
          varying vec2 vUv;
          vec3 hueRot(vec3 c, float a){
            const vec3 k = vec3(0.57735);
            float ca = cos(a), sa = sin(a);
            return c * ca + cross(k, c) * sa + k * dot(k, c) * (1.0 - ca);
          }
          void main(){
            vec3 n = texture2D(tNew, vUv).rgb * uIn;
            if (uAmt < 0.001) { gl_FragColor = vec4(n, 1.0); return; }
            vec2 c = (vUv - 0.5) * vec2(uAsp, 1.0);
            float cr = cos(uRot), sr = sin(uRot);
            c = mat2(cr, -sr, sr, cr) * c / uZoom;
            vec3 o = texture2D(tOld, c / vec2(uAsp, 1.0) + 0.5).rgb;
            o = max(hueRot(o, uHue), 0.0) * uDecay * uAmt;
            gl_FragColor = vec4(max(n, o), 1.0);
          }`,
      })
    );
    this.copy = new FullScreenQuad(new THREE.MeshBasicMaterial({ map: null }));
    const opt = { type: THREE.HalfFloatType };
    this.rtA = new THREE.WebGLRenderTarget(innerWidth, innerHeight, opt);
    this.rtB = new THREE.WebGLRenderTarget(innerWidth, innerHeight, opt);
  }
  setSize(w, h) {
    // ao mudar de tamanho (janela ou resolução adaptativa) o eco é copiado pro buffer
    // novo: antes ele era apagado e a imagem dava uma piscada
    if (this.rtA.width !== w || this.rtA.height !== h) {
      const old = this.rtA;
      const fresh = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType });
      try {
        const prev = renderer.getRenderTarget();
        this.copy.material.map = old.texture;
        renderer.setRenderTarget(fresh);
        this.copy.render(renderer);
        renderer.setRenderTarget(prev);
      } catch {}
      old.dispose();
      this.rtA = fresh;
    }
    this.rtB.setSize(w, h);
    this.uniforms.uAsp.value = w / h;
  }
  render(renderer, writeBuffer, readBuffer) {
    this.uniforms.tNew.value = readBuffer.texture;
    this.uniforms.tOld.value = this.rtA.texture;
    renderer.setRenderTarget(this.rtB);
    this.quad.render(renderer);
    this.copy.material.map = this.rtB.texture;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    this.copy.render(renderer);
    [this.rtA, this.rtB] = [this.rtB, this.rtA];
  }
}
const trail = new TrailPass();
composer.addPass(trail);
// T: desligado → leve → forte. No performance mode entra sozinho.
const TRAIL_LEVELS = [0, 0.8, 1];
const TRAIL_NAMES = ["off", "leve", "forte"];
let trailIdx = 0;
let trailDir = 1;
window.cycleTrail = () => {
  trailIdx = (trailIdx + 1) % TRAIL_LEVELS.length;
};
// W: respiro/derretimento da imagem inteira (sempre tem um pouco; W exagera)
let warpBoost = 0;
window.cycleWarp = () => {
  warpBoost = warpBoost > 1.5 ? 0 : warpBoost + 1;
};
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
    uWarp: { value: 0.3 },
    uHueRot: { value: 0 },
    uT: { value: 0 },
    uTiles: { value: new THREE.Vector2(1, 1) },
    uTilePop: { value: 0 },
    uTileMirror: { value: 0 },
  },
  vertexShader:
    "varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
  fragmentShader: `
    uniform sampler2D tDiffuse; uniform vec2 uRes;
    uniform float uSym; uniform float uSymMix; uniform float uAngle; uniform float uZoom;
    uniform float uExpo; uniform float uSat; uniform float uFade; uniform float uFlash;
    uniform vec3 uFlashCol; uniform float uChroma;
    uniform vec2 uTiles; uniform float uTilePop; uniform float uTileMirror;
    uniform float uWarp; uniform float uHueRot; uniform float uT;
    varying vec2 vUv;
    vec3 hueRot(vec3 c, float a){
      const vec3 k = vec3(0.57735);
      float ca = cos(a), sa = sin(a);
      return c * ca + cross(k, c) * sa + k * dot(k, c) * (1.0 - ca);
    }
    // multiplicador: divide a tela em telas menores, todas iguais; a tecla E espelha as vizinhas
    // uma tela: do canto (0..1) pro quadro de origem, com o corte de proporção e o pulo
    vec2 tileMap(vec2 l){
      float r = uTiles.y / uTiles.x;
      vec2 sc = r < 1.0 ? vec2(r, 1.0) : vec2(1.0, 1.0 / r);
      return 0.5 + (l - 0.5) * sc * (1.0 + uTilePop * 0.12);
    }
    vec2 gC;
    // lê o quadro num ponto: respiro, zoom do kick, separação de cor e caleidoscópio
    vec3 src(vec2 tv){
      vec2 asp = vec2(uRes.x / uRes.y, 1.0);
      // respiro: a imagem inteira ondula devagar, como parede respirando
      vec2 wv = tv - 0.5;
      float wr = length(wv);
      tv = 0.5 + wv * (1.0 + uWarp * 0.025 * sin(wr * 9.0 - uT * 1.4));
      tv += uWarp * 0.009 * vec2(sin(wv.y * 9.0 + uT * 0.7) + sin(wv.x * 5.0 - uT * 0.5), cos(wv.x * 8.0 - uT * 0.6) + sin(wv.y * 6.0 + uT * 0.4));
      vec2 c = (tv - 0.5) * asp / uZoom;
      gC = c;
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
      return col;
    }
    void main(){
      vec3 col;
      if (uTiles.x * uTiles.y < 1.5) {
        col = src(vUv);
      } else {
        vec2 g = vUv * uTiles;
        vec2 l = fract(g);
        if (uTileMirror > 0.5) {
          // tecla E: telas vizinhas espelhadas (as emendas somem e vira simetria)
          vec2 id = floor(g);
          if (mod(id.x, 2.0) > 0.5) l.x = 1.0 - l.x;
          if (mod(id.y, 2.0) > 0.5) l.y = 1.0 - l.y;
          col = src(tileMap(l));
        } else {
          // cópias iguais, com as bordas sobrepostas: o fim de uma tela se dissolve
          // no começo da vizinha, sem linha de corte
          const float m = 0.16;
          vec2 u = l * (1.0 - m);
          vec2 w = smoothstep(0.0, 1.0, clamp(u / m, 0.0, 1.0));
          col = src(tileMap(u));
          vec2 c0 = gC;
          if (w.x < 0.999) col = mix(src(tileMap(u + vec2(1.0 - m, 0.0))), col, w.x);
          if (w.y < 0.999) {
            vec3 b = src(tileMap(u + vec2(0.0, 1.0 - m)));
            if (w.x < 0.999) b = mix(src(tileMap(u + vec2(1.0 - m, 1.0 - m))), b, w.x);
            col = mix(b, col, w.y);
          }
          gC = c0;
        }
      }
      vec2 c = gC;
      float l = dot(col, vec3(0.299, 0.587, 0.114));
      col = max(mix(vec3(l), col, uSat), 0.0) * uExpo;
      col = max(hueRot(col, uHueRot), 0.0);
      // contraste: pretos mais fundos, cores mais cheias
      vec3 c1 = clamp(col, 0.0, 1.0);
      col = mix(col, c1 * c1 * (3.0 - 2.0 * c1), 0.4);
      col += uFlashCol * uFlash * (1.0 - smoothstep(0.0, 0.9, length(c)));
      // o branco nunca estoura: joelho suave no brilho. Cor saturada pode ir quase
      // até o topo; o que é branco/pastel para antes, e mantém o desenho por dentro
      float mx = max(col.r, max(col.g, col.b));
      float mn = min(col.r, min(col.g, col.b));
      float lim = mix(0.78, 0.97, smoothstep(0.0, 0.55, (mx - mn) / max(mx, 1e-4)));
      float knee = lim * 0.7;
      if (mx > knee) col *= (knee + (lim - knee) * (1.0 - exp(-(mx - knee) / (lim - knee)))) / mx;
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
// multiplicador automático (tecla A): troca o número de telas a cada 8 batidas,
// volta pra tela única no drop e no break
const AUTO_TILES = [0, 1, 2, 1, 0, 2, 4, 2, 0, 1, 2, 4, 6, 4, 2, 1];
let autoTiles = false;
let autoTileStep = 0;
window.toggleAutoTiles = () => {
  autoTiles = !autoTiles;
  autoTileStep = 0;
  if (!autoTiles) setTiles(0);
};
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
let analyser, analyserL, analyserR, analyserLow, analyserBand, analyserKick;
const kfreq = new Uint8Array(1024);
const kprev = new Float32Array(16);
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
let curAc = null;
let curSrc = null;
let touchQuiet = 0, touchMsg = "";
let micLost = false;
const DEBUG_AUDIO = /[?&]debug\b/.test(location.search);
const dbgEl = document.createElement("pre");
if (DEBUG_AUDIO) {
  dbgEl.style.cssText = "position:fixed;left:8px;right:8px;top:calc(60px + env(safe-area-inset-top));z-index:40;margin:0;padding:8px;font:12px Menlo,monospace;color:#57ff3d;background:rgba(0,0,0,0.7);white-space:pre-wrap;pointer-events:none;";
  document.body.appendChild(dbgEl);
}
let curStream = null, micLike = false, agcNode = null, agcGain = 1, agcPeak = 0, rawLevel = 0;
function primeAudio() {
  try {
    if (!curAc) curAc = new (window.AudioContext || window.webkitAudioContext)();
    if (curAc.state !== "running") curAc.resume().catch(() => {});
  } catch {}
}
// gestos que o iOS e os navegadores aceitam pra liberar áudio
for (const ev of ["touchend", "pointerup", "click", "keydown"]) addEventListener(ev, primeAudio, { passive: true });
let audioSource = "";
async function startAnalysers(stream, label) {
  // um contexto de áudio só, criado dentro do gesto (primeAudio): o iOS só deixa o som
  // andar se o contexto nasce ou é retomado no fim de um toque
  const ac = curAc || new AudioContext();
  curAc = ac;
  if (curSrc) { try { curSrc.disconnect(); } catch {} }
  audioSource = label;
  // navegadores de computador (Safari, Firefox) só liberam o áudio depois de um gesto:
  // não trava a abertura esperando, e acorda no primeiro toque ou tecla
  ac.resume().catch(() => {});
  const wake = () => { if (ac.state === "suspended") ac.resume().catch(() => {}); };
  addEventListener("keydown", wake);
  addEventListener("pointerdown", wake);
  const srcRaw = ac.createMediaStreamSource(stream);
  curSrc = srcRaw;
  curStream = stream;
  // iPhone: quando outro app começa a tocar, o iOS corta o microfone do Safari.
  // Marca pra religar no próximo toque e avisa na tela.
  if (IS_TOUCH) {
    const tr0 = stream.getAudioTracks()[0];
    const lost = () => {
      if (curStream !== stream) return;
      audioAsked = false;
      micLost = true;
    };
    if (tr0) {
      tr0.addEventListener("ended", lost);
      tr0.addEventListener("mute", lost);
      tr0.addEventListener("unmute", () => { micLost = false; });
    }
    micLost = false;
  }
  // microfone (celular, navegador, Mac sem BlackHole) chega baixo: um ganho que se ajusta
  // sozinho leva o som a um nível em que a batida aparece. Som direto do sistema não passa por ele.
  const src = ac.createGain();
  srcRaw.connect(src);
  micLike = !IS_ELECTRON && label !== "som do computador" && !/blackhole/i.test(label);
  agcNode = micLike ? src : null;
  agcGain = 1;
  agcPeak = 0;
  analyser = ac.createAnalyser();
  analyser.fftSize = 2048;
  analyser.smoothingTimeConstant = 0.82;
  src.connect(analyser);
  // analisador só pro kick: quase sem suavização, pra pegar o ataque
  analyserKick = ac.createAnalyser();
  analyserKick.fftSize = 2048;
  analyserKick.smoothingTimeConstant = 0.2;
  src.connect(analyserKick);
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
  if (IS_TOUCH) {
    hud.className = "";
    hud.textContent = "";
    document.body.classList.remove("micerr");
  }
}
// navegador de computador (Chrome/Edge): em vez do microfone, ouve o som de uma aba ou do
// sistema pela janela de compartilhamento. Precisa de um gesto (tecla D ou clique).
const IS_APP = IS_ELECTRON || Boolean(window.webkit && window.webkit.messageHandlers && window.webkit.messageHandlers.log);
const CAN_SHARE = !IS_APP && !IS_TOUCH && Boolean(navigator.mediaDevices && navigator.mediaDevices.getDisplayMedia) &&
  /Chrome\//.test(navigator.userAgent) && !/Firefox\//.test(navigator.userAgent);
let shareMsg = "";
async function useComputerSound() {
  if (!CAN_SHARE) return;
  try {
    const st = await navigator.mediaDevices.getDisplayMedia({
      video: true,
      audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false, suppressLocalAudioPlayback: false },
      systemAudio: "include",
    });
    for (const tr of st.getVideoTracks()) {
      tr.stop();
      st.removeTrack(tr);
    }
    const at = st.getAudioTracks()[0];
    if (!at) {
      shareMsg = "veio sem som — escolha uma aba e marque \u201ccompartilhar áudio\u201d";
      return;
    }
    shareMsg = "";
    hasBlackhole = true;
    hud.className = "";
    // se a pessoa parar o compartilhamento, volta pro microfone
    at.addEventListener("ended", () => {
      audioSource = "";
      initAudio().catch(() => {});
    });
    await startAnalysers(st, "som do computador");
  } catch (e) {
    nlog(`som do computador: ${e.name}`);
  }
}
window.useComputerSound = useComputerSound;
let audioAsked = false;
function askAudio() {
  if (audioAsked) return;
  audioAsked = true;
  initAudio().catch((e) => {
    nlog(`audio ERRO ${e.name}: ${e.message}`);
    audioAsked = !IS_TOUCH;
    hud.className = "err";
    hud.textContent = IS_ELECTRON
      ? "sem acesso ao som do sistema — feche e abra o Visia de novo"
      : IS_TOUCH
        ? "sem microfone — toque de novo e permita o microfone"
        : "sem acesso ao áudio — libera o microfone em Ajustes → Privacidade → Microfone → Visia, e reabre o app";
    if (IS_TOUCH) document.body.classList.add("micerr");
  });
}
if (!IS_TOUCH) askAudio();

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
const FLUX_N = 384;
const beatSt = {
  lo: 0, hi: 0.3, pb: 0.15, pm: 0.12, ph: 0.1, fAvg: 0, fDev: 0, last: 0,
  buf: new Float32Array(FLUX_N), n: 0, dt: 1 / 60, prevNow: 0,
  locked: false, lag: 0, next: 0, lastFire: 0, period: 0, conf: 0, detected: 0,
};
// Acha o pulso: o intervalo em que o padrão do kick mais se repete (autocorrelação
// do fluxo) e a fase em que os kicks caem. Roda ~3x por segundo.
function beatLock() {
  const B = beatSt;
  const N = FLUX_N;
  const a = new Float32Array(N);
  let mean = 0;
  let peak = 0;
  for (let i = 0; i < N; i++) {
    a[i] = B.buf[(B.n + i) % N]; // do mais antigo pro mais novo
    mean += a[i];
    if (a[i] > peak) peak = a[i];
  }
  mean /= N;
  let e0 = 0;
  for (let i = 0; i < N; i++) {
    a[i] -= mean;
    e0 += a[i] * a[i];
  }
  e0 /= N;
  const lagMin = Math.round(0.3 / B.dt);
  const lagMax = Math.min(N >> 1, Math.round(0.75 / B.dt));
  const acf = new Float32Array(lagMax + 2);
  let best = 0;
  let bestScore = -1;
  for (let lag = lagMin; lag <= lagMax + 1; lag++) {
    let sum = 0;
    for (let i = lag; i < N; i++) sum += a[i] * a[i - lag];
    acf[lag] = sum / (N - lag);
    // leve preferência por 100–170 bpm (centro em 132)
    const bpm = 60 / (lag * B.dt);
    const w = Math.exp(-0.5 * (Math.log2(bpm / 132) / 0.5) ** 2);
    if (lag <= lagMax && acf[lag] * w > bestScore) {
      bestScore = acf[lag] * w;
      best = lag;
    }
  }
  const conf = e0 > 0 ? acf[best] / e0 : 0;
  B.conf = conf;
  // precisa de kick de verdade (pico de fluxo) e de padrão repetido
  if (!(conf > 0.22 && peak > 0.045)) {
    B.locked = false;
    return;
  }
  // intervalo fracionário (parábola nos vizinhos)
  let lagF = best;
  if (best > lagMin && best < lagMax) {
    const y0 = acf[best - 1], y1 = acf[best], y2 = acf[best + 1];
    const den = y0 - 2 * y1 + y2;
    if (den < 0) lagF = best + Math.max(-0.5, Math.min(0.5, (0.5 * (y0 - y2)) / den));
  }
  // fase: há quantos quadros caiu o último kick
  let bestPh = 0;
  let bestSum = -1e9;
  for (let ph = 0; ph < best; ph++) {
    let sum = 0;
    for (let k = 0; ; k++) {
      const idx = Math.round(N - 1 - ph - k * lagF);
      if (idx < 0) break;
      sum += a[idx];
    }
    if (sum > bestSum) {
      bestSum = sum;
      bestPh = ph;
    }
  }
  let next = B.n + (lagF - bestPh);
  // não repete nem pula batida ao reajustar a fase
  while (next - B.lastFire < lagF * 0.6) next += lagF;
  while (next - B.n > lagF * 1.2) next -= lagF;
  if (next <= B.n) next += lagF;
  B.next = next;
  B.lag = lagF;
  B.period = lagF * B.dt;
  B.locked = true;
}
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
        gl_PointSize = sz * uPx * 8.5 / -mv.z;
        vec3 col = mix(uPurple, uGreen, smoothstep(0.2, 0.9, band + flow.y * 0.15));
        col = mix(col, uChrome, amp * amp);
        vC = col;
        vA = 0.2 + amp * 0.55;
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
  uPalTex: { value: palTex },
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
        uniform sampler2D uPalTex;
        #define PI 3.14159265
        vec3 pal(float t){ return texture2D(uPalTex, vec2(fract(t), 0.5)).rgb; }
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
          float hit = 0.0;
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
            glow += c * (0.0005 + amp * amp * 0.003) * stripe / (1.0 + abs(d) * 40.0);
            if (d < 0.002) { hit = 1.0; break; }
            t += d * 0.8;
            if (t > 28.0) break;
          }
          vec3 col = glow * (0.22 + uMid * 0.3);
          col *= exp(-t * 0.07) * 1.5 + 0.2;
          // parede de verdade: veias gravadas, relevo, especular e cor furta-cor
          if (hit > 0.5) {
            vec3 p = ro + rd * t;
            vec2 e = vec2(0.004, 0.0);
            vec3 n = normalize(vec3(map(p + e.xyy) - map(p - e.xyy), map(p + e.yxy) - map(p - e.yxy), map(p + e.yyx) - map(p - e.yyx)));
            float sd = map(p) * 0.0 + side;
            vec3 q = p;
            q.xy = path(p.z) + rot(p.z * 0.11 + uTime * 0.25) * (p.xy - path(p.z));
            // cristal: normal facetada + grade de neon (anéis e linhas ao longo do túnel)
            vec2 wq = q.xy - path(p.z);
            float ang = atan(wq.y, wq.x);
            // muito mais linhas: anéis e longitudinais densos, mais uma malha fina por cima
            float ringL = smoothstep(0.44, 0.49, abs(fract(p.z * 3.2) - 0.5));
            float longL = smoothstep(0.44, 0.49, abs(fract(ang * 22.0 / PI) - 0.5));
            float fineL = max(smoothstep(0.42, 0.49, abs(fract(p.z * 12.8) - 0.5)), smoothstep(0.42, 0.49, abs(fract(ang * 88.0 / PI) - 0.5))) * 0.35;
            float gridL = max(ringL, longL);
            n = normalize(floor(n * 3.5) + 0.5);
            float diff = max(0.0, dot(n, -rd));
            float fres = pow(1.0 - diff, 3.0);
            float spec = pow(max(0.0, dot(reflect(rd, n), -rd)), 40.0);
            float k = p.z * 0.06 - uTime * 0.12 + (sd > 0.0 ? 0.0 : 0.5);
            float amp = texture2D(uFFT, vec2(0.01 + fract(k) * 0.5, 0.5)).r;
            vec3 base = pal(k + fres * 0.25);
            // só linhas sobre preto: anéis, linhas ao longo do túnel, curvas de nível
            // da própria superfície e o contorno das dobras
            float lv = gyr(q * 2.2 + 0.7) * 7.0;
            float topo = smoothstep(0.4, 0.49, abs(fract(lv) - 0.5));
            float topo2 = smoothstep(0.38, 0.49, abs(fract(gyr(q * 4.6 - 1.3) * 9.0) - 0.5)) * 0.5;
            float rim = 0.0;
            vec3 surf = pal(k + 0.33) * gridL * (0.35 + amp * 1.6 + uBeat * 0.6);
            surf += pal(k + 0.5) * fineL * (0.3 + amp * 0.8);
            surf += pal(k + 0.1) * topo * (0.3 + amp * 0.9);
            surf += pal(k + 0.75) * topo2 * (0.25 + amp * 0.8);
            surf += pal(k + 0.6) * rim * 0.5;
            col += surf * exp(-t * 0.1) * 1.25;
          }
          // fim do túnel: só um brilho fundo e constante, que respira de leve com o grave (sem piscar)
          col += pal(uTime * 0.05 + 0.25) * (0.02 + uBass * 0.02) / (0.12 + dot(uv, uv) * 5.0) * 0.06;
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
  uniform sampler2D uPalTex;
  vec3 uv3(float t){
    // lê a rampa da paleta atual (C troca)
    return texture2D(uPalTex, vec2(fract(t + uHue), 0.5)).rgb;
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
    uPalTex: { value: palTex },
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
    col *= 1.9 + uBass * 0.7;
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
    vec3 col = uv3(T.y * 0.8 + uTravel * 0.01) * T.x * (2.0 + uMid * 1.3);
    col += uv3(T.y + 0.5) * 0.05;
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


// olho de Hórus (wedjat) em GLSL, usado no hórus e no totem
const WEDJAT = `
  float sdSeg(vec2 p, vec2 a, vec2 b){
    vec2 pa = p - a, ba = b - a;
    return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
  }
  // wedjat no desenho clássico: olho amendoado, pupila redonda pendurada na pálpebra
  // de cima, sobrancelha longa, risco no canto de fora, lágrima em lâmina e cauda
  // diagonal que termina num caracol enrolando pra cima.
  // devolve (traço, íris, pupila, dentro do olho)
  vec4 wedjat(vec2 q, float open, float pr, float w){
    float x = q.x / 0.36;
    float k = max(0.0, 1.0 - x * x);
    float inX = step(abs(x), 1.0);
    // pálpebra de cima bem arqueada, a de baixo mais rasa; canto de dentro cai um pouco
    float tiltY = -0.02 * (1.0 - x) * 0.5;
    float up = 0.02 + tiltY + 0.15 * open * k;
    float lo = 0.02 + tiltY - 0.075 * open * k;
    float line = smoothstep(w, w * 0.4, abs(q.y - up)) * inX;
    line += smoothstep(w, w * 0.4, abs(q.y - lo)) * inX;
    // risco do canto de fora, engrossando na ponta
    float cx = clamp((q.x - 0.36) / 0.2, 0.0, 1.0);
    line += smoothstep(w * (0.9 + cx), w * 0.4, abs(q.y - 0.02)) * step(0.36, q.x) * step(q.x, 0.56);
    // sobrancelha: longa, grossa no meio, afinando nas pontas, passa do olho no lado de fora
    float bx = (q.x - 0.04) / 0.5;
    float bw = w * (2.5 - 1.6 * bx * bx);
    line += smoothstep(bw, bw * 0.5, abs(q.y - 0.21 - 0.075 * (1.0 - bx * bx))) * step(abs(bx), 1.0);
    // lágrima: lâmina que desce do olho e alarga embaixo
    float ty = clamp((lo - q.y) / 0.24, 0.0, 1.0);
    line += smoothstep(w * (0.7 + 1.5 * ty), w * 0.3, abs(q.x + 0.05 + 0.02 * ty)) * step(lo - 0.24, q.y) * step(q.y, lo);
    // cauda: desce na diagonal e enrola pra cima num caracol
    line += smoothstep(w, w * 0.4, sdSeg(q, vec2(0.04, -0.045), vec2(0.36, -0.315)));
    vec2 sc = q - vec2(0.36, -0.23);
    float sr = length(sc);
    float st = fract((atan(sc.y, sc.x) + PI * 0.5) / (2.0 * PI));
    float sd = min(abs(sr - 0.085 + 0.034 * st), abs(sr - 0.085 + 0.034 * (st + 1.0)));
    line += smoothstep(w, w * 0.4, sd) * step(sr, 0.1) * step(0.012, sr);
    // íris redonda pendurada na pálpebra de cima; pupila redonda no meio
    vec2 ic = vec2(0.0, up - 0.095);
    float ir = length(q - vec2(ic.x, mix(0.02, ic.y, open)));
    float inside = step(q.y, up) * step(lo, q.y) * inX;
    return vec4(min(line, 1.0), step(ir, 0.1) * inside, step(ir, pr) * inside, inside);
  }
`;
// totem: divindade-máquina gerada por código. Figura espelhada feita de peças de
// circuito em pixel; as peças trocam na batida e o totem inteiro renasce a cada frase/drop.
const totMode = makePsy(`
  uniform float uBeatN; uniform float uTotSeed;
  uniform float uBuild; uniform float uSlide; uniform float uWave; uniform float uExpl;
  uniform float uHeadSym; uniform float uHeadFlip;
  ${WEDJAT}
  float h1(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float h1f(float x){ return fract(sin(x * 91.345) * 47453.5453); }
  // meia-largura do corpo por altura (0 = pés, 1 = topo): base, pernas, quadril, tronco, ombros, pescoço, cabeça, coroa
  float prof(float yn, float sd){
    float j = (h1f(floor(yn * 16.0) + sd * 7.0) - 0.5) * 0.07;
    float w;
    if (yn < 0.07) w = 0.30;
    else if (yn < 0.34) w = 0.17;
    else if (yn < 0.42) w = 0.25;
    else if (yn < 0.67) w = 0.19;
    else if (yn < 0.76) w = 0.33;
    else if (yn < 0.80) w = 0.07;
    else if (yn < 0.94) w = 0.15;
    else w = 0.07;
    return w + j;
  }
  bool inTotem(vec2 c, float sd){
    float yn = (c.y + 0.47) / 0.94;
    if (yn < 0.0 || yn > 1.0) return false;
    bool on = c.x < prof(yn, sd);
    if (yn > 0.07 && yn < 0.34 && c.x < 0.045) on = false;
    // braços: barras saindo do tronco em linhas sorteadas (cada totem tem os seus)
    if (yn > 0.40 && yn < 0.74) {
      float row = floor(yn * 16.0);
      if (h1f(row + sd * 3.1) > 0.45 && c.x < 0.36 + 0.14 * h1f(row + sd)) on = true;
    }
    // chifres
    if (yn > 0.88 && c.x > 0.12 && c.x < 0.20 + 0.06 * h1f(sd)) on = true;
    return on;
  }
  // peça: devolve (linha, preenchimento, branco)
  vec3 glyph(vec2 q, float t, float hh){
    float d = max(abs(q.x), abs(q.y));
    float r = length(q);
    float line = 0.0, fill = 0.0, white = 0.0;
    if (t < 1.0) {
      line = step(0.34, d) * step(d, 0.44) + step(0.15, d) * step(d, 0.24);
      fill = step(d, 0.09);
    } else if (t < 2.0) {
      float b = min(abs(q.x), abs(q.y));
      line = step(b, 0.09) * step(d, 0.42);
      fill = step(0.3, d) * step(d, 0.44) * 0.5;
    } else if (t < 3.0) {
      line = step(0.28, r) * step(r, 0.4) + step(r, 0.12);
      fill = step(r, 0.28) * 0.4;
    } else if (t < 4.0) {
      float m = abs(q.x) + abs(q.y);
      line = step(0.34, m) * step(m, 0.47) + step(m, 0.14);
      fill = step(m, 0.34) * 0.35;
    } else if (t < 5.0) {
      float s = step(0.5, fract(q.y * (3.0 + floor(hh * 4.0)) + hh));
      line = s * step(abs(q.x), 0.42) * step(abs(q.y), 0.42);
    } else if (t < 6.0) {
      vec2 g = fract(q * 3.0 + 0.5) - 0.5;
      line = step(length(g), 0.24) * step(d, 0.48);
    } else if (t < 7.0) {
      float lens = abs(q.y) - 0.27 * (1.0 - pow(abs(q.x) / 0.45, 2.0));
      float inside = step(lens, 0.0) * step(abs(q.x), 0.45);
      white = inside * step(0.2, r);
      fill = inside * step(r, 0.2) * step(0.08, r) * 1.6;
      line = step(abs(lens + 0.03), 0.035) * step(abs(q.x), 0.45);
    } else {
      line = step(abs(fract((q.y - abs(q.x)) * 3.0) - 0.5), 0.2) * step(d, 0.44);
    }
    return vec3(line, fill, white);
  }
  vec3 cellCol(vec2 p, float sd){
    float S = 0.072;
    vec2 cid = floor(p / S);
    vec2 cc = (cid + 0.5) * S;
    if (!inTotem(cc, sd)) return vec3(-1.0);
    float ynC = (cc.y + 0.47) / 0.94;
    // montagem: dos pés à cabeça, cada bloco entra crescendo (com um pulinho)
    float k = clamp((uBuild * 1.4 - (ynC * 0.75 + h1(cid + sd * 3.3) * 0.25)) / 0.12, 0.0, 1.0);
    if (k <= 0.0) return vec3(0.0);
    k = k * k * (3.0 - 2.0 * k);
    k *= 1.0 + 0.3 * sin(k * PI);
    // esteiras: algumas fileiras e colunas deslizam um bloco por batida
    float rowSel = step(0.55, h1(vec2(cid.y, sd)));
    float colSel = (1.0 - rowSel) * step(0.7, h1(vec2(cid.x + 5.0, sd)));
    vec2 pc = p;
    pc.x += rowSel * (h1(vec2(cid.y + 9.0, sd)) > 0.5 ? 1.0 : -1.0) * uSlide * S;
    pc.y += colSel * (h1(vec2(cid.x, sd + 2.0)) > 0.5 ? 1.0 : -1.0) * uSlide * S;
    float hs = h1(floor(pc / S) + sd * 13.7);
    float n = hs < 0.5 ? 1.0 : (hs < 0.93 ? 2.0 : 4.0);
    vec2 sp = pc / S * n;
    vec2 sid = floor(sp);
    vec2 q = fract(sp) - 0.5;
    // onda que sobe dos pés à cabeça a cada batida, inflando os blocos;
    // no drop os blocos se afastam
    float wv = exp(-pow((ynC - uWave) * 7.0, 2.0));
    q /= k * (1.0 + 0.3 * wv) / (1.0 + uExpl * 1.3);
    // alguns blocos giram um quarto de volta por batida
    q = rot(step(0.75, h1(sid + 4.4 + sd)) * 1.5708 * uSlide) * q;
    float PX = n < 1.5 ? 14.0 : (n < 3.0 ? 8.0 : 5.0);
    vec2 q0 = q;
    q = (floor(q * PX) + 0.5) / PX;
    float hid = h1(sid + n * 31.0 + sd * 5.3);
    float live = step(h1(sid + 7.7), 0.22);
    float hh = h1(sid + n * 17.0 + sd * 5.3 + live * uBeatN * 0.37);
    vec3 g = glyph(q, floor(hh * 8.0), hid);
    // peças grandes: quase metade vira olho de Hórus (pixel mais fino pra ler o desenho)
    if (n < 1.5 && h1(sid + 21.7 + sd) < 0.45) {
      vec2 qw = (floor(q0 * 26.0) + 0.5) / 26.0;
      vec4 wj = wedjat(qw * 1.12 + vec2(0.0, -0.05), 1.0 - 0.9 * live * uBeat, 0.045, 0.034);
      g = vec3(wj.x, (wj.y - wj.z) * 1.6, 0.0) * step(max(abs(q0.x), abs(q0.y)), 0.46);
    }
    // cada altura do corpo tem sua família de cor (cabeça, tronco, pernas), com pouca variação
    float zone = ynC * 0.55 + sd * 0.13;
    vec3 ca = uv3(zone + hid * 0.07), cb = uv3(zone + 0.12 + hid * 0.1);
    float d = max(abs(q.x), abs(q.y));
    vec3 col = ca * 0.045 + cb * g.x * 0.95 + ca * g.y * 0.5 + vec3(0.9) * g.z;
    col *= 1.0 - step(0.45, d);
    col *= 1.0 + live * uBeat * 1.6 + wv * 0.7;
    return col;
  }
  void main(){
    vec2 uv = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    float sd = uSeed + uTotSeed;
    vec2 p = uv / (1.0 + uBass * 0.035);
    p.y += uBeat * 0.006;
    // tranco: algumas fileiras escorregam de lado na batida
    float row = floor(p.y / 0.06);
    p.x += (h1f(row + uBeatN) - 0.5) * 0.06 * uKick * step(0.7, h1f(row * 1.3 + uBeatN));
    vec2 m = vec2(abs(p.x), p.y);
    float yn = (p.y + 0.47) / 0.94;
    vec3 col = cellCol(m, sd);
    if (col.r < 0.0) {
      // fora do corpo: peças e olhinhos soltos, piscando
      col = vec3(0.0);
      vec2 g = m / 0.03;
      vec2 id = floor(g);
      float hh = h1(id + sd);
      if (hh > 0.94) {
        vec2 q = fract(g) - 0.5;
        q = (floor(q * 6.0) + 0.5) / 6.0;
        vec3 gl = glyph(q, floor(h1(id + 3.3) * 8.0), hh);
        col = uv3(hh * 5.0) * (gl.x * 0.5 + gl.y * 0.25) + vec3(0.5) * gl.z;
        col *= 0.5 + 0.5 * sin(uTime * 2.0 + hh * 40.0);
      }
    } else {
      // o corpo acende de baixo (grave) pra cima (agudo)
      col *= 0.45 + 1.3 * fft(clamp(yn, 0.0, 1.0) * 0.55);
      // coluna: chakras no eixo
      float sy = fract(p.y / 0.06) - 0.5;
      float chak = step(abs(p.x), 0.012) * step(abs(sy), 0.3) * step(0.42, yn) * step(yn, 0.76);
      col = mix(col, uv3(yn * 2.0) * (0.4 + 2.0 * fft(yn * 0.5)), chak);
    }
    // símbolo da cabeça: vira como uma placa e mostra outro (Hórus, estrela, lua, lótus)
    vec2 e = p - vec2(0.0, 0.36);
    e.x /= max(0.04, uHeadFlip);
    e = (floor(e * 260.0) + 0.5) / 260.0;
    float shown = step(0.8, uBuild) * step(abs(e.x), 0.2);
    float plate = step(length(e * vec2(1.0, 1.25)), 0.135) * shown;
    col = mix(col, vec3(0.0), plate);
    vec2 sq = e / 0.27;
    vec3 ink = mix(vec3(1.0), uv3(0.1), 0.5);
    if (uHeadSym < 0.5) {
      float blink = pow(max(0.0, sin(uTime * 0.9)), 40.0);
      vec4 wj = wedjat(sq, 1.0 - 0.95 * blink, 0.035 + uBass * 0.03, 0.024);
      vec2 ip = sq - vec2(0.0, 0.075);
      vec3 iris = uv3(length(ip) * 9.0 + uTime * 0.1) * (0.7 + 0.5 * step(0.5, fract(atan(ip.y, ip.x) * 2.5 + uSpin)));
      col += ink * wj.x * 1.2 * shown;
      col = mix(col, iris, wj.y * shown);
      col = mix(col, vec3(0.0), wj.z * shown);
    } else if (uHeadSym < 1.5) {
      // estrela de 8 pontas dentro de um anel, girando
      float sr = length(sq), sa = atan(sq.y, sq.x) + uSpin * 0.3;
      float f = 0.1 + 0.24 * pow(abs(cos(sa * 4.0)), 5.0) * (1.0 + uBass * 0.3);
      col += ink * (step(sr, f) + step(abs(sr - 0.4), 0.022)) * 1.1 * shown;
      col = mix(col, uv3(0.5), step(sr, 0.06) * shown);
    } else if (uHeadSym < 2.5) {
      // lua crescente com uma estrela
      float moon = step(length(sq), 0.34) * step(0.3, length(sq - vec2(0.14, 0.06)));
      col += ink * (moon + step(length(sq - vec2(0.2, 0.1)), 0.05 + uBeat * 0.03)) * 1.1 * shown;
    } else {
      // flor de lótus: oito pétalas abrindo com o grave
      float lr = length(sq), la = atan(sq.y, sq.x) + uSpin * 0.15;
      float pa = abs(fract(la * 8.0 / (2.0 * PI)) - 0.5) * 2.0;
      float tip = 0.14 + (0.26 + uBass * 0.06) * (1.0 - pa * pa);
      float tip2 = 0.08 + 0.14 * (1.0 - pow(abs(fract(la * 8.0 / (2.0 * PI) + 0.5) - 0.5) * 2.0, 2.0));
      col += ink * (step(abs(lr - tip), 0.022) + step(abs(lr - tip2), 0.018) * 0.8) * 1.1 * shown;
      col = mix(col, uv3(0.5), step(lr, 0.06) * shown);
    }
    float tl = dot(col, vec3(0.299, 0.587, 0.114));
    col = max(mix(vec3(tl), col, 1.5), 0.0);
    col = col / (1.0 + max(max(col.r, col.g), col.b) * 0.5);
    gl_FragColor = vec4(col, 1.0);
  }
`);
totMode.u.uBeatN = { value: 0 };
totMode.u.uTotSeed = { value: 0 };
Object.assign(totMode.u, { uBuild: { value: 0 }, uSlide: { value: 0 }, uWave: { value: 0 }, uExpl: { value: 0 }, uHeadSym: { value: 0 }, uHeadFlip: { value: 1 } });
const totSt = { build: 0, slide: 0, slideT: 0, wave: 0, sd: -1, flip: 0, sym: 0 };

// ---------- modo: tarô psicodélico ----------
// Arcanos Maiores como cenas surreais: figura recortada (estátuas/divindades do
// Cleveland Museum, CC0), céu no arco (sol, lua, estrela, nebulosa/planeta da NASA),
// criaturas do Haeckel espelhadas, moldura ornamentada. A carta vira no ritmo.
// Imagens: web/images (o app do Mac injeta window.VISIA_IMAGES; no Windows vem de images/index.json).
const tarotPools = { any: [] };
// tag = nome da figura no arquivo (cma-<tag>-<acervo>.jpg); outras fontes por família
const FIG_KEYS = ["buddha-seated", "marble-head", "buddha", "shiva", "ganesha", "krishna", "vishnu", "lakshmi", "parvati",
  "tara", "saraswati", "durga", "kali", "hanuman", "surya", "ganga", "devi", "yakshi", "mask", "tiger", "lotus", "butterfly"];
function tagOf(name) {
  for (const k of FIG_KEYS) if (name.startsWith(`cma-${k}-`) || name.startsWith(`wm-${k}-`) || name.startsWith(`kg-${k}-`)) return k === "butterfly" ? "creature" : k;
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
// recorte de verdade: parte das bordas da foto e segue o fundo (liso ou em degradê)
// até bater no contorno da figura. Devolve uma textura RGBA com alfa + faixa de luz da figura.
function cutout(img, deep) {
  const sc = Math.min(1, 768 / Math.max(img.width, img.height));
  const w = Math.max(8, Math.round(img.width * sc));
  const h = Math.max(8, Math.round(img.height * sc));
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const g = c.getContext("2d", { willReadFrequently: true });
  g.drawImage(img, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data;
  const n = w * h;
  const bg = new Uint8Array(n);
  const stack = new Int32Array(n);
  let sp = 0;
  const push = (i) => {
    if (!bg[i]) {
      bg[i] = 1;
      stack[sp++] = i;
    }
  };
  for (let x = 0; x < w; x++) {
    push(x);
    push((h - 1) * w + x);
  }
  for (let y = 0; y < h; y++) {
    push(y * w);
    push(y * w + w - 1);
  }
  const T = 13;
  while (sp > 0) {
    const i = stack[--sp];
    const k = i * 4;
    const x = i % w;
    const tryN = (j) => {
      if (bg[j]) return;
      const q = j * 4;
      if (Math.abs(d[q] - d[k]) + Math.abs(d[q + 1] - d[k + 1]) + Math.abs(d[q + 2] - d[k + 2]) < T) {
        bg[j] = 1;
        stack[sp++] = j;
      }
    };
    if (x > 0) tryN(i - 1);
    if (x < w - 1) tryN(i + 1);
    if (i >= w) tryN(i - w);
    if (i < n - w) tryN(i + w);
  }
  // pinturas: o primeiro passo só tira a mesa do escâner e para na borda do papel.
  // Continua pra dentro enquanto o anel em volta for de uma cor só (moldura, papel),
  // e para quando o anel já for o desenho.
  if (deep) {
    for (let pass = 0; pass < 9; pass++) {
      const ring = [];
      for (let i = 0; i < n; i++) {
        if (bg[i]) continue;
        const x = i % w;
        if ((x > 0 && bg[i - 1]) || (x < w - 1 && bg[i + 1]) || (i >= w && bg[i - w]) || (i < n - w && bg[i + w])) ring.push(i);
      }
      if (!ring.length) break;
      const med = [0, 1, 2].map((ch) => {
        const v = ring.map((i) => d[i * 4 + ch]).sort((a, b) => a - b);
        return v[v.length >> 1];
      });
      const near = (i) => Math.abs(d[i * 4] - med[0]) + Math.abs(d[i * 4 + 1] - med[1]) + Math.abs(d[i * 4 + 2] - med[2]);
      const seeds = ring.filter((i) => near(i) < 50);
      if (seeds.length < ring.length * 0.55) break;
      const backup = bg.slice();
      sp = 0;
      for (const i of seeds) {
        bg[i] = 1;
        stack[sp++] = i;
      }
      while (sp > 0) {
        const i = stack[--sp];
        const k = i * 4;
        const x = i % w;
        for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i >= w ? i - w : -1, i < n - w ? i + w : -1]) {
          if (j < 0 || bg[j]) continue;
          const q = j * 4;
          if (Math.abs(d[q] - d[k]) + Math.abs(d[q + 1] - d[k + 1]) + Math.abs(d[q + 2] - d[k + 2]) < 16 && near(j) < 75) {
            bg[j] = 1;
            stack[sp++] = j;
          }
        }
      }
      let fg = 0;
      for (let i = 0; i < n; i++) if (!bg[i]) fg++;
      if (fg < n * 0.025) {
        bg.set(backup);
        break;
      }
    }
  }
  // alfa suavizado (média 3x3 do fundo, o que também come 1px de halo)
  const out = new Uint8Array(n * 4);
  const hist = new Uint32Array(256);
  let fgCount = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      let b = 0;
      let cnt = 0;
      for (let dy = -1; dy <= 1; dy++) {
        const yy = y + dy;
        if (yy < 0 || yy >= h) continue;
        for (let dx = -1; dx <= 1; dx++) {
          const xx = x + dx;
          if (xx < 0 || xx >= w) continue;
          b += bg[yy * w + xx];
          cnt++;
        }
      }
      const a = Math.max(0, 1 - (b / cnt) * 1.6);
      const o = ((h - 1 - y) * w + x) * 4; // linhas invertidas (DataTexture não usa flipY)
      out[o] = d[i * 4];
      out[o + 1] = d[i * 4 + 1];
      out[o + 2] = d[i * 4 + 2];
      out[o + 3] = Math.round(a * 255);
      if (a > 0.9) {
        hist[Math.round(d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114)]++;
        fgCount++;
      }
    }
  }
  // figura quase inteira virou fundo (ou quase nada): recorte não confiável
  const frac = fgCount / n;
  if (frac < (deep ? 0.02 : 0.06) || frac > 0.93) throw new Error(`recorte ${Math.round(frac * 100)}%`);
  let acc = 0;
  let lo = 0;
  let hi = 255;
  for (let v = 0; v < 256; v++) {
    acc += hist[v];
    if (acc < fgCount * 0.04) lo = v;
    if (acc < fgCount * 0.96) hi = v;
  }
  const lm = landmarks(bg, w, h);
  const tex = new THREE.DataTexture(out, w, h, THREE.RGBAFormat);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.minFilter = THREE.LinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.needsUpdate = true;
  return { tex, lo: lo / 255, hi: Math.max(lo + 30, hi) / 255, lm, frac };
}
// Marcos da figura a partir da silhueta (uv: u da esquerda, v de baixo pra cima):
// eixo do corpo, 7 chakras na altura certa, cabeça e extremidades (mãos, braços, armas).
function landmarks(bg, w, h) {
  const rmin = new Int32Array(h).fill(w);
  const rmax = new Int32Array(h).fill(-1);
  const rsum = new Float64Array(h);
  const rcnt = new Int32Array(h);
  let x0 = w, x1 = -1, y0 = h, y1 = -1, sx = 0, cnt = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (bg[y * w + x]) continue;
      if (x < rmin[y]) rmin[y] = x;
      if (x > rmax[y]) rmax[y] = x;
      rsum[y] += x;
      rcnt[y]++;
      sx += x;
      cnt++;
      if (x < x0) x0 = x;
      if (x > x1) x1 = x;
      if (y < y0) y0 = y;
      if (y > y1) y1 = y;
    }
  }
  const cx = sx / Math.max(1, cnt);
  const H = Math.max(1, y1 - y0 + 1);
  const W = Math.max(1, x1 - x0 + 1);
  const rowCx = (yc) => {
    let s = 0, c = 0;
    const r = Math.max(2, Math.round(H * 0.03));
    for (let y = Math.max(y0, yc - r); y <= Math.min(y1, yc + r); y++) {
      s += rsum[y];
      c += rcnt[y];
    }
    return c ? s / c : cx;
  };
  const uv = (x, y) => [x / w, 1 - y / h];
  // sentada (larga) ou em pé (alta): muda onde ficam os chakras
  const standing = Math.min(1, Math.max(0, (H / W - 1.2) / 1.0));
  const SEAT = [0.1, 0.24, 0.38, 0.52, 0.67, 0.83, 0.97];
  const STAND = [0.48, 0.54, 0.61, 0.7, 0.8, 0.9, 0.985];
  const chak = SEAT.map((s, i) => {
    const f = s + (STAND[i] - s) * standing;
    const y = Math.round(y1 - f * H);
    return uv(cx * 0.5 + rowCx(y) * 0.5, y);
  });
  // extremidades: ponto mais afastado do eixo em cada faixa de altura, por lado
  const BANDS = 8;
  const cand = [];
  for (let b = 0; b < BANDS; b++) {
    const ya = Math.round(y1 - (0.2 + ((b + 1) / BANDS) * 0.72) * H);
    const yb = Math.round(y1 - (0.2 + (b / BANDS) * 0.72) * H);
    const best = [{ e: 0 }, { e: 0 }];
    for (let y = Math.max(y0, ya); y <= Math.min(y1, yb); y++) {
      if (!rcnt[y]) continue;
      if (cx - rmin[y] > best[0].e) best[0] = { e: cx - rmin[y], x: rmin[y], y };
      if (rmax[y] - cx > best[1].e) best[1] = { e: rmax[y] - cx, x: rmax[y], y };
    }
    best.forEach((p, side) => p.e > W * 0.25 && cand.push({ ...p, side, b }));
  }
  const inset = W * 0.05;
  const pts = [];
  // cabeça: topo da silhueta
  let hs = 0, hc = 0;
  for (let y = y0; y <= Math.min(y1, y0 + Math.round(H * 0.1)); y++) {
    hs += rsum[y];
    hc += rcnt[y];
  }
  const headX = hc ? hs / hc : cx;
  pts.push(uv(headX, y0 + H * 0.06));
  const link = [6];
  for (const side of [0, 1]) {
    const cs = cand.filter((c) => c.side === side).sort((a, b) => b.e - a.e);
    const picked = [];
    for (const c of cs) {
      if (picked.length >= 2) break;
      if (picked.every((p) => Math.abs(p.b - c.b) >= 2)) picked.push(c);
    }
    for (const c of picked) {
      const p = uv(c.x + (side === 0 ? inset : -inset), c.y);
      pts.push(p);
      // liga ao chakra de altura mais próxima
      let bi = 0;
      chak.forEach((ck, i) => {
        if (Math.abs(ck[1] - p[1]) < Math.abs(chak[bi][1] - p[1])) bi = i;
      });
      link.push(bi);
    }
  }
  return { chak, pts, link, top: uv(headX, y0), base: uv(cx, y1), bx: [x0 / w, x1 / w] };
}
const LM_DEFAULT = {
  chak: [0.1, 0.24, 0.38, 0.52, 0.67, 0.83, 0.97].map((v) => [0.5, v]),
  pts: [[0.5, 0.9]],
  link: [6],
  top: [0.5, 0.97],
  base: [0.5, 0.03],
  bx: [0.2, 0.8],
};
function addImage(url) {
  const name = decodeURIComponent(url.split("/").pop());
  texLoader.load(
    url,
    (tx) => {
      if (IS_TOUCH && Math.max(tx.image.width, tx.image.height) > 900) {
        const k = 900 / Math.max(tx.image.width, tx.image.height);
        const cv = document.createElement("canvas");
        cv.width = Math.round(tx.image.width * k);
        cv.height = Math.round(tx.image.height * k);
        cv.getContext("2d", { willReadFrequently: true }).drawImage(tx.image, 0, 0, cv.width, cv.height);
        tx.image = cv;
        tx.needsUpdate = true;
      }
      tx.colorSpace = THREE.SRGBColorSpace;
      tx.minFilter = THREE.LinearFilter;
      tx.userData.aspect = tx.image.width / tx.image.height;
      tx.userData.name = name;
      const isRel = /^(kali-|wm-(durga-(mahishasura-mardini|popular)|lakshmi|saraswati|kali-india)|kg-(devi|durga|lakshmi)|cma-tara-1970)/.test(name);
      if (isRel) (tarotPools.relevo ||= []).push(tx);
      if (name.startsWith("kali-")) {
        (tarotPools.kalifull ||= []).push(tx);
        return;
      }
      if (name.startsWith("fera-")) {
        tx.wrapS = tx.wrapT = THREE.ClampToEdgeWrapping;
        tx.userData.own = /Application%20Support|Application Support|AppData|userData|\/mata-\d+\.\w+$/.test(url) ? 1 : 0;
        (tarotPools.fera ||= []).push(tx);
        return;
      }
      if (name.startsWith("fogo-")) {
        try {
          addFire(tx.image);
        } catch (e) {
          nlog(`fogo: falhou ${name}: ${e.message}`);
        }
        tx.dispose();
        return;
      }
      if (name.startsWith("tribal-") || name.startsWith("irezumi-")) {
        const asp = tx.userData.aspect;
        let out = tx, oval = 1;
        try {
          const co = name.includes("-ref-") ? { frac: 1, tex: { dispose() {} } } : cutout(tx.image, 0);
          // recorte que deu certo tira o fundo; se ficou quase tudo, é imagem com cenário
          if (co.frac < 0.8) {
            tx.dispose();
            out = co.tex;
            oval = 0;
          } else co.tex.dispose();
        } catch {}
        out.userData.aspect = asp;
        out.userData.oval = oval;
        out.userData.name = name;
        // carpa recortada vira peixe nadando; o resto é figura de centro
        const isKoi = /karper|carp|koi/.test(name) && !oval;
        (tarotPools[name.startsWith("tribal-") ? "tribal" : isKoi ? "koi" : "irezumi"] ||= []).push(out);
        return;
      }
      if (name.startsWith("gotico-")) {
        tx.wrapS = tx.wrapT = THREE.ClampToEdgeWrapping;
        (tarotPools[name.includes("cologne-cathedral-0006") ? "gotFac" : "gotRose"] ||= []).push(tx);
        return;
      }
      if (name.startsWith("buda-")) {
        tx.wrapS = tx.wrapT = THREE.ClampToEdgeWrapping;
        try {
          tx.userData.piv = goldPivot(tx.image, tx.userData.aspect, name);
        } catch {
          tx.userData.piv = [0, 0];
        }
        (tarotPools.buda ||= []).push(tx);
        return;
      }
      if (name.startsWith("mata-")) {
        tx.wrapS = tx.wrapT = THREE.ClampToEdgeWrapping;
        // foto que a própria pessoa pôs na pasta dela (não veio com o app)
        tx.userData.own = /Application%20Support|Application Support|AppData|userData|\/mata-\d+\.\w+$/.test(url) ? 1 : 0;
        // quão colorida a foto já é: natural (pouco) ganha o banho neon inteiro
        tx.userData.grade = 1;
        try {
          const cv = document.createElement("canvas");
          cv.width = cv.height = 32;
          const g = cv.getContext("2d", { willReadFrequently: true });
          g.drawImage(tx.image, 0, 0, 32, 32);
          const d = g.getImageData(0, 0, 32, 32).data;
          let sat = 0;
          for (let i = 0; i < d.length; i += 4) {
            const mx = Math.max(d[i], d[i + 1], d[i + 2]), mn = Math.min(d[i], d[i + 1], d[i + 2]);
            sat += mx > 20 ? (mx - mn) / mx : 0;
          }
          sat /= d.length / 4;
          tx.userData.grade = Math.min(1, Math.max(0, (0.6 - sat) / 0.2));
          nlog(`mata: ${name.slice(0, 30)} cor=${sat.toFixed(2)} banho=${tx.userData.grade.toFixed(2)}`);
        } catch {}
        (tarotPools.mata ||= []).push(tx);
        return;
      }
      // pintura colorida (Kalighat): aparece com as cores originais e tem preferência
      tx.userData.paint = name.startsWith("kg-") || /kalighat|lakshmi-2003-132|saraswati-2003-150/.test(name) ? 1 : 0;
      try {
        Object.assign(tx.userData, analyzeBg(tx.image));
      } catch {
        tx.userData.bg = new THREE.Color(0.5, 0.5, 0.5);
        tx.userData.tol = 0.2;
      }
      const tag = tagOf(name);
      tx.userData.cut = 0;
      tx.userData.lo = 0;
      tx.userData.hi = 1;
      if (tag !== "nebula" && tag !== "planet") {
        try {
          const co = cutout(tx.image, tx.userData.paint);
          Object.assign(co.tex.userData, tx.userData, { cut: 1, lo: co.lo, hi: co.hi, lm: co.lm, frac: co.frac });
          if (!isRel) tx.dispose();
          tx = co.tex;
        } catch (e) {
          nlog(`recorte falhou ${name}: ${e.message}`);
        }
      }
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
  if (IS_TOUCH) {
    // no máximo 4 de cada família (prefixo do nome), pra caber na memória do celular
    const seen = {};
    list = list.filter((u) => {
      const fam = decodeURIComponent(u.split("/").pop()).split("-")[0];
      seen[fam] = (seen[fam] || 0) + 1;
      return seen[fam] <= (fam === "cma" ? 10 : fam === "kg" ? 6 : 4);
    });
  }
  list.slice(0, 400).forEach(addImage);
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
  ["VIII", "A FORÇA", "durga hanuman tiger", 1, 0],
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
  uHead: { value: new THREE.Vector2(0, 0.2) },
  uHeadR: { value: 0.1 },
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
            col = mix(col, mix(uC0 * 0.02, uC3 * 0.12, l) + im * 0.03, 0.85);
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
    blending: THREE.AdditiveBlending,
    depthTest: false,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: "varying vec2 vUv; void main(){vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
    fragmentShader: `
      uniform float uTime; uniform float uFlow; uniform float uBeat; uniform float uBass; uniform float uMid; uniform float uHigh;
      uniform float uRing; uniform float uBlink; uniform float uSky; uniform float uMotif;
      uniform sampler2D uSkyTex; uniform float uHasSky; uniform float uSkyAspect; uniform float uPaperTex;
      uniform vec2 uHead; uniform float uHeadR;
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
        // sem carta: só o que tinha dentro (céu, astro, auréola, aura), solto sobre o fundo
        vec3 gold = uC2;
        vec3 col = vec3(0.0);
        float da = -1.0;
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
          } else if (uMotif < -9.0) {
            // olho no triângulo: desligado (a pedido)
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
          // auréola atrás da cabeça: disco, anel de pétalas e raios finos
          vec2 hh2 = p - uHead;
          float hl = length(hh2), hang = atan(hh2.y, hh2.x);
          float pa2 = abs(fract(hang * 16.0 / (2.0 * PI)) - 0.5) * 2.0;
          float prr = uHeadR * (0.86 + 0.14 * (1.0 - pa2 * pa2)) * (1.0 + uBass * 0.06);
          sky += gold * (ln(hl - prr, 0.0016) + ln(hl - uHeadR * 0.82, 0.0012) * 0.7 + ln(hl - uHeadR * 1.12, 0.001) * 0.5) * (0.9 + uBeat * 0.6);
          sky += gold * pow(max(0.0, sin(hang * 24.0 + uFlow * 0.3)), 16.0) * smoothstep(uHeadR * 2.2, uHeadR * 1.15, hl) * step(uHeadR * 1.15, hl) * 0.35;
          sky += uC3 * exp(-hl / uHeadR * 1.6) * (0.25 + uBass * 0.2);
          // aura atrás da figura + anel que expande na batida
          vec2 fa = p - vec2(0.0, -0.08);
          float fr = length(fa);
          sky += uC3 * exp(-fr * 9.0) * (0.08 + uBeat * 0.25);
          sky += gold * exp(-abs(fr - uRing) * 90.0) * 0.6 * (1.0 - uRing / 0.4);
          col = sky;
        }
        // some pras bordas, sem nenhum contorno
        col *= smoothstep(1.0, 0.55, length(p / vec2(0.29, 0.5)));
        gl_FragColor = vec4(col, 1.0);
      }`,
  })
);
card.add(cardFace);
// figura central e criaturas (imagem recortada pela cor da borda)
const FIG_FRAG = `
  uniform sampler2D uTex; uniform vec3 uBg; uniform float uTol; uniform float uKey;
  uniform vec3 uA; uniform vec3 uB; uniform float uTreat; uniform float uAlpha; uniform float uGlow;
  uniform float uLo; uniform float uHi;
  varying vec2 vUv;
  void main(){
    vec4 tx = texture2D(uTex, vUv);
    float a = 1.0;
    if (uKey > 1.5) a = tx.a;
    else if (uKey > 0.5) a = smoothstep(uTol, uTol + 0.12, distance(tx.rgb, uBg));
    vec2 m = abs(vUv - 0.5);
    a *= smoothstep(0.5, 0.4, m.x) * smoothstep(0.5, 0.4, m.y);
    float l0 = dot(tx.rgb, vec3(0.299, 0.587, 0.114));
    float l = clamp((l0 - uLo) / max(0.05, uHi - uLo), 0.0, 1.0);
    vec3 c = uTreat > 1.5
      ? tx.rgb * 1.05
      : uTreat < 0.5
      ? mix(uA * 0.1, uB * 1.5, smoothstep(0.0, 0.7, l)) + vec3(1.0, 0.95, 0.85) * pow(l, 4.0) * 0.5
      : mix(vec3(l0), tx.rgb, 1.3) * (0.55 + 0.6 * l) / max(0.25, l0 + 0.15) * 0.5;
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
    uLo: { value: 0 },
    uHi: { value: 1 },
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
// sem carta não tem placa de numeral nem de nome
topText.mesh.visible = botText.mesh.visible = false;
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

// prefere pintura: 3 em cada 4 vezes, se houver
function preferPaint(pool) {
  const paints = pool.filter((tx) => tx.userData.paint);
  const use = paints.length && Math.random() < 0.75 ? paints : pool;
  return use[(Math.random() * use.length) | 0];
}
// tarô: só estátuas (as pinturas ficam pro oráculo e pro mahal)
function pickFrom(tags) {
  for (const t of tags.split(" ")) {
    const pool = (tarotPools[t] || []).filter((tx) => !tx.userData.paint);
    if (pool.length) return pool[(Math.random() * pool.length) | 0];
  }
  const any = tarotPools.any.filter((tx) => !tx.userData.paint);
  return any.length ? any[(Math.random() * any.length) | 0] : null;
}
function setFig(F, tx, treat) {
  F.u.uTex.value = tx;
  F.u.uAlpha.value = tx ? 1 : 0;
  if (!tx) return;
  F.u.uBg.value.copy(tx.userData.bg);
  F.u.uTol.value = Math.min(tx.userData.tol, 0.32);
  F.u.uKey.value = tx.userData.cut ? 2 : 1;
  F.u.uLo.value = tx.userData.lo;
  F.u.uHi.value = tx.userData.hi;
  F.u.uTreat.value = tx.userData.paint ? 2 : treat;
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
  setFig(fig, ftx, 0);
  fig.u.uA.value.copy(cols[0]);
  fig.u.uB.value.copy(cols[3]);
  const fa = ftx ? ftx.userData.aspect : 0.7;
  const fh = CARD_H * 0.6;
  const fw = Math.min(fh * fa, CARD_W * 0.7);
  fig.mesh.scale.set(fw, fw / fa, 1);
  fig.mesh.position.set(0, -CARD_H * 0.07, 0);
  // auréola: atrás da cabeça da figura (topo da silhueta), em coordenadas da carta
  const lmTop = ftx && ftx.userData.lm ? ftx.userData.lm.top : [0.5, 0.92];
  TU.uHead.value.set(((lmTop[0] - 0.5) * fw) / CARD_H, (-CARD_H * 0.07 + (lmTop[1] - 0.5 - 0.07) * (fw / fa)) / CARD_H);
  TU.uHeadR.value = Math.min(0.2, ((fw / fa) * 0.24) / CARD_H);
  fig.flip = num === "XII";
  const ctx = pickFrom("creature");
  for (const [F, side] of [[crL, -1], [crR, 1]]) {
    setFig(F, null, 0);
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



// lótus: mandala em 3D. Sete anéis de pétalas, cada um no seu plano; os planos
// inclinam e giram em perspectiva (giroscópio) e de tempos em tempos se alinham
// numa mandala plana. O grave abre a flor em profundidade.
const lotMode = makePsy(`
  uniform float uTilt; uniform float uDepth; uniform float uYaw;
  void main(){
    vec2 uv = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    vec3 ro = vec3(0.0, 0.0, -2.7);
    vec3 rd = normalize(vec3(uv, 1.55));
    // a câmera orbita devagar em volta da flor
    mat2 ry = rot(uYaw);
    ro.xz = ry * ro.xz;
    rd.xz = ry * rd.xz;
    vec3 col = vec3(0.0);
    // de fora pra dentro: as pétalas de dentro cobrem as de fora
    for (int k = 0; k < 7; k++) {
      float fk = 6.0 - float(k);
      // inclinação própria de cada anel
      float ax = sin(uTravel * 0.11 + fk * 0.9) * (0.06 + 1.1 * uTilt);
      float ay = cos(uTravel * 0.085 + fk * 1.3) * (0.06 + 1.1 * uTilt);
      vec3 n = normalize(vec3(sin(ay) * cos(ax), -sin(ax), cos(ay) * cos(ax)));
      vec3 u1 = normalize(cross(vec3(0.0, 1.0, 0.0), n));
      vec3 v1 = cross(n, u1);
      vec3 c = vec3(0.0, 0.0, (3.0 - fk) * 0.16 * uDepth);
      float den = dot(rd, n);
      float tt = dot(c - ro, n) / den;
      if (abs(den) > 0.001 && tt > 0.0) {
        vec3 hp = ro + rd * tt - c;
        vec2 q = vec2(dot(hp, u1), dot(hp, v1));
        float r = length(q);
        float dir = mod(fk, 2.0) * 2.0 - 1.0;
        float a = atan(q.y, q.x) + uSpin * dir * 0.45 + fk * 0.35;
        // lótus: 8 pétalas no miolo, 16 no meio, 24 por fora; cada camada defasada meia pétala
        float N = fk < 2.0 ? 8.0 : (fk < 5.0 ? 16.0 : 24.0);
        float sg = 2.0 * PI / N;
        a += mod(fk, 2.0) * sg * 0.5;
        float aa = abs(mod(a, sg) - sg * 0.5) / (sg * 0.5);
        float r0 = 0.1 + fk * 0.16;
        float len = (0.27 + 0.05 * uBeat) * (0.9 + fk * 0.05);
        float amp = fft(0.03 + fk * 0.08);
        // pétala de lótus: base estreita, barriga larga, ponta fina.
        // u = posição ao longo da pétala (0 base, 1 ponta); a largura segue um seno torto
        float u = (r - r0) / len;
        float shape = u > 0.0 && u < 1.0 ? pow(sin(PI * pow(u, 0.62)), 0.75) * 0.96 : 0.0;
        float inside = step(aa, shape) * step(0.0, u) * step(u, 1.0);
        float edge = smoothstep(0.1, 0.0, abs(aa - shape)) * step(0.02, u) * step(u, 1.0);
        // nervuras finas acompanhando o comprimento, mais a nervura do meio
        float sv = shape > 0.01 ? aa / shape : 1.0;
        float veins = pow(abs(cos(sv * PI * 3.0)), 24.0) * 0.35 + exp(-aa * 30.0) * 0.6;
        float fade = 1.0 / (1.0 + tt * tt * 0.06);
        float back = den > 0.0 ? 1.0 : 0.55;
        vec3 pc = uv3(fk * 0.11 + uTime * 0.02);
        // cor mais clara na base, cheia na ponta; a pétala de cima cobre a de baixo
        vec3 body = mix(pc * 0.12 + vec3(0.1), pc * 0.55, smoothstep(0.1, 0.95, u)) * (0.6 + amp * 1.1) + pc * veins * (0.25 + amp);
        col = mix(col, body * fade * back, inside * 0.88);
        col += pc * edge * (0.75 + amp * 1.3) * fade * back;
      }
    }
    // miolo do lótus: disco com sementes em anel
    float rc = length(uv);
    float ac = atan(uv.y, uv.x);
    float pod = 0.075 * (1.0 + uBeat * 0.12);
    col = mix(col, uv3(0.5) * 0.25, smoothstep(pod, pod - 0.006, rc));
    col += uv3(0.45) * smoothstep(0.004, 0.0, abs(rc - pod)) * 1.2;
    for (int j = 0; j < 2; j++) {
      float rj = pod * (0.38 + 0.36 * float(j));
      float nj = 6.0 + 6.0 * float(j);
      vec2 sdp = vec2((fract(ac * nj / (2.0 * PI) + float(j) * 0.5) - 0.5) * (2.0 * PI / nj) * rj, rc - rj);
      col += uv3(0.2) * smoothstep(0.011, 0.007, length(sdp)) * (0.9 + uBeat);
    }
    col += uv3(0.2) * smoothstep(0.011, 0.007, rc) * (0.9 + uBeat);
    col = col / (1.0 + max(max(col.r, col.g), col.b) * 0.7);
    gl_FragColor = vec4(col, 1.0);
  }
`);
Object.assign(lotMode.u, { uTilt: { value: 0 }, uDepth: { value: 0.5 }, uYaw: { value: 0 } });
const lotSt = { tiltT: 1, kick: 0 };


// hórus: túnel infinito de olhos de Hórus (wedjat) desenhados por fórmula.
// Anéis de olhos nascem no centro e voam pra fora em espiral logarítmica, piscando
// em sequência na batida; no meio, um olho grande cuja pupila dilata no grave.
const horMode = makePsy(`
  uniform float uPupil; uniform float uChaseN; uniform float uBlinkC;
  float hh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  ${WEDJAT}
  float hn(vec2 p){
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hh(i), hh(i + vec2(1.0, 0.0)), f.x), mix(hh(i + vec2(0.0, 1.0)), hh(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  uniform sampler2D uHor;
  // o símbolo clássico, lido do desenho: (traço, branco do olho, pupila). Espelhado = olho esquerdo
  vec3 hor(vec2 q, float sc){
    vec2 t = q / vec2(sc, sc / 1.356) + 0.5;
    t.x = 1.0 - t.x;
    if (t.x < 0.0 || t.x > 1.0 || t.y < 0.0 || t.y > 1.0) return vec3(0.0);
    return texture2D(uHor, t).rgb;
  }
  void main(){
    vec2 uv = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    float r = length(uv);
    float a = atan(uv.y, uv.x);
    vec3 col = vec3(0.0);
    vec3 GOLD = vec3(1.0, 0.78, 0.3);
    vec3 NIGHT = vec3(0.01, 0.03, 0.1);
    // túnel: 8 olhos por anel, firmes; a luz corre o anel a cada batida
    float N = 8.0;
    float lnS = 2.0 * PI / N;
    float lr = log(max(r, 0.0001)) / lnS - uTravel * 0.09;
    float ring = floor(lr);
    float par = mod(ring, 2.0);
    float ang = a / (2.0 * PI) * N + par * 0.5 + uSpin * 0.08 * (par * 2.0 - 1.0);
    float ci = floor(ang);
    vec2 q = vec2(fract(ang) - 0.5, fract(lr) - 0.5);
    if (par > 0.5) q.x = -q.x;
    vec3 e = hor(q, 0.92);
    float chase = mod(ci - uChaseN - ring * 3.0, N);
    float lit = step(chase, 0.5) * uBeat;
    float fade = smoothstep(0.34, 0.46, r) * smoothstep(1.4, 0.85, r);
    float amp = fft(fract(abs(ring) * 0.137) * 0.5 + 0.02);
    vec3 c1 = mix(GOLD, uv3(ring * 0.13), 0.45);
    col += NIGHT * 2.0 * e.g * fade;
    col = mix(col, c1 * (0.5 + amp * 0.7 + lit * 1.2), e.r * fade);
    col = mix(col, vec3(0.0), e.b * fade);
    // olho central: grande, parado, respirando de leve
    vec2 cq = uv / (1.0 + uBass * 0.03);
    // disco escuro atrás, pra ele se destacar do túnel
    col *= smoothstep(0.3, 0.42, r);
    // ondas: o símbolo inteiro se expande e some, no pulso
    for (int k = 0; k < 3; k++) {
      float ph = fract(uTravel * 0.04 + float(k) / 3.0);
      col += mix(GOLD, uv3(0.2 + float(k) * 0.2), 0.5) * hor(cq / (1.0 + ph * 0.9), 0.72).r * (1.0 - ph) * (1.0 - ph) * 0.14;
    }
    vec3 ce = hor(cq, 0.72);
    col = mix(col, NIGHT + uv3(0.6) * 0.05 * (0.5 + 0.5 * sin(uTime * 0.4)), ce.g);
    col = mix(col, vec3(0.0), ce.b);
    // um brilho dourado nasce na pupila com o grave
    col += GOLD * ce.b * uPupil * 0.3;
    // traço em ouro, com um brilho correndo devagar
    col = mix(col, GOLD * (0.78 + 0.22 * sin(cq.x * 7.0 - cq.y * 3.0 + uTime * 0.8)) * (1.0 + uBeat * 0.2), ce.r);
    col = col / (1.0 + max(max(col.r, col.g), col.b) * 0.45);
    gl_FragColor = vec4(col, 1.0);
  }
`);
// molde do olho de Hórus: desenho em domínio público (Jeff Dahl, Wikimedia Commons).
// Canais: R = traço, G = branco do olho, B = pupila
const horCanvas = document.createElement("canvas");
horCanvas.width = 1024;
horCanvas.height = 755;
const horTex = new THREE.CanvasTexture(horCanvas);
horTex.minFilter = THREE.LinearFilter;
{
  const img = new Image();
  img.onload = () => {
    try {
      const g = horCanvas.getContext("2d", { willReadFrequently: true });
      g.imageSmoothingQuality = "high";
      g.drawImage(img, 0, 0, horCanvas.width, horCanvas.height);
      const id = g.getImageData(0, 0, horCanvas.width, horCanvas.height);
      const d = id.data;
      for (let i = 0; i < d.length; i += 4) {
        const r = d[i], gg = d[i + 1], b = d[i + 2];
        const stroke = Math.max(0, Math.min(1, (b - Math.max(r, gg)) / 120));
        const pupil = Math.max(0, Math.min(1, 1 - Math.max(r, gg, b) / 90));
        const sclera = Math.max(0, Math.min(1, (Math.min(r, gg, b) - 150) / 80));
        d[i] = stroke * 255;
        d[i + 1] = sclera * 255;
        d[i + 2] = pupil * 255;
        d[i + 3] = 255;
      }
      g.putImageData(id, 0, 0);
      horTex.needsUpdate = true;
    } catch (err) {
      nlog(`hórus: molde falhou ${err.message}`);
    }
  };
  img.onerror = () => nlog("hórus: molde não carregou");
  img.src = "assets/horus.png";
}
horMode.u.uHor = { value: horTex };
Object.assign(horMode.u, { uPupil: { value: 0 }, uChaseN: { value: 0 }, uBlinkC: { value: 0 } });
const horSt = { blink: 0 };


// cosmos: voo por dentro de um fractal volumétrico infinito (kaliset em 3D).
// Técnica de volume baseada no "Star Nest" de Pablo Roman Andrioli (Kali), licença MIT.
const cosMode = makePsy(`
  uniform float uFold; uniform float uPunch;
  void main(){
    vec2 uv = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    vec3 dir = normalize(vec3(uv * (1.05 - uPunch * 0.25), 1.0));
    // o olhar rola e vira devagar
    dir.xz = rot(sin(uTime * 0.05) * 0.6 + uSpin * 0.03) * dir.xz;
    dir.xy = rot(uSpin * 0.05) * dir.xy;
    vec3 from = vec3(1.0, 0.5, 0.5) + vec3(uTravel * 0.011, uTravel * 0.005, uTravel * 0.003 - 2.0);
    float s = 0.1, fade = 1.0;
    vec3 v = vec3(0.0);
    for (int r = 0; r < 15; r++) {
      vec3 p = from + s * dir * 0.5;
      p = abs(vec3(0.85) - mod(p, vec3(1.7)));
      float pa = 0.0, a = 0.0;
      for (int i = 0; i < 14; i++) {
        p = abs(p) / dot(p, p) - uFold;
        float l = length(p);
        a += abs(l - pa);
        pa = l;
      }
      float dm = max(0.0, 0.3 - a * a * 0.001);
      a *= a * a;
      if (r > 6) fade *= 1.0 - dm;
      v += vec3(fade) * 0.22;
      // cor pela profundidade, na paleta atual; cada camada responde a uma faixa do som
      v += uv3(s * 0.85 + uTime * 0.015) * a * 0.0016 * fade * (0.6 + 1.2 * fft(0.03 + s * 0.25));
      fade *= 0.73;
      s += 0.1;
    }
    v = mix(vec3(length(v)), v, 0.95) * 0.0085 * (0.75 + uBass * 0.6 + uBeat * 0.3);
    v = pow(v, vec3(1.2)) * 3.4;
    v = v / (1.0 + max(max(v.r, v.g), v.b) * 0.7);
    gl_FragColor = vec4(v, 1.0);
  }
`);
Object.assign(cosMode.u, { uFold: { value: 0.53 }, uPunch: { value: 0 } });
const cosSt = { foldT: 0.53 };


// ambiente de estúdio que o metal reflete (usado no cromo e no sigilo)
const CHROME_ENV = `
  // Cromo de verdade é reflexo: céu claro em cima, uma faixa branca estourada
  // logo acima do horizonte, linha preta no horizonte e chão escuro embaixo,
  // mais painéis de luz de estúdio. O ambiente gira com a música, então o
  // reflexo escorre pela superfície.
  float panel(float az, float y, float azc, float azw, float y0, float y1){
    float d = abs(mod(az - azc + PI, 2.0 * PI) - PI);
    return smoothstep(azw, azw * 0.85, d) * smoothstep(y0, y0 + 0.02, y) * smoothstep(y1, y1 - 0.02, y);
  }
  vec3 env(vec3 r){
    float y = r.y;
    float az = atan(r.z, r.x) + uTravel * 0.06;
    vec3 c = mix(vec3(0.05, 0.06, 0.08), vec3(0.75, 0.82, 0.95), smoothstep(0.0, 0.85, y));
    c = mix(c, vec3(1.35), smoothstep(0.0, 0.05, y) * smoothstep(0.26, 0.05, y));
    if (y < 0.0) c = mix(vec3(0.0), vec3(0.2, 0.18, 0.17), smoothstep(-0.02, -0.9, y));
    c *= smoothstep(0.0, 0.02, abs(y));
    // painéis de estúdio: dois brancos grandes, tiras finas na cor da paleta
    c += vec3(1.8) * panel(az, y, 0.8, 0.42, 0.34, 0.72);
    c += vec3(1.4) * panel(az, y, -2.2, 0.3, 0.3, 0.6);
    c += uv3(0.1) * 2.2 * panel(az, y, 2.4, 0.07, -0.5, 0.75);
    c += uv3(0.55) * 2.2 * panel(az, y, -0.6, 0.05, -0.6, 0.7);
    c += uv3(0.3) * 1.2 * smoothstep(0.985, 1.0, sin(y * 14.0 - uTravel * 0.25)) * step(y, 0.0);
    // luz de frente: respira com o kick, sem piscar (era um estrobo)
    c += vec3(1.0) * pow(max(0.0, -r.z), 40.0) * (0.35 + uBeat * 0.4);
    return c;
  }
`;
// sigilo: tribais cyber cromados. Quatro peças de metal líquido (cada uma com quatro
// lâminas curvas) cruzam a tela, giram e, quando se encontram, se fundem e se
// separam de novo. No kick todas são puxadas pro centro e colidem.
const sigMode = makePsy(`
  uniform vec4 uG[4]; uniform vec4 uSp[16]; uniform float uTwist;
  float hh(float x){ return fract(sin(x * 91.345) * 47453.5453); }
  float smin(float a, float b, float k){
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
    return mix(b, a, h) - k * h * (1.0 - h);
  }
  float map(vec3 p){
    float d = 10.0;
    for (int g = 0; g < 4; g++) {
      vec3 q = p - uG[g].xyz;
      float lq = length(q);
      float dg;
      if (lq > 1.9) {
        dg = lq - 1.55;
      } else {
        // cada peça gira no próprio eixo; as lâminas curvam como tribal
        q.xy = rot(uG[g].w + lq * uTwist * (g == 1 || g == 2 ? -1.0 : 1.0)) * q.xy;
        dg = lq - 0.17;
        for (int i = 0; i < 4; i++) {
          vec3 a = uSp[g * 4 + i].xyz;
          float L = length(a);
          vec3 n = a / L;
          float h = clamp(dot(q, n) / L, 0.0, 1.0);
          float r = uSp[g * 4 + i].w * (1.0 - h) * (1.0 - h * 0.4);
          dg = smin(dg, length(q - n * h * L) - r, 0.15);
        }
      }
      // peças vizinhas se fundem: ponte de metal líquido
      d = smin(d, dg, 0.42);
    }
    return d;
  }
  ${CHROME_ENV}
  float h2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  // tramas de bits: blocos espalhados de 0 e 1, cada um um pedaço de dado correndo.
  vec3 bits(vec2 uv, float seed){
    vec2 R = uv * 2.3 + seed;
    vec2 id = floor(R), l = fract(R);
    float a = h2(id + seed), b = h2(id + seed + 5.1), c = h2(id + seed + 9.7);
    if (a > 0.78) return vec3(0.0);
    vec2 ctr = 0.5 + (vec2(b, c) - 0.5) * 0.3;
    vec2 hs = vec2(0.16 + 0.2 * c, 0.1 + 0.22 * b);
    vec2 bd = abs(l - ctr) - hs;
    if (max(bd.x, bd.y) > 0.0) return vec3(0.0);
    float life = smoothstep(-0.2, 0.5, sin(uTime * (0.15 + b * 0.25) + a * 40.0));
    float N = 12.0 + floor(c * 3.0) * 5.0;
    vec2 g = l * N;
    vec2 cell = floor(g);
    float rowH = h2(vec2(cell.y, a * 91.0));
    // cada linha corre na sua velocidade, pra um lado ou pro outro
    float sh = floor(uTime * (1.0 + rowH * 5.0) * (rowH > 0.5 ? 1.0 : -1.0));
    vec2 cf = fract(g) - 0.5;
    vec2 cid = vec2(cell.x + sh, cell.y);
    float bit = step(0.5, h2(cid + id * 17.0));
    float hot = step(0.94, h2(cid + id * 3.0 + floor(uTime * 3.0)));
    // 0 e 1 escritos: o zero é um anel oval, o um tem bandeira e pé
    float zr = length(cf / vec2(0.2, 0.31));
    float zero = smoothstep(0.62, 0.72, zr) * smoothstep(1.05, 0.95, zr);
    float one = step(abs(cf.x - 0.02), 0.055) * step(abs(cf.y), 0.31);
    one = max(one, step(abs(cf.x), 0.17) * step(abs(cf.y + 0.27), 0.045));
    one = max(one, step(abs(cf.x + 0.07 - (cf.y - 0.2) * 0.9), 0.05) * step(abs(cf.y - 0.2), 0.11) * step(cf.x, 0.02));
    float m = mix(zero, one, bit);
    // cada coluna brilha com uma faixa do som
    m *= 0.55 + 1.1 * fft(h2(vec2(cell.x, a)) * 0.6 + 0.02);
    vec3 colr = uv3(0.08 + b * 0.35);
    return (colr * (0.5 + uBeat * 0.35) + vec3(1.0) * hot * (0.15 + uHigh * 1.6)) * m * life;
  }
  vec3 nrm(vec3 p){
    vec2 e = vec2(0.003, 0.0);
    return normalize(vec3(map(p + e.xyy) - map(p - e.xyy), map(p + e.yxy) - map(p - e.yxy), map(p + e.yyx) - map(p - e.yyx)));
  }
  float march(vec3 ro, vec3 rd, int steps){
    float t = 0.0;
    for (int i = 0; i < 64; i++) {
      if (i >= steps) break;
      float d = map(ro + rd * t);
      if (d < 0.002) return t;
      t += d * 0.85;
      if (t > 11.0) break;
    }
    return -1.0;
  }
  void main(){
    vec2 uv = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    // fundo: escuro com um brilho fundo, e tramas de bits espalhadas em duas profundidades
    vec3 col = uv3(0.62) * 0.05 * exp(-dot(uv, uv) * 1.6) * (1.0 + uBass * 0.8);
    col += bits(uv * 0.8 + vec2(uTime * 0.004, 0.0), 3.7) * 0.4;
    col += bits(uv * 1.45 + vec2(-uTime * 0.007, 0.11), 11.3);
    vec3 ro = vec3(0.0, 0.0, -5.6);
    vec3 rd = normalize(vec3(uv, 1.6));
    mat2 ry = rot(sin(uTime * 0.19) * 0.25);
    ro.xz = ry * ro.xz; rd.xz = ry * rd.xz;
    float t = march(ro, rd, 64);
    if (t > 0.0) {
      vec3 p = ro + rd * t;
      vec3 n = nrm(p);
      vec3 r = reflect(rd, n);
      vec3 refl = env(r);
      // as peças se espelham umas nas outras
      float t2 = march(p + n * 0.03, r, 20);
      if (t2 > 0.0) refl = env(reflect(r, nrm(p + n * 0.03 + r * t2))) * 0.75;
      float ao = clamp(map(p + n * 0.25) / 0.25, 0.0, 1.0);
      float fres = pow(1.0 - max(0.0, dot(-rd, n)), 4.0);
      // cromo de verdade: reflete quase tudo; a cor da paleta só lambe as bordas
      col = refl * (0.9 + 0.1 * fres) * (0.5 + 0.5 * ao) + uv3(0.2) * fres * 0.3;
    }
    col = col / (1.0 + max(max(col.r, col.g), col.b) * 0.3);
    gl_FragColor = vec4(col, 1.0);
  }
`);
sigMode.u.uG = { value: Array.from({ length: 4 }, () => new THREE.Vector4()) };
sigMode.u.uSp = { value: Array.from({ length: 16 }, () => new THREE.Vector4(1, 0, 0, 0.1)) };
sigMode.u.uTwist = { value: 0.3 };
const sigSt = { pieces: [], kick: 0, clock: 0 };
function sigPiece() {
  // uma peça: 4 lâminas quase no plano da tela, uma ou duas compridas
  const base = Math.random() * Math.PI * 2;
  return {
    spikes: Array.from({ length: 4 }, (_, i) => {
      const a = base + (i / 4) * Math.PI * 2 + (Math.random() - 0.5) * 0.7;
      const dir = new THREE.Vector3(Math.cos(a), Math.sin(a), (Math.random() - 0.5) * 0.5).normalize();
      const long = i < 2 && Math.random() < 0.75;
      return { dir, len: long ? 1.1 + Math.random() * 0.45 : 0.5 + Math.random() * 0.4, rad: long ? 0.15 : 0.12 + Math.random() * 0.05 };
    }),
    // órbita própria: frequências e fases diferentes fazem as peças se cruzarem
    fx: 0.5 + Math.random() * 0.5, fy: 0.4 + Math.random() * 0.5, fz: 0.3 + Math.random() * 0.4,
    px: Math.random() * 6.28, py: Math.random() * 6.28, pz: Math.random() * 6.28,
    spin: (Math.random() < 0.5 ? -1 : 1) * (0.25 + Math.random() * 0.35), rot: Math.random() * 6.28,
  };
}
sigSt.pieces = Array.from({ length: 4 }, sigPiece);
// cromo: metal líquido espelhado (techno). Cinco gotas de cromo se fundem e se
// separam; o que colore é o reflexo: tubos de neon e um estrobo que bate no kick.
const croMode = makePsy(`
  uniform float uEn; uniform float uKs; uniform float uR[5];
  float smin(float a, float b, float k){
    float h = clamp(0.5 + 0.5 * (b - a) / k, 0.0, 1.0);
    return mix(b, a, h) - k * h * (1.0 - h);
  }
  float map(vec3 p){
    float tt = uTravel * 0.22;
    float d = 10.0;
    for (int i = 0; i < 5; i++) {
      float fi = float(i);
      vec3 c = vec3(sin(tt * 0.7 + fi * 1.3), cos(tt * 0.9 + fi * 2.1), sin(tt * 0.5 + fi * 0.7)) * (0.6 + uEn * 0.4);
      d = smin(d, length(p - c) - (0.4 + 0.16 * uR[i]), 0.5);
    }
    // o kick passa pela superfície como uma onda larga e lenta, não um arrepio
    d += 0.022 * uKs * sin(p.x * 4.0 + uTime * 2.2) * sin(p.y * 3.5 - uTime * 1.7) * sin(p.z * 3.0);
    return d;
  }
  ${CHROME_ENV}
  float march(vec3 ro, vec3 rd, int steps){
    float t = 0.0;
    for (int i = 0; i < 56; i++) {
      if (i >= steps) break;
      float d = map(ro + rd * t);
      if (d < 0.002) return t;
      t += d * 0.9;
      if (t > 8.0) break;
    }
    return -1.0;
  }
  vec3 nrm(vec3 p){
    vec2 e = vec2(0.003, 0.0);
    return normalize(vec3(map(p + e.xyy) - map(p - e.xyy), map(p + e.yxy) - map(p - e.yxy), map(p + e.yyx) - map(p - e.yyx)));
  }
  void main(){
    vec2 uv = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    vec3 ro = vec3(0.0, 0.0, -3.4 + uKs * 0.1);
    vec3 rd = normalize(vec3(uv, 1.5));
    mat2 ry = rot(uSpin * 0.15);
    ro.xz = ry * ro.xz;
    rd.xz = ry * rd.xz;
    // fundo: preto, com linhas de laser varrendo
    // kick: as linhas de laser do fundo acendem (as gotas continuam pesadas)
    vec3 col = uv3(0.6) * smoothstep(0.496, 0.5, abs(fract(uv.y * 3.0 - uTravel * 0.05) - 0.5)) * (0.2 + uBeat * 0.7);
    col += uv3(0.1) * smoothstep(0.003, 0.0, abs(uv.x - sin(uTravel * 0.08) * 0.8)) * 0.2;
    float t = march(ro, rd, 56);
    if (t > 0.0) {
      vec3 p = ro + rd * t;
      vec3 n = nrm(p);
      vec3 r = reflect(rd, n);
      vec3 refl = env(r);
      // segundo reflexo: as gotas se espelham umas nas outras
      float t2 = march(p + n * 0.02, r, 28);
      if (t2 > 0.0) {
        vec3 p2 = p + n * 0.02 + r * t2;
        refl = env(reflect(r, nrm(p2))) * 0.8;
      }
      // metal: reflete quase tudo, escurece de leve nas dobras
      float ao = clamp(map(p + n * 0.25) / 0.25, 0.0, 1.0);
      float fres = pow(1.0 - max(0.0, dot(-rd, n)), 4.0);
      col = refl * (0.9 + 0.1 * fres) * (0.55 + 0.45 * ao);
      // agudos: a borda do metal pega um fio de cor da paleta
      col += uv3(0.3) * fres * uHigh * 1.4;
    }
    col = col / (1.0 + max(max(col.r, col.g), col.b) * 0.3);
    gl_FragColor = vec4(col, 1.0);
  }
`);
Object.assign(croMode.u, { uEn: { value: 0 }, uKs: { value: 0 }, uR: { value: [0, 0, 0, 0, 0] } });
const croSt = { en: 0, k: 0, kT: 0 };

// mahal: corredor infinito de arcos recortados de palácio indiano. Cada parede é
// vazada em treliça de estrelas (jaali); a gente atravessa uma depois da outra,
// e no fim do corredor arde uma chama.
const mahMode = makePsy(`
  uniform sampler2D uFig; uniform float uFigAspect; uniform float uHasFig; uniform float uFigLo; uniform float uFigHi; uniform float uFigIn; uniform float uFigPaint;
  float mh(float x){ return fract(sin(x * 91.345) * 47453.5453); }
  // treliça jaali: linhas em 4 direções formam estrelas de 8 pontas
  float jaali(vec2 q, float f){
    float l = 1.0;
    for (int i = 0; i < 4; i++) {
      float a = float(i) * PI / 4.0;
      l = min(l, abs(fract(dot(q, vec2(cos(a), sin(a))) * f) - 0.5));
    }
    return l;
  }
  // arco recortado (multifoil) com ponta: > 0 dentro da abertura
  float archIn(vec2 q, float cusps){
    float w = 0.34, h0 = 0.05;
    if (q.y < h0) return min(w - abs(q.x), q.y + 0.62);
    vec2 d = q - vec2(0.0, h0);
    float th = atan(d.y, abs(d.x));
    float r = w * (0.9 + 0.1 * abs(cos(th * cusps))) * (1.0 + 0.32 * pow(sin(th), 7.0));
    return r - length(d);
  }
  void main(){
    vec2 uv = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    uv = rot(sin(uTime * 0.13) * 0.05) * uv;
    uv.y += 0.06;
    float trav = uTravel * 0.13;
    float fr = fract(trav), base = floor(trav);
    vec3 col = vec3(0.0);
    float T = 1.0;
    // a divindade no santuário: fica a uma profundidade fixa, emoldurada pelos arcos da frente
    float fh = 0.5 * (1.0 + uBass * 0.04);
    vec2 ft = (uv - vec2(0.0, -0.05)) / vec2(fh * uFigAspect, fh) + 0.5;
    vec4 ftx = vec4(0.0);
    if (uHasFig > 0.5 && ft.x > 0.0 && ft.x < 1.0 && ft.y > 0.0 && ft.y < 1.0) ftx = texture2D(uFig, ft);
    float fl2 = clamp((dot(ftx.rgb, vec3(0.299, 0.587, 0.114)) - uFigLo) / max(0.05, uFigHi - uFigLo), 0.0, 1.0);
    float figA = ftx.a * uFigIn;
    vec3 figC = mix(uv3(0.02) * 0.12, mix(uv3(0.1), vec3(1.0, 0.92, 0.75), 0.55), smoothstep(0.05, 0.9, fl2)) * (0.85 + uBeat * 0.35);
    if (uFigPaint > 0.5) {
      // pintura antiga desbotada → cor viva: níveis, contraste e saturação lá em cima
      vec3 pc = clamp((ftx.rgb - 0.14) / 0.74, 0.0, 1.0);
      pc = pc * pc * (3.0 - 2.0 * pc);
      float pl = dot(pc, vec3(0.299, 0.587, 0.114));
      figC = clamp(mix(vec3(pl), pc, 2.3), 0.0, 1.3) * (0.9 + uBeat * 0.25);
    }
    float drawn = 0.0;
    for (int k = 0; k < 9; k++) {
      float z = (float(k) + 1.0 - fr) * 0.5;
      float id = base + float(k);
      if (drawn < 0.5 && z > 1.35) {
        drawn = 1.0;
        // auréola atrás + a figura
        vec2 hd = uv - vec2(0.0, 0.02);
        col += T * (uv3(0.08) + vec3(1.0, 0.8, 0.4) * 0.5) * exp(-length(hd * vec2(1.3, 1.0)) * (6.5 - uBass * 2.0)) * (0.35 + uBeat * 0.3) * (1.0 - figA);
        col += T * figC * figA;
        T *= 1.0 - figA;
      }
      vec2 q = uv * z + vec2(sin(id * 1.7) * 0.03, 0.0);
      float cusps = 2.5 + floor(mh(id) * 4.0);
      float ain = archIn(q, cusps);
      float fog = exp(-z * 0.55);
      float amp = fft(0.02 + mh(id + 3.0) * 0.45);
      vec3 c1 = uv3(id * 0.13), c2 = uv3(id * 0.13 + 0.35);
      if (ain < 0.0) {
        // parede: treliça vazada + moldura do arco + friso
        float near = smoothstep(0.02, 0.32, z);
        float f = 5.0 + floor(mh(id + 7.0) * 3.0) * 2.0;
        float j = jaali(q, f);
        float lines = smoothstep(0.06, 0.02, j);
        float frame = smoothstep(0.012, 0.0, abs(ain + 0.03)) + smoothstep(0.008, 0.0, abs(ain + 0.07)) * 0.7;
        float frieze = smoothstep(0.01, 0.0, abs(abs(q.x) - 0.47)) * step(q.y, 0.7);
        // florzinhas nos nós da treliça
        vec2 g = fract(q * f) - 0.5;
        float bud = smoothstep(0.1, 0.06, length(g)) * step(0.5, mh(id + floor(q.x * f) * 3.0 + floor(q.y * f)));
        vec3 wall = c1 * 0.03 + c1 * lines * (0.35 + amp * 1.1) + c2 * (frame * (1.1 + uBeat * 0.8) + frieze * 0.6 + bud * (0.4 + amp + uHigh * 1.3));
        col += T * wall * fog * near;
        T *= 1.0 - near;
        if (T < 0.02) break;
      } else {
        // luz vazando pela borda de dentro do arco
        col += T * c2 * exp(-ain * 26.0) * 0.12 * fog;
      }
    }
    // luz no fim do corredor
    vec2 fl = uv - vec2(0.0, -0.02);
    float flame = exp(-length(fl * vec2(1.6, 1.0)) * (9.0 - uBass * 3.0));
    col += T * (uv3(0.08) * 1.2 + vec3(1.0, 0.8, 0.4) * 0.6) * flame * (0.25 + uBeat * 0.3);
    col = col / (1.0 + max(max(col.r, col.g), col.b) * 0.6);
    gl_FragColor = vec4(col, 1.0);
  }
`);
mahMode.speed = 0.8;
Object.assign(mahMode.u, { uFig: { value: null }, uFigAspect: { value: 0.7 }, uHasFig: { value: 0 }, uFigLo: { value: 0 }, uFigHi: { value: 1 }, uFigIn: { value: 0 }, uFigPaint: { value: 0 } });
const mahSt = { picked: -99, last: null, next: null };
function mahPick() {
  // só figuras com recorte limpo
  // só figuras recortadas de verdade: pintura que ficou com o papel inteiro não entra
  const all = ORA_FIGS.flatMap((k) => tarotPools[k] || []).filter((tx) => tx.userData.cut && (!tx.userData.paint || tx.userData.frac < 0.75));
  if (!all.length) return;
  let tx;
  do tx = preferPaint(all);
  while (tx === mahSt.last && all.length > 1);
  mahSt.next = tx;
  mahSt.picked = mus.beats;
}


// portal: túnel de pura geometria. Duas famílias de espirais logarítmicas em sentidos
// opostos se cruzam formando uma trama; anéis ondulam em rosáceas (r = sen(M·θ)).
// O número de braços, a torção e a rosácea mudam a cada 16 batidas: a trama se refaz.
const geoMode = makePsy(`
  uniform float uN; uniform vec2 uTw; uniform float uM; uniform float uRoseA;
  // linha fina de largura constante na tela: x = coordenada, g = quanto x muda por pixel
  float lineOf(float x, float g, float w){
    return 1.0 - smoothstep(g * w * 0.5, g * w * 1.6, abs(fract(x + 0.5) - 0.5));
  }
  void main(){
    vec2 uv = rot(uSpin * 0.08) * ((vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0));
    float r = max(length(uv), 0.0005);
    float a = atan(uv.y, uv.x);
    float K = 2.4;
    float rose = uRoseA * sin(uM * a + uTravel * 0.2);
    float u = log(r) * K - uTravel * 0.12 + rose;
    float v = a / (2.0 * PI);
    float px = 1.0 / uRes.y;
    float w = 1.0 + uBeat * 1.2;
    float gA = length(vec2(uN / (2.0 * PI * r), uTw.x * K / r)) * px;
    float gB = length(vec2(uN / (2.0 * PI * r), uTw.y * K / r)) * px;
    float gC = (K / r) * (1.0 + uRoseA * uM) * px;
    float lA = lineOf(uN * v + u * uTw.x, gA, w);
    float lB = lineOf(uN * v - u * uTw.y, gB, w);
    float lC = lineOf(u, gC, w);
    // some quando as linhas ficam finas demais pra tela (centro do túnel)
    float vis = smoothstep(0.42, 0.12, max(gA, gB));
    float ring = floor(u + 0.5);
    float amp = fft(fract(abs(ring) * 0.137) * 0.5 + 0.02);
    float t = u * 0.11;
    vec3 col = uv3(t) * lA * 0.75 + uv3(t + 0.33) * lB * 0.75 + uv3(t + 0.66) * lC * (0.35 + amp * 1.3);
    // nós: onde as duas espirais se encontram, acende
    col += vec3(1.0) * lA * lB * (0.5 + amp * 1.2 + uBeat * 0.8);
    col += uv3(t + 0.2) * lA * lC * 0.6 + uv3(t + 0.5) * lB * lC * 0.6;
    col *= vis * (0.75 + uBass * 0.45);
    // o ponto de fuga
    col += uv3(0.5) * (0.04 + uBeat * 0.3) / (0.02 + r * r * 50.0) * 0.06;
    col = col / (1.0 + max(max(col.r, col.g), col.b) * 0.5);
    gl_FragColor = vec4(col, 1.0);
  }
`);
Object.assign(geoMode.u, { uN: { value: 12 }, uTw: { value: new THREE.Vector2(1, 1) }, uM: { value: 6 }, uRoseA: { value: 0.12 } });
// [braços, torção A, torção B, pétalas da rosácea, força da rosácea]
const GEO_SETS = [[12, 1, 1, 6, 0.12], [8, 2, 1, 4, 0.2], [16, 1, 3, 8, 0.08], [10, 2, 2, 5, 0.18], [24, 1, 2, 12, 0.06], [6, 3, 1, 3, 0.28], [18, 2, 3, 9, 0.1]];
const geoSt = { i: 0, tw: new THREE.Vector2(1, 1), rose: 0.12 };


// kali: a deusa do tempo como o próprio espaço. Litografias de corpo inteiro
// (Ravi Varma Press, estúdios de Calcutá, domínio público) viram:
//  · um mergulho infinito pra dentro do terceiro olho (a imagem dentro da imagem)
//  · espelhos pros lados, enchendo a tela de Kalis
//  · o mundo em cacos: trinca a cada kick, explode no drop e se refaz
const flameCv = document.createElement("canvas");
flameCv.width = 256;
flameCv.height = 512;
{
  const g = flameCv.getContext("2d");
  g.fillStyle = "#000";
  g.fillRect(0, 0, 256, 512);
  // uma língua de fogo: corpo largo embaixo, cintura, ponta fina que enrola pra direita,
  // e duas línguas menores saindo do lado, cada uma com a sua voluta
  const body = () => {
    g.beginPath();
    g.moveTo(40, 512);
    g.bezierCurveTo(8, 430, 70, 392, 62, 330);
    g.bezierCurveTo(56, 286, 20, 262, 44, 214);
    g.bezierCurveTo(46, 250, 78, 262, 92, 232);
    g.bezierCurveTo(112, 190, 84, 150, 110, 104);
    g.bezierCurveTo(124, 78, 150, 52, 176, 8);
    g.bezierCurveTo(170, 60, 146, 96, 150, 140);
    g.bezierCurveTo(154, 178, 186, 190, 178, 232);
    g.bezierCurveTo(196, 214, 222, 196, 236, 150);
    g.bezierCurveTo(238, 210, 214, 252, 190, 290);
    g.bezierCurveTo(172, 320, 196, 352, 226, 330);
    g.bezierCurveTo(214, 380, 176, 396, 190, 440);
    g.bezierCurveTo(198, 468, 214, 490, 212, 512);
    g.closePath();
  };
  body();
  g.fillStyle = "rgb(255,0,0)";
  g.fill();
  // luz no miolo: um reflexo fino acompanhando a curva, como no desenho de tatuagem
  g.save();
  body();
  g.clip();
  g.lineCap = "round";
  g.strokeStyle = "rgb(255,0,255)";
  g.lineWidth = 16;
  g.beginPath();
  g.moveTo(120, 500);
  g.bezierCurveTo(96, 420, 134, 360, 122, 300);
  g.bezierCurveTo(112, 250, 136, 200, 128, 150);
  g.stroke();
  g.lineWidth = 9;
  g.beginPath();
  g.moveTo(196, 300);
  g.bezierCurveTo(206, 270, 218, 240, 224, 210);
  g.stroke();
  g.restore();
  // fio preto fino e firme
  body();
  g.globalCompositeOperation = "lighter";
  g.strokeStyle = "rgb(0,255,0)";
  g.lineWidth = 7;
  g.lineJoin = "round";
  g.stroke();
  // volutas por dentro: dois riscos em caracol
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(70, 470);
  g.bezierCurveTo(96, 452, 100, 420, 78, 410);
  g.bezierCurveTo(62, 404, 54, 424, 68, 432);
  g.stroke();
  g.beginPath();
  g.moveTo(168, 470);
  g.bezierCurveTo(150, 446, 156, 418, 176, 414);
  g.stroke();
  g.globalCompositeOperation = "source-over";
}
const flameTex = new THREE.CanvasTexture(flameCv);
flameTex.minFilter = THREE.LinearMipmapLinearFilter;
flameTex.generateMipmaps = true;
const fireCv = document.createElement("canvas");
fireCv.width = 1024;
fireCv.height = 1024;
const fireAtlas = new THREE.CanvasTexture(fireCv);
fireAtlas.minFilter = THREE.LinearFilter;
let fireN = 0;
const fireUsers = [];
// uma chama que a pessoa pôs na pasta: tira o fundo e guarda numa célula do atlas.
// Chama colorida (vermelha sobre claro) fica com a cor dela; silhueta preta vira vermelha
function addFire(img) {
  if (fireN >= 8) return;
  const cw = 256, chh = 512;
  const cv = document.createElement("canvas");
  cv.width = cw;
  cv.height = chh;
  const g = cv.getContext("2d", { willReadFrequently: true });
  const k = Math.min(cw / img.width, chh / img.height) * 0.96;
  const w = img.width * k, h = img.height * k;
  g.fillStyle = "#fff";
  g.fillRect(0, 0, cw, chh);
  g.drawImage(img, (cw - w) / 2, chh - h, w, h);
  const im = g.getImageData(0, 0, cw, chh);
  const d = im.data;
  let redness = 0;
  for (let i = 0; i < d.length; i += 4) redness += Math.max(0, d[i] - Math.max(d[i + 1], d[i + 2]));
  const isRed = redness / (d.length / 4) > 10;
  const y0 = chh - h;
  for (let y = 0; y < chh; y++)
    for (let x = 0; x < cw; x++) {
      const i = (y * cw + x) * 4;
      const r = d[i], gg = d[i + 1], b = d[i + 2];
      if (isRed) {
        const a = Math.min(1, Math.max(0, (r - Math.max(gg, b) - 22) / 55));
        d[i] = Math.min(255, r * 1.08);
        d[i + 3] = a * 255;
      } else {
        const lum = 0.3 * r + 0.59 * gg + 0.11 * b;
        let a = Math.min(1, Math.max(0, (150 - lum) / 90));
        // sobra de outra chama que entrou no canto do recorte
        const ty = (y - y0) / Math.max(1, h);
        if (ty < 0.13 && x > cw * 0.72) a = 0;
        // de baixo pra cima: vermelho fundo, vermelho vivo, ponta alaranjada
        const up = 1 - ty;
        d[i] = 150 + 105 * Math.min(1, up * 1.6);
        d[i + 1] = 8 + 70 * Math.max(0, up - 0.45);
        d[i + 2] = 8 + 14 * Math.max(0, up - 0.6);
        d[i + 3] = a * 255;
      }
    }
  g.putImageData(im, 0, 0);
  const fg = fireCv.getContext("2d");
  fg.drawImage(cv, (fireN % 4) * cw, Math.floor(fireN / 4) * chh);
  fireN++;
  fireAtlas.needsUpdate = true;
  for (const m of fireUsers) m.u.uFireN.value = fireN;
}
// leitura do atlas: pick escolhe a chama, f = posição dentro dela (y de baixo pra cima)
const FIRE_LIB = `
  uniform sampler2D uFire; uniform float uFireN;
  vec4 fireSprite(float pick, vec2 f){
    float cell = min(floor(fract(pick) * uFireN), uFireN - 1.0);
    vec2 cr = vec2(mod(cell, 4.0), floor(cell / 4.0));
    vec2 t = vec2((cr.x + clamp(f.x, 0.02, 0.98)) / 4.0, 1.0 - (cr.y + 1.0) / 2.0 + clamp(f.y, 0.01, 0.99) / 2.0);
    return texture2D(uFire, t) * step(0.0, f.x) * step(f.x, 1.0) * step(0.0, f.y) * step(f.y, 1.0);
  }
`;
const kalMode = makePsy(`
  ${FIRE_LIB}
  uniform sampler2D uImg; uniform float uAsp; uniform float uHas; uniform float uShatter; uniform float uZoom; uniform vec2 uPiv; uniform float uFace; uniform float uFan; uniform sampler2D uFlame;
  vec2 kh2(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
  float kn(vec2 p){
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(kh2(i).x, kh2(i + vec2(1, 0)).x, f.x), mix(kh2(i + vec2(0, 1)).x, kh2(i + vec2(1, 1)).x, f.x), f.y);
  }
  float kfbm(vec2 p){ return kn(p) * 0.5 + kn(p * 2.03 + 11.0) * 0.25 + kn(p * 4.1 + 23.0) * 0.125 + kn(p * 8.3 + 37.0) * 0.0625; }
  // fogo de tatuagem japonesa: vermelho chapado, sombra na borda, contorno preto
  vec3 irezumi(vec3 base, float d, float px){
    if (d < -px * 3.0) return base;
    vec3 red = mix(vec3(0.55, 0.02, 0.03), vec3(0.95, 0.1, 0.06), smoothstep(0.0, 0.16, d));
    red = mix(red, vec3(1.0, 0.32, 0.12), smoothstep(0.3, 0.55, d) * 0.6);
    vec3 c = mix(base, red, smoothstep(0.0, px, d));
    return mix(c, vec3(0.02, 0.0, 0.0), smoothstep(px * 3.0, px, abs(d)));
  }
  // cor de chama: do vermelho escuro ao amarelo quase branco no miolo
  vec3 flame(float x){ x = clamp(x, 0.0, 1.0); return vec3(min(1.0, x * 1.9), x * x * 0.62, pow(x, 7.0) * 0.12); }
  // a litografia, com as cores acordadas; pros lados ela se repete espelhada
  vec3 pic(vec2 p){
    vec2 t = p / vec2(0.96 * uAsp, 0.96) + 0.5;
    t.x = abs(mod(t.x + 1.0, 2.0) - 1.0);
    if (t.y < 0.0 || t.y > 1.0) return vec3(0.0);
    vec3 c = texture2D(uImg, t).rgb;
    c = clamp((c - 0.07) / 0.82, 0.0, 1.0);
    c = c * c * (3.0 - 2.0 * c);
    float l = dot(c, vec3(0.299, 0.587, 0.114));
    return clamp(mix(vec3(l), c, 1.75), 0.0, 1.2) * smoothstep(0.0, 0.02, t.y) * smoothstep(1.0, 0.98, t.y);
  }
  void main(){
    vec2 uv = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    if (uHas < 0.5) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
    // --- cacos: células de Voronoi, cada uma escorrega e gira ---
    vec2 g = uv * 4.5;
    vec2 gi = floor(g), gf = fract(g);
    float d1 = 9.0, d2 = 9.0;
    vec2 site = vec2(0.0), sid = vec2(0.0);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 o = vec2(float(x), float(y));
      vec2 h = kh2(gi + o);
      vec2 rr = o + h - gf;
      float d = dot(rr, rr);
      if (d < d1) { d2 = d1; d1 = d; site = (gi + o + h) / 4.5; sid = gi + o; } else if (d < d2) d2 = d;
    }
    float edge = sqrt(d2) - sqrt(d1);
    vec2 hs = kh2(sid + 7.7);
    float amt = uShatter;
    vec2 dir = normalize(site + vec2(0.0001));
    vec2 p = uv - dir * amt * (0.06 + 0.4 * hs.x);
    p = site + rot((hs.y - 0.5) * amt * 1.6) * (p - site);
    float mel = 0.45 + uFan * 1.3;
    p.y += 0.04 * mel * (kn(vec2(p.x * 7.0, uTime * 0.22)) - 0.5) + 0.02 * mel * (kn(vec2(p.x * 19.0 + 4.0, uTime * 0.35)) - 0.5);
    p.x += 0.005 * mel * sin(p.y * 60.0 + uTime * 5.0) + 0.014 * mel * (kn(vec2(p.y * 5.0, uTime * 0.4)) - 0.5);
    // --- mergulho infinito: quatro cópias aninhadas em volta do terceiro olho ---
    // demora na imagem inteira e depois mergulha de uma vez
    // demora na imagem inteira e depois mergulha de uma vez
    float f = fract(uZoom);
    f = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
    vec3 col = vec3(0.0);
    vec2 fireUV = vec2(0.0, -1.0);
    float fireGate = 0.0, firePick = 0.0;
    float s0 = pow(3.0, f);
    if (uFace < 0.5) {
      // versão original: quatro cópias aninhadas, janela dentro de janela
      for (int k = 0; k < 4; k++) {
        float s = pow(3.0, f - float(k));
        vec2 q = (p - uPiv) / s + uPiv;
        float al = k == 0 ? 1.0 : smoothstep(0.47 * s, 0.33 * s, length((p - uPiv) * vec2(1.2, 1.0)));
        if (k == 3) al *= f;
        col = mix(col, pic(q), al);
        if (k > 0) col += mix(vec3(1.0, 0.15, 0.05), uv3(0.1), 0.4) * exp(-abs(length((p - uPiv) * vec2(1.2, 1.0)) - 0.4 * s) * 60.0 / max(s, 0.2)) * (0.35 + uBeat * 0.6) * (k == 3 ? f : 1.0);
      }
    } else {
      // versão "rosto à mostra": a câmera chega perto do rosto, e a próxima imagem
      // só nasce do terceiro olho no fim do mergulho
      vec2 q0 = (p - uPiv) / s0 + uPiv;
      col = pic(q0);
      // os braços se movem: a figura (escura sobre o fundo claro) é repetida girando um
      // pouco em volta do peito, ficando sempre o mais escuro. Perto do peito quase nada
      // muda; longe, braços e armas abrem em leque e fecham com a música
      vec2 chest = uPiv + vec2(0.0, -0.13);
      float open = 0.05 + 0.045 * sin(uTime * 0.7) + uFan * 0.07;
      for (int k = 1; k <= 3; k++) {
        float a = float(k) * open;
        vec3 e1 = pic(rot(a) * (q0 - chest) + chest);
        vec3 e2 = pic(rot(-a) * (q0 - chest) + chest);
        float l1 = dot(e1, vec3(0.299, 0.587, 0.114)), l2 = dot(e2, vec3(0.299, 0.587, 0.114));
        float lc = dot(col, vec3(0.299, 0.587, 0.114));
        if (l1 > 0.02 && l1 < lc) { col = e1; lc = l1; }
        if (l2 > 0.02 && l2 < lc) col = e2;
      }
      float born = smoothstep(0.6, 0.92, f);
      if (born > 0.0) {
        float s1 = pow(3.0, f - 1.0);
        float rad = 0.4 * s1 * (1.0 + 4.0 * smoothstep(0.82, 1.0, f));
        float dd = length((p - uPiv) * vec2(1.2, 1.0));
        float al = smoothstep(rad, rad * 0.72, dd) * born;
        if (uFireN > 0.5) {
          // arco de fogo: as chamas de tatuagem em volta do arco, cada uma com a sua altura
          vec2 dv = (p - uPiv) * vec2(1.2, 1.0);
          float ang = atan(dv.y, dv.x);
          float sec = (ang + uTime * 0.04) / (2.0 * PI) * 10.0;
          float tid = floor(sec);
          float hgt = 1.0 + 0.3 * sin(tid * 2.4 + uTime * 1.0) + uBeat * 0.12;
          fireUV = vec2(fract(sec), (dd - rad * 0.86) / max(rad * hgt, 0.01));
          fireUV.x += 0.04 * sin(fireUV.y * 3.0 - uTime * 2.0 + tid) * fireUV.y;
          firePick = fract(sin(tid * 91.7) * 43758.5);
          fireGate = born * (1.0 - smoothstep(0.93, 1.0, f));
        }
        col = mix(col, pic((p - uPiv) / s1 + uPiv), al);
      }
    }
    // cores se separam quando o mundo quebra
    if (amt > 0.02) {
      col.r = mix(col.r, pic((p - uPiv + vec2(amt * 0.03, 0.0)) / s0 + uPiv).r, 0.6);
      col.b = mix(col.b, pic((p - uPiv - vec2(amt * 0.03, 0.0)) / s0 + uPiv).b, 0.6);
    }
    // frestas entre os cacos: pretas, com brasa na borda
    float gap = smoothstep(0.0, 0.02 + amt * 0.16, edge);
    col *= mix(1.0, gap, min(1.0, amt * 3.0));
    // as rachaduras pegam fogo: a chama corre por dentro de cada fresta
    // as rachaduras se enchem de vermelho chapado com fio preto, no mesmo traço
    float crk = (1.0 - gap) * min(1.0, amt * 3.0);
    col *= 1.0 - 0.6 * crk;
    // duotom com grão, como serigrafia: sombra numa cor da paleta, luz na oposta
    float dl = dot(col, vec3(0.299, 0.587, 0.114));
    float gr = kh2(floor(vUv * uRes / 2.0)).x - 0.5;
    float dt = smoothstep(0.22, 0.62, dl + gr * 0.16);
    vec3 duo = mix(uv3(0.62) * 0.95, uv3(0.08) * 1.3, dt) * (0.75 + 0.6 * dl);
    col = mix(col, duo, 0.66);
    col *= 1.12 + uBeat * 0.1;
    // agudos: as joias e as partes claras ganham brilho
    col += col * smoothstep(0.55, 0.9, dl) * uHigh * 0.9;
    // a tinta do arco de fogo vai por cima de tudo, com a cor original da chama
    if (fireGate > 0.0) {
      vec4 sp = fireSprite(firePick, fireUV);
      col = mix(col, sp.rgb, sp.a * fireGate);
    }
    gl_FragColor = vec4(col, 1.0);
  }
`);
Object.assign(kalMode.u, { uFire: { value: fireAtlas }, uFireN: { value: 0 }, uFlame: { value: flameTex }, uFan: { value: 0 }, uImg: { value: null }, uAsp: { value: 0.7 }, uHas: { value: 0 }, uShatter: { value: 0 }, uZoom: { value: 0 }, uPiv: { value: new THREE.Vector2(0, 0.24) }, uFace: { value: 1 } });
const kalSt = { shatter: 0, last: null, picked: -99, dir: 1 };
function kalPick() {
  const all = tarotPools.kalifull || [];
  if (!all.length) return;
  let tx;
  do tx = all[(Math.random() * all.length) | 0];
  while (tx === kalSt.last && all.length > 1);
  kalSt.last = tx;
  kalMode.u.uImg.value = tx;
  kalMode.u.uAsp.value = tx.userData.aspect;
  kalMode.u.uHas.value = 1;
  kalSt.picked = mus.beats;
}

// om: o símbolo ॐ em ouro, soltando ecos e ondas, sobre figuras de Chladni
// (o desenho que a areia faz numa placa vibrando: o som visto). As figuras mudam
// de forma com a música.
const omCanvas = document.createElement("canvas");
omCanvas.width = omCanvas.height = 1024;
const omTex = new THREE.CanvasTexture(omCanvas);
omTex.minFilter = THREE.LinearFilter;
function drawOm() {
  const g = omCanvas.getContext("2d");
  g.fillStyle = "#000";
  g.fillRect(0, 0, 1024, 1024);
  // borda borrada: o shader tira contorno, preenchimento e halo do mesmo desenho
  g.filter = "blur(7px)";
  g.fillStyle = "#fff";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.font = '640px "Devanagari Sangam MN", "Kohinoor Devanagari", "Nirmala UI", "Mangal", "Noto Sans Devanagari", serif';
  g.fillText("ॐ", 512, 540);
  g.filter = "none";
  omTex.needsUpdate = true;
}
drawOm();
if (document.fonts && document.fonts.ready) document.fonts.ready.then(drawOm);
const omMode = makePsy(`
  uniform sampler2D uOm; uniform vec2 uCh;
  float oh2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float om(vec2 p){
    vec2 t = p / 0.86 + 0.5;
    if (t.x < 0.0 || t.x > 1.0 || t.y < 0.0 || t.y > 1.0) return 0.0;
    return texture2D(uOm, t).r;
  }
  void main(){
    vec2 uv = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    float r = length(uv);
    // a placa inteira coberta de areia. O som do Om sai do centro em anéis e se soma
    // à figura de Chladni: a areia foge de onde a placa vibra e assenta onde ela não vibra
    vec2 c = uv * 1.5;
    float ch = cos(uCh.x * PI * c.x) * cos(uCh.y * PI * c.y) - cos(uCh.y * PI * c.x) * cos(uCh.x * PI * c.y);
    ch += 0.55 * sin(r * (11.0 + uCh.x * 2.5) - uTravel * 0.7) * exp(-r * 1.1) * (0.5 + uBass * 1.2);
    float ach = abs(ch);
    // física da placa: a areia só fica onde a placa não vibra (as linhas), em montes
    // estreitos. Os grãos vivem nas coordenadas da própria vibração, então andam
    // todos juntos quando a figura muda; no kick o monte inteiro alarga e volta
    float ch2 = sin(uCh.x * PI * c.x) * sin(uCh.y * PI * c.y) + sin(uCh.y * PI * c.x) * sin(uCh.x * PI * c.y);
    float w = 0.06 + 0.1 * uBeat + 0.03 * uBass;
    float pile = exp(-(ach * ach) / (w * w));
    vec2 gq = vec2(ch, ch2) * 34.0;
    vec2 gid = floor(gq);
    vec2 gf = fract(gq) - 0.5;
    float gh = oh2(gid);
    float grain = smoothstep(0.5, 0.15, length(gf)) * step(gh, pile * 1.1) * (0.5 + 0.5 * oh2(gid + 9.0)) * (0.5 + 0.7 * pile);
    grain += pile * pile * 0.35;
    vec3 sandC = mix(vec3(1.0, 0.82, 0.55), uv3(0.55 + r * 0.25), 0.5);
    // os grãos do alto do monte faíscam com os agudos
    vec3 col = sandC * grain * (0.35 + uMid * 0.4 + uBeat * 0.1 + pile * uHigh * 0.7);
    // ecos do Om: o contorno se repete pra fora, em linha fina
    for (int k = 0; k < 4; k++) {
      float ph = fract(uTravel * 0.045 + float(k) * 0.25);
      float v = om(uv / (1.0 + ph * 1.7));
      col += uv3(0.05 + float(k) * 0.2) * smoothstep(0.1, 0.0, abs(v - 0.5)) * (1.0 - ph) * (1.0 - ph) * 0.4;
    }
    // o Om: ouro com brilho correndo, contorno claro e halo
    vec2 op = uv / (1.0 + uBass * 0.05 + uBeat * 0.02);
    float v = om(op);
    float fill = smoothstep(0.42, 0.56, v);
    col = mix(col, vec3(0.0), smoothstep(0.12, 0.4, v));
    col += uv3(0.1) * v * (0.35 + uBeat * 0.4) * (1.0 - fill);
    vec3 gold = mix(uv3(0.05), vec3(1.0, 0.85, 0.5), 0.5) * (0.6 + 0.5 * sin(op.y * 9.0 - op.x * 4.0 + uTime * 1.5));
    col = mix(col, gold, fill);
    col += vec3(1.0, 0.95, 0.85) * smoothstep(0.07, 0.0, abs(v - 0.5)) * (0.5 + uBeat * 0.5);
    col = col / (1.0 + max(max(col.r, col.g), col.b) * 0.4);
    gl_FragColor = vec4(col, 1.0);
  }
`);
omMode.u.uOm = { value: omTex };
omMode.u.uCh = { value: new THREE.Vector2(1, 2) };
const OM_CH = [[1, 2], [2, 3], [3, 5], [1, 4], [2, 5], [3, 4], [4, 7], [1, 6], [5, 6]];
const omSt = { i: 0, target: new THREE.Vector2(1, 2) };


// ankh: a chave da vida como peça de metal polido, firme no centro. O laço é um
// portal: dentro dele arde um sol que pulsa com o grave. Contornos do ankh se
// expandem como ondas, e um campo de ankhs pequenos sobe devagar ao fundo.
const ankMode = makePsy(`
  uniform float uUnity;
  ${CHROME_ENV}
  // distância ao ankh (< 0 dentro) e, em .y, distância ao miolo do laço (< 0 no buraco)
  vec2 sdAnkh(vec2 p){
    vec2 q = p - vec2(0.0, 0.25);
    float kx = 1.0 + 0.55 * smoothstep(0.08, -0.2, q.y);
    float e = (length(q * vec2(kx / 0.155, 1.0 / 0.205)) - 1.0) * 0.155;
    float loop = abs(e) - 0.036;
    float hw = 0.032 + 0.03 * smoothstep(0.07, 0.25, abs(p.x));
    float bar = max(abs(p.x) - 0.27, abs(p.y - 0.005) - hw);
    vec2 st = p - vec2(0.0, -0.27);
    float sw = 0.036 + 0.034 * smoothstep(-0.02, -0.26, st.y);
    float stem = max(abs(st.x) - sw, abs(st.y) - 0.275);
    return vec2(min(loop, min(bar, stem)), e + 0.036);
  }
  float ah(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  // uma camada da multidão: cada ankh é um indivíduo, com cor, tamanho, balanço,
  // coração e tempo de vida próprios (nasce, vive, some, e outro nasce no lugar)
  vec3 crowd(vec2 uv, float scale, float seed){
    // fileiras em perspectiva, marchando pra frente: cada fileira 20% menor que a da frente
    float v = clamp(uv.y + 0.5, 0.0, 0.9995);
    float ph = uTravel * 0.02;
    float k = min(floor(log(1.0 - v) / log(0.8) + ph), floor(ph) + 20.0);
    float kd = k - ph;
    float rk = pow(0.8, kd);
    float hk = 0.2 * rk;
    float gx = uv.x / hk + mod(k, 2.0) * 0.5;
    vec2 id = vec2(floor(gx), k);
    vec2 l = vec2(fract(gx) - 0.5, (v - (1.0 - rk)) / hk - 0.5);
    float far = exp(-max(kd, 0.0) * 0.11) * smoothstep(-1.0, -0.3, kd);
    float h = ah(id + seed), h2 = ah(id + seed + 7.3), h3 = ah(id + seed + 19.1);
    float life = smoothstep(0.0, 0.25, sin(PI * fract(h3 + uTime * 0.02 * (0.5 + h2))));
    float sz = 0.78 + 0.3 * h2;
    // coração: cada um bate no seu ritmo; na unidade, todos batem juntos no kick
    float own = pow(max(0.0, sin(uTime * (2.0 + h * 2.5) + h3 * 6.28)), 6.0);
    float heart = mix(own, uBeat, uUnity);
    // cada um pula no kick, do seu jeito, e balança o corpo no passo
    l.y -= uBeat * (0.05 + 0.09 * h);
    l = rot((h - 0.5) * 0.5 * uBeat + 0.07 * sin(uTravel * 0.5 + h3 * 6.28)) * l;
    float d = sdAnkh(l * 1.25 / sz + vec2(0.0, 0.03)).x * sz / 1.25;
    float px = fwidth(v) / hk;
    float fill = smoothstep(px, -px, d);
    // sólido: relevo e luz de cima, como metal fundido
    vec2 gr = vec2(dFdx(d), dFdy(d));
    gr /= max(length(gr), 1e-5);
    float bev = smoothstep(0.0, 0.06, -d);
    float lit = dot(gr, normalize(vec2(0.45, -0.9))) * (1.0 - bev);
    float shade = 0.5 + 0.5 * bev + lit * 0.55;
    float spec = pow(max(0.0, lit), 3.0) * 0.9;
    // onda de vida: sai do centro a cada batida e acende quem ela toca
    vec2 cc = vec2((id.x + 0.5) * hk, (1.0 - rk) - 0.5);
    float wave = exp(-abs(length(cc) - uRipple * 0.07) * 7.0) * uRippleA;
    float amp = fft(h * 0.5 + 0.02);
    vec3 c = mix(uv3(h * 0.9 + seed * 0.17), vec3(1.0, 0.78, 0.4), 0.3);
    float glow = 0.3 + heart * 0.45 + amp * 0.6 + wave * 1.2;
    return (c * shade * glow + vec3(1.0, 0.95, 0.85) * spec * (0.3 + glow * 0.5)) * fill * life * (0.35 + 0.65 * far);
  }
  void main(){
    vec2 uv = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    vec3 col = vec3(0.0);
    // a multidão: fileiras firmes, de pé, mais de mil indivíduos
    col += crowd(uv, 24.0, 1.0);
    // o horizonte: de lá vem a luz
    col += mix(vec3(1.0, 0.7, 0.3), uv3(0.1), 0.4) * exp(-(0.5 - uv.y) * 9.0) * (0.35 + uBass * 0.5);
    col *= 1.0 - 0.55 * uUnity;
    // unidade: no drop, todos são um só. O grande ankh de ouro aparece e todos batem juntos
    if (uUnity > 0.01) {
      vec2 p = (uv + vec2(0.0, 0.03)) / (0.9 + uBass * 0.03);
      vec2 d = sdAnkh(p);
      vec3 big = vec3(0.0);
      float cover = 0.0;
      if (d.y < 0.0) {
        vec2 sq = p - vec2(0.0, 0.25);
        float sr = length(sq), sa = atan(sq.y, sq.x);
        big = mix(vec3(1.0, 0.85, 0.5), uv3(0.08), 0.35) * (exp(-sr * (14.0 - uBass * 6.0)) * 1.6 + pow(max(0.0, sin(sa * 12.0 + uSpin * 0.6)), 6.0) * smoothstep(0.2, 0.03, sr) * 0.55) * (0.8 + uBeat * 0.5);
        cover = 0.85;
      }
      if (d.x < 0.0) {
        vec2 e2 = vec2(0.003, 0.0);
        vec2 grad = vec2(sdAnkh(p + e2.xy).x - sdAnkh(p - e2.xy).x, sdAnkh(p + e2.yx).x - sdAnkh(p - e2.yx).x) / 0.006;
        float bevel = smoothstep(0.03, 0.0, -d.x);
        vec3 n = normalize(vec3(grad * bevel * 1.6 + p * 0.25, -1.0));
        vec3 metal = env(reflect(vec3(0.0, 0.0, 1.0), n));
        vec3 gold = mix(vec3(1.0, 0.74, 0.28), uv3(0.08), 0.25);
        big = metal * gold * 1.25 * (0.75 + 0.25 * bevel) + vec3(1.0) * pow(max(0.0, dot(metal, vec3(0.33)) - 0.9), 2.0) * 0.6;
        cover = 1.0;
      }
      col = mix(col, big, cover * uUnity);
      col += vec3(1.0, 0.9, 0.7) * smoothstep(0.004, 0.0, abs(d.x)) * (0.35 + uBeat * 0.5) * uUnity;
    }
    col = col / (1.0 + max(max(col.r, col.g), col.b) * 0.35);
    gl_FragColor = vec4(col, 1.0);
  }
`);

ankMode.u.uUnity = { value: 0 };

// teia (dark): quase tudo preto. Fios retos tensionados entre nós, em três
// profundidades que vêm na nossa direção. Cada fio é uma corda: o kick dedilha,
// ela vibra e para. Impulsos correm de nó em nó.
const teiMode = makePsy(`
  vec2 th2(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
  float tn(vec2 p){
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(th2(i).x, th2(i + vec2(1, 0)).x, f.x), mix(th2(i + vec2(0, 1)).x, th2(i + vec2(1, 1)).x, f.x), f.y);
  }
  vec2 node(vec2 c, float seed){
    vec2 h = th2(c + seed);
    return c + 0.5 + 0.38 * vec2(sin(uTime * 0.25 * (0.5 + h.x) + h.y * 6.28), cos(uTime * 0.22 * (0.5 + h.y) + h.x * 6.28));
  }
  // um fio entre dois nós: .x = luz da linha, .y = impulso, .z = quanto está vibrando
  vec3 strand(vec2 p, vec2 a, vec2 b, float hs, float px){
    vec2 ba = b - a, pa = p - a;
    float L = length(ba);
    float h = clamp(dot(pa, ba) / (L * L), 0.0, 1.0);
    vec2 nrm = vec2(-ba.y, ba.x) / L;
    // corda dedilhada: o meio se desloca, as pontas ficam presas
    float amp = (uBeat * 0.09 + uBass * 0.025) * (0.4 + hs) * L;
    float d = abs(dot(pa, nrm) - sin(PI * h) * amp * sin(uTime * (30.0 + hs * 30.0) + hs * 40.0));
    d = max(d, length(pa - ba * h) * step(1.0, abs(h * 2.0 - 1.0)));
    float line = smoothstep(px * 1.4, 0.0, d) + exp(-d / (px * 5.0)) * 0.25;
    float pulse = exp(-abs(h - fract(uTravel * 0.04 * (0.6 + hs) + hs * 7.0)) * 14.0) * exp(-d / (px * 4.0));
    return vec3(line, pulse, amp / max(L, 0.01));
  }
  vec3 layer(vec2 p, float seed, float px){
    vec2 id = floor(p);
    vec3 col = vec3(0.0);
    for (int y = -1; y <= 1; y++) for (int x = -1; x <= 1; x++) {
      vec2 c = id + vec2(float(x), float(y));
      vec2 a = node(c, seed);
      vec2 hh = th2(c + seed + 3.3);
      // o nó acende com uma faixa do som
      float nd = length(p - a);
      float amp = fft(hh.x * 0.6 + 0.02);
      col += mix(vec3(0.75, 0.85, 0.8), uv3(0.2 + hh.y * 0.4), 0.6) * exp(-nd / (px * 3.0)) * (0.25 + amp * 1.8);
      for (int k = 0; k < 3; k++) {
        vec2 o = k == 0 ? vec2(1.0, 0.0) : (k == 1 ? vec2(0.0, 1.0) : vec2(1.0, hh.x > 0.5 ? 1.0 : -1.0));
        float hs = th2(c * 1.7 + float(k) * 5.1 + seed).x;
        if (hs < 0.22) continue;
        vec3 st = strand(p, a, node(c + o, seed), hs, px);
        col += vec3(0.3, 0.36, 0.34) * st.x * 0.22;
        // vibrando, o fio fica em brasa
        col += mix(vec3(1.0, 0.1, 0.06), uv3(0.05), 0.3) * st.x * min(1.0, st.z * 14.0) * 0.9;
        col += mix(vec3(0.55, 1.0, 0.2), uv3(0.3 + hs * 0.3), 0.45) * st.y * 1.5;
      }
    }
    return col;
  }
  void main(){
    vec2 uv = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    float r = length(uv);
    float fog = tn(uv * 2.2 + vec2(uTime * 0.04, -uTime * 0.03)) * tn(uv * 5.0 - uTime * 0.05);
    vec3 col = mix(vec3(0.04, 0.0, 0.06), uv3(0.6) * 0.1, 0.4) * fog * (0.4 + uBass * 0.8);
    // três redes vindo de longe: nascem pequenas no escuro e passam por nós
    for (int i = 0; i < 3; i++) {
      float z = fract(uTravel * 0.006 + float(i) / 3.0);
      float sc = 7.5 * exp(-z * 2.3);
      float al = smoothstep(0.0, 0.25, z) * smoothstep(1.0, 0.8, z);
      vec2 p = rot(float(i) * 1.3 + uSpin * 0.012) * uv * sc;
      col += layer(p, float(i) * 17.0, sc * 1.4 / uRes.y) * al * (0.35 + 0.65 * z);
    }
    col *= 1.0 - 0.55 * r * r;
    col = col / (1.0 + max(max(col.r, col.g), col.b) * 0.3);
    gl_FragColor = vec4(col, 1.0);
  }
`);

// mata (forest): travessia por uma floresta de troncos na névoa, à noite.
// Anéis de luz sobem pelos troncos, cada árvore numa faixa do som; do pé de cada
// uma saem ondas pelo chão, como a rede de raízes conversando.
const micMode = makePsy(`
  vec2 mh2(vec2 p){ return fract(sin(vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)))) * 43758.5453); }
  float gT; vec2 gH; float gY;
  float map(vec3 p){
    vec2 c = floor(p.xz / 2.2);
    vec2 q = mod(p.xz, 2.2) - 1.1;
    vec2 h = mh2(c);
    q -= (h - 0.5) * 0.55;
    q.x += 0.13 * sin(p.y * 1.3 + h.x * 6.28);
    q.y += 0.13 * cos(p.y * 1.1 + h.y * 6.28);
    float rad = 0.1 + 0.13 * h.x + 0.3 * exp(-(p.y + 1.0) * 2.6);
    // casca: sulcos ao longo do tronco
    rad += 0.012 * sin(atan(q.y, q.x) * (7.0 + h.y * 6.0) + p.y * 0.8);
    gT = length(q) - rad; gH = h;
    gY = p.y + 1.0 + 0.04 * sin(p.x * 2.7) * sin(p.z * 3.1);
    return min(gT, gY);
  }
  // anel de luz que sobe pelo tronco
  float ring(float y, vec2 h){
    return pow(max(0.0, sin(y * (2.5 + 3.0 * h.x) + h.y * 6.28 - uTravel * 0.12 * (0.6 + h.y))), 14.0) * (0.25 + 2.2 * fft(h.x * 0.55 + 0.02));
  }
  void main(){
    vec2 uv = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    vec3 ro = vec3(0.0, -0.3, uTravel * 0.045);
    vec3 rd = normalize(vec3(uv, 1.25));
    rd.yz = rot(0.08) * rd.yz;
    rd.xz = rot(sin(uTime * 0.11) * 0.22) * rd.xz;
    vec3 fogC = mix(vec3(0.0, 0.05, 0.04), uv3(0.45), 0.5) * (0.1 + uBass * 0.08);
    float t = 0.05;
    vec3 glow = vec3(0.0);
    bool hit = false;
    for (int i = 0; i < 60; i++) {
      vec3 p = ro + rd * t;
      float d = map(p);
      // a luz dos anéis vaza pra névoa em volta
      glow += uv3(0.15 + gH.y * 0.7) * ring(p.y, gH) * 0.006 / (0.02 + gT * gT * 6.0) * exp(-t * 0.12);
      if (d < 0.004) { hit = true; break; }
      t += d * 0.75;
      if (t > 24.0) break;
    }
    vec3 col = fogC;
    if (hit) {
      vec3 p = ro + rd * t;
      map(p);
      float dT = gT, dY = gY; vec2 h = gH;
      vec2 e = vec2(0.004, 0.0);
      vec3 n = normalize(vec3(map(p + e.xyy) - map(p - e.xyy), map(p + e.yxy) - map(p - e.yxy), map(p + e.yyx) - map(p - e.yyx)));
      float rim = pow(1.0 - max(0.0, dot(n, -rd)), 3.0);
      vec3 gc = uv3(0.15 + h.y * 0.7);
      if (dT < dY) {
        // tronco: quase preto, contorno pela névoa, e o anel aceso
        col = vec3(0.004, 0.008, 0.007) + fogC * rim * 2.2 + gc * ring(p.y, h) * 1.3;
      } else {
        // chão: ondas saindo do pé de cada árvore; no kick, uma onda vem de longe até nós
        float wv = pow(max(0.0, sin(dT * 16.0 - uTravel * 0.35)), 10.0) * exp(-dT * 1.6);
        float kick = exp(-abs(t - 18.0 + uRipple * 1.4) * 1.2) * uRippleA;
        col = vec3(0.003, 0.008, 0.006) + gc * wv * (0.25 + uMid * 0.9 + fft(h.x * 0.55 + 0.02)) + uv3(0.3) * kick * 0.35 + fogC * rim * 0.6;
      }
      col = mix(col, fogC, 1.0 - exp(-t * 0.14));
    }
    // clarão frio lá no fundo, entre as árvores
    col += uv3(0.4) * pow(max(0.0, rd.z), 10.0) * (0.06 + uBass * 0.12) * (hit ? exp(-t * 0.05) * 0.5 : 1.0);
    col += glow;
    // vagalumes, poucos, com os agudos
    vec2 g = uv * 11.0 + vec2(sin(uTime * 0.2) * 0.4, -uTime * 0.1);
    vec2 o = mh2(floor(g));
    vec2 f = fract(g) - 0.2 - 0.6 * o;
    col += vec3(0.9, 1.0, 0.5) * exp(-dot(f, f) * 900.0) * step(0.78, o.x) * pow(max(0.0, sin(uTime * (1.0 + o.x * 2.0) + o.y * 6.28)), 4.0) * (0.2 + uHigh * 2.0);
    col *= 1.0 - 0.35 * dot(uv, uv);
    col = col / (1.0 + max(max(col.r, col.g), col.b) * 0.35);
    gl_FragColor = vec4(col, 1.0);
  }
`);

// mata: floresta em foto, derretendo. As fotos vêm da pasta de imagens da pessoa
// (arquivos "mata-*"); o app não traz nenhuma. A imagem respira, fios de cor
// escorrem de cima pra baixo com o som e uma mancha furta-cor passa a cada kick.
const mtaMode = makePsy(`
  uniform sampler2D uA; uniform sampler2D uB; uniform float uAspA; uniform float uAspB; uniform float uMix; uniform float uHas; uniform float uGrA; uniform float uGrB; uniform float uEn;
  float fh(float x){ return fract(sin(x * 127.1) * 43758.5453); }
  float fh2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float fn(vec2 p){
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(fh2(i), fh2(i + vec2(1, 0)), f.x), mix(fh2(i + vec2(0, 1)), fh2(i + vec2(1, 1)), f.x), f.y);
  }
  // a foto cobre a tela inteira e passeia devagar no que sobra
  vec2 cover(vec2 p, float asp){
    float sa = uRes.x / uRes.y;
    vec2 t;
    if (asp < sa) {
      float hgt = sa / asp;
      t = vec2(p.x / sa + 0.5, p.y / hgt + 0.5 + (0.5 - 0.5 / hgt) * sin(uTime * 0.035) * 0.9);
    } else {
      float wid = asp;
      t = vec2(p.x / wid + 0.5 + (0.5 - 0.5 * sa / wid) * sin(uTime * 0.03) * 0.9, p.y + 0.5);
    }
    return t;
  }
  // fios escorrendo: cada coluna tem uma gota que desce, puxando a cor de onde saiu
  vec2 drip(vec2 t, float cols, float seed){
    float cx = floor(t.x * cols);
    float h = fh(cx + seed), h2 = fh(cx * 1.7 + seed + 3.0);
    if (h2 < 0.68) return vec2(t.y, 0.0);
    float head = 1.15 - fract(h * 9.0 + uTravel * 0.006 * (0.4 + h)) * 1.5;
    float len = (0.1 + 0.2 * h) * (0.5 + uEn * 0.6);
    float k = (head - t.y) / len;
    if (k < 0.0 || k > 1.0) return vec2(t.y, 0.0);
    return vec2(head, (1.0 - k) * (1.0 - k));
  }
  vec3 look(sampler2D img, float asp, vec2 p, float grade){
    vec2 t = cover(p, asp);
    vec3 c = texture2D(img, clamp(t, 0.0, 1.0)).rgb;
    vec2 d1 = drip(t, 110.0, 1.0);
    vec2 d2 = drip(t, 420.0, 7.0);
    c = mix(c, texture2D(img, clamp(vec2(t.x, d1.x), 0.0, 1.0)).rgb, d1.y * 0.45);
    c = mix(c, texture2D(img, clamp(vec2(t.x, d2.x), 0.0, 1.0)).rgb, d2.y * 0.4);
    if (grade > 0.01) {
      // floresta de verdade: levanta a sombra e banha em verde neon, com a paleta nas luzes
      float l = dot(c, vec3(0.299, 0.587, 0.114));
      float ll = pow(l, 0.55);
      // o desenho da foto fica: o verde entra pela sombra e meio-tom, a luz vira névoa azulada
      vec3 neon = vec3(0.1, 0.8, 0.3) * ll * (1.0 - 0.5 * ll) * 1.25 + vec3(0.5, 0.75, 0.9) * pow(ll, 3.0) * 0.55;
      neon += uv3(ll * 0.5 + 0.2) * pow(ll, 2.0) * (1.0 - ll) * 0.7;
      c = mix(c * 1.15, neon, grade * 0.6);
    }
    return c;
  }
  void main(){
    vec2 uv = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    float r = length(uv);
    if (uHas < 0.5) {
      // sem fotos: só uma névoa verde, pra não ficar tela preta
      float f = fn(uv * 2.0 + uTime * 0.05) * fn(uv * 5.0 - uTime * 0.04);
      gl_FragColor = vec4(vec3(0.02, 0.2, 0.08) * f * (0.6 + uBass), 1.0);
      return;
    }
    // a imagem fica firme: só um zoom muito lento, sem pulsar nem tremer com o som
    vec2 p = uv / (1.05 + 0.03 * sin(uTime * 0.05));
    vec3 a = look(uA, uAspA, p, uGrA);
    vec3 col = a;
    if (uMix < 0.999) {
      // uma foto vira a outra como musgo tomando conta: devagar, em manchas, sem corte
      vec3 b = look(uB, uAspB, p, uGrB);
      float gm = fn(uv * 2.5 + 3.0) * 0.55 + fn(uv * 7.0 - 1.0) * 0.3 + fn(uv * 19.0) * 0.15;
      col = mix(b, a, smoothstep(-0.12, 0.12, uMix * 1.3 - 0.15 - gm));
    }
    float lum = dot(col, vec3(0.299, 0.587, 0.114));
    // mancha furta-cor: vaga devagar pela imagem, e uma onda dela sai do centro no kick
    float n = fn(uv * 2.2 + vec2(uTime * 0.04, -uTime * 0.03)) * 0.6 + fn(uv * 5.5 - uTime * 0.05) * 0.4;
    float wave = exp(-abs(r - uRipple * 0.07) * 6.0) * uRippleA;
    float m = smoothstep(0.5, 0.95, n + wave * 0.45 + uEn * 0.12);
    vec3 irid = uv3(lum * 0.6 + n * 0.7 + uTime * 0.01) * (0.25 + lum * 1.25);
    col = clamp(mix(col, irid, m * 0.3), 0.0, 1.0);
    // o musgo acende com os agudos
    float moss = smoothstep(0.05, 0.3, col.g - max(col.r, col.b));
    col += col * moss * (uEn * 0.3 + uHigh * 0.9);
    // contraste e cor cheia, sem lavar
    // o verde nunca estoura: o brilho alto é comprimido antes do contraste
    col = col / (1.0 + max(max(col.r, col.g), col.b) * 0.5) * 1.3;
    col = clamp(mix(vec3(dot(col, vec3(0.299, 0.587, 0.114))), col, 1.15), 0.0, 1.0);
    col = mix(col, col * col * (3.0 - 2.0 * col), 0.6);
    col *= 1.0 - 0.3 * r * r;
    gl_FragColor = vec4(col, 1.0);
  }
`);
Object.assign(mtaMode.u, { uA: { value: null }, uB: { value: null }, uAspA: { value: 0.8 }, uAspB: { value: 0.8 }, uMix: { value: 1 }, uHas: { value: 0 }, uGrA: { value: 0 }, uGrB: { value: 0 }, uEn: { value: 0 } });
const mtaSt = { picked: -99, last: null };
function mtaPick() {
  // se a pessoa pôs fotos dela, a mata usa só as dela; as do app ficam de reserva
  const every = tarotPools.mata || [];
  const own = every.filter((tx) => tx.userData.own);
  const all = own.length ? own : every;
  if (!all.length) return;
  let tx;
  do tx = all[(Math.random() * all.length) | 0];
  while (tx === mtaSt.last && all.length > 1);
  const u = mtaMode.u;
  // a que estava na tela vira a "antiga" e a nova escorre por cima
  u.uB.value = u.uA.value || tx;
  u.uAspB.value = u.uA.value ? u.uAspA.value : tx.userData.aspect;
  u.uGrB.value = u.uA.value ? u.uGrA.value : tx.userData.grade;
  u.uGrA.value = tx.userData.grade;
  u.uA.value = tx;
  u.uAspA.value = tx.userData.aspect;
  u.uMix.value = mtaSt.last ? 0 : 1;
  u.uHas.value = 1;
  mtaSt.last = tx;
  mtaSt.picked = mus.beats;
}

// buda: estátuas douradas de verdade (fotos em domínio público). A gente mergulha
// sem parar pra dentro do ouro: no ponto mais dourado da imagem nasce a estátua
// inteira de novo, e dentro dela outra, em loop.
const budMode = makePsy(`
  uniform sampler2D uImg; uniform float uAsp; uniform float uHas; uniform float uZoom; uniform vec2 uPiv; uniform float uIn;
  uniform sampler2D uImgN; uniform float uAspN; uniform vec2 uPivN;
  float bh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  // a foto, banhada em ouro: o que é claro vira metal polido, o fundo afunda no escuro
  vec3 pic(sampler2D img, float asp, vec2 p){
    vec2 t = p / vec2(asp, 1.0) + 0.5;
    // fora da foto não tem nada: só o escuro
    // a foto não tem borda reta: some num oval, como luz de vela em volta da estátua
    float ov = smoothstep(1.0, 0.5, length((t - 0.5) * vec2(2.0, 1.9)));
    vec2 e = vec2(ov, step(0.0, t.x) * step(t.x, 1.0) * step(0.0, t.y) * step(t.y, 1.0));
    vec3 c = texture2D(img, clamp(t, 0.0, 1.0)).rgb;
    float l = dot(c, vec3(0.299, 0.587, 0.114));
    // só o que é dourado na foto fica; céu, parede e vitrine afundam
    float warm = smoothstep(0.17, 0.46, c.r - c.b) * smoothstep(0.03, 0.18, c.g - c.b);
    float lc = l * l * (3.0 - 2.0 * l);
    vec3 gold = vec3(1.0, 0.6, 0.12) * pow(lc, 1.35) * 1.25 + vec3(1.0, 0.88, 0.55) * pow(lc, 5.0) * 0.55;
    c = mix(c * vec3(0.1, 0.07, 0.06) * lc, gold, warm) * e.x * e.y;
    // brilho que corre pelo metal
    c += vec3(1.0, 0.85, 0.5) * warm * pow(l, 3.0) * pow(max(0.0, sin(p.y * 7.0 - p.x * 3.0 + uTime * 0.9)), 6.0) * (0.25 + uHigh * 1.6);
    return c;
  }
  void main(){
    vec2 uv = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    if (uHas < 0.5) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
    float r = length(uv);
    float f = fract(uZoom);
    vec3 col = vec3(0.0);
    // a foto aparece inteira; a câmera vai dela até a cabeça, onde mora a próxima
    // foto inteira (3x menor), e assim sem fim. cam = pra onde a câmera olha
    float z = pow(3.0, f);
    vec2 cam = 1.5 * uPiv * (1.0 - 1.0 / z);
    vec2 x0 = uv / z + cam;
    vec2 glowAt = vec2(0.0);
    for (int k = 0; k < 4; k++) {
      float kk = pow(3.0, float(k));
      float s = z / kk;
      // a foto de fora é a atual; as de dentro já são a próxima (a troca acontece
      // no próprio mergulho, sem corte)
      vec2 off = k == 0 ? vec2(0.0) : uPiv + 0.5 * uPivN * (1.0 - 3.0 / kk);
      vec3 c = k == 0 ? pic(uImg, uAsp, x0) : pic(uImgN, uAspN, (x0 - off) * kk);
      float rk = length(uv - (off - cam) * z);
      // de longe é um disco pequeno na testa; chegando perto, abre até tomar a tela
      float rad = s * 0.3 * (1.0 + 4.5 * smoothstep(0.45, 1.0, s));
      // a de dentro só existe onde é ouro: nada de retângulo de foto dentro da foto
      float al = k == 0 ? 1.0 : smoothstep(rad, rad * 0.72, rk) * mix(smoothstep(0.04, 0.22, max(c.r, c.g)), 1.0, smoothstep(0.75, 1.0, s));
      if (k == 3) al *= f;
      col = mix(col, c, al);
      if (k == 1) glowAt = (off - cam) * z;
      // aro de ouro em volta de cada foto que chega
      if (k > 0) col += vec3(1.0, 0.62, 0.15) * exp(-abs(rk - rad) * 14.0 / max(s, 0.15)) * (0.1 + uBeat * 0.12) * (k == 3 ? f : 1.0) * (1.0 - smoothstep(0.7, 1.0, s));
    }
    // a testa acende: de lá vem a próxima
    col += vec3(1.0, 0.7, 0.25) * exp(-length(uv - glowAt) * 16.0) * (0.08 + uBass * 0.14) * (1.0 - f);
    // pó de ouro no ar, com os agudos
    vec2 g = uv * 60.0 + vec2(0.0, uTime * 0.6);
    col += vec3(1.0, 0.8, 0.4) * step(0.992, bh(floor(g))) * smoothstep(0.3, 0.0, length(fract(g) - 0.5)) * (0.08 + uHigh * 1.2);
    // segura o brilho: de perto o ouro mostra o relevo em vez de virar parede clara
    float bm = max(max(col.r, col.g), col.b);
    col = col / (1.0 + bm * 0.9);
    // ouro fundo, não amarelo: o brilho alto esfria pra âmbar em vez de clarear
    col = mix(col, vec3(0.95, 0.55, 0.1) * dot(col, vec3(0.4, 0.5, 0.1)) * 1.5, 0.35);
    col *= (1.15 + uBeat * 0.06) * uIn * (1.0 - 0.3 * r * r);
    gl_FragColor = vec4(col, 1.0);
  }
`);
Object.assign(budMode.u, { uImg: { value: null }, uAsp: { value: 0.7 }, uHas: { value: 0 }, uZoom: { value: 0 }, uPiv: { value: new THREE.Vector2(0, 0.1) }, uIn: { value: 1 }, uImgN: { value: null }, uAspN: { value: 0.7 }, uPivN: { value: new THREE.Vector2(0, 0.1) } });
const budSt = { picked: -99, last: null, next: null, fade: 1, lap: 0 };
function budPick() {
  const all = tarotPools.buda || [];
  if (!all.length) return;
  let tx;
  do tx = all[(Math.random() * all.length) | 0];
  while (tx === budSt.last && all.length > 1);
  budSt.next = tx;
  budSt.picked = mus.beats;
}
// por onde a gente entra: sempre a cabeça. Nas fotos que vêm com o app ela foi
// marcada à mão (fração da largura, fração da altura a partir do topo)
const BUDA_HEADS = {
  "008-main-buddha": [0.47, 0.42],
  "amida-nyorai-buddha-japan-1700s": [0.5, 0.33],
  "golden-buddha-at-wat-traimit": [0.38, 0.42],
  "phra-buddha-maha-suvarna": [0.5, 0.25],
  "phra-phuttha-chinnarat": [0.5, 0.39],
  "05-gilt-bronze-buddha-tang": [0.55, 0.22],
  "12-buddha-byodo-in": [0.47, 0.38],
  "21-sakyamuni-northern-wei": [0.5, 0.38],
  "24-standing-buddha-probably": [0.5, 0.13],
  "29-standing-buddha-korea": [0.47, 0.17],
  "42-amida-nyorai-japan-18th": [0.5, 0.33],
  "43-seated-amit-bha": [0.5, 0.4],
  "mahamuni-buddha-temple-3": [0.46, 0.6],
  "the-golden-buddha-8281483927": [0.47, 0.5],
};
// foto que a pessoa pôs: estima pela faixa de cima da massa dourada
function goldPivot(img, asp, name = "") {
  for (const k in BUDA_HEADS) if (name.includes(k)) return [(BUDA_HEADS[k][0] - 0.5) * asp, 0.5 - BUDA_HEADS[k][1]];
  const n = 64;
  const cv = document.createElement("canvas");
  cv.width = cv.height = n;
  const g = cv.getContext("2d", { willReadFrequently: true });
  g.drawImage(img, 0, 0, n, n);
  const d = g.getImageData(0, 0, n, n).data;
  const w = new Float32Array(n * n);
  const row = new Float32Array(n);
  let total = 0;
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const i = (y * n + x) * 4;
      const v = Math.max(0, d[i] - d[i + 2] - 30) * (d[i] + d[i + 1]) ** 2;
      w[y * n + x] = v;
      row[y] += v;
      total += v;
    }
  if (!total) return [0, 0.2];
  let acc = 0, y0 = 0, y1 = n - 1;
  for (let y = 0; y < n; y++) {
    acc += row[y];
    if (acc < total * 0.04) y0 = y;
    if (acc < total * 0.97) y1 = y;
  }
  const yb = Math.min(n - 1, Math.round(y0 + Math.max(3, (y1 - y0) * 0.22)));
  let sx = 0, sy = 0, sw = 0;
  for (let y = y0; y <= yb; y++)
    for (let x = 0; x < n; x++) {
      const v = w[y * n + x];
      sx += x * v; sy += y * v; sw += v;
    }
  if (!sw) return [0, 0.2];
  return [((sx / sw + 0.5) / n - 0.5) * asp, 0.5 - (sy / sw + 0.5) / n];
}

// catedral: nave gótica sem fim. Arcos ogivais um atrás do outro, colunas em feixe,
// janelas de vitral nas paredes acendendo com o som e, no fundo, a rosácea girando.
const catMode = makePsy(`
  float ch(float x){ return fract(sin(x * 91.345) * 47453.5453); }
  float ch2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  // arco ogival (dois círculos que se cruzam em ponta): > 0 dentro da abertura
  float ogive(vec2 q, float w, float h0, float sharp){
    if (q.y < h0) return min(w - abs(q.x), q.y + 0.75);
    float R = w * sharp;
    return R - length(vec2(abs(q.x) + R - w, q.y - h0));
  }
  float ln(float d, float w){ return smoothstep(w, w * 0.25, abs(d)); }
  // vitral: losangos de vidro com chumbo entre eles; cada caco tem a sua cor
  vec3 glass(vec2 q, float seed, float amp){
    vec2 g = vec2(q.x + q.y, q.x - q.y) * 9.0;
    vec2 id = floor(g);
    vec2 f = fract(g) - 0.5;
    float lead = smoothstep(0.5, 0.42, max(abs(f.x), abs(f.y)));
    float h = ch2(id + seed);
    return uv3(h * 0.9 + seed * 0.07) * lead * (0.25 + 0.75 * ch2(id + 5.0)) * (0.35 + amp * 1.6);
  }
  void main(){
    vec2 uv = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    uv = rot(sin(uTime * 0.11) * 0.035) * uv;
    uv.y += 0.1;
    float trav = uTravel * 0.11;
    float fr = fract(trav), base = floor(trav);
    vec3 stone = mix(vec3(0.55, 0.62, 0.8), uv3(0.6), 0.25);
    vec3 col = vec3(0.0);
    float T = 1.0;
    // a rosácea fica na parede do fundo, a uma distância fixa: os arcos da frente a emolduram
    vec2 rp = (uv - vec2(0.0, 0.2)) / 0.19;
    float rr = length(rp), ra = atan(rp.y, rp.x) + uSpin * 0.04;
    vec3 rose = vec3(0.0);
    float roseA = 0.0;
    if (rr < 1.05) {
      roseA = 1.0;
      float N = 12.0;
      float sa = ra / (2.0 * PI) * N;
      float sid = floor(sa), sf = fract(sa) - 0.5;
      // traçaria: raios, anéis e o trevo de cada pétala
      float spoke = smoothstep(0.06, 0.02, abs(sf)) * step(0.22, rr);
      float rings = ln(rr - 0.22, 0.02) + ln(rr - 0.6, 0.018) + ln(rr - 1.0, 0.03);
      float petal = ln(length(vec2(sf * rr * 2.0 * PI / N * 3.2, rr - 0.82)) - 0.14, 0.02);
      float lead = clamp(spoke + rings + petal, 0.0, 1.0);
      float ring = rr < 0.22 ? 0.0 : (rr < 0.6 ? 1.0 : 2.0);
      float bandA = fft(0.03 + ch(sid + ring * 7.0) * 0.5);
      vec3 gl = uv3(ch(sid * 1.3 + ring * 3.1) * 0.8 + ring * 0.13) * (0.5 + bandA * 1.6 + uBeat * 0.35);
      // miolo: o olho da rosácea pulsa com o grave
      if (rr < 0.22) gl = mix(uv3(0.08), vec3(1.0, 0.9, 0.7), 0.5) * (0.8 + uBass * 1.2);
      rose = gl * (1.0 - lead) + stone * lead * 0.25;
    }
    float drawn = 0.0;
    for (int k = 0; k < 9; k++) {
      float z = (float(k) + 1.0 - fr) * 0.5;
      float id = base + float(k);
      if (drawn < 0.5 && z > 1.6) {
        drawn = 1.0;
        col += T * rose;
        // raios de luz colorida saindo da rosácea pela nave
        float beams = pow(max(0.0, sin(ra * 12.0)), 8.0) * smoothstep(1.0, 1.4, rr) * exp(-rr * 0.5);
        col += T * uv3(ra * 0.3 + 0.2) * beams * (0.12 + uBass * 0.3);
        col += T * mix(uv3(0.55), vec3(0.7, 0.8, 1.0), 0.4) * exp(-rr * 1.2) * 0.08 * (1.0 + uBass);
        T *= 1.0 - roseA;
      }
      vec2 q = uv * z;
      float ain = ogive(q, 0.3, 0.12, 2.1);
      float fog = exp(-z * 0.5);
      float amp = fft(0.02 + ch(id + 3.0) * 0.45);
      if (ain < 0.0) {
        float near = smoothstep(0.02, 0.3, z);
        // moldura do arco em três ordens, como pedra talhada
        float frame = ln(ain + 0.012, 0.006) + ln(ain + 0.035, 0.004) * 0.7 + ln(ain + 0.055, 0.003) * 0.5;
        // colunas em feixe subindo ao lado do arco
        float ax = abs(q.x);
        float shafts = (ln(ax - 0.4, 0.004) + ln(ax - 0.425, 0.003) * 0.7 + ln(ax - 0.445, 0.003) * 0.5) * step(q.y, 0.95);
        // nervuras da abóbada: saem do alto das colunas e se cruzam lá em cima
        float ribs = 0.0;
        if (q.y > 0.45) {
          vec2 rv = vec2(ax - 0.42, q.y - 0.45);
          ribs = ln(length(rv - vec2(0.75, 0.0)) - 0.75, 0.004) + ln(length(rv + vec2(0.75, 0.0)) - 0.75, 0.004) * 0.7 + ln(rv.x * 1.3 - rv.y, 0.004) * 0.5;
        }
        // lanceta de vitral em cada lado, entre os feixes de colunas
        vec2 wq = vec2(ax - 0.62, q.y + 0.05);
        float win = ogive(wq, 0.1, 0.3, 2.3);
        vec3 wall = stone * (frame * (0.9 + uBeat * 0.6) + shafts * 0.7 + ribs * 0.5) * (0.5 + amp * 0.8);
        if (win > 0.0) {
          // montante no meio e um trevo no alto, como na janela de verdade
          float mull = ln(wq.x, 0.006) * step(wq.y, 0.28);
          wall = glass(q, id, amp) * (1.0 - mull) * smoothstep(0.0, 0.012, win) + stone * mull * 0.6;
        } else {
          wall += stone * ln(win, 0.006) * 0.8;
        }
        // arcada cega embaixo: fileira de arquinhos na base da parede
        vec2 aq = vec2(fract(q.x * 9.0) - 0.5, (q.y + 0.62) * 9.0);
        if (ax > 0.47 && q.y < -0.4) wall += stone * ln(ogive(aq, 0.34, 0.5, 2.0), 0.05) * 0.45;
        col += T * wall * fog * near;
        T *= 1.0 - near * 0.97;
        if (T < 0.02) break;
      } else {
        // a luz dos vitrais vaza pela borda de dentro do arco
        col += T * uv3(id * 0.17) * exp(-ain * 30.0) * 0.1 * fog * (0.5 + amp);
      }
    }
    col *= 1.0 - 0.3 * dot(uv, uv);
    col = col / (1.0 + max(max(col.r, col.g), col.b) * 0.5);
    gl_FragColor = vec4(col, 1.0);
  }
`);
catMode.speed = 0.7;

// catedral (gótica de verdade): a fachada de Colônia em foto, recortada do céu,
// subindo escura do chão com contorno frio; atrás, uma rosácea de vitral real, enorme,
// girando e acesa por dentro; torres menores dos lados; névoa.
const gotMode = makePsy(`
  uniform sampler2D uFac; uniform float uFacAsp; uniform sampler2D uRose; uniform float uRoseAsp; uniform sampler2D uRoseN; uniform float uRoseNAsp;
  uniform float uMix; uniform float uHas; uniform float uEn;
  float gh2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float gn(vec2 p){
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(gh2(i), gh2(i + vec2(1, 0)), f.x), mix(gh2(i + vec2(0, 1)), gh2(i + vec2(1, 1)), f.x), f.y);
  }
  // a fachada: o céu claro da foto vira vazio; fica só a pedra. .rgb = tom, .a = pedra
  vec4 fac(vec2 p, vec2 c, float h, float flip){
    vec2 t = (p - c) / vec2(h * uFacAsp * flip, h) + 0.5;
    if (t.x < 0.01 || t.x > 0.99 || t.y < 0.0 || t.y > 0.99) return vec4(0.0);
    vec3 x = texture2D(uFac, t).rgb;
    float l = dot(x, vec3(0.299, 0.587, 0.114));
    float a = 1.0 - smoothstep(0.8, 0.93, l);
    // as casas do pé da foto somem no escuro
    a *= smoothstep(0.02, 0.16, t.y) * smoothstep(0.957, 0.94, t.y);
    return vec4(vec3(l), a);
  }
  float facA(vec2 p, vec2 c, float h, float flip, float rad){
    float a = 0.0;
    for (int i = 0; i < 8; i++) {
      float an = float(i) * PI / 4.0;
      a += fac(p + vec2(cos(an), sin(an)) * rad, c, h, flip).a;
    }
    return a / 8.0;
  }
  // rosácea de vitral de verdade, girando
  vec3 roseOf(sampler2D tex, float asp, vec2 p, float size, float ang){
    vec2 q = rot(ang) * p / size;
    vec2 t = q / vec2(asp, 1.0) + 0.5;
    if (t.x < 0.0 || t.x > 1.0 || t.y < 0.0 || t.y > 1.0) return vec3(0.0);
    vec3 x = texture2D(tex, t).rgb;
    x = clamp((x - 0.06) / 0.8, 0.0, 1.0);
    float l = dot(x, vec3(0.299, 0.587, 0.114));
    // duotom: o chumbo e o vidro escuro numa cor da paleta, o vidro claro na oposta.
    // Os cacos de cor diferente continuam distintos pelo tom, não pelo arco-íris
    float warm = clamp((x.r - x.b) * 1.5 + 0.5, 0.0, 1.0);
    float dt = smoothstep(0.18, 0.7, l * 0.75 + warm * 0.25);
    vec3 duo = mix(uv3(0.62) * 0.4, uv3(0.08) * 1.25, dt) * (0.25 + 1.0 * l);
    return duo * smoothstep(0.62, 0.5, length(q));
  }
  void main(){
    vec2 uv = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    float asp = uRes.x / uRes.y;
    if (uHas < 0.5) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
    // céu: noite com névoa fria correndo
    float fog = gn(uv * vec2(1.6, 3.0) + vec2(uTime * 0.03, 0.0)) * 0.6 + gn(uv * 4.5 - vec2(uTime * 0.02, uTime * 0.012)) * 0.4;
    vec3 col = mix(vec3(0.01, 0.01, 0.03), mix(vec3(0.2, 0.22, 0.4), uv3(0.6), 0.35) * 0.3, fog * fog);
    // a rosácea enorme atrás das torres, acesa por dentro, e um eco maior girando ao contrário
    vec2 rc = uv - vec2(0.0, 0.12);
    float rr = length(rc), ra = atan(rc.y, rc.x);
    float rsp = uTime * 0.07 + uSpin * 0.06;
    vec3 r1 = roseOf(uRose, uRoseAsp, rc, 1.05, rsp);
    if (uMix < 0.999) {
      vec3 r2 = roseOf(uRoseN, uRoseNAsp, rc, 1.05, rsp);
      r1 = mix(r1, r2, smoothstep(-0.1, 0.1, uMix * 1.3 - 0.15 - (gn(uv * 3.0) * 0.6 + gn(uv * 9.0) * 0.4)));
    }
    col += roseOf(uRose, uRoseAsp, rc, 2.4, -rsp * 0.6) * 0.07 * (0.6 + uEn);
    col += r1 * r1 * (0.26 + uEn * 0.5);
    // agudos: os cacos mais claros do vitral faíscam
    col += r1 * r1 * r1 * uHigh * 1.1;
    // luz colorida vazando da rosácea em raios
    float beams = pow(max(0.0, sin((ra + rsp) * 16.0)), 10.0) * smoothstep(0.5, 0.7, rr) * exp(-rr * 1.6);
    col += uv3(ra * 0.25 + 0.2) * beams * (0.15 + uEn * 0.5);
    // torres menores dos lados, mais longe, quase só silhueta
    for (int sd = 0; sd < 2; sd++) {
      float sg = sd == 0 ? -1.0 : 1.0;
      vec2 c = vec2(sg * 0.36 * asp, -0.18);
      vec4 f = fac(uv, c, 0.72, sg);
      float hl = facA(uv, c, 0.72, sg, 0.01);
      col += mix(uv3(0.62), vec3(0.6, 0.5, 1.0), 0.5) * hl * (1.0 - f.a) * (0.15 + uBeat * 0.12);
      col = mix(col, vec3(0.3, 0.34, 0.5) * pow(f.r, 2.0) * 0.3, f.a);
    }
    // a catedral: pedra escura e rendada subindo do chão, contorno frio, janelas acesas
    vec2 c0 = vec2(0.0, -0.02);
    vec4 f = fac(uv, c0, 1.06, 1.0);
    float h1 = facA(uv, c0, 1.06, 1.0, 0.016);
    float h2 = facA(uv, c0, 1.06, 1.0, 0.006);
    vec3 neon = mix(uv3(0.62), vec3(0.65, 0.5, 1.0), 0.45);
    col *= 1.0 - h1 * 0.5;
    col += neon * h1 * (1.0 - f.a) * (0.3 + uBeat * 0.3) + vec3(0.85, 0.9, 1.0) * h2 * (1.0 - f.a) * 0.25;
    vec3 stone = vec3(0.36, 0.4, 0.56) * pow(f.r, 1.9) * 0.6;
    // o que é sombra funda na pedra (portais, janelas) acende por dentro com a música
    float win = smoothstep(0.13, 0.04, f.r);
    float band = fft(0.03 + fract(uv.y * 1.7 + 0.5) * 0.5);
    // kick: as janelas da catedral acendem por dentro
    stone += uv3(uv.y * 0.6 + 0.1) * win * (0.05 + band * 0.55 + uBeat * 0.4);
    col = mix(col, stone, f.a);
    // névoa no chão subindo pelas bases
    float gf = smoothstep(-0.2, -0.5, uv.y) * (0.4 + 0.6 * gn(vec2(uv.x * 3.0 + uTime * 0.05, uv.y * 6.0 - uTime * 0.08)));
    col = mix(col, mix(vec3(0.25, 0.28, 0.45), uv3(0.6), 0.3) * 0.22, gf * 0.7);
    col *= 1.0 - 0.3 * dot(uv, uv);
    col = col / (1.0 + max(max(col.r, col.g), col.b) * 0.3);
    gl_FragColor = vec4(col, 1.0);
  }
`);
Object.assign(gotMode.u, { uFac: { value: null }, uFacAsp: { value: 0.73 }, uRose: { value: null }, uRoseAsp: { value: 1 }, uRoseN: { value: null }, uRoseNAsp: { value: 1 }, uMix: { value: 1 }, uHas: { value: 0 }, uEn: { value: 0 } });
const gotSt = { picked: -99, i: 0 };

// tribal: uma máscara de museu (ou ilustração da pessoa) firme no centro, contorno
// vermelho; espinhos de ouro crescendo com o som; faixas de runas e labirintos correndo
// atrás, trocando de glifo na batida; colares de contas em cima e embaixo.
// Cores próprias: osso, preto, vermelho e ouro.
const triMode = makePsy(`
  uniform sampler2D uF; uniform float uFAsp; uniform float uOv; uniform sampler2D uFn; uniform float uFnAsp; uniform float uOvN;
  uniform float uMix; uniform float uHas; uniform float uEn; uniform float uGl;
  float th1(float x){ return fract(sin(x * 127.1) * 43758.5453); }
  float th2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float tn(vec2 p){
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(th2(i), th2(i + vec2(1, 0)), f.x), mix(th2(i + vec2(0, 1)), th2(i + vec2(1, 1)), f.x), f.y);
  }
  float seg(vec2 p, vec2 a, vec2 b){ vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)); }
  // glifo: traços grossos entre os nove pontos de uma grade 3x3, sorteados. Lê como runa
  float glyph(vec2 f, float seed){
    float d = 1.0;
    for (int i = 0; i < 12; i++) {
      float fi = float(i);
      if (th1(seed * 7.3 + fi * 3.1) < 0.56) continue;
      vec2 a, b;
      if (i < 6) { a = vec2(mod(fi, 2.0), floor(fi / 2.0)); b = a + vec2(1.0, 0.0); }
      else { float j = fi - 6.0; a = vec2(floor(j / 2.0), mod(j, 2.0)); b = a + vec2(0.0, 1.0); }
      d = min(d, seg(f, 0.2 + a * 0.3, 0.2 + b * 0.3));
    }
    // um traço na diagonal de vez em quando
    if (th1(seed * 3.7) > 0.6) d = min(d, seg(f, vec2(0.2, 0.2), vec2(0.8, 0.8)));
    return d;
  }
  // figura do centro: máscara recortada (ou a ilustração, esmaecida num oval)
  vec4 fig(sampler2D tex, float asp, float ov, vec2 p, vec2 c, float h){
    vec2 t = (p - c) / vec2(h * asp, h) + 0.5;
    if (t.x < 0.0 || t.x > 1.0 || t.y < 0.0 || t.y > 1.0) return vec4(0.0);
    vec4 x = texture2D(tex, t);
    vec3 col = clamp((x.rgb - 0.06) / 0.86, 0.0, 1.0);
    col = col * col * (3.0 - 2.0 * col);
    float l = dot(col, vec3(0.299, 0.587, 0.114));
    float a = x.a * mix(1.0, smoothstep(1.0, 0.78, length((t - 0.5) * vec2(2.0, 1.85))), ov);
    return vec4(clamp(mix(vec3(l), col, 1.45), 0.0, 1.1), a);
  }
  float halo(sampler2D tex, float asp, float ov, vec2 p, vec2 c, float h, float rad){
    float a = 0.0;
    for (int i = 0; i < 8; i++) {
      float an = float(i) * PI / 4.0;
      a += fig(tex, asp, ov, p + vec2(cos(an), sin(an)) * rad, c, h).a;
    }
    return a / 8.0;
  }
  void main(){
    vec2 uv = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    float asp = uRes.x / uRes.y;
    vec3 bone = vec3(0.86, 0.8, 0.66), red = vec3(0.86, 0.1, 0.1), ink = vec3(0.04, 0.03, 0.06);
    vec3 gold = vec3(0.95, 0.7, 0.22);
    float px = 1.5 / uRes.y;
    // fundo: faixas verticais. Preta com runas vermelhas, osso com labirinto preto
    // o fundo inteiro balança devagar e respira, como pano de tenda
    vec2 bu = rot(sin(uTime * 0.13) * 0.09) * uv * (1.0 + 0.06 * sin(uTime * 0.21));
    float bw = 0.19;
    float bx = bu.x / bw + uTime * 0.02;
    float bid = floor(bx);
    float bf = fract(bx);
    float hb = th1(bid + 11.0);
    float dir = mod(bid, 2.0) < 0.5 ? 1.0 : -1.0;
    float sy = bu.y / bw + dir * (uTravel * 0.05 * (0.6 + hb) + uGl * 0.25);
    vec3 col;
    if (mod(bid, 2.0) < 0.5) {
      // runas: uma por célula, trocando de desenho com a batida
      float cy = floor(sy);
      vec2 f = vec2((bf - 0.14) / 0.72, fract(sy));
      float gd = glyph(f, cy * 13.0 + bid * 7.0 + floor(uGl + th2(vec2(bid, cy)) * 4.0) * 3.0);
      float stroke = smoothstep(0.085, 0.07, gd) * step(0.0, f.x) * step(f.x, 1.0);
      float amp = fft(th2(vec2(bid, cy)) * 0.6 + 0.02);
      col = mix(ink, red * (0.55 + amp * 0.9), stroke);
      // agudos: um fio claro corre pela borda de cada runa
      col += bone * smoothstep(0.014, 0.0, abs(gd - 0.076)) * step(0.0, f.x) * step(f.x, 1.0) * uHigh * 1.5;
    } else {
      // labirinto: quadrados dentro de quadrados, com uma porta em cada volta
      vec2 f = vec2(bf, fract(sy)) - 0.5;
      float cy = floor(sy);
      float m = max(abs(f.x), abs(f.y));
      float ringI = floor(m * 9.0);
      float ring = step(0.5, fract(m * 9.0 * 0.5 + 0.25));
      float door = step(abs((mod(ringI + cy, 2.0) < 0.5 ? f.x : f.y)), 0.045) * step(0.11, m);
      float wall = ring * (1.0 - door);
      // cada casa do labirinto acende numa faixa do som
      float lamp = fft(th2(vec2(bid, cy)) * 0.6 + 0.02);
      col = mix(bone * (0.4 + 0.2 * tn(uv * 40.0) + lamp * 0.55), ink, wall);
    }
    // fio preto entre as faixas
    col = mix(col, ink, smoothstep(0.03, 0.015, min(bf, 1.0 - bf)));
    col *= 0.55;
    // colar: fileiras de contas de ouro com miolo vermelho, em cima e embaixo
    for (int rw = 0; rw < 2; rw++) {
      float yc = rw == 0 ? -0.43 : 0.45;
      vec2 q = vec2(uv.x * 14.0 + (rw == 0 ? uTravel * 0.06 : -uTravel * 0.06), (uv.y - yc) * 14.0);
      if (abs(q.y) < 0.75) {
        float id = floor(q.x);
        vec2 f = vec2(fract(q.x) - 0.5, q.y);
        float r = length(f);
        float amp = fft(th1(id) * 0.6 + 0.02);
        vec3 bead = gold * (0.45 + 0.55 * smoothstep(0.42, 0.0, length(f - vec2(-0.1, 0.12)))) * (0.6 + amp * 0.9);
        bead = mix(bead, red * (0.6 + amp), smoothstep(0.17, 0.14, r));
        bead += vec3(1.0, 0.95, 0.8) * smoothstep(0.1, 0.0, length(f - vec2(-0.14, 0.16))) * uHigh * 1.3;
        col = mix(col, ink, smoothstep(0.75, 0.7, abs(q.y)) * 0.85);
        col = mix(col, bead, smoothstep(0.42, 0.4, r));
        col = mix(col, ink, smoothstep(0.03, 0.0, abs(r - 0.42)));
      }
    }
    if (uHas > 0.5) {
      vec2 c0 = vec2(0.0, 0.0);
      // espinhos de ouro saindo de trás da máscara, crescendo com o som
      vec2 sv = uv - c0;
      // onda do kick: um anel vermelho abre de trás da máscara a cada batida
      float kr = length(sv);
      float ring = exp(-abs(kr - 0.2 - uRipple * 0.06) * 26.0) * uRippleA;
      col = mix(col, red, clamp(ring * 1.4, 0.0, 0.85));
      // a coroa de espinhos gira devagar; uma segunda, maior, gira ao contrário atrás
      for (int cr = 0; cr < 2; cr++) {
      float fcr = float(cr);
      float sr = length(sv * vec2(1.0, 0.82)) / (cr == 0 ? 1.45 : 1.0), sa = atan(sv.y, sv.x) + (cr == 0 ? -uTime * 0.11 : uTime * 0.16) + uGl * 0.12 * (cr == 0 ? -1.0 : 1.0);
      float N = 18.0;
      float sec = sa / (2.0 * PI) * N;
      float sid = floor(sec), sf = fract(sec) - 0.5;
      float R0 = 0.27;
      // kick: só a coroa da frente dá um bote pra fora
      float L = 0.11 + 0.16 * fft(th1(sid + 5.0 + fcr * 9.0) * 0.5 + 0.02) + uEn * 0.07 + uBeat * 0.05 * fcr;
      float rho = sr - R0;
      float along = clamp(rho / L, 0.0, 1.0);
      float halfW = 0.021 * (1.0 - along);
      float xw = sf * (2.0 * PI / N) * sr;
      if (rho > 0.0 && rho < L) {
        float sd = halfW - abs(xw);
        vec3 metal = gold * (0.4 + 0.75 * smoothstep(-halfW, halfW, xw + halfW * 0.3)) + vec3(1.0, 0.95, 0.8) * smoothstep(0.004, 0.0, abs(xw + halfW * 0.35)) * 0.6;
        // anéis torneados na base
        metal *= 0.7 + 0.3 * step(0.5, fract(rho * 70.0)) * step(along, 0.42) + 0.3 * step(0.42, along);
        metal *= cr == 0 ? 0.55 : 1.0;
        col = mix(col, metal, smoothstep(0.0, px, sd));
        col = mix(col, ink, smoothstep(px * 2.5, px, abs(sd)));
      }
      }
      // a máscara, firme, com contorno vermelho grosso e fio preto
      float hh = 0.84;
      vec4 a = fig(uF, uFAsp, uOv, uv, c0, hh);
      float h1 = halo(uF, uFAsp, uOv, uv, c0, hh, 0.018);
      float h2 = halo(uF, uFAsp, uOv, uv, c0, hh, 0.007);
      if (uMix < 0.999) {
        vec4 b = fig(uFn, uFnAsp, uOvN, uv, c0, hh);
        float m = smoothstep(-0.1, 0.1, uMix * 1.3 - 0.15 - (tn(uv * 3.0) * 0.6 + tn(uv * 9.0) * 0.4));
        float hbn = halo(uFn, uFnAsp, uOvN, uv, c0, hh, 0.018);
        a = mix(a, b, m); h1 = mix(h1, hbn, m); h2 = mix(h2, hbn, m);
      }
      col = mix(col, red * (0.8 + uBeat * 0.3), smoothstep(0.05, 0.3, h1) * (1.0 - a.a));
      col = mix(col, ink, smoothstep(0.1, 0.5, h2) * (1.0 - a.a));
      col = mix(col, a.rgb, a.a);
    }
    col *= 1.0 - 0.28 * dot(uv, uv);
    gl_FragColor = vec4(col, 1.0);
  }
`);
Object.assign(triMode.u, { uF: { value: null }, uFAsp: { value: 0.7 }, uOv: { value: 0 }, uFn: { value: null }, uFnAsp: { value: 0.7 }, uOvN: { value: 0 }, uMix: { value: 1 }, uHas: { value: 0 }, uEn: { value: 0 }, uGl: { value: 0 } });
const triSt = { picked: -99, last: null };
function triPick() {
  const all = tarotPools.tribal || [];
  if (!all.length) return;
  const u = triMode.u;
  let tx;
  do tx = all[(Math.random() * all.length) | 0];
  while (tx === triSt.last && all.length > 1);
  u.uFn.value = tx;
  u.uFnAsp.value = tx.userData.aspect;
  u.uOvN.value = tx.userData.oval;
  if (!u.uF.value) {
    u.uF.value = tx;
    u.uFAsp.value = tx.userData.aspect;
    u.uOv.value = tx.userData.oval;
    u.uMix.value = 1;
  } else u.uMix.value = 0;
  u.uHas.value = 1;
  triSt.last = tx;
  triSt.picked = mus.beats;
}

// irezumi: tatuagem japonesa. Máscara Hannya ou herói tatuado de Kuniyoshi no centro,
// com fio preto grosso; atrás, sol vermelho, barras de vento em nanquim e ondas em
// escama; chamas desenhadas subindo, cada uma com a altura de uma faixa do som.
const ireMode = makePsy(`
  ${FIRE_LIB}
  uniform sampler2D uF; uniform float uFAsp; uniform float uOv; uniform sampler2D uFn; uniform float uFnAsp; uniform float uOvN;
  uniform float uMix; uniform float uHas; uniform float uEn; uniform sampler2D uFlame;
  uniform sampler2D uK0; uniform float uK0Asp; uniform sampler2D uK1; uniform float uK1Asp; uniform float uHasK;
  float ih1(float x){ return fract(sin(x * 127.1) * 43758.5453); }
  float ih2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float inz(vec2 p){
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(ih2(i), ih2(i + vec2(1, 0)), f.x), mix(ih2(i + vec2(0, 1)), ih2(i + vec2(1, 1)), f.x), f.y);
  }
  vec4 fig(sampler2D tex, float asp, float ov, vec2 p, vec2 c, float h){
    vec2 t = (p - c) / vec2(h * asp, h) + 0.5;
    if (t.x < 0.0 || t.x > 1.0 || t.y < 0.0 || t.y > 1.0) return vec4(0.0);
    vec4 x = texture2D(tex, t);
    vec3 col = clamp((x.rgb - 0.08) / 0.84, 0.0, 1.0);
    col = col * col * (3.0 - 2.0 * col);
    float l = dot(col, vec3(0.299, 0.587, 0.114));
    float a = x.a * mix(1.0, smoothstep(1.0, 0.8, length((t - 0.5) * vec2(2.0, 1.9))), ov);
    return vec4(clamp(mix(vec3(l), col, 1.5), 0.0, 1.1), a);
  }
  float halo(sampler2D tex, float asp, float ov, vec2 p, vec2 c, float h, float rad){
    float a = 0.0;
    for (int i = 0; i < 8; i++) {
      float an = float(i) * PI / 4.0;
      a += fig(tex, asp, ov, p + vec2(cos(an), sin(an)) * rad, c, h).a;
    }
    return a / 8.0;
  }
  // uma fileira de chamas desenhadas subindo de uma linha de base
  vec4 flames(vec2 uv, float baseY, float n, float hMax, float seed){
    float sec = uv.x * n + seed * 3.7;
    float tid = floor(sec);
    float amp = fft(ih1(tid + seed) * 0.6 + 0.02);
    // kick: as chamas dão um salto
    float hgt = hMax * (0.55 + 0.3 * sin(tid * 2.4 + uTime * 1.2 + seed) + amp * 0.5 + uBeat * 0.22);
    float fy = (uv.y - baseY) / max(hgt, 0.01);
    if (fy < 0.0 || fy > 1.0) return vec4(0.0);
    float fx = fract(sec);
    if (mod(tid, 2.0) > 0.5) fx = 1.0 - fx;
    fx += 0.06 * sin(fy * 3.0 - uTime * 2.2 + tid) * fy;
    if (uFireN > 0.5) return fireSprite(ih1(tid * 3.3 + seed), vec2(fx, fy));
    vec3 ft = texture2D(uFlame, vec2(0.06 + fx * 0.88, fy)).rgb;
    vec3 ink = mix(vec3(0.7, 0.04, 0.04), vec3(0.96, 0.12, 0.07), smoothstep(0.0, 0.5, fy));
    ink = mix(ink, vec3(1.0, 0.42, 0.2), ft.b * 0.7);
    ink = mix(ink, vec3(0.03, 0.0, 0.0), smoothstep(0.3, 0.6, ft.g));
    return vec4(ink, max(smoothstep(0.35, 0.6, ft.r), smoothstep(0.3, 0.6, ft.g)));
  }
  void main(){
    vec2 uv = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    float asp = uRes.x / uRes.y;
    vec3 indigo = vec3(0.05, 0.08, 0.2), bone = vec3(0.88, 0.83, 0.7), ink = vec3(0.02, 0.02, 0.04), red = vec3(0.86, 0.1, 0.08);
    float px = 1.5 / uRes.y;
    // fundo de tatuagem: céu de nanquim com barras de vento correndo pro lado
    vec3 col = mix(indigo * 0.5, indigo * 1.5, smoothstep(-0.5, 0.5, uv.y));
    for (int k = 0; k < 2; k++) {
      float fk = float(k);
      float rowH = 0.11 + fk * 0.05;
      float ry = uv.y / rowH + fk * 0.37;
      float rid = floor(ry);
      float rf = fract(ry) - 0.5;
      float hr = ih1(rid + fk * 19.0);
      float x = uv.x * (1.2 + hr) + uTravel * 0.006 * (0.5 + hr) * (hr > 0.5 ? 1.0 : -1.0) + hr * 5.0;
      float xi = floor(x), xf = fract(x);
      float on = step(0.45, ih2(vec2(xi, rid) + fk * 7.0));
      // barra de ponta redonda
      float len = 0.25 + 0.5 * ih2(vec2(xi + 3.0, rid));
      float dx = max(abs(xf - 0.5) - len * 0.5, 0.0);
      float bar = smoothstep(0.2, 0.17, length(vec2(dx * rowH * 6.0, rf)) ) * on;
      col = mix(col, ink, bar * (0.75 - fk * 0.25));
    }
    // sol vermelho atrás, respirando com o grave
    vec2 sc = uv - vec2(0.0, 0.06);
    float sr = length(sc);
    float sunR = 0.36 + uEn * 0.03;
    col = mix(col, red * (0.75 + uEn * 0.25), smoothstep(sunR + px, sunR - px, sr));
    col = mix(col, ink, smoothstep(px * 4.0, px * 2.0, abs(sr - sunR)));
    // ondas em escama (seigaiha) na metade de baixo: arcos concêntricos em fileiras
    if (uv.y < -0.05) {
      float sz = 0.11;
      vec2 g = vec2(uv.x / sz + uTravel * 0.004, (uv.y + 0.05) / (sz * 0.5));
      float best = 0.0, bid = 0.0;
      for (int r = 0; r < 3; r++) {
        float rowi = floor(g.y) - float(r) + 1.0;
        float off = mod(rowi, 2.0) * 0.5;
        float cx = floor(g.x + off) + 0.5 - off;
        vec2 d = vec2((g.x - cx) * sz, (g.y - rowi) * sz * 0.5);
        float rad = length(d);
        if (rad < sz * 0.5 && d.y > -sz * 0.02) { best = rad / (sz * 0.5); bid = cx * 3.1 + rowi * 7.7; }
      }
      float amp = fft(ih1(bid) * 0.6 + 0.02);
      float arcs = smoothstep(0.12, 0.04, abs(fract(best * 3.0 + 0.5) - 0.5));
      // a espuma das ondas (os arcos claros) acende com os agudos
      vec3 wave = mix(indigo * (1.4 + amp * 2.2), bone * (0.6 + amp * 0.35 + uHigh * 0.85), arcs);
      wave = mix(wave, ink, smoothstep(0.93, 1.0, best));
      col = mix(col, wave, smoothstep(-0.05, -0.09, uv.y));
    }
    // chamas desenhadas subindo de trás das ondas
    vec4 f1 = flames(uv, -0.2, 3.2, 0.42, 1.0);
    col = mix(col, f1.rgb, f1.a);
    if (uHas > 0.5) {
      vec2 c0 = vec2(0.0, 0.03);
      float hh = 0.8;
      vec4 a = fig(uF, uFAsp, uOv, uv, c0, hh);
      float h1 = halo(uF, uFAsp, uOv, uv, c0, hh, 0.014);
      if (uMix < 0.999) {
        vec4 b = fig(uFn, uFnAsp, uOvN, uv, c0, hh);
        float m = smoothstep(-0.1, 0.1, uMix * 1.3 - 0.15 - (inz(uv * 3.0) * 0.6 + inz(uv * 9.0) * 0.4));
        float hbn = halo(uFn, uFnAsp, uOvN, uv, c0, hh, 0.014);
        a = mix(a, b, m); h1 = mix(h1, hbn, m);
      }
      // fio preto grosso em volta, como contorno de tatuagem
      col = mix(col, ink, smoothstep(0.05, 0.35, h1) * (1.0 - a.a));
      col = mix(col, a.rgb, a.a);
    }
    // duas carpas nadando em círculo em volta do sol, uma atrás da outra, o corpo ondulando
    if (uHasK > 0.5) {
      for (int i = 0; i < 2; i++) {
        float th = uTime * 0.16 + float(i) * PI;
        vec2 rad2 = vec2(0.34 * asp, 0.33);
        vec2 kc = vec2(cos(th), sin(th)) * rad2 + vec2(0.0, 0.03);
        vec2 tg = normalize(vec2(-sin(th) * rad2.x, cos(th) * rad2.y));
        // a cabeça da carpa (pra cima na gravura) aponta pro lado que ela nada
        vec2 lp = uv - kc;
        vec2 q = vec2(lp.x * tg.y - lp.y * tg.x, dot(lp, tg));
        float kh = 0.5;
        float kasp = i == 0 ? uK0Asp : uK1Asp;
        vec2 t = q / vec2(kh * kasp, kh) + 0.5;
        t.x += 0.05 * sin(t.y * 6.0 - uTime * 4.0 + float(i) * 2.0) * (1.0 - t.y);
        if (t.x > 0.0 && t.x < 1.0 && t.y > 0.0 && t.y < 1.0) {
          vec4 k = i == 0 ? texture2D(uK0, t) : texture2D(uK1, t);
          vec3 kc3 = clamp((k.rgb - 0.08) / 0.8, 0.0, 1.0);
          float kl = dot(kc3, vec3(0.299, 0.587, 0.114));
          // carpa de tatuagem: tinta escura vira nanquim, o claro ganha vermelho e ouro
          vec3 koi = mix(ink, mix(vec3(0.9, 0.2, 0.08), vec3(1.0, 0.78, 0.35), smoothstep(0.35, 0.8, kl)), smoothstep(0.12, 0.45, kl));
          koi *= 0.85 + 0.3 * fft(0.05 + float(i) * 0.3);
          col = mix(col, koi, k.a);
        }
      }
    }
    // e uma fileira de chamas na frente, embaixo
    vec4 f2 = flames(uv + vec2(0.13, 0.0), -0.52, 4.5, 0.3, 5.0);
    col = mix(col, f2.rgb, f2.a);
    // papel: grão leve por cima de tudo
    col *= 0.93 + 0.07 * inz(uv * 300.0);
    col *= 1.0 - 0.25 * dot(uv, uv);
    gl_FragColor = vec4(col, 1.0);
  }
`);
Object.assign(ireMode.u, { uF: { value: null }, uFAsp: { value: 0.7 }, uOv: { value: 0 }, uFn: { value: null }, uFnAsp: { value: 0.7 }, uOvN: { value: 0 }, uMix: { value: 1 }, uHas: { value: 0 }, uEn: { value: 0 }, uFlame: { value: flameTex }, uFire: { value: fireAtlas }, uFireN: { value: 0 }, uK0: { value: null }, uK0Asp: { value: 0.5 }, uK1: { value: null }, uK1Asp: { value: 0.5 }, uHasK: { value: 0 } });
fireUsers.push(ireMode);
const ireSt = { picked: -99, last: null };
// mesma troca do tribal: a próxima figura toma o lugar em manchas
function figPick(M, St, pool) {
  const all = tarotPools[pool] || [];
  if (!all.length) return;
  const u = M.u;
  let tx;
  do tx = all[(Math.random() * all.length) | 0];
  while (tx === St.last && all.length > 1);
  u.uFn.value = tx;
  u.uFnAsp.value = tx.userData.aspect;
  u.uOvN.value = tx.userData.oval;
  if (!u.uF.value) {
    u.uF.value = tx;
    u.uFAsp.value = tx.userData.aspect;
    u.uOv.value = tx.userData.oval;
    u.uMix.value = 1;
  } else u.uMix.value = 0;
  u.uHas.value = 1;
  St.last = tx;
  St.picked = mus.beats;
}

// fera: máscara e textura. Um felino em foto, nítido; dentro de manchas que vagam e
// crescem com a música, a imagem rasga em linhas, escorre e vira furta-cor de
// holograma. Embaixo, o reflexo em água ondulada guarda mais cor ainda.
const ferMode = makePsy(`
  uniform sampler2D uA; uniform sampler2D uB; uniform float uAspA; uniform float uAspB; uniform float uMix; uniform float uHas; uniform float uEn;
  float fh(float x){ return fract(sin(x * 127.1) * 43758.5453); }
  float fh2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float fn(vec2 p){
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(fh2(i), fh2(i + vec2(1, 0)), f.x), mix(fh2(i + vec2(0, 1)), fh2(i + vec2(1, 1)), f.x), f.y);
  }
  vec2 cover(vec2 p, float asp){
    float sa = uRes.x / uRes.y;
    if (asp < sa) { float hgt = sa / asp; return vec2(p.x / sa + 0.5, p.y / hgt + 0.5 + (0.5 - 0.5 / hgt) * sin(uTime * 0.03) * 0.8); }
    return vec2(p.x / asp + 0.5 + (0.5 - 0.5 * sa / asp) * sin(uTime * 0.025) * 0.8, p.y + 0.5);
  }
  // arco-íris de filme fino (óleo na água, holograma)
  vec3 thin(float ph){ return 0.5 + 0.5 * cos(6.2831 * (ph + vec3(0.0, 0.33, 0.67))); }
  // onde a imagem derrete: manchas que vagam devagar e crescem com a música
  float melt(vec2 uv){
    float n = fn(uv * 1.5 + vec2(uTime * 0.035, -uTime * 0.02)) * 0.6 + fn(uv * 3.7 - uTime * 0.03) * 0.4;
    return smoothstep(0.5 - uEn * 0.18, 0.72 - uEn * 0.12, n);
  }
  // a foto com a textura aplicada só dentro da máscara
  vec3 look(sampler2D img, float asp, vec2 p, float M, out float disp){
    vec2 t = cover(p, asp);
    // rasgo horizontal: cada linha fina escorrega pro lado
    float row = floor(t.y * 220.0);
    float hr = fh(row + floor(uTime * 0.7) * 3.0);
    float dx = (hr - 0.5) * 0.16 * M * step(0.35, hr);
    // escorrido vertical: colunas que puxam a cor pra baixo
    float cx = floor(t.x * 260.0);
    float hc = fh(cx + 7.0);
    float head = 1.1 - fract(hc * 5.0 + uTravel * 0.004 * (0.4 + hc)) * 1.4;
    float len = (0.1 + 0.3 * hc) * (0.5 + uEn);
    float k = (head - t.y) / len;
    float drip = (k > 0.0 && k < 1.0 && hc > 0.55) ? (1.0 - k) * M : 0.0;
    vec2 ts = vec2(t.x + dx, mix(t.y, head, drip));
    disp = dx * 6.0 + drip;
    return texture2D(img, clamp(ts, 0.0, 1.0)).rgb;
  }
  vec3 scene(vec2 p, vec2 uvm){
    float M = melt(uvm);
    float d1, d2;
    vec3 a = look(uA, uAspA, p, M, d1);
    if (uMix < 0.999) {
      vec3 b = look(uB, uAspB, p, M, d2);
      float gm = fn(uvm * 2.5 + 3.0) * 0.55 + fn(uvm * 7.0 - 1.0) * 0.3 + fn(uvm * 19.0) * 0.15;
      a = mix(b, a, smoothstep(-0.12, 0.12, uMix * 1.3 - 0.15 - gm));
    }
    float lum = dot(a, vec3(0.299, 0.587, 0.114));
    // furta-cor: aparece onde derrete, seguindo o desenho do pelo e o quanto escorreu
    vec3 ir = thin(lum * 1.6 + d1 * 1.3 + fn(uvm * 6.0 + uTime * 0.05) * 0.8 + uTime * 0.03);
    ir = mix(ir, uv3(lum + d1), 0.3);
    // agudos acendem o furta-cor; sem agudo ele fica mais fundo
    ir *= 0.75 + uHigh * 0.9;
    return mix(a, a * 0.35 + ir * (0.2 + lum * 1.25), M * (0.55 + 0.35 * smoothstep(0.0, 0.3, abs(d1))));
  }
  void main(){
    vec2 uv = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    if (uHas < 0.5) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
    vec2 p = uv / (1.05 + 0.03 * sin(uTime * 0.05));
    // linha d'água: embaixo dela, o reflexo ondulado da própria cena
    float wl = -0.24;
    vec3 col;
    if (uv.y > wl) {
      col = scene(p, uv);
    } else {
      float dep = wl - uv.y;
      vec2 rp = vec2(p.x, 2.0 * wl / (1.05 + 0.03 * sin(uTime * 0.05)) - p.y);
      // ondas: mais largas quanto mais perto de nós
      rp.x += (0.004 + dep * 0.06) * sin(dep * (90.0 - dep * 80.0) - uTime * 2.2) * (0.6 + uEn);
      // kick: uma onda só corre pela água, da margem pra nós
      rp.x += 0.03 * uRippleA * sin((dep - uRipple * 0.035) * 70.0) * exp(-abs(dep - uRipple * 0.035) * 14.0);
      rp.y += dep * 0.25 + 0.01 * sin(uv.x * 30.0 + uTime * 1.3);
      vec2 ruv = vec2(uv.x, 2.0 * wl - uv.y);
      col = scene(rp, ruv);
      float lum = dot(col, vec3(0.299, 0.587, 0.114));
      // a água guarda o furta-cor mais que a imagem
      vec3 ir = thin(lum * 2.0 + dep * 3.0 + sin(dep * 60.0 - uTime * 2.0) * 0.15 + uTime * 0.04);
      col = mix(col * 0.55, ir * (0.15 + lum * 1.2), 0.35 + 0.3 * uEn) * (1.0 - dep * 0.6);
      col += vec3(0.8, 0.9, 1.0) * exp(-dep * 90.0) * 0.12;
    }
    col = col / (1.0 + max(max(col.r, col.g), col.b) * 0.35) * 1.25;
    col = clamp(mix(vec3(dot(col, vec3(0.299, 0.587, 0.114))), col, 1.3), 0.0, 1.0);
    // contraste firme: bicho de pelo claro não pode virar névoa cinza
    col = mix(col, col * col * (3.0 - 2.0 * col), 0.85);
    col = pow(col, vec3(1.25));
    col *= 1.0 - 0.3 * dot(uv, uv);
    gl_FragColor = vec4(col, 1.0);
  }
`);
Object.assign(ferMode.u, { uA: { value: null }, uB: { value: null }, uAspA: { value: 1.4 }, uAspB: { value: 1.4 }, uMix: { value: 1 }, uHas: { value: 0 }, uEn: { value: 0 } });
const ferSt = { picked: -99, last: null };
function ferPick() {
  const every = tarotPools.fera || [];
  const own = every.filter((tx) => tx.userData.own);
  const all = own.length ? own : every;
  if (!all.length) return;
  let tx;
  do tx = all[(Math.random() * all.length) | 0];
  while (tx === ferSt.last && all.length > 1);
  const u = ferMode.u;
  u.uB.value = u.uA.value || tx;
  u.uAspB.value = u.uA.value ? u.uAspA.value : tx.userData.aspect;
  u.uA.value = tx;
  u.uAspA.value = tx.userData.aspect;
  u.uMix.value = ferSt.last ? 0 : 1;
  u.uHas.value = 1;
  ferSt.last = tx;
  ferSt.picked = mus.beats;
}

// relevo: uma pintura ou escultura de deusa vira ornamento de luz. A imagem é
// espelhada no eixo e desdobrada pros lados (friso simétrico); só os contornos
// aparecem, em relevo, sobre preto. Uma luz gira e varre o relevo, cada tom da
// imagem acende com a sua faixa do som e o kick solta um anel de luz do centro.
const relMode = makePsy(`
  uniform sampler2D uA; uniform float uAspA; uniform sampler2D uB; uniform float uAspB;
  uniform float uMix; uniform float uHas; uniform float uEn; uniform float uKs; uniform float uRing; uniform float uMorph;
  float rn2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float rnz(vec2 p){
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(rn2(i), rn2(i + vec2(1, 0)), f.x), mix(rn2(i + vec2(0, 1)), rn2(i + vec2(1, 1)), f.x), f.y);
  }
  // espelha no centro e desdobra pros lados, sem emenda
  vec2 fold(vec2 p, float asp){
    float u = abs(p.x) / (asp * 1.3) + 0.5;
    u = 1.0 - abs(mod(u, 2.0) - 1.0);
    // corta a moldura do papel: usa só o miolo da imagem
    return vec2(mix(0.1, 0.9, u), mix(0.08, 0.92, clamp(p.y / 1.05 + 0.5, 0.0, 1.0)));
  }
  float lum(sampler2D t, vec2 q){ return dot(texture2D(t, q).rgb, vec3(0.299, 0.587, 0.114)); }
  // (gradiente x, gradiente y, luminância)
  vec3 grad(sampler2D t, float asp, vec2 p){
    vec2 q = fold(p, asp);
    vec2 e = vec2(1.0 / (460.0 * asp), 1.0 / 460.0);
    float l = lum(t, q + vec2(-e.x, 0.0)), r = lum(t, q + vec2(e.x, 0.0));
    float d = lum(t, q + vec2(0.0, -e.y)), u = lum(t, q + vec2(0.0, e.y));
    float sx = step(0.0, p.x) * 2.0 - 1.0;
    return vec3((r - l) * sx, u - d, (l + r + d + u) * 0.25);
  }
  void main(){
    vec2 uv = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    if (uHas < 0.5) { gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0); return; }
    vec3 ga = grad(uA, uAspA, uv);
    vec3 gb = grad(uB, uAspB, uv);
    // troca de imagem em manchas, sem corte
    float patch_ = rnz(uv * 3.0) * 0.8 + 0.1;
    float m = smoothstep(patch_ - 0.1, patch_ + 0.1, uMix * 1.2 - 0.1);
    vec3 g = mix(gb, ga, m);
    float edge = length(g.xy) * 5.0;
    float line = smoothstep(0.16, 0.6, edge);
    // luz girando: o relevo acende de um lado e apaga do outro
    float la = uMorph * 0.5;
    float emb = dot(normalize(g.xy + 1e-5), vec2(cos(la), sin(la)));
    float lit = 0.22 + 0.78 * smoothstep(-0.2, 1.0, emb);
    // cada tom da imagem ouve uma faixa do som
    float band = fft(0.03 + g.z * 0.45);
    // varredura: uma faixa de luz atravessa o desenho
    float sw = exp(-pow((uv.x * cos(la * 0.37) + uv.y * sin(la * 0.37) - sin(uMorph * 0.31) * 0.9) * 3.2, 2.0));
    // kick: anel de luz saindo do centro
    float rr = length(uv * vec2(0.8, 1.0));
    float ring = exp(-pow((rr - uRing) * 6.0, 2.0)) * uKs;
    vec3 c1 = uv3(g.z * 0.55 + emb * 0.12 + uTime * 0.01);
    vec3 c2 = uv3(0.5 + g.z * 0.3 - rr * 0.2);
    float pw = lit * (0.55 + 0.9 * band + 0.35 * uEn) + sw * 1.1 + ring * 1.6;
    // as cópias dos lados ficam mais apagadas: a do centro manda
    pw *= mix(1.0, 0.45, smoothstep(0.5, 0.75, abs(uv.x) / (uAspA * 1.3)));
    vec3 col = mix(c1, c2, sw * 0.6 + ring * 0.5) * line * pw;
    // miolo quase preto: só um resto da forma
    col += c1 * g.z * 0.035;
    // some pras bordas (nada de retângulo de foto)
    col *= smoothstep(1.05, 0.55, rr) * smoothstep(0.54, 0.4, abs(uv.y));
    col = col / (1.0 + max(max(col.r, col.g), col.b) * 0.5);
    gl_FragColor = vec4(col, 1.0);
  }
`);
Object.assign(relMode.u, { uA: { value: null }, uAspA: { value: 0.7 }, uB: { value: null }, uAspB: { value: 0.7 }, uMix: { value: 1 }, uHas: { value: 0 }, uEn: { value: 0 }, uKs: { value: 0 }, uRing: { value: 0 }, uMorph: { value: 0 } });
const relSt = { en: 0, k: 0, ring: 2, morph: 0, last: null, picked: -99 };
function relPick() {
  const all = tarotPools.relevo || [];
  if (!all.length) return;
  let tx;
  do tx = all[(Math.random() * all.length) | 0];
  while (tx === relSt.last && all.length > 1);
  const u = relMode.u;
  u.uB.value = u.uA.value || tx;
  u.uAspB.value = u.uA.value ? u.uAspA.value : tx.userData.aspect;
  u.uA.value = tx;
  u.uAspA.value = tx.userData.aspect;
  u.uMix.value = relSt.last ? 0 : 1;
  u.uHas.value = 1;
  relSt.last = tx;
  relSt.picked = mus.beats;
}
// fractal: construção matemática que se transforma sem parar. Um fractal de
// dobras (espelha, inverte, desloca, repete) desenhado em fios finos de luz,
// com simetria nos dois eixos. Cada nível do fractal tem a sua cor e ouve a
// sua faixa do som; o kick manda uma onda de brilho do centro pra fora.
const floMode = makePsy(`
  uniform float uEn; uniform float uKs; uniform float uRun; uniform float uL[8]; uniform float uMorph;
  uniform float uBs; uniform float uTw; uniform float uStep;
  // furta-cor: o arco-íris inteiro, girando com o ângulo e o nível
  vec3 iri(float t){ return 0.5 + 0.5 * cos(6.2832 * (t + vec3(0.0, 0.33, 0.67))); }
  vec3 fr(vec2 uv){
    // simetria nos dois eixos, com o eixo horizontal mandando
    vec2 z = abs(uv) * vec2(0.9, 1.35);
    // o grave puxa o desenho pra perto: os fios crescem com o peso do som
    z *= 1.1 + 0.15 * sin(uMorph * 0.11) - 0.16 * uBs;
    // a cada batida a forma dá um passo e se rearruma; o grave e os médios empurram
    vec2 c = vec2(0.62 + 0.14 * sin(uMorph * 0.13 + uStep * 0.9) + 0.07 * uBs, 0.48 + 0.14 * cos(uMorph * 0.09 + uStep * 0.7) + 0.05 * uTw);
    vec3 col = vec3(0.0);
    float rr = length(uv);
    for (int i = 0; i < 8; i++) {
      float fi = float(i);
      z = abs(z) / clamp(dot(z, z), 0.05, 6.0) - c;
      // médios e agudos torcem cada nível, um pra cada lado
      z = rot(uTw * 0.2 * (mod(fi, 2.0) < 0.5 ? 1.0 : -1.0)) * z;
      float lv = uL[i];
      // fios: perto dos eixos e de um círculo; níveis fundos = fios mais finos
      float k = 26.0 + fi * 16.0;
      float line = exp(-k * abs(z.y)) + 0.6 * exp(-k * abs(z.x));
      float arc = exp(-k * abs(length(z) - 0.6));
      float w = (0.6 + 1.3 * lv) / (1.0 + fi * 0.1);
      vec3 ci = iri(fi * 0.21 + length(z) * 0.7 + atan(z.y, z.x) * 0.16 + rr * 0.5 + uTime * 0.03 + uHue);
      col += ci * (line * 0.6 + arc * 0.7) * w;
      // pontos de luz onde os fios se cruzam
      col += iri(fi * 0.21 + 0.5 + rr) * exp(-60.0 * dot(z, z)) * 0.7 * w;
    }
    // kick: onda de brilho saindo do centro
    col *= 1.0 + 1.4 * uKs * exp(-pow((rr - uRun * 1.1) * 4.0, 2.0));
    return col;
  }
  void main(){
    vec2 uv = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    // duas amostras: os fios finos não cintilam
    vec2 e = vec2(0.5 / uRes.y, 0.0);
    vec3 col = 0.5 * (fr(uv + e.xy * 0.5) + fr(uv - e.xy * 0.5 + e.yx * 0.5));
    // eixo de luz no meio, como um horizonte
    col += iri(abs(uv.x) * 0.9 - uTime * 0.05 + uHue) * exp(-abs(uv.y) * 90.0) * smoothstep(0.75, 0.1, abs(uv.x)) * (0.5 + 0.8 * uEn);
    // preto de verdade entre os fios, cor mais viva
    col = max(col - 0.1, 0.0) * 0.8;
    float g = dot(col, vec3(0.33));
    col = max(mix(vec3(g), col, 1.5), 0.0);
    // some pras bordas, sem moldura
    col *= smoothstep(1.15, 0.5, length(uv * vec2(0.85, 1.25)));
    col = col / (1.0 + max(max(col.r, col.g), col.b) * 0.55);
    gl_FragColor = vec4(col, 1.0);
  }
`);
Object.assign(floMode.u, { uEn: { value: 0 }, uKs: { value: 0 }, uRun: { value: 2 }, uL: { value: [0, 0, 0, 0, 0, 0, 0, 0] }, uMorph: { value: 0 }, uBs: { value: 0 }, uTw: { value: 0 }, uStep: { value: 0 } });
const floSt = { en: 0, k: 0, run: 2, morph: 0, bs: 0, tw: 0, step: 0, stepT: 0 };
// pena: criatura simétrica nos dois eixos, feita de lâminas cromadas. Asas em
// leque, lanças pros lados, samambaias enroladas em espiral, chifres roxos com
// esferas, cordões de pérolas e um cristal facetado no centro. Tudo metal: cada
// lâmina reflete o ambiente, que gira com a música. As penas abrem com o som,
// as pérolas piscam cada uma na sua faixa e o kick corre da base à ponta.
const penMode = makePsy(`
  uniform float uEn; uniform float uKs; uniform float uRun; uniform float uL[8]; uniform float uMorph;
  uniform float uBs; uniform float uStep;
  ${CHROME_ENV}
  vec3 iri(float t){ return 0.5 + 0.5 * cos(6.2832 * (t + vec3(0.0, 0.33, 0.67))); }
  float h1(float x){ return fract(sin(x * 127.1) * 43758.5453); }
  float n2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float nz(vec2 p){
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(n2(i), n2(i + vec2(1, 0)), f.x), mix(n2(i + vec2(0, 1)), n2(i + vec2(1, 1)), f.x), f.y);
  }
  // metal: reflexo do ambiente tingido, com quina clara
  vec3 chrome(vec2 n, vec3 tintc, float spin){
    float z = sqrt(max(0.0, 1.0 - dot(n, n)));
    vec3 N = vec3(rot(spin) * n, z);
    vec3 r = reflect(vec3(0.0, 0.0, -1.0), N);
    vec3 e = env(r.xzy * vec3(1.0, -1.0, 1.0) + vec3(0.0, 0.25, 0.0));
    float l = dot(e, vec3(0.33));
    // metal escuro e colorido: o branco fica só no estalo do reflexo
    return tintc * (0.1 + 0.85 * smoothstep(0.08, 0.95, l)) + vec3(1.0) * smoothstep(0.95, 1.6, l) * 0.45 + vec3(1.0) * pow(z, 16.0) * 0.12;
  }
  // pena no espaço local: eixo em y (0..L), lâminas pros dois lados
  vec4 feather(vec2 q, float L, float W, float s, float id, float lvl, float hue){
    float t = q.y / L;
    float ax = abs(q.x);
    if (t < -0.2 || t > 1.3 || ax > W * 1.2) return vec4(0.0);
    float slant = 1.45 - 0.95 * lvl;
    float yy = q.y - ax * slant - ax * ax * 1.6 / W;
    float k = floor(yy / s);
    float y0 = (k + 0.5) * s;
    float t0 = y0 / L;
    if (t0 < 0.02 || t0 > 1.0) return vec4(0.0);
    float len = W * pow(sin(PI * pow(t0, 0.7)), 0.5) * (1.0 - 0.4 * t0) * (0.85 + 0.25 * lvl);
    float u = ax / max(len, 1e-4);
    if (u > 1.0) return vec4(0.0);
    float th = s * 0.56 * pow(1.0 - u, 0.5) + 0.0008;
    float dd = yy - y0;
    float a = smoothstep(th, th * 0.8, abs(dd));
    // lâminas alternadas: uma na cor da pena, outra escura avermelhada
    float alt = mod(k, 2.0);
    vec3 tc = iri(hue + 0.12 * sin(t0 * 5.0 + id) + uHue);
    tc = mix(tc, uv3(hue + t0 * 0.3), 0.08);
    if (alt > 0.5) tc = mix(tc * 0.35, vec3(0.45, 0.08, 0.1), 0.5);
    vec2 n = vec2(dd / th, (u - 0.5) * 0.5) * 0.96;
    float prof = sqrt(max(0.0, 1.0 - (dd / th) * (dd / th)));
    float gs = dot(tc, vec3(0.33));
    tc = max(mix(vec3(gs), tc, 1.6), 0.0);
    // lâmina cheia de cor, com um fio de reflexo e a quina clara
    vec3 c = tc * (0.06 + 0.62 * prof * prof * prof) + chrome(n, tc, id * 1.3 + sign(q.x) * 0.6) * 0.3 + vec3(0.9, 1.0, 1.0) * pow(prof, 14.0) * 0.3;
    // ponta quase branca, raiz na sombra
    c = mix(c * (0.3 + 0.7 * smoothstep(0.0, 0.3, u)), mix(c, vec3(0.8, 1.0, 0.95), 0.22), pow(u, 3.0));
    // kick: brilho correndo da base pra ponta
    c *= 1.0 + 1.5 * uKs * exp(-pow((t0 - uRun) * 4.0, 2.0));
    // espinha de metal no eixo
    float rw = 0.007 * (1.0 - t) + 0.0015;
    float rach = smoothstep(rw, rw * 0.6, ax) * step(0.0, t) * step(t, 1.0);
    vec3 rc = chrome(vec2(q.x / rw * 0.9, 0.0), vec3(0.8, 0.9, 1.0), id);
    c = mix(c, rc, rach);
    return vec4(c, max(a, rach));
  }
  void put(inout vec3 col, vec4 f){ col = mix(col, f.rgb, f.a); }
  void straight(inout vec3 col, vec2 p, vec2 c, float ang, float L, float W, float bend, float s, float id, float lvl, float hue){
    vec2 q = rot(-ang) * (p - c);
    q.x += bend * q.y * q.y / L;
    // a pena ondula da base à ponta e estica com a sua faixa do som
    q.x += 0.02 * sin(q.y * 14.0 - uMorph * 2.2 + id) * (0.4 + uEn) * q.y / L;
    float LL = L * (0.78 + 0.5 * lvl);
    float sh = feather(q + rot(-ang) * vec2(-0.012, 0.014), LL, W, s, id, lvl, hue).a;
    col *= 1.0 - 0.6 * sh;
    put(col, feather(q, LL, W, s, id, lvl, hue));
  }
  // samambaia: a mesma pena enrolada numa espiral
  void fern(inout vec3 col, vec2 p, vec2 c, float r0, float b, float turns, float dir, float W, float id, float lvl, float hue){
    vec2 d = p - c;
    d.x *= dir;
    float r = length(d);
    if (r > r0 * 1.6 + W) return;
    float th = atan(d.y, d.x) + 0.25 * sin(uMorph * 0.3 + id) + 0.5 * sin(uStep * 0.8 + id) + 0.6 * uBs;
    float open = 1.0 + 0.4 * lvl + 0.15 * uBs;
    for (int n = 0; n < 3; n++) {
      float tn = th + 6.2832 * float(n);
      if (tn < 0.0 || tn > turns * 6.2832) continue;
      float rs = r0 * open * exp(-b * tn);
      vec2 q = vec2((r - rs) / exp(-b * tn * 0.7), tn * r0 * 0.75);
      put(col, feather(q, turns * 6.2832 * r0 * 0.75, W, 0.03, id, lvl, hue));
    }
  }
  // esfera de metal
  void pearl(inout vec3 col, vec2 d, float r, vec3 tc, float on){
    float rho = length(d) / r;
    if (rho > 1.0) return;
    vec3 c = chrome(d / r * 0.97, tc, 0.4) * (0.55 + 0.9 * on) + tc * on * 0.35;
    col = mix(col, c, smoothstep(1.0, 0.9, rho));
  }
  // cordão de pérolas num arco
  void pearls(inout vec3 col, vec2 p, vec2 c, float R, float a0, float a1, float n, float r, float id){
    vec2 d = p - c;
    float an = atan(d.x, d.y);
    float u = (an - a0) / (a1 - a0);
    if (u < 0.0 || u > 1.0 || abs(length(d) - R) > r * 1.3) return;
    float slide = fract(uMorph * 0.12 + id * 0.3);
    float k = floor(u * n - slide);
    float ac = a0 + (k + 0.5 + slide) / n * (a1 - a0);
    float on = fft(0.04 + fract(k * 0.37 + id * 0.3) * 0.55);
    float sz = r * (0.55 + 0.45 * sin(PI * (k + 0.5) / n)) * (0.85 + 0.4 * on);
    pearl(col, d - vec2(sin(ac), cos(ac)) * R, sz, mix(vec3(0.95, 0.9, 0.8), iri(0.83 + k * 0.01 + uHue), mod(k, 2.0)), on);
  }
  // chifre: tubo roxo de metal que afina, com esferas amarelas
  void horn(inout vec3 col, vec2 p, vec2 c, float R, float a0, float a1, float w, float id){
    vec2 d = p - c;
    float an = atan(d.x, d.y);
    float u = (an - a0) / (a1 - a0);
    if (u < 0.0 || u > 1.0) return;
    float th = w * (1.0 - 0.85 * u);
    float x = length(d) - R;
    if (abs(x) > th * 2.2) return;
    if (abs(x) < th) {
      vec3 c1 = chrome(vec2(x / th * 0.95, 0.0), iri(0.17 + uHue) * 0.9, an);
      col = mix(col, c1 * (0.7 + 0.3 * sin(u * 60.0)), smoothstep(th, th * 0.85, abs(x)));
    }
    pearls(col, p, c, R, a0, a1, 14.0, th * 0.75 + 0.002, id);
  }
  // tentáculo listrado: tubo em arco, faixas claras e roxas
  void stripe(inout vec3 col, vec2 p, vec2 c, float R, float a0, float a1, float w, float id){
    vec2 d = p - c;
    float an = atan(d.x, d.y);
    float u = (an - a0) / (a1 - a0);
    if (u < 0.0 || u > 1.0) return;
    float th = w * (1.0 - 0.7 * u);
    float x = length(d) - R;
    if (abs(x) > th) return;
    float band = smoothstep(-0.2, 0.2, sin(u * 46.0 + id - uMorph * 0.8));
    vec3 tc = mix(iri(0.2 + uHue) * 0.55, vec3(0.9, 0.95, 1.0), band);
    vec3 c1 = tc * (0.1 + 0.9 * (1.0 - (x / th) * (x / th))) + chrome(vec2(x / th * 0.95, 0.0), tc, an) * 0.3;
    col = mix(col * (1.0 - 0.5 * smoothstep(th * 1.6, th, abs(x))), c1, smoothstep(th, th * 0.85, abs(x)));
  }
  // cristal facetado
  void gem(inout vec3 col, vec2 q, float w, float hu, float hd, float hue){
    float dm = abs(q.x) / w + abs(q.y) / (q.y > 0.0 ? hu : hd);
    if (dm > 1.0) return;
    // facetas: cada triângulo reflete de um jeito
    float f1 = step(0.0, q.x), f2 = step(0.0, q.y), f3 = step(0.5, dm);
    vec2 n = vec2((f1 - 0.5) * 1.1, (f2 - 0.5) * 0.7) * (0.45 + 0.4 * f3);
    vec3 tc = iri(hue + f3 * 0.18 + f2 * 0.3 + uHue + uTime * 0.02);
    vec3 c = chrome(n, tc, uMorph * 0.2) + tc * (0.25 + 0.5 * uL[0]) * (1.0 - dm);
    // arestas claras
    float edge = min(min(abs(q.x) / w, abs(q.y) / hu), min(abs(dm - 0.5), 1.0 - dm));
    c += vec3(0.8) * smoothstep(0.035, 0.0, edge);
    col = mix(col, c, smoothstep(1.0, 0.97, dm));
  }
  // a criatura (p já vem espelhado em x): coroa em cima, chifres pros lados,
  // leques e espirais embaixo, esfera no centro
  vec3 creature(vec2 p){
    vec3 col = vec3(0.0);
    float sw = 0.07 * sin(uMorph * 0.6) + 0.26 * uBs + 0.1 * sin(uStep * 1.6);
    // chifres e tentáculos balançam em volta do centro
    vec2 ph = rot(0.1 * sin(uMorph * 0.7) + 0.22 * uBs) * p;
    // atrás: leque largo de penas pra baixo e pros lados
    straight(col, p, vec2(0.06, -0.04), 1.95 + sw, 0.42, 0.1, 0.25, 0.04, 6.0, uL[4], 0.5);
    straight(col, p, vec2(0.05, -0.05), 2.35 + sw, 0.4, 0.1, 0.2, 0.04, 5.0, uL[3], 0.47);
    straight(col, p, vec2(0.03, -0.06), 2.75 + sw * 0.6, 0.36, 0.085, 0.12, 0.036, 4.0, uL[3], 0.44);
    // chifres roxos de contas saindo pros lados
    horn(col, ph, vec2(0.46, -0.52), 0.6, -0.45, 0.55, 0.024, 1.0);
    horn(col, ph, vec2(0.3, 0.42), 0.4, 3.6, 2.45, 0.012, 4.0);
    // cordões de pérolas subindo em arco
    pearls(col, p, vec2(0.0, 0.02), 0.36, 0.25, 1.15, 14.0, 0.009, 2.0);
    pearls(col, p, vec2(0.0, -0.02), 0.4, 2.0, 2.9, 12.0, 0.007, 5.0);
    // coroa: lâminas pra cima
    straight(col, p, vec2(0.05, 0.03), 0.62 - sw, 0.36, 0.075, 0.3, 0.036, 9.0, uL[5], 0.53);
    straight(col, p, vec2(0.04, 0.04), 0.3 - sw * 0.6, 0.4, 0.07, 0.18, 0.034, 8.0, uL[6], 0.5);
    straight(col, p, vec2(0.02, 0.05), 0.08, 0.36, 0.05, 0.05, 0.03, 7.0, uL[7], 0.46);
    // corpo: lâminas azuis deitadas, o eixo horizontal da criatura
    straight(col, p, vec2(0.04, 0.0), 1.5708, 0.4, 0.05, 0.0, 0.022, 14.0, uL[1], 0.62);
    // tentáculos listrados enrolando dos lados
    stripe(col, ph, vec2(0.26, 0.14), 0.13 + 0.03 * uBs, 3.4, 0.9, 0.022, 1.0);
    stripe(col, ph, vec2(0.3, -0.13), 0.12 + 0.03 * uBs, -0.3, 2.3, 0.018, 2.0);
    // espirais de samambaia embaixo e dos lados
    fern(col, p, vec2(0.13, -0.26), 0.11, 0.2, 1.7, -1.0, 0.06, 23.0, uL[1], 0.5);
    fern(col, p, vec2(0.36, -0.2), 0.08, 0.22, 1.5, 1.0, 0.045, 25.0, uL[2], 0.46);
    fern(col, p, vec2(0.2, 0.27), 0.06, 0.24, 1.4, 1.0, 0.035, 27.0, uL[5], 0.55);
    // miolo: coroa pequena de penas curtas em volta da esfera
    straight(col, p, vec2(0.0, 0.0), 0.55, 0.2, 0.04, 0.2, 0.017, 31.0, uL[2], 0.42);
    straight(col, p, vec2(0.0, 0.0), 1.15, 0.2, 0.04, -0.2, 0.017, 32.0, uL[1], 0.58);
    straight(col, p, vec2(0.0, 0.0), 2.0, 0.19, 0.04, 0.2, 0.017, 33.0, uL[2], 0.42);
    straight(col, p, vec2(0.0, 0.0), 2.6, 0.18, 0.04, -0.2, 0.017, 34.0, uL[3], 0.5);
    pearls(col, p, vec2(0.0, 0.0), 0.12, 0.15, 3.0, 12.0, 0.008, 3.0);
    // cristais no eixo e nos lados
    gem(col, p - vec2(0.0, 0.25 + 0.05 * uKs), 0.035, 0.16, 0.08, 0.5);
    gem(col, p - vec2(0.0, -0.25 - 0.05 * uKs), 0.03, 0.07, 0.15, 0.3);
    gem(col, p - vec2(0.47, 0.0), 0.05, 0.022, 0.022, 0.5);
    // esfera do centro com malha de luz
    vec2 d = p;
    float rho = length(d) / 0.085;
    if (rho < 1.0) {
      vec3 sc = chrome(d / 0.085 * 0.97, iri(0.48 + uHue), 0.3);
      float z = sqrt(1.0 - rho * rho);
      vec2 sph = d / 0.085 / (1.0 + z);
      float mesh = smoothstep(0.9, 1.0, abs(sin(atan(sph.y, sph.x) * 6.0 + uMorph * 0.3 + uStep * 1.5))) + smoothstep(0.9, 1.0, abs(sin(length(sph) * 22.0 - uMorph)));
      sc += iri(0.45 + uHue) * mesh * (0.5 + 1.2 * uL[0] + uKs);
      col = mix(col, sc, smoothstep(1.0, 0.95, rho));
    }
    return col;
  }
  void main(){
    vec2 uv = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    vec2 p = vec2(abs(uv.x), uv.y);
    // fundo: metal escuro azulado escorrendo, só um vulto
    vec2 g = uv * 2.2 + vec2(0.0, uMorph * 0.05);
    float f = nz(g * vec2(0.8, 3.0) + nz(g * 1.7) * 2.0);
    vec2 gn = vec2(nz(g * vec2(0.8, 3.0) + 0.05) - f, nz(g * vec2(0.8, 3.0) + vec2(0.0, 0.05)) - f) * 9.0;
    vec3 col = chrome(clamp(gn, -0.9, 0.9), vec3(0.12, 0.22, 0.6), 0.0) * 0.07 * smoothstep(0.3, 0.8, length(uv * vec2(0.8, 1.2)));
    // a criatura maior e escura atrás, depois a da frente
    vec3 back = creature(p * 0.48 + vec2(0.0, 0.02));
    col = mix(col, vec3(dot(back, vec3(0.33))) * vec3(0.06, 0.16, 0.42) * 0.3, step(0.01, max(max(back.r, back.g), back.b)));
    vec3 fg = creature(p * (0.98 - 0.09 * uBs));
    col = mix(col, fg, step(0.006, max(max(fg.r, fg.g), fg.b)));
    // faíscas verdes soltas
    vec2 sc = floor(uv * 26.0);
    float sp = step(0.985, n2(sc)) * smoothstep(0.18, 0.0, length(fract(uv * 26.0) - 0.5)) * (0.4 + 0.6 * sin(uTime * (1.0 + n2(sc + 3.0) * 3.0) + n2(sc) * 40.0));
    col += iri(0.45 + n2(sc + 7.0) * 0.2 + uHue) * max(sp, 0.0) * (0.5 + uEn);
    col = col / (1.0 + max(max(col.r, col.g), col.b) * 0.3);
    // contraste: sombras fundas, cor cheia
    col = pow(col, vec3(1.35)) * 1.25;
    gl_FragColor = vec4(col, 1.0);
  }
`);
Object.assign(penMode.u, { uEn: { value: 0 }, uKs: { value: 0 }, uRun: { value: 2 }, uL: { value: [0, 0, 0, 0, 0, 0, 0, 0] }, uMorph: { value: 0 }, uBs: { value: 0 }, uStep: { value: 0 } });
const penSt = { en: 0, k: 0, run: 2, morph: 0, bs: 0, step: 0, stepT: 0 };
// ---------- modo: oráculo ----------
// Uma divindade (estátua em domínio público) lida por uma máquina: P&B com retícula,
// braços em eco abrindo no ritmo, chakras em pixel acesos pelo som, scanner que
// desce e faz a imagem escorrer, caixas de rastreamento e linhas de string art.
const oraMode = makePsy(`
  uniform sampler2D uFig; uniform vec3 uFigBg; uniform float uFigTol; uniform float uFigAspect; uniform float uHasFig;
  uniform float uFigCut; uniform float uFigLo; uniform float uFigHi; uniform float uFigPaint;
  uniform vec2 uChak[7]; uniform vec2 uPts[5]; uniform float uLink[5]; uniform float uNPts;
  uniform vec2 uTopP; uniform vec2 uBaseP; uniform vec2 uBoxX;
  // altura da figura na tela (cabe em pé ou deitada) e conversão foto → tela
  float figH(){ return min(0.82, 0.8 * (uRes.x / uRes.y) / uFigAspect); }
  vec2 toScr(vec2 q){ float hg = figH(); return (q - 0.5) * vec2(hg * uFigAspect, hg); }
  // cores tradicionais: raiz vermelha … coroa violeta
  vec3 chakCol(int i){
    if (i == 0) return vec3(1.0, 0.12, 0.15);
    if (i == 1) return vec3(1.0, 0.5, 0.05);
    if (i == 2) return vec3(1.0, 0.9, 0.1);
    if (i == 3) return vec3(0.15, 1.0, 0.35);
    if (i == 4) return vec3(0.1, 0.75, 1.0);
    if (i == 5) return vec3(0.35, 0.3, 1.0);
    return vec3(0.8, 0.3, 1.0);
  }
  uniform float uScanY; uniform float uFlip; uniform float uArm; uniform float uBeatN; uniform float uKund;
  ${CHROME_ENV}
  float oh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float ohf(float x){ return fract(sin(x * 91.345) * 47453.5453); }
  // figura: (luminância, alfa); ocupa 0.82 da altura
  vec2 figAt(vec2 p){
    if (uHasFig < 0.5) return vec2(0.0);
    float hgt = figH();
    vec2 t = p / vec2(hgt * uFigAspect, hgt) + 0.5;
    if (t.x < 0.0 || t.x > 1.0 || t.y < 0.0 || t.y > 1.0) return vec2(0.0);
    vec4 tq = texture2D(uFig, t);
    vec3 tx = tq.rgb;
    float a = uFigCut > 0.5 ? tq.a : smoothstep(uFigTol, uFigTol + 0.1, distance(tx, uFigBg));
    vec2 m = abs(t - 0.5);
    a *= smoothstep(0.5, 0.46, m.x) * smoothstep(0.5, 0.46, m.y);
    // contraste normalizado pela faixa de luz da própria figura (bronze escuro aparece)
    float l = (dot(tx, vec3(0.299, 0.587, 0.114)) - uFigLo) / max(0.05, uFigHi - uFigLo);
    return vec2(clamp(l, 0.0, 1.0), a);
  }
  // retícula de impressão: o ponto cresce com a luz
  float tone(vec2 p, float l){
    // luz estoura em branco chapado, meio-tom vira ponto, sombra fica preta
    vec2 g = rot(0.5) * p * 230.0;
    float dots = step(length(fract(g) - 0.5), sqrt(clamp(l, 0.0, 1.0)) * 0.6);
    return max(dots * step(0.16, l), step(0.6, l));
  }
  float seg(vec2 p, vec2 a, vec2 b){
    vec2 pa = p - a, ba = b - a;
    return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0));
  }
  void main(){
    vec2 uv = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    vec2 p = uv / (1.0 + uBass * 0.03);
    if (uFlip > 0.5) p.y = -p.y;
    float hg = figH();
    // ápice acima da coroa, ponto de terra abaixo da base, largura do corpo
    vec2 A = toScr(uTopP) + vec2(0.0, 0.07);
    vec2 B = toScr(uBaseP) - vec2(0.0, 0.05);
    float bxL = toScr(vec2(uBoxX.x, 0.5)).x - 0.03;
    float bxR = toScr(vec2(uBoxX.y, 0.5)).x + 0.03;
    // fundo: seda líquida escura e furta-cor. Sem formas geométricas: só um fluido
    // lento com filamentos de brilho, que se move com o grave.
    vec2 lw = uv * 1.5;
    for (int i = 0; i < 4; i++) {
      float fi = float(i);
      lw += 0.45 * vec2(sin(lw.y * 1.7 + uTime * 0.15 + fi * 1.3), cos(lw.x * 1.5 - uTime * 0.12 + fi * 2.1)) * (1.0 + uBass * 0.25);
    }
    float lf = sin(lw.x * 2.0) + sin(lw.y * 2.0);
    float ridge = pow(1.0 - abs(sin(lf * 1.5)), 7.0);
    vec3 col = uv3(lf * 0.07 + uTime * 0.008) * (0.05 + ridge * 0.34 * (0.6 + uBass * 0.8));
    col += vec3(1.0) * pow(ridge, 5.0) * 0.1;
    // abre espaço escuro atrás da figura, pra ela continuar sendo o foco
    col *= smoothstep(0.15, 0.8, length((uv - vec2(0.0, 0.02)) * vec2(1.15, 0.75)));
    // onde o scanner acabou de passar, a imagem escorre
    vec2 fp = p;
    float cx = floor(p.x * 170.0);
    float len = ohf(cx * 1.7);
    len = len * len * 0.07 * step(0.6, ohf(cx * 3.1)) * (0.6 + uBass);
    float below = uScanY - p.y;
    float drip = step(0.0, below) * step(below, len) * step(bxL, p.x) * step(p.x, bxR);
    if (drip > 0.5) fp.y = uScanY + 0.003;
    // auréola: disco de luz atrás da cabeça, com anel de pétalas e raios, pulsando no grave
    vec2 hc = p - toScr(uChak[5]);
    float hl = length(hc), ha = atan(hc.y, hc.x);
    float R = hg * 0.36 * (1.0 + uBass * 0.08);
    float pa = abs(fract(ha * 12.0 / (2.0 * PI) + uSpin * 0.04) - 0.5) * 2.0;
    float pr = R * (0.8 + 0.2 * (1.0 - pa * pa));
    col += uv3(0.08 + hl * 1.2) * (smoothstep(0.004, 0.0, abs(hl - pr)) + smoothstep(0.003, 0.0, abs(hl - R * 0.8)) * 0.7 + smoothstep(0.003, 0.0, abs(hl - R * 1.08)) * 0.5);
    col += uv3(0.3) * pow(max(0.0, sin(ha * 20.0 - uSpin * 0.6)), 12.0) * smoothstep(R * 1.9, R * 1.1, hl) * step(R * 1.1, hl) * (0.25 + uBeat * 0.35);
    col += uv3(0.15) * exp(-hl / R * 2.2) * (0.1 + uBass * 0.14);
    // braços em eco: metade de fora de cópias giradas em volta dos ombros
    vec2 piv = toScr(uChak[4]);
    for (int k = 3; k >= 1; k--) {
      float fk = float(k);
      for (int s = 0; s < 2; s++) {
        float sg = s == 0 ? 1.0 : -1.0;
        vec2 q = rot(sg * fk * (0.06 + uArm * 0.24)) * (fp - piv) + piv;
        vec2 f = figAt(q);
        float mask = f.y * smoothstep(0.02, 0.08, sg * (q.x - piv.x)) * smoothstep(-0.3 * hg, -0.1 * hg, q.y - piv.y);
        col = mix(col, uv3(0.1 + fk * 0.12) * (tone(fp, f.x * 0.9) * 0.8 + f.x * 0.25) * (0.95 - fk * 0.15), mask);
      }
    }
    // figura principal em P&B
    vec2 f = figAt(fp);
    // estátua de cromo: o relevo da própria foto vira a superfície do metal, que
    // espelha o estúdio (o reflexo corre com a música)
    float ce = 0.0045;
    float lx = figAt(fp + vec2(ce, 0.0)).x - figAt(fp - vec2(ce, 0.0)).x;
    float ly = figAt(fp + vec2(0.0, ce)).x - figAt(fp - vec2(0.0, ce)).x;
    vec3 cn = normalize(vec3(-lx * 16.0 + fp.x * 0.8, -ly * 16.0 + (fp.y - 0.05) * 0.6, -1.0));
    vec3 cr = reflect(vec3(0.0, 0.0, 1.0), cn);
    vec3 figc = env(cr) * (0.45 + 0.7 * f.x) + uv3(0.2) * pow(1.0 - abs(cn.z), 2.0) * 0.6;
    figc = figc / (1.0 + max(max(figc.r, figc.g), figc.b) * 0.3);
    if (uFigPaint > 0.5) {
      // pintura: cores originais
      float hgp = figH();
      figc = texture2D(uFig, fp / vec2(hgp * uFigAspect, hgp) + 0.5).rgb * (0.95 + uBeat * 0.15);
    }
    col = mix(col, figc, f.y);
    col += vec3(0.3, 0.9, 1.0) * drip * f.y * 0.3;
    // canal central: liga os 7 chakras da raiz à coroa e sobe até o ápice
    float sp = step(seg(p, toScr(uChak[6]), A), 0.0011);
    for (int i = 0; i < 6; i++) sp = max(sp, step(seg(p, toScr(uChak[i]), toScr(uChak[i + 1])), 0.0014));
    col += vec3(0.3, 0.6, 1.0) * sp * 0.7;
    // 7 chakras no eixo real do corpo; cada um responde a uma faixa do som
    // (grave na raiz, agudo na coroa) e acende quando o scanner passa por ele
    for (int i = 0; i < 7; i++) {
      float fi = float(i);
      vec2 c = toScr(uChak[i]);
      vec2 q = (p - c) / (0.045 * hg);
      q = (floor(q * 7.0) + 0.5) / 7.0;
      float m = abs(q.x) * 0.6 + abs(q.y);
      float d = max(abs(q.x), abs(q.y));
      float g = step(m, 0.5) * clamp(step(0.38, m) + step(d, 0.14) + step(0.2, m) * step(m, 0.28), 0.0, 1.0);
      float amp = fft(0.02 + fi * 0.07);
      float read = exp(-abs(uScanY - c.y) * 25.0);
      col = mix(col, vec3(0.0), step(m, 0.5));
      float kund = exp(-pow(fi - uKund * 7.5, 2.0) * 1.3);
      col = mix(col, chakCol(i) * (0.4 + amp * 2.0 + read * 1.5 + kund * 2.2), g);
      col += chakCol(i) * exp(-length(p - c) / (0.05 * hg)) * kund * 0.5;
    }
    float burst = smoothstep(0.8, 1.0, uKund) * (1.0 - smoothstep(1.0, 1.35, uKund));
    vec2 ab = p - A;
    col += vec3(1.0, 0.92, 1.0) * burst * (exp(-length(ab) * 26.0) * 1.5 + pow(max(0.0, sin(atan(ab.y, ab.x) * 14.0)), 16.0) * exp(-length(ab) * 9.0) * 0.6);
    // pontos rastreados: cabeça e extremidades da figura
    for (int k = 0; k < 5; k++) {
      float fk = float(k);
      if (fk < uNPts) {
        vec2 c = toScr(uPts[k]);
        float hs = hg * (k == 0 ? 0.075 : 0.055);
        vec2 dq = abs(p - c);
        float outside = step(hs, max(dq.x, dq.y));
        // um ponto ativo por batida, em sequência
        float act = step(abs(mod(uBeatN, uNPts) - fk), 0.5);
        float read = exp(-abs(uScanY - c.y) * 25.0);
        int li = int(uLink[k]);
        vec3 bc = k == 0 ? vec3(1.0) : chakCol(li);
        // moldura: só os cantos; inteira + mira quando ativo
        float edge = step(abs(max(dq.x, dq.y) - hs), 0.0013);
        float corner = step(hs * 0.55, min(dq.x, dq.y));
        col += bc * edge * mix(corner, 1.0, act) * (0.6 + act * 0.6 + read);
        col += bc * act * step(min(dq.x, dq.y), 0.0011) * step(max(dq.x, dq.y), hs * 0.35) * 0.8;
        // medidor embaixo: nível da faixa de som daquele ponto
        float amp = fft(0.03 + fk * 0.09);
        vec2 mq = p - vec2(c.x - hs, c.y - hs - 0.012);
        col += bc * step(0.0, mq.x) * step(mq.x, 2.0 * hs * clamp(amp * 1.3, 0.05, 1.0)) * step(abs(mq.y), 0.003);
        // ligações: ápice → ponto → terra
        float ln = step(seg(p, A, c + vec2(0.0, hs)), 0.001);
        if (k > 0) {
          ln += step(seg(p, c - vec2(0.0, hs), B), 0.001);
          // e do chakra da mesma altura até o ponto, com a energia correndo pra fora
          vec2 ck = toScr(uChak[li]);
          float dash = step(0.5, fract(length(p - ck) * 60.0 - uTime * 2.0));
          col += bc * step(seg(p, c, ck), 0.0013) * dash * outside * 0.8;
        }
        col += mix(vec3(0.6, 0.8, 1.0), bc, 0.5) * ln * outside * (0.25 + act * 0.35) * (1.0 - 0.75 * f.y);
      }
    }
    // scanner: barra da largura do corpo + cone de laser saindo do ápice
    float bar = step(abs(p.y - uScanY), 0.0022) * step(bxL, p.x) * step(p.x, bxR);
    col = mix(col, vec3(0.45, 1.0, 1.0), bar * 0.9);
    col += vec3(0.2, 0.9, 1.0) * exp(-abs(p.y - uScanY) * 110.0) * step(bxL - 0.02, p.x) * step(p.x, bxR + 0.02) * 0.12;
    float tt = clamp((A.y - p.y) / max(0.02, A.y - uScanY), 0.0, 1.0);
    float xl = mix(A.x, bxL, tt), xr = mix(A.x, bxR, tt);
    float within = step(p.y, A.y) * step(uScanY, p.y) * step(xl, p.x) * step(p.x, xr);
    float ray = pow(max(0.0, sin((p.x - xl) / max(0.001, xr - xl) * 110.0 + uTime)), 24.0);
    // o cone só aparece fora da figura, e bem leve
    col += vec3(0.2, 0.9, 1.0) * ray * within * 0.1 * (1.0 - f.y);
    col = col / (1.0 + max(max(col.r, col.g), col.b) * 0.4);
    gl_FragColor = vec4(col, 1.0);
  }
`);
Object.assign(oraMode.u, {
  uFig: { value: null },
  uFigBg: { value: new THREE.Color() },
  uFigTol: { value: 0.2 },
  uFigAspect: { value: 0.7 },
  uHasFig: { value: 0 },
  uFigCut: { value: 0 },
  uFigLo: { value: 0 },
  uFigHi: { value: 1 },
  uFigPaint: { value: 0 },
  uChak: { value: Array.from({ length: 7 }, () => new THREE.Vector2(0.5, 0.5)) },
  uPts: { value: Array.from({ length: 5 }, () => new THREE.Vector2(0.5, 0.5)) },
  uLink: { value: [6, 3, 3, 3, 3] },
  uNPts: { value: 1 },
  uTopP: { value: new THREE.Vector2(0.5, 0.97) },
  uBaseP: { value: new THREE.Vector2(0.5, 0.03) },
  uBoxX: { value: new THREE.Vector2(0.2, 0.8) },
  uScanY: { value: 0.4 },
  uFlip: { value: 0 },
  uArm: { value: 0 },
  uBeatN: { value: 0 },
  uKund: { value: 2 },
});
const ORA_FIGS = "buddha-seated buddha shiva vishnu tara devi parvati durga kali hanuman surya ganesha krishna yakshi ganga".split(" ");
// devi: colagem cyber-devocional. Uma divindade pintada no centro, com contorno neon;
// a anterior fica menor e espelhada dos lados; atrás, placa de circuito viva, chuva de
// 0 e 1 e arcos de cor saindo da auréola; em cima, o Om de ouro; nas bordas, tribais.
const devMode = makePsy(`
  uniform sampler2D uF; uniform float uFAsp; uniform sampler2D uFn; uniform float uFnAsp; uniform float uMix;
  uniform sampler2D uG; uniform float uGAsp; uniform float uHas; uniform sampler2D uOm; uniform float uEn;
  float dh(float x){ return fract(sin(x * 127.1) * 43758.5453); }
  float dh2(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float dn(vec2 p){
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(dh2(i), dh2(i + vec2(1, 0)), f.x), mix(dh2(i + vec2(0, 1)), dh2(i + vec2(1, 1)), f.x), f.y);
  }
  // figura recortada: cor original bem viva + alfa
  vec4 fig(sampler2D tex, float asp, vec2 p, vec2 c, float h, float flip){
    vec2 t = (p - c) / vec2(h * asp * flip, h) + 0.5;
    if (t.x < 0.0 || t.x > 1.0 || t.y < 0.0 || t.y > 1.0) return vec4(0.0);
    vec4 x = texture2D(tex, t);
    vec3 col = clamp((x.rgb - 0.1) / 0.8, 0.0, 1.0);
    col = col * col * (3.0 - 2.0 * col);
    float l = dot(col, vec3(0.299, 0.587, 0.114));
    return vec4(clamp(mix(vec3(l), col, 1.9), 0.0, 1.15), x.a);
  }
  // alfa borrado: de onde sai o contorno neon em volta do recorte
  float halo(sampler2D tex, float asp, vec2 p, vec2 c, float h, float flip, float rad){
    float a = 0.0;
    for (int i = 0; i < 8; i++) {
      float an = float(i) * PI / 4.0;
      vec2 t = (p + vec2(cos(an), sin(an)) * rad - c) / vec2(h * asp * flip, h) + 0.5;
      if (t.x > 0.0 && t.x < 1.0 && t.y > 0.0 && t.y < 1.0) a += texture2D(tex, t).a;
    }
    return a / 8.0;
  }
  // placa de circuito: trilhas em faixas, com terminais redondos e pulsos correndo
  vec3 pcb(vec2 p){
    vec3 c = vec3(0.0);
    for (int ax = 0; ax < 2; ax++) {
      vec2 q = ax == 0 ? p : p.yx;
      float lanes = ax == 0 ? 34.0 : 13.0;
      float L = floor(q.x * lanes);
      float lf = fract(q.x * lanes) - 0.5;
      float hl = dh(L + float(ax) * 71.0);
      float along = q.y * (2.0 + hl * 3.0) + hl * 9.0 + uTravel * 0.02 * (hl > 0.5 ? 1.0 : -1.0);
      float S = floor(along), sf = fract(along);
      float on = step(0.5, dh2(vec2(L, S) + float(ax) * 13.0));
      float line = smoothstep(0.2, 0.08, abs(lf)) * on;
      float pad = smoothstep(0.42, 0.3, length(vec2(lf, (min(sf, 1.0 - sf)) * lanes / (2.0 + hl * 3.0)))) * on;
      float pulse = pow(max(0.0, sin(q.y * 7.0 - uTravel * 0.35 * (0.5 + hl) + hl * 20.0)), 10.0);
      vec3 tc = uv3(0.5 + hl * 0.25);
      c += tc * (line * 0.16 + pad * 0.3) + mix(tc, vec3(1.0), 0.5) * line * pulse * (0.25 + 1.6 * fft(hl * 0.6 + 0.02));
    }
    return c;
  }
  // chuva de 0 e 1 em colunas
  float rain(vec2 p){
    vec2 g = vec2(p.x * 30.0, p.y * 17.0);
    float cx = floor(g.x);
    float hc = dh(cx + 3.0);
    g.y += uTime * (1.5 + hc * 4.0);
    vec2 id = vec2(cx, floor(g.y));
    vec2 f = fract(g) - 0.5;
    float bit = step(0.5, dh2(id));
    float zr = length(f / vec2(0.2, 0.31));
    float zero = smoothstep(0.62, 0.72, zr) * smoothstep(1.05, 0.95, zr);
    float one = step(abs(f.x - 0.02), 0.055) * step(abs(f.y), 0.31);
    float fade = fract(g.y * 0.07 + hc);
    return mix(zero, one, bit) * step(0.55, hc) * fade * fade;
  }
  // tribal: tinta preta simétrica, como mancha dobrada no meio
  float tribal(vec2 q){
    q.x = abs(q.x);
    float n = sin(q.x * 9.0 + sin(q.y * 7.0) * 1.6) * cos(q.y * 13.0 + sin(q.x * 11.0) * 1.2) + 0.5 * sin(q.x * 23.0 - q.y * 17.0);
    return n - 0.25 - q.x * 1.5;
  }
  void main(){
    vec2 uv = (vUv - 0.5) * vec2(uRes.x / uRes.y, 1.0);
    float asp = uRes.x / uRes.y;
    // fundo: circuito na cor da paleta, com a chuva de bits por cima
    vec3 col = uv3(0.6) * 0.05 + pcb(uv + vec2(0.0, uTime * 0.01));
    col += mix(uv3(0.3), vec3(0.6, 1.0, 0.6), 0.5) * rain(uv) * (0.25 + uEn * 0.5);
    // arcos de cor saindo de trás da cabeça, abrindo devagar
    vec2 hc = uv - vec2(0.0, 0.12);
    float hr = length(hc);
    float arcs = smoothstep(0.0, 0.25, hc.y + 0.35) * smoothstep(1.3, 0.3, hr);
    col = mix(col, uv3(hr * 1.8 - uTravel * 0.012) * (0.55 + uEn * 0.5), arcs * 0.55 * (0.6 + 0.4 * sin(hr * 40.0 - uTravel * 0.2)));
    // kick: só a auréola atrás da cabeça dá um sopro
    col += uv3(0.1) * exp(-hr * (3.2 - uBeat * 0.7)) * (0.35 + uEn * 0.5 + uBeat * 0.25);
    if (uHas > 0.5) {
      // as duas figuras dos lados, espelhadas uma da outra
      for (int sd = 0; sd < 2; sd++) {
        float sg = sd == 0 ? -1.0 : 1.0;
        vec2 c = vec2(sg * 0.33 * asp, 0.1);
        float hl = halo(uG, uGAsp, uv, c, 0.5, -sg, 0.014);
        vec4 g = fig(uG, uGAsp, uv, c, 0.5, -sg);
        col += uv3(0.35) * hl * (1.0 - g.a) * (0.9 + uBeat * 0.6);
        col = mix(col, g.rgb, g.a);
      }
      // a divindade no centro, com contorno neon grosso
      vec2 c0 = vec2(0.0, -0.06);
      float h1 = halo(uF, uFAsp, uv, c0, 0.86, 1.0, 0.02);
      float h2 = halo(uF, uFAsp, uv, c0, 0.86, 1.0, 0.008);
      vec4 a = fig(uF, uFAsp, uv, c0, 0.86, 1.0);
      if (uMix < 0.999) {
        // a próxima toma o lugar em manchas, sem corte
        vec4 b = fig(uFn, uFnAsp, uv, c0, 0.86, 1.0);
        float m = smoothstep(-0.1, 0.1, uMix * 1.3 - 0.15 - (dn(uv * 3.0) * 0.6 + dn(uv * 9.0) * 0.4));
        float hb = halo(uFn, uFnAsp, uv, c0, 0.86, 1.0, 0.02);
        a = mix(a, b, m); h1 = mix(h1, hb, m); h2 = mix(h2, hb, m);
      }
      vec3 neon = mix(uv3(0.1), vec3(0.4, 1.0, 0.4), 0.35);
      // o contorno largo segue o corpo da música; o fio branco fino acende com os agudos
      col += neon * h1 * (1.0 - a.a) * (0.75 + uEn * 0.5) + vec3(1.0) * h2 * (1.0 - a.a) * (0.2 + uHigh * 1.5);
      col = mix(col, a.rgb, a.a);
    }
    // o Om de ouro lá em cima
    vec2 op = (uv - vec2(0.0, 0.4)) / 0.2 + 0.5;
    if (op.x > 0.0 && op.x < 1.0 && op.y > 0.0 && op.y < 1.0) {
      float v = texture2D(uOm, op).r;
      float fill = smoothstep(0.42, 0.56, v);
      vec3 gold = vec3(1.0, 0.72, 0.22) * (0.65 + 0.45 * sin(op.y * 14.0 - op.x * 6.0 + uTime * 1.3));
      col = mix(col, vec3(0.0), smoothstep(0.15, 0.42, v) * 0.8);
      col = mix(col, gold, fill);
      col += vec3(1.0, 0.9, 0.6) * smoothstep(0.07, 0.0, abs(v - 0.5)) * (0.3 + uHigh * 1.2);
    }
    // tribais pretos nas laterais, com o neon contornando
    for (int sd = 0; sd < 2; sd++) {
      float sg = sd == 0 ? -1.0 : 1.0;
      vec2 q = vec2((uv.x - sg * (0.5 * asp - 0.07)) * 5.5, uv.y * 1.6);
      if (abs(q.x) < 0.5) {
        float d = tribal(q);
        col = mix(col, vec3(0.0), smoothstep(-0.05, 0.05, d));
        col += mix(uv3(0.3), vec3(0.4, 1.0, 0.4), 0.4) * smoothstep(0.12, 0.0, abs(d)) * (0.35 + uBeat * 0.4);
      }
    }
    col *= 1.0 - 0.25 * dot(uv, uv);
    col = col / (1.0 + max(max(col.r, col.g), col.b) * 0.25);
    gl_FragColor = vec4(col, 1.0);
  }
`);
Object.assign(devMode.u, { uF: { value: null }, uFAsp: { value: 0.7 }, uFn: { value: null }, uFnAsp: { value: 0.7 }, uMix: { value: 1 }, uG: { value: null }, uGAsp: { value: 0.7 }, uHas: { value: 0 }, uOm: { value: omTex }, uEn: { value: 0 } });
const devSt = { picked: -99, last: null };
function devPick() {
  // só figura recortada de verdade; pintura colorida tem preferência
  const all = ORA_FIGS.flatMap((k) => tarotPools[k] || []).filter((tx) => tx.userData.cut && (!tx.userData.paint || tx.userData.frac < 0.75));
  if (!all.length) return;
  const u = devMode.u;
  let tx;
  do tx = preferPaint(all);
  while (tx === devSt.last && all.length > 1);
  // a que estava no centro vai pros lados; a nova toma o centro em manchas
  if (u.uF.value) {
    u.uG.value = u.uF.value;
    u.uGAsp.value = u.uFAsp.value;
    u.uFn.value = tx;
    u.uFnAsp.value = tx.userData.aspect;
    u.uMix.value = 0;
  } else {
    u.uF.value = u.uFn.value = tx;
    u.uFAsp.value = u.uFnAsp.value = tx.userData.aspect;
    const other = preferPaint(all);
    u.uG.value = other;
    u.uGAsp.value = other.userData.aspect;
    u.uMix.value = 1;
  }
  u.uHas.value = 1;
  devSt.last = tx;
  devSt.picked = mus.beats;
}

const oraSt = { scan: 0, armT: 0.3, flipUntil: -1, picked: -99, last: null };
function oraPick() {
  // só figuras com recorte limpo (senão aparece o retângulo da foto)
  let all = ORA_FIGS.flatMap((k) => tarotPools[k] || []).filter((tx) => tx.userData.cut && !tx.userData.paint);
  if (!all.length) all = ORA_FIGS.flatMap((k) => tarotPools[k] || []).filter((tx) => !tx.userData.paint);
  if (!all.length) return false;
  let tx;
  do tx = all[(Math.random() * all.length) | 0];
  while (tx === oraSt.last && all.length > 1);
  oraSt.last = tx;
  const u = oraMode.u;
  u.uFig.value = tx;
  u.uFigBg.value.copy(tx.userData.bg);
  u.uFigTol.value = Math.min(tx.userData.tol, 0.32);
  u.uFigAspect.value = tx.userData.aspect;
  u.uFigCut.value = tx.userData.cut;
  u.uFigLo.value = tx.userData.lo;
  u.uFigHi.value = tx.userData.hi;
  u.uFigPaint.value = tx.userData.paint;
  // marcos da figura: chakras, pontos rastreados, topo, base, largura
  const lm = tx.userData.lm || LM_DEFAULT;
  lm.chak.forEach((c, i) => u.uChak.value[i].set(c[0], c[1]));
  lm.pts.slice(0, 5).forEach((c, i) => {
    u.uPts.value[i].set(c[0], c[1]);
    u.uLink.value[i] = lm.link[i];
  });
  u.uNPts.value = Math.min(5, lm.pts.length);
  u.uTopP.value.set(lm.top[0], lm.top[1]);
  u.uBaseP.value.set(lm.base[0], lm.base[1]);
  u.uBoxX.value.set(lm.bx[0], lm.bx[1]);
  oraSt.lm = lm;
  u.uHasFig.value = 1;
  oraSt.picked = mus.beats;
  return true;
}

// ---------- modos ----------
const MODES = [
  { name: "nebulosa", group: nebGroup, after: false, bloomStrength: 0.7, sym: true, calm: true },
  { name: "portal", group: portalGroup, after: false, bloomStrength: 0.4, sym: true, calm: false },
  { name: "goa", group: goaMode.group, after: false, bloomStrength: 0.4, sym: true, calm: false },
  { name: "yantra", group: yantraMode.group, after: false, bloomStrength: 0.5, sym: false, calm: true },
  { name: "kolam", group: kolamMode.group, after: false, bloomStrength: 0.5, sym: false, calm: false },
  { name: "tarô", group: tarotGroup, after: false, bloomStrength: 0.3, sym: false, calm: true },
  { name: "tecido", group: tecMode.group, after: false, bloomStrength: 0.45, sym: true, calm: false },
  { name: "lótus", group: lotMode.group, after: false, bloomStrength: 0.45, sym: false, calm: true },
  { name: "hórus", group: horMode.group, after: false, bloomStrength: 0.2, sym: false, calm: false },
  { name: "cosmos", group: cosMode.group, after: false, bloomStrength: 0.35, sym: true, calm: true },
  { name: "cromo", group: croMode.group, after: false, bloomStrength: 0.15, sym: false, calm: false },
  { name: "sigilo", group: sigMode.group, after: false, bloomStrength: 0.14, sym: false, calm: false },
  { name: "mahal", group: mahMode.group, after: false, bloomStrength: 0.22, sym: false, calm: true },
  { name: "kali", group: kalMode.group, after: false, bloomStrength: 0.12, sym: false, calm: false },
  { name: "om", group: omMode.group, after: false, bloomStrength: 0.35, sym: false, calm: true },
  { name: "mata", group: mtaMode.group, after: false, bloomStrength: 0.12, sym: false, calm: true },
  { name: "buda", group: budMode.group, after: false, bloomStrength: 0.3, sym: false, calm: true },
  { name: "catedral", group: gotMode.group, after: false, bloomStrength: 0.35, sym: false, calm: true },
  { name: "devi", group: devMode.group, after: false, bloomStrength: 0.25, sym: false, calm: false },
  { name: "tribal", group: triMode.group, after: false, bloomStrength: 0.12, sym: false, calm: false },
  { name: "fera", group: ferMode.group, after: false, bloomStrength: 0.14, sym: false, calm: true },
  { name: "relevo", group: relMode.group, after: false, bloomStrength: 0.22, sym: false, calm: false, needs: "relevo" },
  { name: "fractal", group: floMode.group, after: false, bloomStrength: 0.12, sym: false, calm: false },
  { name: "pena", group: penMode.group, after: false, bloomStrength: 0.07, sym: false, calm: false },
];
// fora da lista: hiperbólico, espiral, lissajous, líquido, ankh, teia, mata (a pedido); orb, ferrofluido, ambience (refino)
for (const g of [hypMode.group, spiMode.group, lisGroup, liquidGroup, orbGroup, ferroGroup, ambGroup, geoMode.group, ankMode.group, teiMode.group, micMode.group, oraMode.group, totMode.group, catMode.group, ireMode.group]) {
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
window.cycleMode = () => {
  let k = mode;
  for (let n = 0; n < MODES.length; n++) {
    k = (k + 1) % MODES.length;
    if (!(MODES[k].needs && !(tarotPools[MODES[k].needs] || []).length)) break;
  }
  setMode(k);
};
window.toggleGlitch = () => {
  glitchWanted = !glitchWanted;
};
let glitchWanted = false;

const onboard = document.getElementById("onboard");
let onboarded = false;
try {
  onboarded = localStorage.getItem("visia-onboarded") === "1";
} catch {}
if (CAN_SHARE && onboard.firstElementChild) {
  const tip = document.createElement("div");
  tip.style.cssText = "margin-top: 10px; opacity: 0.6;";
  tip.innerHTML = '<b style="color:#57ff3d">D</b> &nbsp;usa o som do computador em vez do microfone: escolha a aba da música e marque o áudio';
  onboard.firstElementChild.appendChild(tip);
}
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
if (IS_TOUCH) {
  document.body.classList.add("nohud");
  const bar = document.createElement("div");
  bar.id = "touchbar";
  const btn = (label, fn, id) => {
    const b = document.createElement("button");
    b.textContent = label;
    if (id) b.id = id;
    b.addEventListener("click", (e) => {
      e.stopPropagation();
      fn();
      paintBar();
    });
    bar.appendChild(b);
    return b;
  };
  // anda pro lado pulando visual que precisa de imagem que a pessoa não tem
  const step = (d) => {
    let k = mode;
    for (let n = 0; n < MODES.length; n++) {
      k = (k + d + MODES.length) % MODES.length;
      if (!(MODES[k].needs && !(tarotPools[MODES[k].needs] || []).length)) break;
    }
    window.setMode(k);
  };
  btn("‹", () => step(-1));
  const nameEl = document.createElement("span");
  nameEl.id = "tbname";
  bar.appendChild(nameEl);
  btn("›", () => step(1));
  btn("cor", () => window.cyclePalette());
  const autoB = btn("auto", () => window.toggleFesta());
  btn("telas", () => setTiles(tileIdx >= 4 ? 0 : tileIdx + 1));
  document.body.appendChild(bar);
  const paintBar = () => {
    nameEl.textContent = MODES[mode].name;
    autoB.classList.toggle("on", festa);
  };
  setInterval(paintBar, 500);
  let barT = 0;
  const showBar = () => {
    document.body.classList.add("bar");
    clearTimeout(barT);
    barT = setTimeout(() => document.body.classList.remove("bar"), 4500);
  };
  // primeiro toque: some a abertura e liga o microfone. Depois: toque mostra a barra,
  // arrastar pro lado troca de visual
  let sx = 0, sy = 0, st = 0;
  addEventListener("pointerdown", (e) => {
    sx = e.clientX; sy = e.clientY; st = performance.now();
    dismissOnboard();
  });
  addEventListener("pointerup", (e) => {
    primeAudio();
    askAudio();
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5 && performance.now() - st < 700) step(dx < 0 ? 1 : -1);
    showBar();
    paintBar();
  });
  // a abertura fala de teclas; no celular vale o toque
  const parts = onboard.firstElementChild ? onboard.firstElementChild.children : [];
  if (parts[1]) parts[1].style.display = "none";
  if (parts[2]) {
    parts[2].style.cssText = "margin-top: 28px; line-height: 1.9; opacity: 0.85;";
    parts[2].innerHTML = "toque para começar<br/>permita o microfone<br/>arraste pro lado pra trocar de visual";
  }
  onboard.style.display = "flex";
}

addEventListener("keydown", (e) => {
  dismissOnboard();
  // 1–9, 0, -, =, ] escolhem o visual; apertar a tecla do tarô de novo vira a carta
  const MODE_KEYS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "0", "[", "]", "z", "x", "v", "b", "n", "y", "u", "i", "l", "j", "o", "r"].slice(0, MODES.length);
  if (e.key === "a" || e.key === "A") window.toggleAutoTiles();
  if (e.key === "t" || e.key === "T") window.cycleTrail();
  if (e.key === "h" || e.key === "H") document.body.classList.toggle("nohud");
  if ((e.key === "d" || e.key === "D") && CAN_SHARE) useComputerSound();
  if (e.key === "s" || e.key === "S") window.toggleCfg();
  if (e.key === "Escape" && document.body.classList.contains("cfg")) window.toggleCfg();
  if (e.key === "w" || e.key === "W") window.cycleWarp();
  if (e.key === "=") setTiles(tileIdx + 1);
  if (e.key === "-") setTiles(tileIdx - 1);
  const ki = MODE_KEYS.indexOf(e.key.toLowerCase());
  if (ki >= 0 && ki < MODES.length) {
    if (ki === mode && MODES[mode].group === tarotGroup) tarotFlip();
    // na kali, a mesma tecla alterna entre a versão original e a de rosto à mostra
    else if (ki === mode && MODES[mode].group === kalMode.group) kalMode.u.uFace.value = 1 - kalMode.u.uFace.value;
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
  if (e.key === "e" || e.key === "E") window.toggleTileMirror();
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
// O que o performance mode faz sozinho. Editável no painel (tecla S), salvo no aparelho.
const AUTO_DEFAULT = { modeEvery: 64, palEvery: 64, trails: true, tiles: false, sym: true, modes: {}, pals: {} };
const autoCfg = structuredClone(AUTO_DEFAULT);
try {
  Object.assign(autoCfg, JSON.parse(localStorage.getItem("visia.auto") || "{}"));
} catch {}
const saveAuto = () => {
  try {
    localStorage.setItem("visia.auto", JSON.stringify(autoCfg));
  } catch {}
};
// desmarcado = fora da rotação (o que não está na lista conta como dentro)
const modeAllowed = (m) => autoCfg.modes[m.name] !== false && !(m.group === mtaMode.group && !(tarotPools.mata || []).length) && !(m.needs && !(tarotPools[m.needs] || []).length);
const palAllowed = (p) => autoCfg.pals[p.name] !== false;
// os últimos visuais mostrados não voltam logo: a sequência não se repete
const recentModes = [];
function pickMode(filter) {
  const ok = (k) => k !== mode && modeAllowed(MODES[k]);
  let pool = MODES.map((m, k) => k).filter((k) => ok(k) && filter(MODES[k]) && !recentModes.includes(k));
  if (!pool.length) pool = MODES.map((m, k) => k).filter((k) => ok(k) && !recentModes.includes(k));
  if (!pool.length) pool = MODES.map((m, k) => k).filter(ok);
  if (!pool.length) return mode;
  const next = pool[(Math.random() * pool.length) | 0];
  recentModes.push(next);
  if (recentModes.length > 5) recentModes.shift();
  return next;
}
function nextPalette() {
  for (let k = 1; k <= PALETTES.length; k++) {
    const i = (palIdx + k) % PALETTES.length;
    if (palAllowed(PALETTES[i])) return setPalette(i);
  }
}
function autoSwitch(filter, force = false) {
  if (!festa || !autoCfg.modeEvery) return;
  // um visual recém-chegado fica pelo menos 16 batidas: nada de troca em cima de troca
  if (!force && mus.beats - lastSwitchBeat < 16) return;
  lastSwitchBeat = mus.beats;
  const next = pickMode(filter);
  if (next !== mode) goMode(next);
}
function onPhrase() {}
function onBreak() {
  // respiro: visual calmo
  autoSwitch((m) => m.calm);
}
function onDrop() {
  // ênfase: flash + visual intenso + paleta nova. No automático o flash é só um sopro de luz
  mus.flash = 0.3;
  if (autoTiles || (festa && autoCfg.tiles)) {
    autoTileStep = 0;
    setTiles(0);
  }
  maestro.uniforms.uFlashCol.value.copy(PAL[(Math.random() * 4) | 0]);
  if (festa && autoCfg.palEvery) nextPalette();
  autoSwitch((m) => !m.calm);
}
function updateMusic(bass, mid, beat, high = 0) {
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
    // automático: troca de visual e de paleta no intervalo configurado
    if (festa && autoCfg.modeEvery && mus.beats - lastSwitchBeat >= autoCfg.modeEvery) {
      autoSwitch((m) => (mus.state === "break" ? m.calm : true));
    }
    if (festa && autoCfg.palEvery && mus.beats % autoCfg.palEvery === 0) nextPalette();
    if ((autoTiles || (festa && autoCfg.tiles)) && mus.beats % 8 === 0) {
      if (mus.state === "break") setTiles(0);
      else setTiles(AUTO_TILES[++autoTileStep % AUTO_TILES.length]);
    }
    if (mus.beats % 32 === 0) {
      trailDir = -trailDir;
      onPhrase();
    }
  }
  // sem batida por muito tempo (ambient): troca devagar mesmo assim
  if (festa && autoCfg.modeEvery && t - lastSwitchT > 75 && trans.phase === "none") {
    lastSwitchT = t;
    autoSwitch(() => true, true);
  }
  mus.pulse *= 0.86;
  mus.flash *= 0.9;

  palStep(festa ? 0.02 : 0.07);
  // transição. Na mão: fade rápido pelo preto. No automático: o visual antigo se
  // desfaz devagar em eco (rastros) enquanto o novo nasce por baixo
  if (trans.phase === "out") {
    trans.k -= festa ? 0.014 : 0.06;
    if (trans.k <= 0) {
      trans.k = 0;
      setMode(trans.next);
      lastSwitchT = t;
      trans.phase = "in";
    }
  } else if (trans.phase === "in") {
    trans.k += festa ? 0.009 : 0.04;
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
  mu.uT.value = t;
  // respiro acompanha os médios; giro de cor oscila devagar e dá a volta inteira depois do drop
  const figMode = MODES[mode].group === tarotGroup || MODES[mode].group === oraMode.group || [mtaMode.group, budMode.group, devMode.group, gotMode.group, triMode.group, ireMode.group, ferMode.group].includes(MODES[mode].group);
  // intensidade da música agora, comparada com a média dela mesma (0 = trecho calmo,
  // 1 = trecho cheio). Sobe e desce devagar, pra tudo que depende dela ser fluido
  const rel = mus.eL > 0.01 ? mus.eS / mus.eL : 1;
  mus.inten = (mus.inten ?? 0.5) + (Math.min(1, Math.max(0, (rel - 0.6) / 0.8)) - (mus.inten ?? 0.5)) * 0.012;
  // no automático a imagem derrete mais quando a música enche, e mais ainda no break
  const autoWarp = festa && !figMode ? mus.inten * 0.8 + (mus.state === "break" ? 0.55 : 0) : 0;
  const warpT = (figMode ? 0.12 : 0.3 + mid * 0.5) + warpBoost * 0.9 + autoWarp;
  mu.uWarp.value += (warpT - mu.uWarp.value) * (festa ? 0.02 : 0.05);
  const sinceDrop = t - mus.dropT;
  mu.uHueRot.value = Math.sin(t * 0.07) * 0.08 + (sinceDrop < 4 ? Math.sin((sinceDrop / 4) * Math.PI) * 0.5 : 0);
  // rastros: zoom com o grave, giro com os médios (inverte a cada frase), cor com os agudos
  const tu = trail.uniforms;
  const noTrail = figMode || MODES[mode].group === totMode.group;
  // rastro no automático: curto no trecho calmo, longo no trecho cheio, sonhador no break
  const autoTrail = festa && autoCfg.trails && !noTrail ? (mus.state === "break" ? 0.92 : 0.4 + mus.inten * 0.6) : 0;
  const melting = festa && trans.phase !== "none";
  const trailT = melting ? 1 : Math.max(TRAIL_LEVELS[trailIdx], autoTrail);
  tu.uAmt.value += (trailT - tu.uAmt.value) * (festa ? 0.025 : 0.08);
  const photoMode = [mtaMode.group, budMode.group, devMode.group, gotMode.group, triMode.group, ireMode.group, ferMode.group].includes(MODES[mode].group);
  // a tela inteira não pulsa mais junto no kick (a pedido): quem pulsa são os objetos
  // de cada visual. Fica só um resto mínimo de zoom
  const soft = 0.12;
  tu.uIn.value = festa ? trans.k * trans.k * (3 - 2 * trans.k) : 1;
  tu.uZoom.value = 1.008 + (bass * 0.03 + mus.pulse * 0.012) * soft;
  tu.uRot.value = trailDir * (0.002 + mid * 0.012);
  tu.uHue.value = 0.012 + high * 0.04;
  const decayT = melting ? 0.972 : TRAIL_LEVELS[trailIdx] >= 1 ? 0.955 : festa && autoTrail > 0 ? 0.9 + mus.inten * 0.058 : 0.92;
  tu.uDecay.value += (decayT - tu.uDecay.value) * 0.05;
  mu.uAngle.value = t * 0.05 + (mus.bpm ? mus.beats * 0.02 : 0);
  mu.uZoom.value = 1 + mus.pulse * 0.022 * soft;
  mu.uChroma.value = (mus.pulse * 0.006 + mus.flash * 0.02) * soft;
  const dyn = mus.eL > 0.01 ? Math.min(1.6, mus.eS / mus.eL) : 1;
  const tExpo = mus.state === "break" ? 0.72 : 0.9 + dyn * 0.12;
  mu.uExpo.value += (tExpo - mu.uExpo.value) * 0.05;
  const tSat = mus.state === "break" ? 0.9 : mus.state === "drop" ? (festa ? 1.15 : 1.25) : 1.1;
  mu.uSat.value += (tSat - mu.uSat.value) * 0.05;
  mu.uFlash.value = mus.flash * 0.35;
  mu.uFade.value = festa ? 1 : trans.k;
}
window.toggleFesta = () => {
  festa = !festa;
  symOn = festa && autoCfg.sym;
  if (!festa && autoCfg.tiles && !autoTiles) setTiles(0);
  document.body.classList.toggle("festa", festa);
  lastSwitchBeat = mus.beats;
  lastSwitchT = t;
};
// painel "programar o automático": clica pra marcar; fecha com S ou Esc
const cfgEl = document.createElement("div");
cfgEl.id = "cfg";
document.body.appendChild(cfgEl);
function renderCfg() {
  const opt = (key, vals, labels) =>
    vals
      .map((v, i) => `<button data-set="${key}" data-val="${v}" class="${autoCfg[key] === v ? "on" : ""}">${labels[i]}</button>`)
      .join("");
  const tog = (key, label) => `<button data-tog="${key}" class="${autoCfg[key] ? "on" : ""}">${label}</button>`;
  const list = (kind, items, allowed) =>
    items.map((it) => `<button data-${kind}="${it.name}" class="${allowed(it) ? "on" : ""}">${it.name}</button>`).join("");
  cfgEl.innerHTML =
    `<div class="box"><h1>programar o automático</h1>` +
    `<p>Vale no performance mode (tecla P). Verde = ligado.</p>` +
    `<h2>trocar de visual a cada</h2><div>${opt("modeEvery", [16, 32, 64, 128, 0], ["16 batidas", "32", "64", "128", "nunca"])}</div>` +
    `<h2>visuais na rotação</h2><div>${list("mode", MODES, modeAllowed)}</div>` +
    `<h2>trocar de cor a cada</h2><div>${opt("palEvery", [32, 64, 128, 0], ["32 batidas", "64", "128", "nunca"])}</div>` +
    `<h2>paletas na rotação</h2><div>${list("pal", PALETTES, palAllowed)}</div>` +
    `<h2>efeitos automáticos</h2><div>${tog("trails", "rastros")}${tog("tiles", "multiplicar telas")}${tog("sym", "simetria")}</div>` +
    `<div class="foot"><button data-reset="1">voltar ao padrão</button><button data-close="1" class="on">pronto</button></div></div>`;
}
cfgEl.addEventListener("click", (e) => {
  const b = e.target.closest("button");
  if (!b) return;
  const d = b.dataset;
  if (d.set) autoCfg[d.set] = Number(d.val);
  if (d.tog) autoCfg[d.tog] = !autoCfg[d.tog];
  if (d.mode) autoCfg.modes[d.mode] = autoCfg.modes[d.mode] === false;
  if (d.pal) autoCfg.pals[d.pal] = autoCfg.pals[d.pal] === false;
  if (d.reset) Object.assign(autoCfg, structuredClone(AUTO_DEFAULT));
  if (d.close) return window.toggleCfg();
  if (festa) symOn = autoCfg.sym;
  saveAuto();
  renderCfg();
});
window.toggleCfg = () => {
  const open = document.body.classList.toggle("cfg");
  if (open) renderCfg();
};
let tileMirror = false;
try {
  tileMirror = localStorage.getItem("visia.tileMirror") === "1";
} catch {}
maestro.uniforms.uTileMirror.value = tileMirror ? 1 : 0;
window.toggleTileMirror = () => {
  tileMirror = !tileMirror;
  maestro.uniforms.uTileMirror.value = tileMirror ? 1 : 0;
  try {
    localStorage.setItem("visia.tileMirror", tileMirror ? "1" : "0");
  } catch {}
};
window.toggleSym = () => {
  symOn = !symOn;
};
// debug/teste: dispara eventos musicais na mão (console)
window.visiaDebug = { kalSt, kalMode, kalPick, mahSt, mahMode, mahPick, totSt, tarotPools, oraMode, oraSt, oraPick, totMode, goaSt, goaMode, tecMode, TU, tarotDeal, mus, onDrop, onBreak, onPhrase, goMode, state: () => ({ mode: MODES[mode].name, pal: PALETTES[palIdx].name, festa, symOn, trans: trans.phase }) };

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
    rawLevel = level / agcGain;
    if (agcNode) {
      // segue o pico recente e mira um nível confortável; sobe devagar, desce rápido
      agcPeak = Math.max(level, agcPeak * 0.997);
      const want = Math.min(40, Math.max(1, agcGain * (0.16 / Math.max(agcPeak, 0.0005))));
      agcGain += (want - agcGain) * (want < agcGain ? 0.08 : 0.012);
      agcNode.gain.value = agcGain;
    }
  }

  // ---------- batida ----------
  // Só a faixa do kick (43–150 Hz). O que conta é a SUBIDA de energia entre dois
  // quadros (fluxo), não o nível: o baixo rolando do psy enche o grave o tempo todo.
  const ksrc = analyser ? kfreq : freq;
  if (analyser) analyserKick.getByteFrequencyData(kfreq);
  let flux = 0;
  let kb = 0;
  for (let i = 2; i <= 7; i++) {
    const d = ksrc[i] - kprev[i];
    if (d > 0) flux += d;
    kb += ksrc[i];
    kprev[i] = ksrc[i];
  }
  flux /= 6 * 255;
  kb /= 6 * 255;
  // grave normalizado entre o piso e o pico recentes: pulsa igual com som baixo ou alto
  const B = beatSt;
  B.lo += (kb - B.lo) * (kb < B.lo ? 0.2 : 0.003);
  B.hi += (kb - B.hi) * (kb > B.hi ? 0.5 : 0.003);
  const kickDyn = Math.min(1, Math.max(0, (kb - B.lo) / Math.max(0.08, B.hi - B.lo)));
  B.pb = Math.max(B.pb * 0.9995, bass, 0.15);
  B.pm = Math.max(B.pm * 0.9995, mid, 0.12);
  B.ph = Math.max(B.ph * 0.9995, high, 0.1);
  if (level > 0.002 || !analyser) {
    bass = Math.min(1, kickDyn * 0.7 + (bass / B.pb) * 0.3);
    mid = Math.min(1, (mid / B.pm) * 0.9);
    high = Math.min(1, (high / B.ph) * 0.9);
  }
  B.fAvg += (flux - B.fAvg) * 0.05;
  B.fDev += (Math.abs(flux - B.fAvg) - B.fDev) * 0.05;
  const now = performance.now() / 1000;
  B.dt += (Math.min(0.05, Math.max(0.005, now - B.prevNow)) - B.dt) * 0.05;
  B.prevNow = now;
  // histórico do fluxo (~6 s) pra achar o pulso
  B.buf[B.n % FLUX_N] = flux;
  B.n++;
  if (B.n % 20 === 0 && B.n >= FLUX_N) beatLock();
  beat = false;
  if (B.locked) {
    // travado: a batida sai no pulso medido, firme mesmo se um kick vier fraco
    if (B.n >= B.next) {
      beat = true;
      B.lastFire = B.n;
      B.next += B.lag;
    }
  } else if (now - B.last > 0.23 && kb > 0.1 && flux > B.fAvg + B.fDev * 1.6 + 0.012) {
    // sem pulso claro (break, ambient, ritmo quebrado): cada ataque forte no grave vale
    beat = true;
    B.last = now;
  }
  if (beat) B.detected++;
  framesSinceBeat = beat ? 0 : framesSinceBeat + 1;

  glitch.enabled = glitchWanted && bass > 0.8 && Math.random() < 0.1;
  updateMusic(bass, mid, beat, high);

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
      D.tx = D.side * (0.03 + bass * 0.03);
      D.trz = D.side * (0.008 + bass * 0.01);
      D.vy += 0.012 + bass * 0.015;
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
    const cs = (Math.min(1, (innerHeight / innerWidth) * 1.6) * 1.5) * (1 + D.s + tarotPop * tarotPop * 0.012 + TU.uBass.value * 0.02);
    card.scale.set(cs, cs, cs);
    fig.u.uGlow.value = tarotPop;
    const breathe = 1 + Math.sin(t * 1.3) * 0.012 + TU.uBass.value * 0.025 + tarotPop * tarotPop * 0.02;
    fig.mesh.rotation.z = (fig.flip ? Math.PI : 0) - D.rz * 0.8 + Math.sin(t * 1.7) * 0.02 * (0.3 + mid);
    fig.mesh.position.y = -CARD_H * 0.07 + Math.sin(t * 0.9) * 0.03;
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
    // o avanço de todos os visuais segue o grave, mas em rampa curta e pelo tempo real:
    // sem estalo de velocidade e sem engasgo quando um quadro atrasa
    const dtP = Math.min(2.5, Math.max(0.3, (t - (pm.lastT ?? t)) * 60));
    pm.lastT = t;
    pm.vel = (pm.vel ?? 0.03) + (0.02 + bass * 0.09 - (pm.vel ?? 0.03)) * 0.12;
    u.uTravel.value += (pm.own ?? pm.vel * pm.speed) * dtP;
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
    if (pm === oraMode) {
      const O = oraSt;
      if (u.uHasFig.value < 0.5) oraPick();
      if (beat) {
        u.uBeatN.value = mus.beats % 4096;
        O.armT = O.armT > 0.5 ? 0.15 : 0.85 + bass * 0.3;
        // a energia sobe a coluna de 2 em 2 batidas
        if (mus.beats % 2 === 0) u.uKund.value = -0.1;
        if (mus.beats - O.picked >= 32) oraPick();
      }
      if (mus.state === "drop" && t - mus.dropT < 0.02) {
        oraPick();
        O.flipUntil = mus.beats + 16;
      }
      u.uFlip.value = mus.beats < O.flipUntil ? 1 : 0;
      u.uKund.value += 0.016 / ((beatSt.locked ? beatSt.period : 0.47) * 1.5);
      u.uArm.value += (O.armT - u.uArm.value) * 0.1;
      // scanner desce varrendo, mais rápido quando o som pesa
      O.scan = (O.scan + 0.0014 * (0.5 + bass * 1.5 + mid * 0.5)) % 1;
      const lm = O.lm || LM_DEFAULT;
      const hg = Math.min(0.82, (0.8 * (innerWidth / innerHeight)) / u.uFigAspect.value);
      const yTop = (lm.top[1] - 0.5) * hg + 0.03;
      const yBase = (lm.base[1] - 0.5) * hg - 0.01;
      u.uScanY.value = yTop - O.scan * (yTop - yBase);
    }
    if (pm === ankMode) {
      // unidade: no drop e nas últimas 4 batidas de cada 32, a multidão vira um só
      const want = (mus.state === "drop" && t - mus.dropT < 6) || mus.beats % 32 >= 28 ? 1 : 0;
      u.uUnity.value += (want - u.uUnity.value) * (want ? 0.08 : 0.02);
    }
    if (pm === omMode) {
      // a figura de areia muda a cada 8 batidas, deslizando de uma forma pra outra
      if (beat && mus.beats % 8 === 0) {
        omSt.i = (omSt.i + 1 + Math.floor(Math.random() * 3)) % OM_CH.length;
        omSt.target.set(...OM_CH[omSt.i]);
      }
      u.uCh.value.lerp(omSt.target, 0.035);
    }
    if (pm === kalMode) {
      const K = kalSt;
      if (u.uHas.value < 0.5) kalPick();
      // trinca a cada kick; explode no drop; outra imagem a cada 32 batidas (na explosão)

      const drop = mus.state === "drop" && t - mus.dropT < 0.02;
      if (drop || (beat && mus.beats - K.picked >= 32)) {
        K.shatter = 0.45;
        K.swapAt = t + 0.25;
      }
      if (K.swapAt && t >= K.swapAt) {
        K.swapAt = 0;
        kalPick();
      }
      K.shatter *= K.shatter > 0.3 ? 0.965 : 0.9;
      u.uShatter.value = K.shatter;
      // o mergulho anda com a música e inverte no break (o tempo anda pra trás)
      K.dir += ((mus.state === "break" ? -0.6 : 1) - K.dir) * 0.03;
      u.uZoom.value += K.dir * 0.016 * (0.07 + bass * 0.28 + mid * 0.08);
      // leque dos braços: abre com a música, amortecido
      K.fan = (K.fan ?? 0) + (bass * 0.6 + mid * 0.4 - (K.fan ?? 0)) * 0.05;
      u.uFan.value = K.fan;
    }
    if (pm === geoMode) {
      const G = geoSt;
      const change = (beat && mus.beats % 16 === 0) || (mus.state === "drop" && t - mus.dropT < 0.02);
      if (change) {
        G.i = (G.i + 1 + Math.floor(Math.random() * (GEO_SETS.length - 1))) % GEO_SETS.length;
        const [n, ta, tb, m, ra] = GEO_SETS[G.i];
        // braços e pétalas são inteiros: trocam de uma vez; a torção desliza
        u.uN.value = n;
        u.uM.value = m;
        G.tw.set(ta, tb);
        G.rose = ra;
      }
      u.uTw.value.lerp(G.tw, 0.03);
      u.uRoseA.value += (G.rose * (0.6 + mid * 1.2) - u.uRoseA.value) * 0.06;
    }
    if (pm === mahMode) {
      const M = mahSt;
      // as portas correm no passo da música, mais rápido
      // quando a música está intensa, e cada kick dá um empurrão que sobe e desce macio
      M.bpmS = (M.bpmS ?? 120) + ((mus.bpm || 120) - (M.bpmS ?? 120)) * 0.02;
      if (beat) M.push = 1;
      M.push = (M.push ?? 0) * 0.93;
      M.pushS = (M.pushS ?? 0) + (M.push - (M.pushS ?? 0)) * 0.25;
      // perto de uma porta por batida: a 150 bpm passam umas 2,5 por segundo
      const doors = (M.bpmS / 60) * (0.8 + (mus.inten ?? 0.5) * 0.4) * (0.6 + 0.85 * M.pushS);
      pm.own = (doors / 0.13) / 60;
      if (!M.last && !M.next) mahPick();
      if (beat && mus.beats - M.picked >= 32) mahPick();
      if (mus.state === "drop" && t - mus.dropT < 0.02) mahPick();
      // troca com a figura sumindo na luz e voltando outra
      if (M.next) {
        u.uFigIn.value = Math.max(0, u.uFigIn.value - 0.04);
        if (u.uFigIn.value <= 0) {
          const tx = M.next;
          M.last = tx;
          M.next = null;
          u.uFig.value = tx;
          u.uFigAspect.value = tx.userData.aspect;
          u.uFigLo.value = tx.userData.lo;
          u.uFigHi.value = tx.userData.hi;
          u.uFigPaint.value = tx.userData.paint;
          u.uHasFig.value = 1;
        }
      } else {
        u.uFigIn.value = Math.min(1, u.uFigIn.value + 0.03);
      }
    }
    if (pm === relMode) {
      const R = relSt;
      if (u.uHas.value < 0.5) relPick();
      if (u.uMix.value >= 1 && beat && mus.beats - R.picked >= 64) relPick();
      u.uMix.value = Math.min(1, u.uMix.value + 0.004);
      R.en += (bass * 0.6 + mid * 0.4 - R.en) * 0.05;
      // kick: anel novo saindo do centro
      if (beat) { R.k = 0.6 + bass * 0.4; R.ring = 0; }
      R.k *= 0.94;
      R.ring += 0.03;
      R.morph += 0.016 * (0.4 + R.en * 1.2);
      u.uEn.value = R.en;
      u.uKs.value = R.k;
      u.uRing.value = R.ring;
      u.uMorph.value = R.morph;
    }
    if (pm === floMode) {
      const F = floSt;
      F.en += (bass * 0.6 + mid * 0.4 - F.en) * 0.05;
      if (beat) { F.k = 0.6 + bass * 0.4; F.run = 0; F.stepT += 0.45 + bass * 0.5; }
      F.k *= 0.95;
      F.run += 0.035;
      F.morph += 0.016 * (0.5 + F.en * 1.6);
      // a forma segue o som: grave rápido, torção pelos médios/agudos, passo por batida
      F.bs += (bass - F.bs) * 0.2;
      F.tw += (mid * 0.6 + high * 0.8 - F.tw) * 0.1;
      F.step += (F.stepT - F.step) * 0.14;
      u.uBs.value = F.bs;
      u.uTw.value = F.tw;
      u.uStep.value = F.step;
      u.uEn.value = F.en;
      u.uKs.value = F.k;
      u.uRun.value = F.run;
      u.uMorph.value = F.morph;
      for (let i = 0; i < 8; i++) {
        const amp = freq[Math.floor((0.02 + i * 0.07) * freq.length)] / 255;
        u.uL.value[i] += (amp - u.uL.value[i]) * 0.14;
      }
    }
    if (pm === penMode) {
      const F = penSt;
      F.en += (bass * 0.6 + mid * 0.4 - F.en) * 0.05;
      if (beat) { F.k = 0.6 + bass * 0.4; F.run = 0; F.stepT += 0.5 + bass * 0.5; }
      F.k *= 0.95;
      F.run += 0.03;
      F.morph += 0.016 * (0.6 + F.en * 2.2);
      // o corpo segue o som: grave abre as asas, cada batida dá um passo
      F.bs += (bass - F.bs) * 0.2;
      F.step += (F.stepT - F.step) * 0.14;
      u.uEn.value = F.en;
      u.uKs.value = F.k;
      u.uRun.value = F.run;
      u.uMorph.value = F.morph;
      u.uBs.value = F.bs;
      u.uStep.value = F.step;
      for (let i = 0; i < 8; i++) {
        const amp = freq[Math.floor((0.02 + i * 0.07) * freq.length)] / 255;
        u.uL.value[i] += (amp - u.uL.value[i]) * 0.22;
      }
    }
    if (pm === ferMode) {
      if (u.uHas.value < 0.5) ferPick();
      if (u.uMix.value >= 1 && beat && mus.beats - ferSt.picked >= 64) ferPick();
      u.uMix.value = Math.min(1, u.uMix.value + 0.0016);
      u.uEn.value += (bass * 0.6 + mid * 0.4 - u.uEn.value) * 0.03;
    }
    if (pm === ireMode) {
      const koi = tarotPools.koi || [];
      if (u.uHasK.value < 0.5 && koi.length) {
        u.uK0.value = koi[0];
        u.uK0Asp.value = koi[0].userData.aspect;
        u.uK1.value = koi[koi.length > 1 ? 1 : 0];
        u.uK1Asp.value = u.uK1.value.userData.aspect;
        u.uHasK.value = 1;
      }
      if (u.uHas.value < 0.5) figPick(ireMode, ireSt, "irezumi");
      if (u.uMix.value >= 1 && beat && mus.beats - ireSt.picked >= 64) figPick(ireMode, ireSt, "irezumi");
      if (u.uMix.value < 1) {
        u.uMix.value = Math.min(1, u.uMix.value + 0.004);
        if (u.uMix.value >= 1) {
          u.uF.value = u.uFn.value;
          u.uFAsp.value = u.uFnAsp.value;
          u.uOv.value = u.uOvN.value;
        }
      }
      u.uEn.value += (bass * 0.7 + mid * 0.3 - u.uEn.value) * 0.04;
    }
    if (pm === triMode) {
      if (u.uHas.value < 0.5) triPick();
      if (u.uMix.value >= 1 && beat && mus.beats - triSt.picked >= 64) triPick();
      if (u.uMix.value < 1) {
        u.uMix.value = Math.min(1, u.uMix.value + 0.004);
        if (u.uMix.value >= 1) {
          u.uF.value = u.uFn.value;
          u.uFAsp.value = u.uFnAsp.value;
          u.uOv.value = u.uOvN.value;
        }
      }
      // os glifos trocam a cada 4 batidas
      if (beat && mus.beats % 4 === 0) u.uGl.value += 1;
      u.uEn.value += (bass * 0.7 + mid * 0.3 - u.uEn.value) * 0.04;
    }
    if (pm === gotMode) {
      const fa = tarotPools.gotFac || [], ro = tarotPools.gotRose || [];
      if (u.uHas.value < 0.5 && fa.length && ro.length) {
        u.uFac.value = fa[0];
        u.uFacAsp.value = fa[0].userData.aspect;
        u.uRose.value = u.uRoseN.value = ro[0];
        u.uRoseAsp.value = u.uRoseNAsp.value = ro[0].userData.aspect;
        u.uHas.value = 1;
        gotSt.picked = mus.beats;
      }
      // a rosácea troca por outra a cada 64 batidas, em manchas, sem corte
      if (u.uHas.value > 0.5 && ro.length > 1 && u.uMix.value >= 1 && beat && mus.beats - gotSt.picked >= 64) {
        gotSt.i = (gotSt.i + 1) % ro.length;
        u.uRoseN.value = ro[gotSt.i];
        u.uRoseNAsp.value = ro[gotSt.i].userData.aspect;
        u.uMix.value = 0;
        gotSt.picked = mus.beats;
      }
      if (u.uMix.value < 1) {
        u.uMix.value = Math.min(1, u.uMix.value + 0.003);
        if (u.uMix.value >= 1) {
          u.uRose.value = u.uRoseN.value;
          u.uRoseAsp.value = u.uRoseNAsp.value;
        }
      }
      u.uEn.value += (bass * 0.7 + mid * 0.3 - u.uEn.value) * 0.04;
    }
    if (pm === devMode) {
      if (u.uHas.value < 0.5) devPick();
      if (u.uMix.value >= 1 && beat && mus.beats - devSt.picked >= 64) devPick();
      if (u.uMix.value < 1) {
        u.uMix.value = Math.min(1, u.uMix.value + 0.004);
        if (u.uMix.value >= 1) {
          u.uF.value = u.uFn.value;
          u.uFAsp.value = u.uFnAsp.value;
        }
      }
      u.uEn.value += (bass * 0.7 + mid * 0.3 - u.uEn.value) * 0.04;
    }
    if (pm === budMode) {
      const B = budSt;
      const setCur = (tx) => {
        u.uImg.value = tx;
        u.uAsp.value = tx.userData.aspect;
        u.uPiv.value.set(...tx.userData.piv);
      };
      const setNext = (tx) => {
        u.uImgN.value = tx;
        u.uAspN.value = tx.userData.aspect;
        u.uPivN.value.set(...tx.userData.piv);
      };
      if (u.uHas.value < 0.5) {
        budPick();
        if (B.next) {
          setCur(B.next);
          B.last = B.next;
          budPick();
          setNext(B.next || B.last);
          B.next = null;
          u.uHas.value = 1;
          B.lap = Math.floor(u.uZoom.value);
        }
      }
      // o mergulho nunca para; o grave empurra
      B.vel = (B.vel ?? 0.1) + (0.08 + bass * 0.3 - (B.vel ?? 0.1)) * 0.04;
      u.uZoom.value += 0.016 * B.vel;
      // chegou na cabeça: a estátua de dentro vira a de fora, e uma nova é escolhida
      // pra nascer lá no fundo. Nenhuma troca aparece como corte
      if (u.uHas.value > 0.5 && Math.floor(u.uZoom.value) !== B.lap) {
        B.lap = Math.floor(u.uZoom.value);
        const cur = u.uImgN.value;
        setCur(cur);
        B.last = cur;
        budPick();
        setNext(B.next || cur);
        B.next = null;
      }
      u.uIn.value = 1;
    }
    if (pm === mtaMode) {
      if (u.uHas.value < 0.5) mtaPick();
      // outra foto a cada 64 batidas, tomando conta devagar (uns 12 segundos)
      if (u.uMix.value >= 1 && beat && mus.beats - mtaSt.picked >= 64) mtaPick();
      u.uMix.value = Math.min(1, u.uMix.value + 0.0014);
      // o som entra amortecido: os fios alongam e a cor acende devagar
      u.uEn.value += (bass * 0.7 + mid * 0.3 - u.uEn.value) * 0.03;
    }
    if (pm === croMode) {
      // grave, kick e tamanho de cada gota chegam amortecidos: metal pesado não treme
      const C = croSt;
      C.en += (bass - C.en) * 0.04;
      if (beat) C.kT = 1;
      C.kT *= 0.93;
      C.k += (C.kT - C.k) * 0.12;
      u.uEn.value = C.en;
      u.uKs.value = C.k;
      for (let i = 0; i < 5; i++) {
        const amp = freq[Math.floor((0.03 + i * 0.09) * freq.length)] / 255;
        u.uR.value[i] += (amp - u.uR.value[i]) * 0.05;
      }
    }
    if (pm === sigMode) {
      const S = sigSt;
      if (beat) {
        S.kickT = 0.35 + bass * 0.45;
        // a cada 8 batidas uma das peças troca de forma
        if (mus.beats % 8 === 0) {
          const k = (mus.beats / 8) % 4;
          Object.assign(S.pieces[k], { spikes: sigPiece().spikes });
        }
      }
      // o kick chega e sai em rampa: as peças são atraídas, não arrancadas do lugar
      S.kickT = (S.kickT || 0) * 0.94;
      S.kick += (S.kickT - S.kick) * 0.1;
      // o relógio das órbitas anda com a música, pela energia amortecida
      S.vel = (S.vel ?? 0.6) + (0.4 + bass * 0.6 + mid * 0.3 - (S.vel ?? 0.6)) * 0.03;
      // as órbitas também andam no andamento da música
      S.clock += 0.016 * S.vel * ((S.bpmS ?? 120) / 120);
      S.pieces.forEach((pc, g) => {
        const spread = 1 - S.kick * 0.5;
        const G = u.uG.value[g];
        G.x = Math.sin(S.clock * pc.fx + pc.px) * 2.5 * spread;
        G.y = Math.sin(S.clock * pc.fy + pc.py) * 1.25 * spread;
        G.z = Math.sin(S.clock * pc.fz + pc.pz) * 0.7;
        // o giro segue o andamento: um oitavo de volta por batida (as peças mais lentas,
        // um dezesseis avos), com um empurrão a mais no kick. Música rápida, giro rápido
        S.bpmS = (S.bpmS ?? 120) + ((mus.bpm || 120) - (S.bpmS ?? 120)) * 0.02;
        const perBeat = (Math.PI / 4) * (g % 2 === 0 ? 1 : 0.5);
        pc.rot += Math.sign(pc.spin) * perBeat * (S.bpmS / 60) * 0.016 * (0.85 + S.kick * 0.9);
        G.w = pc.rot;
        pc.spikes.forEach((sp, i) => {
          const amp = freq[4 + (g * 4 + i) * 6] / 255;
          const len = sp.len * (0.8 + amp * 0.35) + S.kick * 0.2;
          const v = u.uSp.value[g * 4 + i];
          v.x += (sp.dir.x * len - v.x) * 0.045;
          v.y += (sp.dir.y * len - v.y) * 0.045;
          v.z += (sp.dir.z * len - v.z) * 0.045;
          v.w += (sp.rad * (0.95 + S.vel * 0.12) - v.w) * 0.045;
        });
      });
      u.uTwist.value = 0.32 + Math.sin(t * 0.3) * 0.15 + (S.vel - 0.6) * 0.1;
    }
    if (pm === cosMode) {
      // a forma do fractal muda a cada 16 batidas (de leve: muda tudo com pouco)
      if (beat && mus.beats % 16 === 0) cosSt.foldT = 0.5 + Math.random() * 0.07;
      u.uFold.value += (cosSt.foldT + mid * 0.006 - u.uFold.value) * 0.02;
      u.uPunch.value = psyBeat;
    }
    if (pm === horMode) {
      if (beat) {
        u.uChaseN.value = (u.uChaseN.value + 1) % 1000;
        // o olho central pisca a cada 8 batidas
        if (mus.beats % 8 === 0) horSt.blink = 1;
      }
      horSt.blink = Math.max(0, horSt.blink - 0.07);
      u.uBlinkC.value = Math.sin(horSt.blink * Math.PI);
      u.uPupil.value += (bass - u.uPupil.value) * 0.25;
    }
    if (pm === lotMode) {
      const L = lotSt;
      // a cada 16 batidas: 4 alinhada (mandala plana), 12 girando em 3D
      if (beat) {
        L.tiltT = mus.beats % 16 < 4 ? 0 : 0.55 + bass * 0.45;
        L.kick = 0.12 + bass * 0.2;
      }
      L.kick *= 0.9;
      u.uTilt.value += (L.tiltT + L.kick - u.uTilt.value) * 0.07;
      u.uDepth.value += (0.35 + bass * 1.5 - u.uDepth.value) * 0.12;
      u.uYaw.value = Math.sin(t * 0.17) * 0.45 * Math.min(1, u.uTilt.value * 2);
    }
    if (pm === totMode) {
      const T = totSt;
      const per = beatSt.locked ? beatSt.period : 0.47;
      if (beat) {
        u.uBeatN.value = mus.beats % 4096;
        T.slideT += 1;
        T.wave = -0.1;
        // a cada 8 batidas a cabeça vira e mostra outro símbolo
        if (mus.beats % 8 === 0 && T.flip === 0) T.flip = 0.001;
      }
      // no drop nasce outro totem e os blocos se afastam
      if (mus.state === "drop" && t - mus.dropT < 0.02) {
        u.uTotSeed.value = Math.floor(Math.random() * 97);
        u.uExpl.value = 1;
      }
      u.uExpl.value *= 0.95;
      if (T.flip > 0) {
        const before = T.flip;
        T.flip = Math.min(1, T.flip + 0.016 / (per * 0.8));
        if (before < 0.5 && T.flip >= 0.5) {
          T.sym = (T.sym + 1 + Math.floor(Math.random() * 3)) % 4;
          u.uHeadSym.value = T.sym;
        }
        u.uHeadFlip.value = Math.abs(Math.cos(T.flip * Math.PI));
        if (T.flip >= 1) {
          T.flip = 0;
          u.uHeadFlip.value = 1;
        }
      }
      // totem novo se monta em ~3 batidas; desmonta na última batida antes de trocar
      const sd = u.uSeed.value + u.uTotSeed.value;
      if (sd !== T.sd) {
        T.sd = sd;
        T.build = 0;
      }
      if (mus.beats % 16 === 15 && beatSt.locked) T.build = Math.max(0, T.build - 0.016 / per);
      else T.build = Math.min(1, T.build + 0.016 / (per * 3));
      u.uBuild.value = T.build;
      T.slide += (T.slideT - T.slide) * 0.18;
      u.uSlide.value = T.slide;
      T.wave += 0.016 / per;
      u.uWave.value = T.wave;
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
    camera.position.set(Math.sin(t * 0.05) * 1.2, 1.0, 5.4 - bass * 0.6);
    camera.lookAt(0, 0, 0);
  } else if (m.group === portalGroup) {
    portalUniforms.uTime.value = t;
    // voo fluido: a velocidade muda devagar (antes pulava com cada grave e a câmera dava
    // tranco na curva), anda pelo tempo real (não por quadro, então não engasga se o
    // quadro atrasa), e a forma do túnel respira com o grave amortecido
    const P = (portalUniforms.st ||= { vel: 0.05, last: t, beatT: 0 });
    const dtS = Math.min(2.5, Math.max(0.3, (t - P.last) * 60));
    P.last = t;
    P.vel += (0.045 + bass * 0.085 - P.vel) * 0.035;
    portalUniforms.uTravel.value += P.vel * dtS;
    portalUniforms.uBass.value += (bass - portalUniforms.uBass.value) * 0.06;
    portalUniforms.uMid.value += (mid - portalUniforms.uMid.value) * 0.08;
    portalUniforms.uHigh.value += (high - portalUniforms.uHigh.value) * 0.3;
    // o brilho do kick sobe em rampa curta em vez de estalar
    if (beat) P.beatT = 1;
    P.beatT *= 0.9;
    portalBeat += (P.beatT - portalBeat) * 0.35;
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

  // qualidade adaptativa: se a máquina não segura 50 quadros por segundo, baixa a
  // resolução interna aos poucos; se sobra folga, sobe de volta
  const nowMs = performance.now();
  if (perf.last) perf.avg += (Math.min(100, nowMs - perf.last) - perf.avg) * 0.03;
  perf.last = nowMs;
  // Regras pra não travar nem piscar (cada troca de resolução recria os buffers):
  //  · trocar de visual NÃO mexe na resolução, a não ser que esse visual já tenha um
  //    nível conhecido (aí vai direto nele, uma vez só)
  //  · dentro do visual só desce, e desce de uma vez pro nível certo, não em degraus
  //  · ao sair de um visual que rodou liso, guarda o nível dele
  perf.caps ||= {};
  const mName = MODES[mode].name;
  if (perf.mode !== mName) {
    if (perf.mode && perf.avg < 19 && frame > perf.settle) perf.caps[perf.mode] = perf.ratio;
    perf.mode = mName;
    perf.settle = frame + 180;
    const want = perf.caps[mName] ?? perf.ratio;
    if (Math.abs(want - perf.ratio) > 0.04) {
      perf.ratio = want;
      renderer.setPixelRatio(want);
      composer.setPixelRatio(want);
    }
    perf.avg = 16.7;
  }
  if (frame % 120 === 0 && frame > 240 && frame > perf.settle) {
    let r = perf.ratio;
    // o custo cresce com o quadrado da resolução: calcula o nível que daria ~55 fps
    if (perf.avg > 21.5) r = Math.max(0.5, Math.round(r * Math.sqrt(18 / perf.avg) * 20) / 20);
    if (r < perf.ratio - 0.04) {
      perf.caps[mName] = r;
      perf.settle = frame + 240;
      perf.ratio = r;
      renderer.setPixelRatio(r);
      composer.setPixelRatio(r);
      nlog(`qualidade: resolução ${r.toFixed(2)}x (quadro ${perf.avg.toFixed(1)} ms)`);
    }
  }

  if (frame % 30 === 0) {
    const silent = level < 0.001;
    // painel de bordo: 1) o que está tocando  2) o que está ligado  3) atalhos
    const key = (k) => `<kbd>${k}</kbd>`;
    const chip = (k, label, on) => `<span class="chip${on ? " on" : ""}">${key(k)}${label}</span>`;
    const tiles = TILE_LAYOUTS[tileIdx][0] * TILE_LAYOUTS[tileIdx][1];
    const onMic = CAN_SHARE && audioSource !== "som do computador";
    const status = shareMsg
      ? `<span class="warn">${shareMsg} · ${key("D")}tenta de novo</span>`
      : silent
        ? `<span class="warn">${CAN_SHARE ? (onMic ? `ouvindo pelo microfone · ${key("D")}usa o som do computador` : "sem som · dá o play na aba compartilhada") : hasBlackhole ? "sem som · dá o play em algo" : "sem BlackHole · ouvindo pelo microfone"}</span>`
        : `${mus.bpm ? `${mus.bpm} bpm` : "… bpm"}${mus.state === "groove" ? "" : ` · ${mus.state}`}${onMic ? ` · microfone (${key("D")}som do computador)` : ""}`;
    const html =
      `<div class="row top"><b>${HUD_KEYS[mode] || ""} ${m.name}</b> · cor ${PALETTES[palIdx].name} · ${status}</div>` +
      `<div class="row">` +
      chip("P", "performance", festa) +
      chip("K", "simetria", symOn) +
      chip("T", trailIdx ? `rastros ${TRAIL_NAMES[trailIdx]}` : "rastros", trailIdx > 0) +
      chip("W", warpBoost > 1.5 ? "derrete muito" : "derrete", warpBoost > 0) +
      chip("= −", tiles > 1 ? `${tiles} telas` : "telas", tiles > 1) +
      chip("A", "telas auto", autoTiles) +
      chip("E", "espelhar telas", tileMirror) +
      chip("G", "glitch", glitchWanted) +
      `</div>` +
      `<div class="row dim">${key("1–9 0 [ ] Z X V B N Y U I L J O R")}visual ${key("M")}próximo ${key("C")}cor ${key("F")}tela cheia ${key("S")}programar auto ${key("H")}esconde ${key("Q")}sair</div>`;
    if (html !== hudHtml) {
      hudHtml = html;
      if (!IS_TOUCH) hud.innerHTML = html;
    }
    if (DEBUG_AUDIO && frame % 15 === 0) {
      const tr = curStream && curStream.getAudioTracks()[0];
      dbgEl.textContent =
        `ctx ${curAc ? curAc.state + " " + curAc.sampleRate : "nenhum"} | fonte ${audioSource || "-"}\n` +
        `faixa ${tr ? tr.readyState + (tr.muted ? " MUDA" : "") + (tr.enabled ? "" : " desligada") : "nenhuma"}\n` +
        `nivel ${rawLevel.toFixed(4)} ganho ${agcGain.toFixed(1)} grave ${bass.toFixed(2)} bpm ${mus.bpm || 0}\n` +
        `toque ${IS_TOUCH} quadro ${frame}`;
    }
    // celular: avisa quando o som não está chegando, em vez de ficar parado sem explicação
    if (IS_TOUCH && analyser && frame % 30 === 0 && !document.body.classList.contains("micerr")) {
      const asleep = curAc && curAc.state !== "running";
      touchQuiet = rawLevel < 0.0006 ? touchQuiet + 1 : 0;
      const msg = micLost ? "o iPhone pausou o microfone (outro app começou a tocar) — toque pra religar" : asleep ? "toque na tela pra ligar o som" : touchQuiet > 12 ? "não estou ouvindo nada — aumente o som ou chegue mais perto da caixa" : "";
      if (msg !== touchMsg) {
        touchMsg = msg;
        hud.className = msg ? "err" : "";
        hud.textContent = msg;
      }
    }
    if (frame % 300 === 0) {
      const bs = beatSt;
      nlog(
        `mode=${m.name} level=${level.toFixed(4)} sec=${mus.state} bpm=${mus.bpm} festa=${festa}` +
          ` | pulso=${bs.locked ? Math.round(60 / bs.period) : 0} conf=${bs.conf.toFixed(2)} batidas=${bs.detected} grave=${bass.toFixed(2)}`
      );
      bs.detected = 0;
    }
  }
}
animate();
