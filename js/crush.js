// 뿌수기 규칙 (순수 함수 — 화면 없이 테스트한다)
// 두 손이 토스트 양쪽을 잡고 꾹 당기면, 위에서부터 지그재그로 찢어지다가 끝까지 당기면 와작 두 쪽이 난다.
// 좌표는 모두 토스트 그림 안의 비율(0~1).

export const PRESS_SECONDS = 2.4; // 이만큼 당기면 와작
export const CRACK_STEPS = 5; // 찢어지는 단계 (단계마다 바삭 소리 · 부스러기)
export const TORN = { gap: 30, tilt: 14 }; // 다 찢어진 뒤 두 쪽이 벌어지는 정도 (% · 도)

export const press = (pressure, seconds) => (seconds > 0 ? Math.min(1, pressure + seconds / PRESS_SECONDS) : pressure);
export const crackLevel = (pressure) => Math.min(CRACK_STEPS, Math.floor(pressure * CRACK_STEPS));
export const isBroken = (pressure) => pressure >= 1;

/** 같은 씨앗이면 늘 같은 수를 내는 난수 (다시 그려져도 찢어지는 모양이 바뀌지 않게) */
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

/** 위(y=0)에서 아래(y=1)로 가운데쯤을 지그재그로 내려가는 찢어지는 선 */
export function tearLine(rand, steps = 10) {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const zig = i % 2 ? 1 : -1; // 번갈아 꺾여야 빵 결 따라 뜯긴 느낌이 난다
    const x = 0.5 + zig * (0.015 + rand() * 0.035) + (rand() - 0.5) * 0.04;
    return [x, i / steps];
  });
}

/** 찢어지는 선 왼쪽 · 오른쪽 반을 CSS clip-path 로 */
export function halfClip(line, side) {
  const edge = side === 'left' ? 0 : 1;
  const pts = [[edge, 0], ...line, [edge, 1]];
  return `polygon(${pts.map(([x, y]) => `${(x * 100).toFixed(2)}% ${(y * 100).toFixed(2)}%`).join(', ')})`;
}

/** 당기는 힘 → 두 쪽이 벌어지는 정도. 처음엔 거의 안 벌어지다가 끝에 갈수록 확 (% · 도) */
export const pull = (pressure) => ({ gap: 4 * pressure ** 2, tilt: 6 * pressure ** 1.5 });

/** 찢어진 선 위 아무 데서나 떨어지는 부스러기들: 시작 자리 + 날아갈 방향 */
export function crumbsAlong(line, count, rand) {
  return Array.from({ length: count }, () => {
    const t = rand() * (line.length - 1);
    const i = Math.min(line.length - 2, Math.floor(t));
    const f = t - i;
    const [x0, y0] = line[i];
    const [x1, y1] = line[i + 1];
    return {
      x: x0 + (x1 - x0) * f,
      y: y0 + (y1 - y0) * f,
      dx: (rand() - 0.5) * 2, // 양옆으로 흩어지고
      dy: 0.5 + rand() * 0.5, // 아래로 떨어진다
    };
  });
}

/** 씨앗 하나로 찢어질 선을 정한다 */
export const planCrush = (seed) => ({ line: tearLine(seeded(seed)) });
