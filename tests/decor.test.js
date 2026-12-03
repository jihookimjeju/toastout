import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  addSticker, moveSticker, scaleSticker, rotateSticker, removeSticker, bringToFront, cleanDecor,
  MAX_STICKERS, SCALE_MAX, SCALE_MIN,
} from '../js/decor.js';
import { STICKERS } from '../js/stickers.js';
import { BRAND } from '../js/brand.js';

const root = fileURLToPath(new URL('..', import.meta.url));

test('토핑을 붙이면 번호가 겹치지 않고, 연달아 붙여도 자리가 조금씩 다르다', () => {
  let list = addSticker([], 'egg');
  list = addSticker(list, 'ribbon');
  assert.deepEqual(list.map((s) => s.id), [1, 2]);
  assert.notDeepEqual([list[0].x, list[0].y], [list[1].x, list[1].y]);
});

test('없는 토핑이나 가득 찬 판에는 붙지 않는다', () => {
  assert.deepEqual(addSticker([], 'pizza'), []);
  let list = [];
  for (let i = 0; i < MAX_STICKERS + 3; i++) list = addSticker(list, 'heart');
  assert.equal(list.length, MAX_STICKERS);
});

test('옮기면 판 밖으로 나가지 않는다', () => {
  const list = moveSticker(addSticker([], 'egg'), 1, 1.7, -0.3);
  assert.deepEqual([list[0].x, list[0].y], [1, 0]);
});

test('크기는 정해진 범위 안에서만, 돌리기는 360도로 돈다', () => {
  let list = addSticker([], 'egg');
  for (let i = 0; i < 20; i++) list = scaleSticker(list, 1, 1.5);
  assert.equal(list[0].scale, SCALE_MAX);
  for (let i = 0; i < 40; i++) list = scaleSticker(list, 1, 0.5);
  assert.equal(list[0].scale, SCALE_MIN);
  list = rotateSticker(list, 1, 350);
  list = rotateSticker(list, 1, 30);
  assert.equal(list[0].rot, 20);
});

test('빼기와 맨 위로 올리기', () => {
  let list = addSticker(addSticker(addSticker([], 'egg'), 'cheese'), 'ham');
  list = bringToFront(list, 1);
  assert.deepEqual(list.map((s) => s.kind), ['cheese', 'ham', 'egg']);
  list = removeSticker(list, 2);
  assert.deepEqual(list.map((s) => s.kind), ['ham', 'egg']);
});

test('보관했던 값이 이상하면 쓸 수 있는 것만 남긴다', () => {
  const raw = [
    { id: 1, kind: 'egg', x: 0.5, y: 2, scale: 99, rot: -30 },
    { id: 2, kind: 'pizza', x: 0.1, y: 0.1 },
    { id: 'x', kind: 'egg', x: 0, y: 0 },
    null,
  ];
  assert.deepEqual(cleanDecor(raw), [{ id: 1, kind: 'egg', x: 0.5, y: 1, scale: SCALE_MAX, rot: 330 }]);
  assert.deepEqual(cleanDecor('망가진 값'), []);
});

test('토핑 그림 파일이 모두 있고, 계란·소스·리본이 들어 있다', () => {
  for (const s of STICKERS) assert.ok(existsSync(root + s.src), s.src);
  const kinds = STICKERS.map((s) => s.kind);
  for (const k of ['egg', 'ketchup', 'mayo', 'ribbon']) assert.ok(kinds.includes(k), k);
  assert.equal(Object.keys(BRAND.decor.tools).length, 4);
});
