// 7. 뿌수기 — 토스트를 꾹 누르면 두 손이 나타나 양쪽을 잡고, 당길수록 위에서부터 찢어지다가 와작 두 쪽이 난다.
// 찢어지는 선 · 벌어지는 정도 · 부스러기 자리는 crush.js(순수 함수)가 정하고, 여기서는 그리고 소리만 낸다.
import { ART } from '../art.js';
import { BRAND } from '../brand.js';
import { drawToast } from '../cardCanvas.js';
import { press, crackLevel, isBroken, planCrush, halfClip, pull, crumbsAlong } from '../crush.js';
import { playCrunch } from '../sound.js';

const TICK_MS = 50; // 화면이 잠깐 가려져도 멈추지 않게 rAF 대신 setInterval

export function setupCrush({ onBack, onAgain }) {
  const $ = (id) => document.getElementById(id);
  const T = BRAND.crush;
  const stage = $('crush-stage');
  const toastImg = $('crush-toast');
  const halves = { left: $('crush-left'), right: $('crush-right') };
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
  stage.querySelector('.is-left .crush-hand').src = ART.handLeft;
  stage.querySelector('.is-right .crush-hand').src = ART.handRight;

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

  /** 찢어지는 선을 정하고, 그 선으로 그림을 왼쪽 · 오른쪽 반으로 자른다 */
  function cut() {
    plan = planCrush(Math.floor(Math.random() * 2 ** 31));
    for (const side of ['left', 'right']) {
      halves[side].style.backgroundImage = toastUrl ? `url(${toastUrl})` : '';
      halves[side].style.clipPath = halfClip(plan.line, side);
    }
  }

  function setPull(p) {
    const { gap, tilt } = pull(p);
    stage.style.setProperty('--gap', gap.toFixed(2));
    stage.style.setProperty('--tilt', tilt.toFixed(2));
  }

  function shake() {
    stage.classList.remove('is-shaking');
    void stage.offsetWidth; // 같은 애니메이션을 다시 틀기 위해 한 번 그리게 한다
    stage.classList.add('is-shaking');
  }

  /** 찢어진 선에서 부스러기가 후두둑 */
  function sprinkle(count, spread) {
    if (reduced()) return;
    const box = stage.getBoundingClientRect();
    const fall = Math.max(box.height, 200) * 0.6;
    const crumbs = crumbsAlong(plan.line, count, Math.random).map((c) => {
      const el = document.createElement('span');
      el.className = Math.random() < 0.5 ? 'crush-crumb' : 'crush-crumb is-soft';
      el.style.left = `${c.x * 100}%`;
      el.style.top = `${c.y * 100}%`;
      const anim = el.animate(
        [
          { transform: 'translate(0, 0) rotate(0deg)', opacity: 1 },
          { transform: `translate(${c.dx * spread}px, ${c.dy * fall}px) rotate(${c.dx * 200}deg)`, opacity: 0 },
        ],
        { duration: 600 + Math.random() * 500, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' },
      );
      anim.onfinish = () => el.remove();
      return el;
    });
    bits.append(...crumbs);
  }

  function stopLoop() {
    clearInterval(timer);
    timer = null;
  }

  function tick() {
    const now = performance.now();
    const dt = Math.min(0.1, (now - last) / 1000); // 오래 멈췄다 돌아와도 한 번에 찢어지지 않게
    last = now;
    if (!holding || broken) return;
    pressure = press(pressure, dt);
    meter.style.width = `${pressure * 100}%`;
    setPull(pressure);
    if (Math.random() < 0.35) playCrunch(0.08 + pressure * 0.2); // 당기는 내내 자글자글
    const next = crackLevel(pressure);
    if (next > level) {
      level = next;
      playCrunch(0.3 + pressure * 0.3);
      sprinkle(3, 40);
      navigator.vibrate?.(20);
      if (!reduced()) shake();
    }
    if (isBroken(pressure)) tear();
  }

  /** 끝까지 당기면 와작 — 두 쪽이 양옆으로 벌어지고 부스러기가 쏟아진다 */
  function tear() {
    broken = true;
    holding = false;
    stopLoop();
    playCrunch(1);
    navigator.vibrate?.([30, 40, 60]);
    stage.classList.add('is-broken');
    sprinkle(24, 120);
    done.textContent = T.done;
    done.hidden = false;
    retry.hidden = false;
  }

  function startHold() {
    if (broken || !toastUrl || holding) return;
    holding = true;
    stage.classList.add('is-gripping'); // 손이 쓱 나와서 잡는다
    last = performance.now();
    if (!timer) timer = setInterval(tick, TICK_MS);
  }

  function endHold() {
    holding = false;
  }

  stage.addEventListener('pointerdown', (e) => {
    stage.setPointerCapture?.(e.pointerId);
    startHold();
  });
  stage.addEventListener('pointerup', endHold);
  stage.addEventListener('pointercancel', endHold);
  stage.addEventListener('contextmenu', (e) => e.preventDefault()); // 길게 누를 때 뜨는 메뉴 막기
  // 키보드로도: 스페이스나 엔터를 누르고 있으면 당긴다
  stage.addEventListener('keydown', (e) => {
    if (e.key !== ' ' && e.key !== 'Enter') return;
    e.preventDefault();
    if (!e.repeat) startHold();
  });
  stage.addEventListener('keyup', (e) => {
    if (e.key === ' ' || e.key === 'Enter') endHold();
  });

  function reset() {
    stopLoop();
    pressure = 0;
    level = 0;
    holding = false;
    broken = false;
    meter.style.width = '0%';
    setPull(0);
    stage.classList.remove('is-broken', 'is-shaking', 'is-gripping');
    bits.replaceChildren();
    cut();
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
        reset();
      } catch {
        if (id === drawId) guide.textContent = T.failed;
      }
    },
  };
}
