// 5. 쌓기 — 담아 온 재료를 눌러 구운 빵 위에 올린다. 완성하면 가끔 행운 토스트가 섞여 나온다.
import { BRAND } from '../brand.js';
import { ART } from '../art.js';
import { INGREDIENT_BY_KIND } from '../ingredients.js';
import { breadFilter } from '../bake.js';
import { toggleLayer, cleanOrder, layerPlace, drawLucky } from '../stack.js';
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
  $('lucky-title').textContent = T.luckyTitle;
  $('lucky-hint').textContent = T.luckyHint;
  $('lucky-img').src = ART.luckyToast;
  $('lucky-next').textContent = T.luckyNext;
  bread.src = ART.bread;

  let recipes = [];
  let order = [];
  let result = null;

  function render() {
    // 빵 위 재료: 올린 순서대로 겹친다 (나중 것이 위)
    board.querySelectorAll('.layer').forEach((el) => el.remove());
    order.forEach((index, position) => {
      const r = recipes[index];
      const p = layerPlace(position, r.kind);
      const img = document.createElement('img');
      img.className = 'layer';
      img.src = INGREDIENT_BY_KIND[r.kind].src;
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
    $('stack-picked').textContent = T.picked(order.length, recipes.length);
    done.disabled = order.length === 0;
  }

  function toggle(index) {
    order = toggleLayer(order, index);
    render();
  }

  const finish = () => {
    lucky.hidden = true;
    onNext({ layers: order.map((i) => recipes[i]), lucky: result });
  };

  done.addEventListener('click', () => {
    result = drawLucky(LUCKY_PHRASES);
    if (!result.lucky) return finish();
    // 행운 토스트: 앞면부터 보여 주고, 눌러야 뒤집힌다
    $('lucky-phrase').textContent = result.phrase;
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
      bread.style.filter = breadFilter(bake?.doneness ?? 50);
      render();
    },
  };
}
