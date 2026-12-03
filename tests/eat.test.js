import { test } from 'node:test';
import assert from 'node:assert/strict';
import { biteShape, opaqueCount, opaquePoints, eatenRatio, isEaten, FINISH_RATIO } from '../js/eat.js';

test('한 입 자국 = 가운데 큰 원 + 둘레의 이빨 자국 원들', () => {
  const c = biteShape(100, 50, 20, () => 0.5);
  assert.deepEqual(c[0], { x: 100, y: 50, r: 20 });
  assert.equal(c.length, 10);
  for (const t of c.slice(1)) {
    const d = Math.hypot(t.x - 100, t.y - 50);
    assert.ok(d > 18 && d <= 20, `거리 ${d}`); // 큰 원 테두리 근처
    assert.ok(t.r < 20 * 0.31); // 작은 원
  }
});

// 가짜 RGBA 픽셀: alpha 값만 의미 있음
const pixels = (alphas) => Uint8ClampedArray.from(alphas.flatMap((a) => [0, 0, 0, a]));

test('불투명한 점만 센다 (거의 투명한 가장자리는 뺀다)', () => {
  const data = pixels([255, 0, 10, 200, 255, 30]);
  assert.equal(opaqueCount(data, 1), 4);
  assert.equal(opaqueCount(data, 2), 2); // 0, 2, 4 번째만 본다
});

test('불투명한 점 자리를 x, y 로 돌려준다', () => {
  const data = pixels([0, 255, 0, 0, 0, 255]); // 너비 3: (1,0), (2,1)
  assert.deepEqual(opaquePoints(data, 3, 1), [[1, 0], [2, 1]]);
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
