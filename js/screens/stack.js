// 5. 쌓기 — 담아 온 재료를 눌러 구운 빵 위에 올린다. 완성하면 행운 토스트가 나와 럭키 문구를 보여 준다.
import { BRAND } from '../brand.js';
import { ART } from '../art.js';
import { INGREDIENT_BY_KIND, layerSrc } from '../ingredients.js';
import { breadFilter } from '../bake.js';
import { TOP_BREAD, toggleLayer, moveLayer, cleanOrder, layerPlace, drawLucky } from '../stack.js';
import { LUCKY_PHRASES } from '../lucky.js';
import { playFlip } from '../sound.js';

export function setupStack({ onNext, onBack }) {
  const $ = (id) => document.getElementById(id);
  const T = BRAND.stack;
  const board = $('stack-board');
  const bread = $('stack-bread');
  const tray = $('stack-tray');
  const done = $('stack-done');
  const lucky = $('lucky');
  const flipCard = $('lucky-flip');

  $('stack-heading').textContent = T.heading;
  $('stack-guide').textContent = T.guide;
  done.textContent = T.done;
  $('stack-back').textContent = T.back;
  $('stack-order-title').textContent = T.orderTitle;
  $('lucky-title').textContent = T.luckyTitle;
  $('lucky-hint').textContent = T.luckyHint;
  $('lucky-img').src = ART.luckyToast;
  $('lucky-next').textContent = T.luckyNext;
  bread.src = ART.bread;

  let recipes = [];
  let order = [];
  let result = null;
  let sandwich = false;
  let breadLook = '';
  const lidBtn = $('stack-lid');

  function render() {
    // 빵 위 재료: 올린 순서대로 겹친다 (나중 것이 위)
    board.querySelectorAll('.layer').forEach((el) => el.remove());
    order.forEach((index, position) => {
      const r = recipes[index];
      const p = layerPlace(position, r.kind);
      const img = document.createElement('img');
      img.className = 'layer';
      img.src = layerSrc(r.kind);
      img.alt = INGREDIENT_BY_KIND[r.kind].name;
      img.draggable = false;
      img.style.width = `${p.size * 100}%`;
      img.style.left = `${50 + p.dx}%`;
      img.style.top = `${50 + p.dy}%`;
      img.style.transform = `translate(-50%, -50%) rotate(${p.rot}deg)`;
      img.addEventListener('click', () => toggle(index)); // 다시 누르면 내린다
      board.append(img);
    });

    // 아래 재료 줄: 레시피와 함께, 올린 것은 표시
    tray.replaceChildren(
      ...recipes.map((r, index) => {
        const li = document.createElement('li');
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'stack-item' + (order.includes(index) ? ' is-on' : '');
        btn.setAttribute('aria-pressed', String(order.includes(index)));
        btn.innerHTML = '<img alt=""><span class="cb-when"></span><span class="cb-how"></span>';
        btn.querySelector('img').src = INGREDIENT_BY_KIND[r.kind].src;
        btn.querySelector('.cb-when').textContent = r.when;
        btn.querySelector('.cb-how').textContent = r.how;
        btn.addEventListener('click', () => toggle(index));
        li.append(btn);
        return li;
      }),
    );
    // 샌드위치: 재료 위에 빵 한 장을 비켜 얹는다
    if (sandwich) {
      const lid = document.createElement('img');
      lid.className = 'layer lid';
      lid.src = ART.bread;
      lid.alt = '위에 얹은 빵';
      lid.draggable = false;
      lid.style.width = `${TOP_BREAD.size * 100}%`;
      lid.style.left = `${50 + TOP_BREAD.dx}%`;
      lid.style.top = `${50 + TOP_BREAD.dy}%`;
      lid.style.transform = `translate(-50%, -50%) rotate(${TOP_BREAD.rot}deg)`;
      lid.style.filter = breadLook;
      lid.addEventListener('click', toggleLid);
      board.append(lid);
    }
    lidBtn.textContent = sandwich ? T.lidOff : T.lidOn;
    lidBtn.setAttribute('aria-pressed', String(sandwich));
    lidBtn.hidden = order.length === 0;
    renderOrder();
    $('stack-picked').textContent = T.picked(order.length, recipes.length);
    done.disabled = order.length === 0;
  }

  // 쌓은 순서 목록: 사람 눈에는 맨 위층이 위에 오도록 거꾸로 보여 준다
  function renderOrder() {
    $('stack-order-box').hidden = order.length < 2;
    const rows = order.map((index, at) => {
      const ing = INGREDIENT_BY_KIND[recipes[index].kind];
      const li = document.createElement('li');
      li.className = 'stack-order-row';
      li.innerHTML = '<img alt=""><span class="so-name"></span><button type="button" class="so-up"></button><button type="button" class="so-down"></button>';
      li.querySelector('img').src = ing.src;
      li.querySelector('.so-name').textContent = ing.name;
      const up = li.querySelector('.so-up');
      const down = li.querySelector('.so-down');
      up.textContent = `▲ ${T.up}`;
      down.textContent = `▼ ${T.down}`;
      up.setAttribute('aria-label', T.upLabel(ing.name));
      down.setAttribute('aria-label', T.downLabel(ing.name));
      up.disabled = at === order.length - 1;
      down.disabled = at === 0;
      up.addEventListener('click', () => move(at, 1));
      down.addEventListener('click', () => move(at, -1));
      return li;
    });
    $('stack-order').replaceChildren(...rows.reverse());
  }

  function move(at, delta) {
    order = moveLayer(order, at, delta);
    render();
    // 다시 그려도 같은 재료의 같은 버튼에 초점을 남겨 키보드로 이어서 옮길 수 있게
    const row = $('stack-order').children[order.length - 1 - (at + delta)];
    row?.querySelector(delta > 0 ? '.so-up' : '.so-down')?.focus();
  }

  function toggleLid() {
    sandwich = !sandwich;
    if (sandwich) playFlip();
    render();
  }
  lidBtn.addEventListener('click', toggleLid);

  function toggle(index) {
    order = toggleLayer(order, index);
    render();
  }

  const finish = () => {
    lucky.hidden = true;
    onNext({ layers: order.map((i) => recipes[i]), sandwich: sandwich && order.length > 0, lucky: result });
  };

  done.addEventListener('click', () => {
    result = drawLucky(LUCKY_PHRASES);
    if (!result.lucky) return finish();
    // 행운 토스트: 앞면부터 보여 주고, 눌러야 뒤집힌다
    $('lucky-phrase').textContent = result.phrase;
    // 손글씨 문구는 길이가 제각각이라, 긴 문구는 글씨를 줄여 카드 안에 다 들어가게
    flipCard.querySelector('.lucky-back').dataset.size = result.phrase.length > 60 ? 'long' : result.phrase.length > 32 ? 'mid' : '';
    flipCard.classList.remove('is-flipped');
    $('lucky-next').hidden = true;
    $('lucky-hint').hidden = false;
    lucky.hidden = false;
  });
  flipCard.addEventListener('click', () => {
    if (flipCard.classList.contains('is-flipped')) return;
    playFlip();
    flipCard.classList.add('is-flipped');
    $('lucky-hint').hidden = true;
    $('lucky-next').hidden = false;
  });
  $('lucky-next').addEventListener('click', finish);
  $('stack-back').addEventListener('click', onBack);

  return {
    /** 화면에 들어올 때마다 지금 바구니와 구움 정도로 다시 그린다 */
    show({ recipes: nextRecipes, bake }) {
      recipes = nextRecipes;
      order = cleanOrder(order, recipes.length);
      if (order.length === 0) order = recipes.map((_, i) => i).slice(0, 1); // 첫 재료 하나는 미리 올려 두어 어떻게 하는지 보이게
      breadLook = breadFilter(bake?.doneness ?? 50);
      bread.style.filter = breadLook;
      render();
    },
  };
}
