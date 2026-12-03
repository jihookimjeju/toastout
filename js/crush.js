// 뿌수기 규칙 (순수 함수 — 화면 없이 테스트한다)
// 누른 자리에서 금이 사방으로 뻗고, 끝까지 누르면 금을 따라 조각조각 부서진다.
// 좌표는 모두 토스트 그림 안의 비율(0~1).

export const PRESS_SECONDS = 2.4; // 이만큼 지긋이 누르면 와작
export const CRACK_STEPS = 5; // 금이 퍼지는 단계 (단계마다 와작 소리)

export const press = (pressure, seconds) => (seconds > 0 ? Math.min(1, pressure + seconds / PRESS_SECONDS) : pressure);
export const crackLevel = (pressure) => Math.min(CRACK_STEPS, Math.floor(pressure * CRACK_STEPS));
export const isBroken = (pressure) => pressure >= 1;

/** 같은 씨앗이면 늘 같은 수를 내는 난수 (같은 금이 다시 그려져도 모양이 바뀌지 않게) */
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp01 = (v) => Math.min(1, Math.max(0, v));

/** origin 에서 angle 방향으로 쏜 선이 그림 테두리와 만나는 점 */
export function rayToEdge([ox, oy], angle) {
  const dx = Math.cos(angle);
  const dy = Math.sin(angle);
  const ts = [];
  if (dx > 1e-9) ts.push((1 - ox) / dx);
  if (dx < -1e-9) ts.push(-ox / dx);
  if (dy > 1e-9) ts.push((1 - oy) / dy);
  if (dy < -1e-9) ts.push(-oy / dy);
  const t = Math.min(...ts.filter((v) => v >= 0));
  return [clamp01(ox + dx * t), clamp01(oy + dy * t)];
}

/** 금이 갈 방향들 (조각 수만큼, 고르지 않게 흩어 놓는다) */
export function crackAngles(count, rand) {
  const base = rand() * Math.PI * 2;
  const step = (Math.PI * 2) / count;
  return Array.from({ length: count }, (_, i) => base + i * step + (rand() - 0.5) * step * 0.6).sort((a, b) => a - b);
}

/** 누른 자리 → 테두리까지 지그재그 금 한 줄 */
export function crackLine(origin, angle, rand, steps = 6) {
  const end = rayToEdge(origin, angle);
  const pts = [origin];
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const jitter = (rand() - 0.5) * 0.06;
    pts.push([
      clamp01(origin[0] + (end[0] - origin[0]) * t - Math.sin(angle) * jitter),
      clamp01(origin[1] + (end[1] - origin[1]) * t + Math.cos(angle) * jitter),
    ]);
  }
  pts.push(end);
  return pts;
}

/** 단계에 맞게 금의 앞부분만 보여 준다 (level / CRACK_STEPS 만큼 뻗는다) */
export function visibleCrack(points, level) {
  const n = Math.max(1, Math.round(((points.length - 1) * level) / CRACK_STEPS));
  return level <= 0 ? [] : points.slice(0, n + 1);
}

// 네모 그림의 꼭짓점 — 조각이 모서리를 품고 있으면 넣어 줘야 빈틈이 없다
const CORNERS = [[1, 1], [0, 1], [0, 0], [1, 0]];

/** 이웃한 두 금 사이가 조각 하나. 조각 = 다각형 꼭짓점 목록 (clip-path 로 자른다) */
export function makeShards(origin, lines, angles) {
  return angles.map((a1, i) => {
    const a2 = i + 1 < angles.length ? angles[i + 1] : angles[0] + Math.PI * 2;
    const inner = [];
    for (const c of CORNERS) {
      let ca = Math.atan2(c[1] - origin[1], c[0] - origin[0]);
      while (ca < a1) ca += Math.PI * 2;
      if (ca < a2) inner.push({ ca, c });
    }
    inner.sort((p, q) => p.ca - q.ca);
    const next = lines[(i + 1) % lines.length];
    const points = [...lines[i], ...inner.map((p) => p.c), ...[...next].reverse()];
    const mid = (a1 + a2) / 2;
    return { points, dir: [Math.cos(mid), Math.sin(mid)] };
  });
}

/** 조각 하나를 CSS clip-path 로 */
export const shardClip = (points) => `polygon(${points.map(([x, y]) => `${(x * 100).toFixed(2)}% ${(y * 100).toFixed(2)}%`).join(', ')})`;

/** 누른 자리 하나로 금과 조각을 한꺼번에 만든다 */
export function planCrush(origin, seed, count = 7) {
  const rand = seeded(seed);
  const o = [clamp01(origin[0]), clamp01(origin[1])];
  const angles = crackAngles(count, rand);
  const lines = angles.map((a) => crackLine(o, a, rand));
  return { origin: o, lines, shards: makeShards(o, lines, angles) };
}
