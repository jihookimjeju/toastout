// 왁뿌볼 ASMR 같은 '바사삭' 소리의 설계도 (순수 함수 — 화면 없이 테스트한다)
// 바삭한 소리 = 아주 짧은 '틱' 수백 개가 촘촘히 터지는 것. 대부분 작고 가끔 큰 '딱' 이 섞여야 진짜 같다.
// 실제로 소리를 내는 건 sound.js 의 playCrunch.

/**
 * 틱 목록: t = 터지는 때(초), amp = 세기(0~1), decay = 사그라드는 시간(초).
 * intensity(0~1)가 클수록 더 촘촘하고 크다.
 */
export function crackleClicks(rand, seconds, intensity) {
  const count = Math.round(seconds * (80 + 320 * intensity));
  const clicks = Array.from({ length: count }, () => ({
    t: seconds * rand() ** 1.6, // 처음에 몰려 있다가 잦아든다
    amp: Math.min(1, (0.12 + 0.88 * rand() ** 3) * (0.5 + intensity * 0.5)), // 세제곱: 작은 틱이 대부분
    decay: 0.0006 + rand() * 0.004,
  }));
  return clicks.sort((a, b) => a.t - b.t);
}
