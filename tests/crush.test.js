import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  PRESS_SECONDS, CRACK_STEPS, press, crackLevel, isBroken,
  seeded, rayToEdge, crackAngles, visibleCrack, planCrush, shardClip,
} from '../js/crush.js';

const onEdge = ([x, y]) => [x, y].some((v) => Math.abs(v) < 1e-9 || Math.abs(v - 1) < 1e-9);

test('지긋이 누를수록 힘이 쌓이고, 끝까지 누르면 부서진다', () => {
  let p = 0;
  p = press(p, PRESS_SECONDS / 2);
  assert.ok(Math.abs(p - 0.5) < 1e-9);
  assert.equal(isBroken(p), false);
  assert.equal(press(p, -1), p); // 시간이 거꾸로 가도 줄지 않는다
  p = press(p, PRESS_SECONDS);
  assert.equal(p, 1); // 1 을 넘지 않는다
  assert.equal(isBroken(p), true);
});

test('금 단계는 0 에서 CRACK_STEPS 까지', () => {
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

test('금 끝은 언제나 그림 테두리에 닿는다', () => {
  for (const angle of [0, 0.3, Math.PI / 2, 2, Math.PI, 4, 5.5]) {
    assert.ok(onEdge(rayToEdge([0.3, 0.6], angle)), `angle ${angle}`);
  }
  assert.deepEqual(rayToEdge([0.5, 0.5], 0), [1, 0.5]);
});

test('금 방향은 정렬돼 있고 한 바퀴 안에 고르게 흩어진다', () => {
  const angles = crackAngles(7, seeded(1));
  assert.equal(angles.length, 7);
  for (let i = 1; i < angles.length; i++) assert.ok(angles[i] > angles[i - 1]);
  assert.ok(angles.at(-1) - angles[0] < Math.PI * 2);
});

test('금은 단계에 맞게 조금씩 뻗는다', () => {
  const pts = [[0, 0], [1, 1], [2, 2], [3, 3], [4, 4], [5, 5], [6, 6]];
  assert.deepEqual(visibleCrack(pts, 0), []);
  assert.ok(visibleCrack(pts, 1).length >= 2);
  assert.deepEqual(visibleCrack(pts, CRACK_STEPS), pts);
});

test('조각: 누른 자리에서 시작하고, 꼭짓점 네 개를 빠짐없이 나눠 갖는다', () => {
  const plan = planCrush([0.4, 0.55], 42);
  assert.equal(plan.shards.length, 7);
  assert.deepEqual(plan, planCrush([0.4, 0.55], 42)); // 같은 씨앗 → 같은 모양
  const corners = plan.shards.flatMap((s) => s.points.filter(([x, y]) => (x === 0 || x === 1) && (y === 0 || y === 1)));
  const uniq = new Set(corners.map((c) => c.join()));
  assert.equal(uniq.size, 4);
  for (const s of plan.shards) {
    assert.deepEqual(s.points[0], plan.origin);
    assert.ok(Math.abs(Math.hypot(...s.dir) - 1) < 1e-9);
    assert.ok(s.points.every(([x, y]) => x >= 0 && x <= 1 && y >= 0 && y <= 1));
  }
});

test('조각 넓이를 다 더하면 그림 한 장 (빈틈 · 겹침 없음)', () => {
  const area = (pts) => Math.abs(pts.reduce((s, [x, y], i) => {
    const [nx, ny] = pts[(i + 1) % pts.length];
    return s + x * ny - nx * y;
  }, 0)) / 2;
  for (const [origin, seed] of [[[0.5, 0.5], 1], [[0.1, 0.9], 2], [[0.8, 0.2], 3]]) {
    const total = planCrush(origin, seed).shards.reduce((s, sh) => s + area(sh.points), 0);
    assert.ok(Math.abs(total - 1) < 0.02, `origin ${origin}: ${total}`);
  }
});

test('조각은 CSS clip-path 모양으로 바뀐다', () => {
  assert.equal(shardClip([[0, 0], [1, 0.5], [0.25, 1]]), 'polygon(0.00% 0.00%, 100.00% 50.00%, 25.00% 100.00%)');
});
