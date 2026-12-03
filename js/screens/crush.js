// 7. 뿌수기 — 완성 토스트를 지긋이 누르면 누른 자리에서 금이 퍼지고, 끝까지 누르면 와작 부서진다.
// 금 · 조각 모양은 crush.js(순수 함수)가 정하고, 여기서는 그리고 소리만 낸다.
import { BRAND } from '../brand.js';
import { drawToast } from '../cardCanvas.js';
import { CRACK_STEPS, press, crackLevel, isBroken, planCrush, visibleCrack, shardClip } from '../crush.js';
import { playCrunch } from '../sound.js';

const TICK_MS = 50; // 화면이 잠깐 가려져도 멈추지 않게 rAF 대신 setInterval
const SVG = 'http://www.w3.org/2000/svg';

export function setupCrush({ onBack, onAgain }) {
  const $ = (id) => document.getElementById(id);
  const T = BRAND.crush;
  const stage = $('crush-stage');
  const toastImg = $('crush-toast');
  const cracks = $('crush-cracks');
  const bits = $('crush-bits');
  const meter = $('crush-meter');
  const guide = $('crush-guide');
  const done = $('crush-done');
  const retry = $('crush-retry');

  $('crush-heading').textContent = T.heading;
  $('crush-new').textContent = T.newToast;
  $('crush-back').textContent = T.back;
  retry.textContent = T.again;
  stage.setAttribute('aria-label', T.hold);
  toastImg.alt = T.alt;

  let toastUrl = '';
  let drawId = 0;
  let pressure = 0;
  let level = 0;
  let plan = null;
  let holding = false;
  let broken = false;
  let timer = null;
  let last = 0;

  const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  function paintCracks() {
    const lines = plan ? plan.lines.map((l) => visibleCrack(l, level)).filter((l) => l.length) : [];
    cracks.replaceChildren(
      ...lines.flatMap((l) => {
        const pts = l.map(([x, y]) => `${x * 100},${y * 100}`).join(' ');
        return ['crack', 'crack-light'].map((cls) => {
          const el = document.createElementNS(SVG, 'polyline');
          el.setAttribute('points', pts);
          el.setAttribute('class', cls);
          return el;
        });
      }),
    );
  }

  function shake() {
    stage.classList.remove('is-shaking');
    void stage.offsetWidth; // 같은 애니메이션을 다시 틀기 위해 한 번 그리게 한다
    stage.classList.add('is-shaking');
  }

  function stopLoop() {
    clearInterval(timer);
    timer = null;
  }

  function tick() {
    const now = performance.now();
    const dt = Math.min(0.1, (now - last) / 1000); // 오래 멈췄다 돌아와도 한 번에 부서지지 않게
    last = now;
    if (!holding || broken) return;
    pressure = press(pressure, dt);
    meter.style.width = `${pressure * 100}%`;
    toastImg.style.transform = `scale(${1 - pressure * 0.04})`; // 지긋이 눌리는 느낌
    const next = crackLevel(pressure);
    if (next > level) {
      level = next;
      paintCracks();
      playCrunch((level / CRACK_STEPS) * 0.6);
      navigator.vibrate?.(20);
      if (!reduced()) shake();
    }
    if (isBroken(pressure)) shatter();
  }

  /** 금을 따라 조각조각 흩어지고, 부스러기가 떨어진다 */
  function shatter() {
    broken = true;
    holding = false;
    stopLoop();
    playCrunch(1);
    navigator.vibrate?.([30, 40, 60]);
    stage.classList.add('is-broken');
    const box = stage.getBoundingClientRect();
    const fly = Math.max(box.width, 200) * 0.7;
    const still = reduced();
    const pieces = plan.shards.map((s) => {
      const el = document.createElement('div');
      el.className = 'crush-shard';
      el.style.backgroundImage = `url(${toastUrl})`;
      el.style.clipPath = shardClip(s.points);
      if (!still) {
        const dx = s.dir[0] * fly * (0.6 + Math.random() * 0.6);
        const dy = s.dir[1] * fly * 0.6;
        const rot = (Math.random() - 0.5) * 120;
        el.animate(
          [
            { transform: 'translate(0, 0) rotate(0deg)', opacity: 1 },
            { transform: `translate(${dx * 0.6}px, ${dy * 0.6 - 40}px) rotate(${rot * 0.6}deg)`, opacity: 1, offset: 0.4 },
            { transform: `translate(${dx}px, ${dy + fly}px) rotate(${rot}deg)`, opacity: 0 },
          ],
          { duration: 1100, easing: 'cubic-bezier(.3,.6,.6,1)', fill: 'forwards' },
        );
      } else {
        el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 600, fill: 'forwards' });
      }
      return el;
    });
    const crumbs = still
      ? []
      : Array.from({ length: 18 }, () => {
          const el = document.createElement('span');
          el.className = 'crush-crumb';
          el.style.left = `${plan.origin[0] * 100}%`;
          el.style.top = `${plan.origin[1] * 100}%`;
          const a = Math.random() * Math.PI * 2;
          const r = fly * (0.2 + Math.random() * 0.5);
          el.animate(
            [
              { transform: 'translate(0, 0) scale(1)', opacity: 1 },
              { transform: `translate(${Math.cos(a) * r}px, ${Math.sin(a) * r * 0.5 + fly}px) scale(0.6)`, opacity: 0 },
            ],
            { duration: 700 + Math.random() * 500, easing: 'ease-in', fill: 'forwards' },
          );
          return el;
        });
    toastImg.style.visibility = 'hidden'; // 자리는 남겨 둬야 조각이 그 자리에서 흩어진다
    cracks.replaceChildren();
    bits.replaceChildren(...pieces, ...crumbs);
    done.textContent = T.done;
    done.hidden = false;
    retry.hidden = false;
  }

  function startHold(origin) {
    if (broken || !toastUrl || holding) return;
    // 처음 누른 자리가 금의 시작점. 손을 뗐다 다시 눌러도 같은 금이 이어서 퍼진다.
    if (!plan) plan = planCrush(origin, Math.floor(Math.random() * 2 ** 31));
    holding = true;
    last = performance.now();
    if (!timer) timer = setInterval(tick, TICK_MS);
  }

  function endHold() {
    holding = false;
  }

  stage.addEventListener('pointerdown', (e) => {
    const box = stage.getBoundingClientRect();
    stage.setPointerCapture?.(e.pointerId);
    startHold([(e.clientX - box.left) / box.width, (e.clientY - box.top) / box.height]);
  });
  stage.addEventListener('pointerup', endHold);
  stage.addEventListener('pointercancel', endHold);
  stage.addEventListener('contextmenu', (e) => e.preventDefault()); // 길게 누를 때 뜨는 메뉴 막기
  // 키보드로도: 스페이스나 엔터를 누르고 있으면 가운데부터 금이 간다
  stage.addEventListener('keydown', (e) => {
    if (e.key !== ' ' && e.key !== 'Enter') return;
    e.preventDefault();
    if (!e.repeat) startHold([0.5, 0.5]);
  });
  stage.addEventListener('keyup', (e) => {
    if (e.key === ' ' || e.key === 'Enter') endHold();
  });

  function reset() {
    stopLoop();
    pressure = 0;
    level = 0;
    plan = null;
    holding = false;
    broken = false;
    meter.style.width = '0%';
    toastImg.style.transform = '';
    toastImg.style.visibility = '';
    stage.classList.remove('is-broken', 'is-shaking');
    cracks.replaceChildren();
    bits.replaceChildren();
    done.hidden = true;
    retry.hidden = true;
    guide.textContent = toastUrl ? T.guide : T.drawing;
    toastImg.hidden = !toastUrl;
  }

  retry.addEventListener('click', () => {
    reset();
    stage.focus();
  });
  $('crush-back').addEventListener('click', () => {
    reset();
    onBack();
  });
  $('crush-new').addEventListener('click', () => {
    reset();
    onAgain();
  });

  return {
    async show(myToast) {
      const id = ++drawId;
      toastUrl = '';
      reset();
      try {
        const canvas = await drawToast({ layers: myToast.layers ?? [], doneness: myToast.bake?.doneness ?? 50, sandwich: myToast.sandwich });
        if (id !== drawId) return;
        if (!canvas) throw new Error('no bread');
        toastUrl = canvas.toDataURL('image/png');
        toastImg.src = toastUrl;
        // 금은 토스트 그림이 있는 곳에만 보이게 (빵 둘레의 투명한 여백에는 안 그린다)
        const mask = `url(${toastUrl})`;
        cracks.style.maskImage = mask;
        cracks.style.webkitMaskImage = mask;
        reset();
      } catch {
        if (id === drawId) guide.textContent = T.failed;
      }
    },
  };
}
