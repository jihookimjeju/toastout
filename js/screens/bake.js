// 3. 굽기 — 꾹 누르는 동안 구워지고, 뒤집개로 뒤집는다. 구움 정도 = 지금의 나의 지친 정도.
import { BRAND } from '../brand.js';
import { ART } from '../art.js';
import { newBake, heat, flip, overall, levelOf, isBurnt, canFinish, breadFilter, butterMelt } from '../bake.js';
import { createSizzle, playFlip } from '../sound.js';

export function setupBake({ onNext, onBack }) {
  const $ = (id) => document.getElementById(id);
  const T = BRAND.bake;
  const bread = $('bake-bread');
  const pan = $('bake-pan');
  const hold = $('bake-hold');
  const flipBtn = $('bake-flip');
  const done = $('bake-done');
  const burnt = $('burnt');
  const sizzle = createSizzle();

  $('bake-heading').textContent = T.heading;
  $('bake-guide').textContent = T.guide;
  $('bake-pan-img').src = ART.pan;
  $('bake-spatula').src = ART.spatula;
  bread.src = ART.bread;
  $('pan-butter').src = ART.panButter;
  hold.textContent = T.hold;
  flipBtn.textContent = T.flip;
  done.textContent = T.done;
  $('bake-back-btn').textContent = T.backToMe;
  $('burnt-title').textContent = T.burntTitle;
  $('burnt-text').textContent = T.burntText;
  $('burnt-retry').textContent = T.retry;
  $('burnt-keep').textContent = T.keep;

  let state = newBake();
  let pressing = false;
  let flipping = false;
  let last = 0;

  function render() {
    // 그림에는 지금 위로 보이는 면(= 아래에 닿지 않은 면)이 아니라, 방금까지 굽던 면을 보여 준다.
    // 뒤집으면 반대 면 색으로 바뀌어서 "뒤집었다"는 느낌이 난다.
    bread.style.filter = breadFilter(state[state.side]);
    for (const side of ['front', 'back']) {
      const pill = $(`bake-${side}`);
      pill.textContent = `${T[side]} · ${levelOf(state[side]).name}`;
      pill.classList.toggle('is-now', state.side === side);
    }
    const { level } = overall(state);
    $('bake-note').textContent = canFinish(state) ? T.notes[level.key] : T.needFlip;
    done.disabled = !canFinish(state);
    pan.classList.toggle('is-hot', pressing);
    // 버터: 녹을수록 덩어리는 작아지고, 웅덩이는 넓게 퍼진다 (CSS 가 이 값으로 크기를 정한다)
    pan.style.setProperty('--melt', butterMelt(state).toFixed(2));
  }

  // 누르는 동안 50ms 마다 굽는다 (화면 그리기 주기에 묶지 않아야 창이 가려져도 똑같이 구워진다)
  let timer = null;
  function tick() {
    if (!pressing) return;
    const now = performance.now();
    // 다른 탭에 다녀오면 시간이 한꺼번에 흘러 바로 타 버리므로, 한 번에 0.1초까지만 굽는다
    const seconds = Math.min(0.1, (now - last) / 1000);
    last = now;
    state = heat(state, seconds);
    render();
    if (isBurnt(state)) {
      stopPress();
      burnt.hidden = false;
    }
  }

  function startPress(e) {
    if (pressing || flipping || !burnt.hidden) return;
    e?.preventDefault();
    pressing = true;
    last = performance.now();
    sizzle.start();
    render();
    timer = setInterval(tick, 50);
  }
  function stopPress() {
    if (!pressing) return;
    pressing = false;
    clearInterval(timer);
    sizzle.stop();
    render();
  }

  // 버튼이든 프라이팬이든 꾹 누르는 동안 굽는다 (손가락·마우스·키보드)
  for (const el of [hold, pan]) {
    el.addEventListener('pointerdown', startPress);
    el.addEventListener('pointerup', stopPress);
    el.addEventListener('pointerleave', stopPress);
    el.addEventListener('pointercancel', stopPress);
    el.addEventListener('contextmenu', (e) => e.preventDefault()); // 길게 누를 때 뜨는 메뉴 막기
  }
  hold.addEventListener('keydown', (e) => {
    if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) startPress(e);
  });
  hold.addEventListener('keyup', stopPress);
  hold.addEventListener('blur', stopPress);

  flipBtn.addEventListener('click', () => {
    if (flipping) return;
    stopPress();
    flipping = true;
    pan.classList.add('is-flipping');
    playFlip();
    // 빵이 공중에 떠 있는 한가운데에서 면을 바꾼다
    setTimeout(() => {
      state = flip(state);
      render();
    }, 300);
    setTimeout(() => {
      pan.classList.remove('is-flipping');
      flipping = false;
    }, 650);
  });

  const finish = () => {
    burnt.hidden = true;
    const { doneness, level } = overall(state);
    onNext({ ...state, doneness, level: level.key, levelName: level.name });
  };
  done.addEventListener('click', finish);
  $('burnt-keep').addEventListener('click', finish);
  $('burnt-retry').addEventListener('click', () => {
    state = newBake();
    burnt.hidden = true;
    render();
  });
  $('bake-back-btn').addEventListener('click', () => {
    stopPress();
    onBack();
  });

  render();

  // 재료 화면에서 '다시 굽기'로 돌아오면 새 빵으로 시작한다
  return {
    reset() {
      stopPress();
      state = newBake();
      burnt.hidden = true;
      render();
    },
  };
}
