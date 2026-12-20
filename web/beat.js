// Detector de batida preso ao tempo do ÁUDIO, não aos quadros da tela: um visual pesado
// que derruba os quadros não atrapalha mais a contagem.
export const HOP = 512; // amostras por medida (~86 por segundo a 44,1 kHz)

// Envelope do kick: passa-faixa ~40–150 Hz, sobe na hora e desce em ~40 ms, em escala
// de dB (0..1 = -80..0 dB), então o volume da música não muda a resposta.
// Roda no AudioWorklet; fica como texto pra ir inteiro pro worklet e pros testes.
export const KICK_DSP = `
class KickEnv {
  constructor(sr) {
    this.kl = 1 - Math.exp(-2 * Math.PI * 150 / sr);
    this.kh = 1 - Math.exp(-2 * Math.PI * 40 / sr);
    this.rel = Math.exp(-1 / (0.04 * sr));
    this.a = this.b = this.h = this.env = this.peak = 0;
    this.n = 0;
  }
  // devolve o envelope (0..1) a cada ${HOP} amostras, senão -1
  tick(x) {
    this.a += (x - this.a) * this.kl;
    this.b += (this.a - this.b) * this.kl;
    this.h += (this.b - this.h) * this.kh;
    const v = Math.abs(this.b - this.h);
    this.env = v > this.env ? v : this.env * this.rel;
    if (this.env > this.peak) this.peak = this.env;
    if (++this.n < ${HOP}) return -1;
    const db = 20 * Math.log10(this.peak + 1e-6);
    this.n = 0;
    this.peak = 0;
    return Math.min(1, Math.max(0, (db + 80) / 80));
  }
}`;
export const KICK_WORKLET = `${KICK_DSP}
registerProcessor("kick-env", class extends AudioWorkletProcessor {
  constructor() { super(); this.k = new KickEnv(sampleRate); }
  process(inputs) {
    const c = inputs[0];
    if (!c || !c.length) return true;
    const L = c[0], R = c[1] || c[0];
    for (let i = 0; i < L.length; i++) {
      const v = this.k.tick((L[i] + R[i]) * 0.5);
      if (v >= 0) this.port.postMessage(v);
    }
    return true;
  }
});`;

const N_MAX = 512; // ~6 s
const N_MIN = 260; // ~3 s: já dá pra travar
export function createBeat(dt = HOP / 44100) {
  const B = {
    dt, n: 0, buf: new Float32Array(N_MAX), prev: 0, fAvg: 0, fDev: 0,
    locked: false, lag: 0, next: 0, lastFire: -999, period: 0, conf: 0, miss: 0,
    detected: 0, hit: false, lastHit: -999,
  };
  function lock() {
    const N = Math.min(B.n, N_MAX);
    const raw = (i) => B.buf[(((B.n - N + i) % N_MAX) + N_MAX) % N_MAX];
    const a = new Float32Array(N);
    let mean = 0, peak = 0;
    for (let i = 0; i < N; i++) {
      const c = raw(i);
      // suaviza um tico: o pulso cai entre duas medidas
      a[i] = c * 0.5 + (i ? raw(i - 1) : c) * 0.25 + (i < N - 1 ? raw(i + 1) : c) * 0.25;
      mean += a[i];
      if (c > peak) peak = c;
    }
    mean /= N;
    let e0 = 0;
    for (let i = 0; i < N; i++) {
      a[i] -= mean;
      e0 += a[i] * a[i];
    }
    e0 /= N;
    const lagMin = Math.round(0.3 / B.dt), lagMax = Math.round(0.75 / B.dt);
    const acf = new Float32Array(lagMax + 2);
    let best = lagMin, bestScore = -1;
    for (let lag = lagMin - 1; lag <= lagMax + 1; lag++) {
      let sum = 0;
      for (let i = lag; i < N; i++) sum += a[i] * a[i - lag];
      acf[lag] = sum / (N - lag);
      if (lag < lagMin || lag > lagMax) continue;
      // leve preferência por 100–170 bpm e pelo andamento em que já está
      let w = Math.exp(-0.5 * (Math.log2(60 / (lag * B.dt) / 132) / 0.5) ** 2);
      if (B.locked && Math.abs(lag - B.lag) < B.lag * 0.04) w *= 1.25;
      if (acf[lag] * w > bestScore) {
        bestScore = acf[lag] * w;
        best = lag;
      }
    }
    B.conf = e0 > 1e-9 ? acf[best] / e0 : 0;
    if (!(peak > 0.03 && B.conf > 0.22)) {
      // um trecho confuso não solta o pulso na hora: segura ~2 s
      if (B.locked && peak > 0.03 && ++B.miss < 9) return;
      B.locked = false;
      return;
    }
    B.miss = 0;
    const y0 = acf[best - 1], y1 = acf[best], y2 = acf[best + 1], den = y0 - 2 * y1 + y2;
    const lagF = best + (den < 0 ? Math.max(-0.5, Math.min(0.5, (0.5 * (y0 - y2)) / den)) : 0);
    // fase: há quantas medidas caiu o último kick
    let bestPh = 0, bestSum = -1e9;
    for (let ph = 0; ph < best; ph++) {
      let sum = 0, k = 0;
      for (; ; k++) {
        const idx = Math.round(N - 1 - ph - k * lagF);
        if (idx < 0) break;
        sum += a[idx];
      }
      if (k && sum / k > bestSum) {
        bestSum = sum / k;
        bestPh = ph;
      }
    }
    let next = B.n - 1 - bestPh + lagF;
    while (next - B.lastFire < lagF * 0.6) next += lagF;
    while (next - B.n > lagF * 1.2) next -= lagF;
    // o kick acabou de cair e a batida dele ainda não saiu: sai agora, não pula
    if (next - lagF > B.lastFire + lagF * 0.6 && next - lagF > B.n - lagF * 0.3) next -= lagF;
    B.next = next;
    B.lag = lagF;
    B.period = lagF * B.dt;
    B.locked = true;
  }
  function push(flux, v) {
    // sem pulso claro (break, ritmo quebrado): cada ataque forte no grave vale
    if (v > 0.25 && flux > B.fAvg + B.fDev * 1.6 + 0.02 && B.n - B.lastHit > 0.23 / B.dt) {
      B.hit = true;
      B.lastHit = B.n;
    }
    B.fAvg += (flux - B.fAvg) * 0.035;
    B.fDev += (Math.abs(flux - B.fAvg) - B.fDev) * 0.035;
    B.buf[B.n % N_MAX] = flux;
    B.n++;
    if (B.n % 20 === 0 && B.n >= N_MIN) lock();
  }
  // uma medida do worklet
  B.env = (v) => {
    const d = Math.max(0, v - B.prev);
    B.prev = v;
    push(d, v);
  };
  // sem worklet: o fluxo medido num quadro entra na mesma grade de tempo
  let t0 = -1;
  B.frame = (flux, v, now) => {
    if (t0 < 0 || now - t0 > 1) t0 = now - B.dt;
    let first = true;
    while (t0 + B.dt <= now) {
      t0 += B.dt;
      push(first ? flux : 0, v);
      first = false;
    }
  };
  // uma vez por quadro: teve batida desde o último?
  B.take = () => {
    let hit = false;
    if (B.locked) {
      if (B.n >= B.next) {
        hit = true;
        B.lastFire = B.n;
        while (B.next <= B.n) B.next += B.lag;
      }
    } else if (B.hit) {
      hit = true;
      B.lastFire = B.n;
    }
    B.hit = false;
    if (hit) B.detected++;
    return hit;
  };
  return B;
}
