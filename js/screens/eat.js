// 8. 지퍼백에 담고 먹기 — 완성 토스트를 투명 지퍼백에 쏙 넣었다가, 꺼내서 한 입씩 베어 먹는다.
// 한 입 모양 · 먹은 비율은 eat.js(순수 함수)가 정하고, 여기서는 캔버스에서 지우고 소리만 낸다.
import { BRAND } from '../brand.js';
import { drawToast } from '../cardCanvas.js';
import { toastTitle } from '../profile.js';
import { BITE_RADIUS, biteShape, opaqueCount, opaquePoints, planBite, eatenRatio, isEaten } from '../eat.js';
import { loadChew, playChew, playFlip } from '../sound.js';

export function setupEat({ onBack, onAgain }) {
  const $ = (id) => document.getElementById(id);
  const T = BRAND.eat;
  const stage = $('eat-stage');
  const canvas = $('eat-toast');
  const guide = $('eat-guide');
  const take = $('eat-take');
  const done = $('eat-done');
  const meter = $('eat-meter');

  $('eat-heading').textContent = T.heading;
  $('bag-label').textContent = T.label;
  take.textContent = T.take;
  $('eat-again').textContent = T.again;
  $('eat-back').textContent = T.back;
  canvas.setAttribute('aria-label', T.alt);

  let g = null;
  let start = 0; // 처음 토스트의 불투명한 점 수
  let eating = false;
  let finished = false;
  let drawId = 0;

  const pixels = () => g.getImageData(0, 0, canvas.width, canvas.height).data;

  function bite(x, y) {
    if (!eating || finished) return;
    // 누른 곳에서 가장 가까운 가장자리(빵 테두리 · 먹은 자리)부터 누른 쪽으로 베어 문다
    const empty = opaquePoints(pixels(), canvas.width, 7, 24, false);
    const { edge, dir } = planBite([x, y], empty, [canvas.width / 2, canvas.height / 2]);
    g.save();
    g.globalCompositeOperation = 'destination-out'; // 그린 것을 지우는 방식
    for (const c of biteShape(edge, dir, canvas.width * BITE_RADIUS)) {
      g.beginPath();
      g.arc(c.x, c.y, c.r, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
    playChew(0.4);
    navigator.vibrate?.(12);
    const ratio = eatenRatio(start, opaqueCount(pixels()));
    meter.style.width = `${ratio * 100}%`;
    if (isEaten(ratio)) finish();
  }

  function finish() {
    finished = true;
    eating = false;
    stage.classList.add('is-finished'); // 남은 부스러기는 사르르 사라진다
    meter.style.width = '100%';
    playChew(1);
    guide.textContent = '';
    done.textContent = T.done;
    done.hidden = false;
  }

  canvas.addEventListener('pointerdown', (e) => {
    const box = canvas.getBoundingClientRect();
    bite(((e.clientX - box.left) / box.width) * canvas.width, ((e.clientY - box.top) / box.height) * canvas.height);
  });
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  // 키보드로도: 엔터 · 스페이스를 누르면 남은 곳 중 한 군데를 베어 문다
  canvas.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    e.preventDefault();
    const pts = opaquePoints(pixels(), canvas.width);
    if (pts.length) bite(...pts[Math.floor(Math.random() * pts.length)]);
  });

  take.addEventListener('click', () => {
    // 지퍼백에서 꺼내기: 지퍼백은 아래로 내려가고 토스트만 남는다
    playFlip();
    loadChew(); // 첫 입 전에 씹는 소리를 받아 둔다
    stage.classList.remove('is-packed');
    stage.classList.add('is-eating');
    take.hidden = true;
    guide.textContent = T.guide;
    eating = true;
    canvas.tabIndex = 0;
    canvas.focus({ preventScroll: true });
  });
  $('eat-back').addEventListener('click', onBack);
  $('eat-again').addEventListener('click', onAgain);

  return {
    async show(myToast) {
      const id = ++drawId;
      eating = false;
      finished = false;
      stage.className = 'eat-stage';
      canvas.tabIndex = -1;
      take.hidden = true;
      done.hidden = true;
      meter.style.width = '0%';
      $('bag-name').textContent = toastTitle(myToast.profile?.name ?? '');
      guide.textContent = T.packing;
      try {
        const toast = await drawToast({ layers: myToast.layers ?? [], doneness: myToast.bake?.doneness ?? 50 });
        if (id !== drawId) return;
        if (!toast) throw new Error('no bread');
        canvas.width = toast.width;
        canvas.height = toast.height;
        g = canvas.getContext('2d', { willReadFrequently: true });
        g.drawImage(toast, 0, 0);
        start = opaqueCount(pixels());
        // 한 박자 뒤에 지퍼백 안으로 내려가게 (처음 자리가 먼저 그려져야 움직임이 보인다)
        // (requestAnimationFrame 은 화면이 가려지면 멈춰서 setTimeout 만 쓴다)
        setTimeout(() => {
          if (id !== drawId) return;
          stage.classList.add('is-packed');
          guide.textContent = T.packed;
          take.hidden = false;
        }, 80);
      } catch {
        if (id === drawId) guide.textContent = T.failed;
      }
    },
  };
}
