import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PRESS_SECONDS, CRACK_STEPS, press, crackLevel, isBroken,
  seeded, tearLine, halfClip, pull, crumbsAlong, planCrush,
} from '../js/crush.js';
import { crackleClicks } from '../js/crackle.js';

test('꾹 당길수록 힘이 쌓이고, 끝까지 당기면 찢어진다', () => {
  let p = 0;
  p = press(p, PRESS_SECONDS / 2);
  assert.ok(Math.abs(p - 0.5) < 1e-9);
  assert.equal(isBroken(p), false);
  assert.equal(press(p, -1), p); // 시간이 거꾸로 가도 줄지 않는다
  p = press(p, PRESS_SECONDS);
  assert.equal(p, 1); // 1 을 넘지 않는다
  assert.equal(isBroken(p), true);
});

test('찢어지는 단계는 0 에서 CRACK_STEPS 까지', () => {
  assert.equal(crackLevel(0), 0);
  assert.equal(crackLevel(0.39), 1);
  assert.equal(crackLevel(1), CRACK_STEPS);
});

test('같은 씨앗은 같은 수, 다른 씨앗은 다른 수', () => {
  const a = seeded(7), b = seeded(7), c = seeded(8);
  const x = [a(), a(), a()];
  assert.deepEqual(x, [b(), b(), b()]);
  assert.notDeepEqual(x, [c(), c(), c()]);
  assert.ok(x.every((v) => v >= 0 && v < 1));
});

test('찢어지는 선: 위에서 아래까지, 가운데쯤에서 지그재그', () => {
  const line = tearLine(seeded(3), 10);
  assert.equal(line.length, 11);
  assert.equal(line[0][1], 0);
  assert.equal(line.at(-1)[1], 1);
  for (let i = 1; i < line.length; i++) assert.ok(line[i][1] > line[i - 1][1]); // 아래로만
  assert.ok(line.every(([x]) => x > 0.4 && x < 0.6));
  assert.deepEqual(planCrush(3).line, line); // 같은 씨앗 = 같은 선
});

test('왼쪽 · 오른쪽 반 clip-path 는 찢어지는 선을 같이 쓴다 (빈틈 없이 맞물린다)', () => {
  const line = [[0.5, 0], [0.45, 0.5], [0.52, 1]];
  assert.equal(halfClip(line, 'left'), 'polygon(0.00% 0.00%, 50.00% 0.00%, 45.00% 50.00%, 52.00% 100.00%, 0.00% 100.00%)');
  assert.equal(halfClip(line, 'right'), 'polygon(100.00% 0.00%, 50.00% 0.00%, 45.00% 50.00%, 52.00% 100.00%, 100.00% 100.00%)');
});

test('당기는 힘이 셀수록 더 벌어지고, 처음엔 거의 그대로', () => {
  assert.deepEqual(pull(0), { gap: 0, tilt: 0 });
  assert.ok(pull(0.2).gap < 0.2);
  assert.ok(pull(1).gap > pull(0.5).gap);
  assert.ok(pull(1).tilt > pull(0.5).tilt);
});

test('부스러기는 찢어진 선 위에서 시작해 아래로 떨어진다', () => {
  const line = [[0.5, 0], [0.4, 0.5], [0.6, 1]];
  const crumbs = crumbsAlong(line, 30, seeded(1));
  assert.equal(crumbs.length, 30);
  for (const c of crumbs) {
    assert.ok(c.y >= 0 && c.y <= 1);
    assert.ok(c.x >= 0.4 && c.x <= 0.6);
    assert.ok(c.dy > 0);
    assert.ok(Math.abs(c.dx) <= 1);
  }
});

test('바사삭 소리: 세게 부술수록 틱이 촘촘하고, 시간 순서대로, 대부분 작은 틱', () => {
  const soft = crackleClicks(seeded(2), 0.5, 0.1);
  const hard = crackleClicks(seeded(2), 0.5, 1);
  assert.ok(hard.length > soft.length * 2);
  for (let i = 1; i < hard.length; i++) assert.ok(hard[i].t >= hard[i - 1].t);
  assert.ok(hard.every((c) => c.t >= 0 && c.t < 0.5 && c.amp > 0 && c.amp <= 1 && c.decay > 0));
  const loud = hard.filter((c) => c.amp > 0.6).length;
  assert.ok(loud > 0 && loud < hard.length / 3); // 가끔 큰 '딱'
});
