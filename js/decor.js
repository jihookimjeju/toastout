// 토스트 꾸미기의 규칙 (순수 함수 — 화면 없이 테스트한다)
// 스티커 하나 = { id, kind, x, y, scale, rot }. x·y 는 꾸미기 판 안의 비율(0~1)이라 화면 크기가 달라도 같은 자리.
import { STICKER_BY_KIND } from './stickers.js';

export const MAX_STICKERS = 15; // 너무 많으면 토스트가 안 보여서
export const SCALE_MIN = 0.4;
export const SCALE_MAX = 2.5;

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const round = (v) => Math.round(v * 1000) / 1000;

/** 새 스티커를 토스트 가운데 근처에 붙인다. 여러 개를 연달아 붙여도 겹치지 않게 조금씩 비켜 놓는다. */
export function addSticker(list, kind) {
  if (!STICKER_BY_KIND[kind] || list.length >= MAX_STICKERS) return list;
  const n = list.length;
  const id = Math.max(0, ...list.map((s) => s.id)) + 1;
  const offset = ((n % 5) - 2) * 0.06;
  return [...list, { id, kind, x: round(0.5 + offset), y: round(0.45 + offset / 2), scale: 1, rot: 0 }];
}

const update = (list, id, fn) => list.map((s) => (s.id === id ? fn(s) : s));

export const moveSticker = (list, id, x, y) =>
  update(list, id, (s) => ({ ...s, x: round(clamp(x, 0, 1)), y: round(clamp(y, 0, 1)) }));

export const scaleSticker = (list, id, factor) =>
  update(list, id, (s) => ({ ...s, scale: round(clamp(s.scale * factor, SCALE_MIN, SCALE_MAX)) }));

export const rotateSticker = (list, id, deg) =>
  update(list, id, (s) => ({ ...s, rot: (((s.rot + deg) % 360) + 360) % 360 }));

export const removeSticker = (list, id) => list.filter((s) => s.id !== id);

/** 맨 위로 올린다 (나중에 붙인 것이 위에 그려진다) */
export const bringToFront = (list, id) => {
  const target = list.find((s) => s.id === id);
  return target ? [...list.filter((s) => s.id !== id), target] : list;
};

/** 브라우저에 보관했던 값처럼 믿을 수 없는 값을 검사해서 쓸 수 있는 것만 남긴다 */
export function cleanDecor(raw) {
  if (!Array.isArray(raw)) return [];
  const ok = (v) => typeof v === 'number' && Number.isFinite(v);
  return raw
    .filter((s) => s && STICKER_BY_KIND[s.kind] && ok(s.id) && ok(s.x) && ok(s.y))
    .slice(0, MAX_STICKERS)
    .map((s) => ({
      id: s.id,
      kind: s.kind,
      x: clamp(s.x, 0, 1),
      y: clamp(s.y, 0, 1),
      scale: ok(s.scale) ? clamp(s.scale, SCALE_MIN, SCALE_MAX) : 1,
      rot: ok(s.rot) ? ((s.rot % 360) + 360) % 360 : 0,
    }));
}
