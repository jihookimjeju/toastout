import { test } from 'node:test';
import assert from 'node:assert/strict';
import { TOP_BREAD, toggleLayer, moveLayer, cleanOrder, layerPlace, drawLucky, LUCKY_CHANCE, LAYER_SIZE } from '../js/stack.js';
import { LUCKY_PHRASES } from '../js/lucky.js';
import { INGREDIENTS } from '../js/ingredients.js';

test('누르면 올리고, 다시 누르면 내린다 (올린 순서 유지)', () => {
  let order = toggleLayer([], 2);
  order = toggleLayer(order, 0);
  assert.deepEqual(order, [2, 0]);
  assert.deepEqual(toggleLayer(order, 2), [0]);
});

test('바구니가 줄면 없는 번호와 겹친 번호는 지운다', () => {
  assert.deepEqual(cleanOrder([3, 0, 0, 5, -1, 1.5], 4), [3, 0]);
});

test('같은 순서면 늘 같은 자리에 놓이고, 재료마다 크기가 있다', () => {
  assert.deepEqual(layerPlace(1, 'egg'), layerPlace(1, 'egg'));
  assert.notDeepEqual(layerPlace(0, 'egg'), layerPlace(1, 'egg'));
  for (const ing of INGREDIENTS) assert.ok(LAYER_SIZE[ing.kind], ing.kind);
  assert.equal(layerPlace(30, 'unknown').size, 0.5);
});

test('행운 토스트는 확률보다 낮게 뽑히면 나오고, 문구가 함께 온다', () => {
  const seq = (...xs) => () => xs.shift();
  assert.deepEqual(drawLucky(LUCKY_PHRASES, seq(LUCKY_CHANCE)), { lucky: false, phrase: '' });
  const hit = drawLucky(LUCKY_PHRASES, seq(0.01, 0.999));
  assert.equal(hit.lucky, true);
  assert.equal(hit.phrase, LUCKY_PHRASES.at(-1));
  assert.equal(drawLucky([], () => 0).lucky, false);
});

test('럭키 문구는 넉넉하고, 비어 있거나 겹치지 않는다', () => {
  assert.ok(LUCKY_PHRASES.length >= 15);
  assert.equal(new Set(LUCKY_PHRASES).size, LUCKY_PHRASES.length);
  for (const p of LUCKY_PHRASES) assert.ok(p.trim().length > 0 && p.length <= 40, p);
});

test('쌓은 순서를 한 칸씩 위아래로 바꾼다 (끝에서는 그대로)', () => {
  const order = [4, 1, 2]; // 맨 아래 4, 맨 위 2
  assert.deepEqual(moveLayer(order, 0, 1), [1, 4, 2]);
  assert.deepEqual(moveLayer(order, 2, -1), [4, 2, 1]);
  assert.equal(moveLayer(order, 2, 1), order);
  assert.equal(moveLayer(order, 0, -1), order);
  assert.deepEqual(order, [4, 1, 2]); // 원래 배열은 건드리지 않는다
});

test('샌드위치 윗빵은 아랫빵과 같은 크기로, 살짝 비켜 얹는다 (속 재료가 보이게)', () => {
  assert.equal(TOP_BREAD.size, 1);
  assert.ok(Math.abs(TOP_BREAD.dx) + Math.abs(TOP_BREAD.dy) > 0);
  assert.ok(Math.abs(TOP_BREAD.dx) <= 25 && Math.abs(TOP_BREAD.dy) <= 25);
});

test('잼은 빵 위에 올릴 때 짜 올린 모양 그림을 쓰고, 다른 재료는 카드 그림 그대로', async () => {
  const { layerSrc, INGREDIENT_BY_KIND } = await import('../js/ingredients.js');
  assert.match(layerSrc('jam'), /jam-squeeze\.svg$/);
  assert.notEqual(layerSrc('jam'), INGREDIENT_BY_KIND.jam.src);
  assert.equal(layerSrc('egg'), INGREDIENT_BY_KIND.egg.src);
});
