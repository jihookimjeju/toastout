import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  biteShape, opaqueCount, opaquePoints, nearestPoint, planBite, eatenRatio, isEaten, FINISH_RATIO,
} from '../js/eat.js';

test('한 입 자국: 가장자리에서 안쪽으로 들어간 큰 원 + 안쪽 둘레에만 이빨 자국', () => {
  const c = biteShape([0, 50], [1, 0], 20); // 왼쪽 가장자리에서 오른쪽(안쪽)으로
  assert.deepEqual(c[0], { x: 7, y: 50, r: 20 });
  const teeth = c.slice(1);
  assert.equal(teeth.length, 8);
  for (const t of teeth) {
    assert.ok(t.x > 7, '이빨 자국은 먹는 쪽(안쪽)에만'); // 바깥쪽(빵 밖)에는 없다
    assert.ok(Math.abs(Math.hypot(t.x - 7, t.y - 50) - 18.6) < 1e-9);
    assert.ok(Math.abs(t.r - 3.2) < 1e-9);
  }
  // 위아래로 고르게 (가운데 기준 대칭)
  const ys = teeth.map((t) => t.y - 50).sort((a, b) => a - b);
  ys.forEach((y, i) => assert.ok(Math.abs(y + ys.at(-1 - i)) < 1e-9));
});

test('방향 길이가 0 이어도 망가지지 않는다', () => {
  const c = biteShape([10, 10], [0, 0], 10);
  assert.ok(c.every((x) => Number.isFinite(x.x) && Number.isFinite(x.y)));
});

// 가짜 RGBA 픽셀: alpha 값만 의미 있음
const pixels = (alphas) => Uint8ClampedArray.from(alphas.flatMap((a) => [0, 0, 0, a]));

test('불투명한 점만 센다 (거의 투명한 가장자리는 뺀다)', () => {
  const data = pixels([255, 0, 10, 200, 255, 30]);
  assert.equal(opaqueCount(data, 1), 4);
  assert.equal(opaqueCount(data, 2), 2); // 0, 2, 4 번째만 본다
});

test('불투명한 점 · 비어 있는 점 자리를 x, y 로 돌려준다', () => {
  const data = pixels([0, 255, 0, 0, 0, 255]); // 너비 3: (1,0), (2,1) 만 불투명
  assert.deepEqual(opaquePoints(data, 3, 1), [[1, 0], [2, 1]]);
  assert.deepEqual(opaquePoints(data, 3, 1, 24, false), [[0, 0], [2, 0], [0, 1], [1, 1]]);
});

test('누른 곳에서 가장 가까운 가장자리부터, 누른 쪽으로 베어 문다', () => {
  assert.deepEqual(nearestPoint([[0, 0], [10, 10], [4, 5]], [5, 5]), [4, 5]);
  assert.equal(nearestPoint([], [5, 5]), null);
  const empty = [[0, 40], [0, 50], [0, 60], [100, 50]];
  const { edge, dir } = planBite([20, 50], empty, [50, 50]);
  assert.deepEqual(edge, [0, 50]);
  assert.deepEqual(dir, [20, 0]);
  // 가장자리를 바로 누르면 가운데 쪽으로
  assert.deepEqual(planBite([0, 50], empty, [50, 50]).dir, [50, 0]);
});

test('먹은 비율과 다 먹었는지', () => {
  assert.equal(eatenRatio(100, 100), 0);
  assert.equal(eatenRatio(100, 25), 0.75);
  assert.equal(eatenRatio(100, 0), 1);
  assert.equal(eatenRatio(0, 0), 0); // 그림이 비어 있어도 나눗셈 오류 없이
  assert.equal(eatenRatio(100, 120), 0);
  assert.equal(isEaten(FINISH_RATIO - 0.01), false);
  assert.equal(isEaten(FINISH_RATIO), true);
});
