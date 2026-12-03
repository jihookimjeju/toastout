// 굽기 규칙 (순수 함수 — 화면 없이 테스트한다)
// 구움 정도 = 지금의 내가 얼마나 지쳤는지. 앞·뒷면을 따로 굽고, 두 면의 평균이 나의 구움 정도가 된다.

export const HEAT_PER_SEC = 16; // 꾹 누르고 3초쯤이면 한 면이 노릇해진다
export const BURNT = 100; // 한 면이라도 여기 닿으면 타 버린다
const MAX = 110;

export const LEVELS = [
  { max: 12, key: 'raw', name: '말랑 생빵' },
  { max: 35, key: 'light', name: '살짝 노릇' },
  { max: 62, key: 'golden', name: '노릇노릇' },
  { max: 85, key: 'crispy', name: '바삭바삭' },
  { max: BURNT, key: 'edge', name: '타기 직전' },
  { max: Infinity, key: 'burnt', name: 'BURN OUT' },
];

export const newBake = () => ({ front: 0, back: 0, side: 'front', flips: 0 });

/** 지금 아래에 닿은 면을 seconds 만큼 굽는다 */
export function heat(state, seconds) {
  if (!(seconds > 0)) return state;
  const next = Math.min(MAX, state[state.side] + seconds * HEAT_PER_SEC);
  return { ...state, [state.side]: Math.round(next * 10) / 10 };
}

export const flip = (state) => ({ ...state, side: state.side === 'front' ? 'back' : 'front', flips: state.flips + 1 });

export const levelOf = (doneness) => LEVELS.find((l) => doneness < l.max) ?? LEVELS.at(-1);

export const isBurnt = (state) => state.front >= BURNT || state.back >= BURNT;

/** 나의 구움 정도: 두 면의 평균 (0~100). 탔으면 BURN OUT 으로 본다. */
export function overall(state) {
  if (isBurnt(state)) return { doneness: BURNT, level: levelOf(BURNT) };
  const doneness = Math.round((state.front + state.back) / 2);
  return { doneness, level: levelOf(doneness) };
}

// 버터는 구울수록 천천히 녹는다: 두 면 합쳐 이만큼 구워지면(앞뒤 다 노릇할 즈음) 다 녹는다
export const BUTTER_MELT_AT = 120;

/** 버터가 녹은 정도 0~1 (0 = 네모난 버터 그대로, 1 = 다 녹아 노란 웅덩이) */
export const butterMelt = (state) => Math.min(1, Math.max(0, (state.front + state.back) / BUTTER_MELT_AT));

/** 한 번도 안 뒤집었으면 다 구웠다고 하기 전에 뒤집어 보라고 알려 준다 */
export const canFinish = (state) => state.front > 0 && state.back > 0;

/** 구움 정도에 따라 빵 그림 색을 진하게 한다 (CSS filter) */
export function breadFilter(doneness) {
  const d = Math.min(MAX, Math.max(0, doneness)) / 100;
  const brightness = 1.12 - d * 0.62; // 생빵은 조금 밝게, 탈수록 어둡게
  const saturate = 0.8 + d * 0.6;
  const sepia = Math.min(1, d * 0.7);
  return `brightness(${brightness.toFixed(2)}) saturate(${saturate.toFixed(2)}) sepia(${sepia.toFixed(2)})`;
}
