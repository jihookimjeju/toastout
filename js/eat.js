// 먹기 규칙 (순수 함수 — 화면 없이 테스트한다)
// 진짜 한 입처럼: 누른 곳에서 가장 가까운 가장자리(빵 테두리나 이미 먹은 자리)부터 안쪽으로 베어 문다.
// 베어 문 자국 = 가장자리에 걸친 큰 원 + 안쪽 둘레에 나란히 찍힌 이빨 자국(작은 원 몇 개).
// 얼마나 먹었는지는 그림에서 아직 남은(불투명한) 점의 수로 잰다.

export const BITE_RADIUS = 0.13; // 한 입 크기 (토스트 그림 너비 대비)
export const FINISH_RATIO = 0.8; // 이만큼 먹으면 다 먹은 것으로 (부스러기까지 다 누르긴 힘드니까)
const TEETH = 8; // 앞니 자국 수 (작고 촘촘하게 — 크면 구름 모양처럼 보인다)
const TEETH_SPREAD = (Math.PI * 2) / 3; // 이빨 자국이 찍히는 폭 (안쪽 방향 기준 ±60°)

/**
 * 한 입 자국: 지울 원들의 목록.
 * edge = 베어 물기 시작하는 가장자리 점, dir = 안쪽(먹을 쪽) 방향, r = 한 입 크기.
 */
export function biteShape(edge, dir, r) {
  const len = Math.hypot(dir[0], dir[1]) || 1;
  const [ux, uy] = [dir[0] / len, dir[1] / len];
  // 입 가운데는 가장자리에서 조금 안쪽 — 반달 모양으로 베어 물린다
  const cx = edge[0] + ux * r * 0.35;
  const cy = edge[1] + uy * r * 0.35;
  const circles = [{ x: cx, y: cy, r }];
  const base = Math.atan2(uy, ux);
  for (let i = 0; i < TEETH; i++) {
    const a = base - TEETH_SPREAD / 2 + (TEETH_SPREAD * i) / (TEETH - 1);
    circles.push({ x: cx + Math.cos(a) * r * 0.93, y: cy + Math.sin(a) * r * 0.93, r: r * 0.16 });
  }
  return circles;
}

/** 캔버스 픽셀(RGBA)에서 불투명한 점 세기. stride 칸마다 하나씩만 봐서 빠르게 */
export function opaqueCount(data, stride = 4, threshold = 24) {
  let n = 0;
  for (let i = 3; i < data.length; i += 4 * stride) if (data[i] > threshold) n++;
  return n;
}

/** 불투명한(opaque=true) 또는 비어 있는(opaque=false) 점들의 자리 */
export function opaquePoints(data, width, stride = 6, threshold = 24, opaque = true) {
  const pts = [];
  for (let p = 0; p * 4 < data.length; p += stride) {
    if (data[p * 4 + 3] > threshold === opaque) pts.push([p % width, Math.floor(p / width)]);
  }
  return pts;
}

/** 점들 중 at 에서 가장 가까운 점 (없으면 null) */
export function nearestPoint(points, [x, y]) {
  let best = null;
  let bestD = Infinity;
  for (const p of points) {
    const d = (p[0] - x) ** 2 + (p[1] - y) ** 2;
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

/**
 * 누른 자리 → 어디서부터 어느 쪽으로 베어 물지.
 * empty = 비어 있는 점들(빵 바깥 · 먹은 자리), center = 토스트 가운데 (누른 곳이 바로 가장자리일 때 방향)
 */
export function planBite(tap, empty, center) {
  const edge = nearestPoint(empty, tap) ?? tap;
  let dir = [tap[0] - edge[0], tap[1] - edge[1]];
  if (Math.hypot(...dir) < 1) dir = [center[0] - edge[0], center[1] - edge[1]];
  return { edge, dir };
}

/** 처음 남은 점 수와 지금 남은 점 수로 먹은 비율 (0~1) */
export const eatenRatio = (start, now) => (start > 0 ? Math.min(1, Math.max(0, 1 - now / start)) : 0);
export const isEaten = (ratio) => ratio >= FINISH_RATIO;
