import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  newBake, heat, flip, levelOf, isBurnt, overall, canFinish, breadFilter, HEAT_PER_SEC, BURNT, LEVELS,
} from '../js/bake.js';
import { BRAND } from '../js/brand.js';

test('누르는 동안 아래에 닿은 면만 구워진다', () => {
  let s = heat(newBake(), 2);
  assert.equal(s.front, 2 * HEAT_PER_SEC);
  assert.equal(s.back, 0);
  s = heat(flip(s), 1);
  assert.equal(s.back, HEAT_PER_SEC);
  assert.equal(s.flips, 1);
});

test('시간이 이상하면 굽지 않는다', () => {
  const s = newBake();
  assert.equal(heat(s, -1), s);
  assert.equal(heat(s, NaN), s);
});

test('구움 정도 이름: 생빵 → 노릇노릇 → BURN OUT', () => {
  assert.equal(levelOf(0).key, 'raw');
  assert.equal(levelOf(50).name, '노릇노릇');
  assert.equal(levelOf(BURNT).key, 'burnt');
});

test('한 면이라도 100 에 닿으면 탄다, 계속 눌러도 끝없이 오르지 않는다', () => {
  let s = newBake();
  for (let i = 0; i < 100; i++) s = heat(s, 1);
  assert.ok(isBurnt(s));
  assert.ok(s.front <= 110);
  assert.equal(overall(s).level.key, 'burnt');
});

test('나의 구움 정도는 두 면의 평균이고, 양쪽 다 구워야 끝낼 수 있다', () => {
  let s = heat(newBake(), 4); // 앞면 64
  assert.equal(canFinish(s), false);
  s = heat(flip(s), 2); // 뒷면 32
  assert.equal(canFinish(s), true);
  assert.deepEqual([overall(s).doneness, overall(s).level.key], [48, 'golden']);
});

test('많이 구울수록 빵 색이 어두워진다', () => {
  const bright = (d) => Number(breadFilter(d).match(/brightness\(([\d.]+)\)/)[1]);
  assert.ok(bright(0) > bright(50));
  assert.ok(bright(50) > bright(100));
});

test('구움 정도마다 건네는 한마디가 있다', () => {
  for (const l of LEVELS) assert.ok(BRAND.bake.notes[l.key], l.key);
});

test('버터는 굽기 시작하면 금방 녹고, 다 녹으면 그대로', async () => {
  const { butterMelt, BUTTER_MELT_AT } = await import('../js/bake.js');
  let s = newBake();
  assert.equal(butterMelt(s), 0);
  s = heat(s, 1);
  const a = butterMelt(s);
  assert.ok(a > 0 && a < 1);
  s = heat(flip(s), BUTTER_MELT_AT); // 뒷면까지 오래 구워도
  assert.equal(butterMelt(s), 1); // 1 을 넘지 않는다
});
