// 재료 바구니 규칙 (순수 함수 — 화면 없이 테스트한다)
// 레시피 하나 = { kind(재료), when(이럴 때), how(이렇게), source('example' | 'mine' | 'others') }
import { INGREDIENT_BY_KIND } from './ingredients.js';

export const RECIPE_LIMITS = { when: 40, how: 80 };
export const MAX_BASKET = 8; // 토스트 한 장에 올릴 수 있을 만큼만
const SOURCES = ['example', 'mine', 'others'];

const cut = (v, max) => [...(typeof v === 'string' ? v : '').trim().replace(/\s+/g, ' ')].slice(0, max).join('');

/** 믿을 수 없는 값을 다듬는다. 쓸 수 없으면 null. */
export function cleanRecipe(raw) {
  if (!raw || !INGREDIENT_BY_KIND[raw.kind]) return null;
  const when = cut(raw.when, RECIPE_LIMITS.when);
  const how = cut(raw.how, RECIPE_LIMITS.how);
  if (!how) return null; // '이렇게'는 꼭 있어야 레시피다
  return { kind: raw.kind, when, how, source: SOURCES.includes(raw.source) ? raw.source : 'mine' };
}

const same = (a, b) => a.kind === b.kind && a.when === b.when && a.how === b.how;

export const hasRecipe = (basket, recipe) => basket.some((r) => same(r, recipe));

/** 담는다. 같은 레시피를 두 번 담지 않고, 가득 차면 그대로. */
export function addToBasket(basket, raw) {
  const recipe = cleanRecipe(raw);
  if (!recipe || basket.length >= MAX_BASKET || hasRecipe(basket, recipe)) return basket;
  return [...basket, recipe];
}

export const removeFromBasket = (basket, index) => basket.filter((_, i) => i !== index);

/** 브라우저에 보관했던 바구니를 검사해서 쓸 수 있는 것만 남긴다 */
export function cleanBasket(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.reduce((basket, r) => addToBasket(basket, r), []);
}

/** 재료별로 몇 개 담았는지 (카드에 숫자 표시용) */
export function countByKind(basket) {
  const counts = {};
  for (const r of basket) counts[r.kind] = (counts[r.kind] ?? 0) + 1;
  return counts;
}
