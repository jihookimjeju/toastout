import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  cleanRecipe, addToBasket, removeFromBasket, cleanBasket, hasRecipe, countByKind, MAX_BASKET, RECIPE_LIMITS,
} from '../js/basket.js';
import { INGREDIENTS } from '../js/ingredients.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const r = (how, kind = 'cheese', when = '지칠 때') => ({ kind, when, how, source: 'mine' });

test('레시피를 다듬는다: 빈칸 정리, 글자 수 자르기, 모르는 출처는 mine', () => {
  const c = cleanRecipe({ kind: 'egg', when: '  잠이   안 올 때 ', how: '가'.repeat(200), source: 'hack' });
  assert.equal(c.when, '잠이 안 올 때');
  assert.equal(c.how.length, RECIPE_LIMITS.how);
  assert.equal(c.source, 'mine');
});

test('없는 재료이거나 "이렇게"가 비면 레시피가 아니다', () => {
  assert.equal(cleanRecipe({ kind: 'pizza', how: '먹기' }), null);
  assert.equal(cleanRecipe({ kind: 'egg', when: '언제', how: '   ' }), null);
  assert.equal(cleanRecipe(null), null);
});

test('같은 레시피는 한 번만, 바구니는 정해진 만큼만 담긴다', () => {
  let b = addToBasket([], r('낮잠'));
  b = addToBasket(b, r('  낮잠 '));
  assert.equal(b.length, 1);
  assert.ok(hasRecipe(b, cleanRecipe(r('낮잠'))));
  for (let i = 0; i < 20; i++) b = addToBasket(b, r(`쉬기 ${i}`));
  assert.equal(b.length, MAX_BASKET);
});

test('빼기와 재료별 개수', () => {
  let b = [r('a'), r('b', 'egg'), r('c', 'egg')].reduce(addToBasket, []);
  assert.deepEqual(countByKind(b), { cheese: 1, egg: 2 });
  b = removeFromBasket(b, 1);
  assert.deepEqual(b.map((x) => x.how), ['a', 'c']);
});

test('보관했던 바구니가 망가져 있어도 쓸 수 있는 것만 남긴다', () => {
  assert.deepEqual(cleanBasket('x'), []);
  const b = cleanBasket([r('a'), { kind: 'pizza', how: 'b' }, r('a'), null]);
  assert.deepEqual(b.map((x) => x.how), ['a']);
});

test('재료마다 그림 · 뜻 · 예시 레시피가 있고, 예시는 그대로 담을 수 있다', () => {
  for (const ing of INGREDIENTS) {
    assert.ok(existsSync(root + ing.src), ing.src);
    assert.ok(ing.theme, ing.kind);
    assert.ok(ing.examples.length >= 2, ing.kind);
    for (const ex of ing.examples) assert.ok(cleanRecipe({ kind: ing.kind, ...ex, source: 'example' }), ex.how);
  }
});

test('뺀 재료(사과 슬라이스, 예전 이름 crab-stick)가 바구니에 남아 있으면 버린다', () => {
  assert.equal(cleanRecipe({ kind: 'crab-stick', when: '', how: '웃긴 영상 보기' }), null);
});
