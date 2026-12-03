// 4. 아웃을 막아 줄 재료 모으기 — 재료 카드를 뒤집어 레시피를 담거나, 직접 써서 담는다.
import { BRAND } from '../brand.js';
import { INGREDIENTS, INGREDIENT_BY_KIND } from '../ingredients.js';
import {
  addToBasket, removeFromBasket, cleanBasket, hasRecipe, countByKind, cleanRecipe, MAX_BASKET, RECIPE_LIMITS,
} from '../basket.js';
import { loadDraft, saveDraft } from '../draft.js';

const DRAFT_KEY = 'toastout:basket';

export function setupGather({ onNext }) {
  const $ = (id) => document.getElementById(id);
  const T = BRAND.gather;
  const grid = $('gather-grid');
  const sheet = $('card-back');
  const form = $('cb-form');
  const next = $('gather-next');

  $('gather-heading').textContent = T.heading;
  $('gather-guide').textContent = T.guide;
  $('basket-empty').textContent = T.basketEmpty;
  $('cb-examples-title').textContent = T.examplesTitle;
  $('cb-mine-title').textContent = T.mineTitle;
  $('cb-when-label').textContent = T.whenLabel;
  $('cb-how-label').textContent = T.howLabel;
  form.elements.when.placeholder = T.whenPlaceholder;
  form.elements.when.maxLength = RECIPE_LIMITS.when;
  form.elements.how.placeholder = T.howPlaceholder;
  form.elements.how.maxLength = RECIPE_LIMITS.how;
  next.textContent = T.next;
  $('back').textContent = T.back;

  let basket = cleanBasket(loadDraft(DRAFT_KEY, { items: [] }).items);
  let open = null; // 지금 뒤집어 본 재료

  const save = (nextBasket) => {
    basket = nextBasket;
    saveDraft(DRAFT_KEY, { items: basket });
    render();
  };

  // 재료 카드 (앞면)
  const cards = INGREDIENTS.map((ing) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ing-card';
    btn.innerHTML = '<img alt=""><span class="ing-name"></span><span class="ing-count"></span>';
    btn.querySelector('img').src = ing.src;
    btn.querySelector('.ing-name').textContent = ing.name;
    btn.addEventListener('click', () => openCard(ing.kind));
    return btn;
  });
  grid.replaceChildren(...cards);

  function openCard(kind) {
    open = kind;
    const ing = INGREDIENT_BY_KIND[kind];
    $('cb-img').src = ing.src;
    $('cb-name').textContent = ing.name;
    $('cb-theme').textContent = ing.theme;
    form.reset();
    sheet.hidden = false;
    sheet.querySelector('.card-back').classList.remove('is-flipped');
    void sheet.offsetWidth; // 애니메이션을 처음부터 다시 돌리기 위해
    sheet.querySelector('.card-back').classList.add('is-flipped');
    render();
  }
  const closeCard = () => {
    open = null;
    sheet.hidden = true;
  };

  function renderExamples() {
    const ing = INGREDIENT_BY_KIND[open];
    const full = basket.length >= MAX_BASKET;
    $('cb-examples').replaceChildren(
      ...ing.examples.map((ex) => {
        const recipe = { kind: open, ...ex, source: 'example' };
        const li = document.createElement('li');
        li.className = 'cb-item';
        li.innerHTML = '<p><span class="cb-when"></span><span class="cb-how"></span></p><button type="button"></button>';
        li.querySelector('.cb-when').textContent = ex.when;
        li.querySelector('.cb-how').textContent = ex.how;
        const btn = li.querySelector('button');
        const taken = hasRecipe(basket, cleanRecipe(recipe));
        btn.textContent = taken ? T.taken : full ? T.full : T.take;
        btn.disabled = taken || full;
        btn.addEventListener('click', () => save(addToBasket(basket, recipe)));
        return li;
      }),
    );
    $('cb-add').textContent = full ? T.full : T.add;
    $('cb-add').disabled = full;
  }

  function render() {
    const counts = countByKind(basket);
    cards.forEach((card, i) => {
      const n = counts[INGREDIENTS[i].kind] ?? 0;
      card.querySelector('.ing-count').textContent = n ? String(n) : '';
      card.classList.toggle('has-some', n > 0);
    });
    $('basket-title').textContent = T.basketTitle(basket.length, MAX_BASKET);
    $('basket-empty').hidden = basket.length > 0;
    $('basket-list').replaceChildren(
      ...basket.map((r, i) => {
        const li = document.createElement('li');
        li.className = 'basket-item';
        li.innerHTML = '<img alt=""><p><span class="cb-when"></span><span class="cb-how"></span></p><button type="button"></button>';
        li.querySelector('img').src = INGREDIENT_BY_KIND[r.kind].src;
        li.querySelector('.cb-when').textContent = r.when;
        li.querySelector('.cb-how').textContent = r.how;
        const btn = li.querySelector('button');
        btn.textContent = T.remove;
        btn.addEventListener('click', () => save(removeFromBasket(basket, i)));
        return li;
      }),
    );
    next.disabled = basket.length === 0;
    if (open) renderExamples();
  }

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    const before = basket;
    save(addToBasket(basket, { kind: open, ...data, source: 'mine' }));
    if (basket !== before) form.reset();
  });
  $('cb-close').addEventListener('click', closeCard);
  sheet.addEventListener('click', (e) => {
    if (e.target === sheet) closeCard(); // 바깥을 누르면 닫기
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !sheet.hidden) closeCard();
  });
  next.addEventListener('click', () => {
    closeCard();
    onNext(basket.map((r) => ({ ...r })));
  });

  render();
}
