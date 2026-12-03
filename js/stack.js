// 쌓기 규칙 (순수 함수 — 화면 없이 테스트한다)
// 바구니에 담은 레시피 하나 = 재료 한 장. 누르는 순서대로 빵 위에 올라간다 (위에서 내려다본 오픈 토스트).

// 재료마다 빵 너비에 대한 크기 (그림 비율이 제각각이라 눈으로 맞춘 값)
export const LAYER_SIZE = {
  cheese: 0.62, ham: 0.55, egg: 0.7, tomato: 0.5, basil: 0.3,
  lettuce: 0.72, jam: 0.55, butter: 0.36, 'cream-cheese': 0.55,
};

// 몇 번째로 올렸는지에 따라 살짝씩 비켜 놓는다 (같은 순서면 늘 같은 자리 — 다시 그려도 흔들리지 않게)
const SPOTS = [
  [0, 0, -4], [-10, -8, 8], [10, 7, -10], [-8, 10, 12], [9, -10, -6], [0, -3, 18], [-12, 2, -14], [12, -2, 6],
];

/** 아직 안 올린 재료면 올리고, 이미 올렸으면 내린다. order = 바구니 번호들의 순서 */
export function toggleLayer(order, index) {
  return order.includes(index) ? order.filter((i) => i !== index) : [...order, index];
}

/** 쌓은 순서 바꾸기: at 번째 재료를 delta 만큼 위(+1) · 아래(-1)로. 끝을 넘으면 그대로 */
export function moveLayer(order, at, delta) {
  const to = at + delta;
  if (at < 0 || at >= order.length || to < 0 || to >= order.length) return order;
  const next = [...order];
  [next[at], next[to]] = [next[to], next[at]];
  return next;
}

/** 바구니가 바뀌어 없어진 번호는 지운다 */
export const cleanOrder = (order, basketLength) =>
  order.filter((i, at) => Number.isInteger(i) && i >= 0 && i < basketLength && order.indexOf(i) === at);

/** 화면에 놓을 자리: 빵 가운데를 기준으로 % 만큼 비키고 rot 도 돌린다 */
export function layerPlace(position, kind) {
  const [dx, dy, rot] = SPOTS[position % SPOTS.length];
  return { dx, dy, rot, size: LAYER_SIZE[kind] ?? 0.5 };
}

// 샌드위치로 만들 때 맨 위에 얹는 빵. 위에서 내려다보면 재료가 다 가려지니
// 살짝 비켜 돌려 얹어서 속 재료가 삐져나와 보이게 한다.
export const TOP_BREAD = { dx: 17, dy: -15, rot: 13, size: 1 };

export const LUCKY_CHANCE = 1; // 완성하면 늘 행운 토스트 (1 보다 작게 하면 그 확률로만 나온다)

/** 행운 토스트가 나왔는지와 문구. rand 를 넣을 수 있어 테스트에서 결과를 정할 수 있다. */
export function drawLucky(phrases, rand = Math.random) {
  if (!phrases.length || rand() >= LUCKY_CHANCE) return { lucky: false, phrase: '' };
  return { lucky: true, phrase: phrases[Math.floor(rand() * phrases.length) % phrases.length] };
}
