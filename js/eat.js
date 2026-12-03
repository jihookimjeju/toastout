// 먹기 규칙 (순수 함수 — 화면 없이 테스트한다)
// 토스트를 누른 자리를 한 입 베어 문다. 베어 문 자국 = 큰 원 + 둘레의 작은 원들(이빨 자국).
// 얼마나 먹었는지는 그림에서 아직 남은(불투명한) 점의 수로 잰다.

export const BITE_RADIUS = 0.13; // 한 입 크기 (토스트 그림 너비 대비)
export const FINISH_RATIO = 0.8; // 이만큼 먹으면 다 먹은 것으로 (부스러기까지 다 누르긴 힘드니까)
const TEETH = 9;

/** 한 입 자국: 지울 원들의 목록. rand 를 넣으면 이빨 자국이 조금씩 들쭉날쭉 */
export function biteShape(x, y, r, rand = Math.random) {
  const circles = [{ x, y, r }];
  const turn = rand() * Math.PI * 2;
  for (let i = 0; i < TEETH; i++) {
    const a = turn + (i / TEETH) * Math.PI * 2;
    const d = r * (0.92 + rand() * 0.08);
    circles.push({ x: x + Math.cos(a) * d, y: y + Math.sin(a) * d, r: r * (0.24 + rand() * 0.06) });
  }
  return circles;
}

/** 캔버스 픽셀(RGBA)에서 불투명한 점 세기. stride 칸마다 하나씩만 봐서 빠르게 */
export function opaqueCount(data, stride = 4, threshold = 24) {
  let n = 0;
  for (let i = 3; i < data.length; i += 4 * stride) if (data[i] > threshold) n++;
  return n;
}

/** 불투명한 점들의 자리 (키보드로 먹을 때 남은 곳 중 하나를 고르려고) */
export function opaquePoints(data, width, stride = 6, threshold = 24) {
  const pts = [];
  for (let p = 0; p * 4 < data.length; p += stride) {
    if (data[p * 4 + 3] > threshold) pts.push([p % width, Math.floor(p / width)]);
  }
  return pts;
}

/** 처음 남은 점 수와 지금 남은 점 수로 먹은 비율 (0~1) */
export const eatenRatio = (start, now) => (start > 0 ? Math.min(1, Math.max(0, 1 - now / start)) : 0);
export const isEaten = (ratio) => ratio >= FINISH_RATIO;
