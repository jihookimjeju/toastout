// 짧은 효과음. 먹는 소리만 실제 녹음(assets/toast-crunch.mp3)이고, 나머지는 브라우저에서 바로 만든다 (지글지글 = 걸러 낸 잡음).
// 브라우저는 사람이 화면을 누른 뒤에만 소리를 낼 수 있어서, 처음 누를 때 소리 장치를 만든다.
import { loadDraft, saveDraft } from './draft.js';
import { crackleClicks } from './crackle.js';

const KEY = 'toastout:sound';
let muted = loadDraft(KEY, { muted: false }).muted;
let ctx = null;

export const isMuted = () => muted;
export function setMuted(value) {
  muted = value;
  saveDraft(KEY, { muted });
}

function audio() {
  if (!ctx) {
    const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function noiseBuffer(ac, seconds) {
  const buf = ac.createBuffer(1, ac.sampleRate * seconds, ac.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  return buf;
}

/** 누르는 동안 이어지는 지글지글 소리 */
export function createSizzle() {
  let src = null;
  let gain = null;
  return {
    start() {
      const ac = muted ? null : audio();
      if (!ac || src) return;
      src = ac.createBufferSource();
      src.buffer = noiseBuffer(ac, 2);
      src.loop = true;
      const band = ac.createBiquadFilter();
      band.type = 'highpass';
      band.frequency.value = 2500;
      gain = ac.createGain();
      gain.gain.setValueAtTime(0, ac.currentTime);
      gain.gain.linearRampToValueAtTime(0.07, ac.currentTime + 0.15);
      src.connect(band).connect(gain).connect(ac.destination);
      src.start();
    },
    stop() {
      if (!src) return;
      const ac = audio();
      gain.gain.linearRampToValueAtTime(0, ac.currentTime + 0.2);
      src.stop(ac.currentTime + 0.25);
      src = null;
    },
  };
}

/** 뒤집을 때 '툭' */
export function playFlip() {
  const ac = muted ? null : audio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const gain = ac.createGain();
  osc.frequency.setValueAtTime(320, ac.currentTime);
  osc.frequency.exponentialRampToValueAtTime(90, ac.currentTime + 0.12);
  gain.gain.setValueAtTime(0.25, ac.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.15);
  osc.connect(gain).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + 0.16);
}

// ── 진짜로 씹는 소리 ──
// 탄 토스트를 실제로 씹으며 녹음한 소리 (cogitollc, "Crunch sounds (burnt toast)", CC0)
// https://opengameart.org/content/crunch-sounds-burnt-toast
const CHEW_URL = new URL('../assets/toast-crunch.mp3', import.meta.url);
let chewBuffer = null;
let chewLoading = null;

/** 녹음 파일을 미리 받아 둔다. 처음 베어 물 때 기다리지 않게 지퍼백에서 꺼낼 때 부른다. */
export function loadChew() {
  const ac = audio();
  if (!ac || chewBuffer || chewLoading) return chewLoading;
  chewLoading = fetch(CHEW_URL)
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(r.status))))
    .then((data) => new Promise((ok, fail) => ac.decodeAudioData(data, ok, fail))) // 옛 사파리는 콜백 방식만 된다
    .then((buf) => (chewBuffer = buf))
    .catch(() => (chewLoading = null)); // 못 받으면 다음에 다시, 그동안은 만든 소리로
  return chewLoading;
}

/**
 * 한 입 '와삭' — 실제 녹음을 틀되, 매번 같은 소리로 들리지 않게 빠르기 · 크기를 조금씩 바꾼다.
 * intensity 0~1: 클수록 크게. 녹음이 아직 없으면 만든 소리(playCrunch)로 대신한다.
 */
export function playChew(intensity = 0.5) {
  const ac = muted ? null : audio();
  if (!ac) return;
  if (!chewBuffer) {
    loadChew();
    playCrunch(intensity);
    return;
  }
  const src = ac.createBufferSource();
  src.buffer = chewBuffer;
  src.playbackRate.value = 0.9 + Math.random() * 0.22; // 0.9 ~ 1.12 배
  const gain = ac.createGain();
  gain.gain.value = 0.6 + intensity * 0.4;
  src.connect(gain).connect(ac.destination);
  src.start();
}

/**
 * '바사삭' — 왁뿌볼 ASMR 처럼 아주 짧은 틱 수백 개를 촘촘히 터뜨린다 (crackle.js 가 설계도).
 * intensity 0~1: 클수록 길고 촘촘하고 크다. 세게 부술 때는 낮은 '툭' 도 섞는다.
 */
export function playCrunch(intensity = 0.5) {
  const ac = muted ? null : audio();
  if (!ac) return;
  const seconds = 0.12 + intensity * 0.55;
  const rate = ac.sampleRate;
  const buf = ac.createBuffer(1, Math.ceil(rate * (seconds + 0.02)), rate);
  const data = buf.getChannelData(0);
  for (const c of crackleClicks(Math.random, seconds, intensity)) {
    const from = Math.floor(c.t * rate);
    const len = Math.min(data.length - from, Math.ceil(c.decay * 5 * rate));
    for (let i = 0; i < len; i++) data[from + i] += (Math.random() * 2 - 1) * c.amp * Math.exp(-i / (c.decay * rate));
  }
  const src = ac.createBufferSource();
  src.buffer = buf;
  // 낮은 웅웅거림은 빼고, 바삭한 높은 소리를 살린다
  const high = ac.createBiquadFilter();
  high.type = 'highpass';
  high.frequency.value = 1200;
  const crisp = ac.createBiquadFilter();
  crisp.type = 'peaking';
  crisp.frequency.value = 4200;
  crisp.gain.value = 6;
  const gain = ac.createGain();
  gain.gain.value = 0.35 + intensity * 0.3;
  src.connect(high).connect(crisp).connect(gain).connect(ac.destination);
  src.start();
  if (intensity > 0.7) {
    // 두 쪽이 날 때 손에 전해지는 '툭'
    const osc = ac.createOscillator();
    const thud = ac.createGain();
    osc.frequency.setValueAtTime(140, ac.currentTime);
    osc.frequency.exponentialRampToValueAtTime(50, ac.currentTime + 0.14);
    thud.gain.setValueAtTime(0.3, ac.currentTime);
    thud.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + 0.18);
    osc.connect(thud).connect(ac.destination);
    osc.start();
    osc.stop(ac.currentTime + 0.2);
  }
}
