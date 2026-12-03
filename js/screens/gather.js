// 4. 아웃을 막아 줄 재료 모으기 — 재료 카드를 뒤집어 레시피를 담거나, 직접 써서 담는다.
import { BRAND } from '../brand.js';
import { INGREDIENTS, INGREDIENT_BY_KIND } from '../ingredients.js';
import {
  addToBasket, removeFromBasket, cleanBasket, hasRecipe, countByKind, cleanRecipe, MAX_BASKET, RECIPE_LIMITS,
} from '../basket.js';
import { loadDraft, saveDraft } from '../draft.js';
import { createCommunity } from '../community.js';
import { shareProblem } from '../shareable.js';

const DRAFT_KEY = 'toastout:basket';

export function setupGather({ onNext, community = createCommunity() }) {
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
  $('cb-others-title').textContent = T.othersTitle;
  $('cb-share-label').textContent = T.shareLabel;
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
  // 모두의 레시피: 재료마다 한 번 불러와 둔다 { status: 'loading' | 'ok' | 'error', items }
  const others = {};
  // 내가 신고한 레시피는 이 브라우저에서 바로 안 보이게
  const reported = new Set(loadDraft('toastout:reported', { ids: [] }).ids.filter(Number.isInteger));

  async function loadOthers(kind, force = false) {
    if (others[kind] && !force) return;
    others[kind] = { status: 'loading', items: others[kind]?.items ?? [] };
    if (open === kind) render();
    try {
      others[kind] = { status: 'ok', items: await community.list(kind) };
    } catch {
      others[kind] = { status: 'error', items: [] };
    }
    if (open === kind) render();
  }

  async function loadCount(add = 0) {
    const el = $('gather-count');
    try {
      const n = (await community.count()) + add;
      el.textContent = T.count(n);
      el.hidden = false;
    } catch {
      el.hidden = true; // 숫자를 못 불러오면 그냥 안 보여 준다
    }
  }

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
    $('cb-msg').textContent = '';
    sheet.hidden = false;
    loadOthers(kind);
    sheet.querySelector('.card-back').classList.remove('is-flipped');
    void sheet.offsetWidth; // 애니메이션을 처음부터 다시 돌리기 위해
    sheet.querySelector('.card-back').classList.add('is-flipped');
    render();
  }
  const closeCard = () => {
    open = null;
    sheet.hidden = true;
  };

  // 레시피 한 줄: 담기 버튼, 모두의 레시피에는 신고 버튼도
  function recipeItem(recipe, full, onReport) {
    const li = document.createElement('li');
    li.className = 'cb-item';
    li.innerHTML = '<p><span class="cb-when"></span><span class="cb-how"></span></p><div class="cb-btns"><button type="button" class="cb-take"></button></div>';
    li.querySelector('.cb-when').textContent = recipe.when;
    li.querySelector('.cb-how').textContent = recipe.how;
    const btn = li.querySelector('.cb-take');
    const taken = hasRecipe(basket, cleanRecipe(recipe));
    btn.textContent = taken ? T.taken : full ? T.full : T.take;
    btn.disabled = taken || full;
    btn.addEventListener('click', () => save(addToBasket(basket, recipe)));
    if (onReport) {
      const rep = document.createElement('button');
      rep.type = 'button';
      rep.className = 'cb-report';
      rep.textContent = T.report;
      rep.addEventListener('click', onReport);
      li.querySelector('.cb-btns').append(rep);
    }
    return li;
  }

  function renderExamples() {
    const ing = INGREDIENT_BY_KIND[open];
    const full = basket.length >= MAX_BASKET;
    $('cb-examples').replaceChildren(
      ...ing.examples.map((ex) => recipeItem({ kind: open, ...ex, source: 'example' }, full)),
    );

    const o = others[open] ?? { status: 'loading', items: [] };
    const visible = o.items.filter((r) => !reported.has(r.id));
    const state = $('cb-others-state');
    state.textContent = o.status === 'loading' ? T.loading : o.status === 'error' ? T.error : visible.length ? '' : T.empty;
    state.hidden = !state.textContent;
    $('cb-others').replaceChildren(
      ...visible.map((r) => recipeItem(r, full, () => reportRecipe(r))),
    );

    $('cb-add').textContent = full ? T.full : T.add;
    $('cb-add').disabled = full;
  }

  async function reportRecipe(recipe) {
    if (!confirm(T.reportConfirm)) return;
    reported.add(recipe.id);
    saveDraft('toastout:reported', { ids: [...reported] });
    render();
    try {
      await community.report(recipe.id);
    } catch {
      /* 서버에 못 보내도 내 화면에서는 이미 숨겼다 */
    }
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

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(form));
    const wantShare = data.share === 'on';
    const msg = $('cb-msg');
    if (wantShare) {
      const problem = shareProblem(data.when, data.how);
      if (problem) {
        msg.textContent = `${problem}. ${T.keepPrivate}`;
        return;
      }
    }
    const recipe = { kind: open, when: data.when, how: data.how, source: 'mine' };
    const before = basket;
    save(addToBasket(basket, recipe));
    if (basket === before) return; // 이미 담았거나 가득 찼다
    form.reset();
    if (!wantShare) {
      msg.textContent = '';
      return;
    }
    const kind = open;
    try {
      await community.share(recipe);
      msg.textContent = T.shared;
      loadOthers(kind, true);
      loadCount();
    } catch {
      msg.textContent = T.sharedOnlyMine;
    }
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
  loadCount();
}
