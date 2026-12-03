// 짧은 효과음. 소리 파일 없이 브라우저에서 바로 만든다 (지글지글 = 걸러 낸 잡음).
// 브라우저는 사람이 화면을 누른 뒤에만 소리를 낼 수 있어서, 처음 누를 때 소리 장치를 만든다.
import { loadDraft, saveDraft } from './draft.js';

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

/** 뿌술 때 '와작' — 낮게 걸러 낸 잡음을 짧게 여러 번 터뜨린다 (세기 0~1) */
export function playCrunch(intensity = 0.5) {
  const ac = muted ? null : audio();
  if (!ac) return;
  const bursts = 2 + Math.round(intensity * 4);
  for (let i = 0; i < bursts; i++) {
    const t = ac.currentTime + i * (0.025 + Math.random() * 0.03);
    const src = ac.createBufferSource();
    src.buffer = noiseBuffer(ac, 0.12);
    const low = ac.createBiquadFilter();
    low.type = 'bandpass';
    low.frequency.value = 900 + Math.random() * 1600;
    low.Q.value = 0.8;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(0.15 + intensity * 0.35, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.08 + Math.random() * 0.05);
    src.connect(low).connect(gain).connect(ac.destination);
    src.start(t);
    src.stop(t + 0.14);
  }
}
