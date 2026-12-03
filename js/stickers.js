// 토스트 꾸미기에 쓰는 토핑 스티커 목록.
// 재료 그림은 손그림(assets/*.webp), 리본·소스처럼 손그림에 없는 것은 assets/stickers/*.svg.
// size: 꾸미기 판 너비에 대한 기본 크기 비율
import { ART } from './art.js';

const svg = (name) => `assets/stickers/${name}.svg`;

export const STICKERS = [
  { kind: 'egg', label: '계란', src: ART.egg, size: 0.42 },
  { kind: 'cheese', label: '치즈', src: ART.cheese, size: 0.36 },
  { kind: 'ketchup', label: '케첩', src: svg('ketchup'), size: 0.42 },
  { kind: 'mayo', label: '마요', src: svg('mayo'), size: 0.42 },
  { kind: 'ribbon', label: '리본', src: svg('ribbon'), size: 0.3 },
  { kind: 'crown', label: '왕관', src: svg('crown'), size: 0.3 },
  { kind: 'blush', label: '볼터치', src: svg('blush'), size: 0.36 },
  { kind: 'heart', label: '하트', src: svg('heart'), size: 0.18 },
  { kind: 'sparkle', label: '반짝', src: svg('sparkle'), size: 0.2 },
  { kind: 'sweat', label: '땀방울', src: svg('sweat'), size: 0.13 },
  { kind: 'butter', label: '버터', src: ART.butter, size: 0.24 },
  { kind: 'tomato', label: '토마토', src: ART.tomato, size: 0.3 },
  { kind: 'basil', label: '바질', src: ART.basil, size: 0.2 },
  { kind: 'ham', label: '햄', src: ART.ham, size: 0.32 },
];

export const STICKER_BY_KIND = Object.fromEntries(STICKERS.map((s) => [s.kind, s]));
