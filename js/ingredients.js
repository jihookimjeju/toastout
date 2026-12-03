// 아웃을 막아 줄 토스트 재료 목록과, 카드 뒷면의 예시 레시피 ("이럴 때 → 이렇게").
// theme: 이 재료가 어떤 회복을 뜻하는지 — 직접 쓸 때 실마리가 된다.
// 예시는 처음 온 사람이 참고하도록 적어 둔 것. 모두의 레시피가 쌓이면 그 아래에 함께 보인다.
import { ART } from './art.js';

export const INGREDIENTS = [
  {
    kind: 'cheese', name: '치즈', src: ART.cheese, theme: '쭉 늘어지게 쉬기',
    examples: [
      { when: '정신이 없고 머리가 멍할 때', how: '잠을 푹, 많이 자기' },
      { when: '주말인데도 쉬는 것 같지 않을 때', how: '아무 약속 없는 반나절 만들기' },
    ],
  },
  {
    kind: 'ham', name: '햄', src: ART.ham, theme: '든든하게 채우기',
    examples: [
      { when: '끼니를 대충 때우고 있을 때', how: '좋아하는 밥집에 혼자 가서 천천히 먹기' },
      { when: '기운이 바닥났을 때', how: '맛있는 거 먹으면서 푹 쉬기' },
    ],
  },
  {
    kind: 'egg', name: '달걀', src: ART.egg, theme: '나를 말랑하게 감싸기',
    examples: [
      { when: '나한테 너무 엄격해질 때', how: '오늘 잘한 일 세 가지 적기' },
      { when: '잠이 안 올 때', how: '따뜻한 물로 오래 샤워하기' },
    ],
  },
  {
    kind: 'tomato', name: '토마토', src: ART.tomato, theme: '상큼하게 기분 바꾸기',
    examples: [
      { when: '하루가 똑같이 느껴질 때', how: '안 가 본 길로 돌아서 집에 가기' },
      { when: '마음이 축 처질 때', how: '좋아하는 노래 크게 틀고 따라 부르기' },
    ],
  },
  {
    kind: 'basil', name: '바질', src: ART.basil, theme: '작은 기쁨 한 잎',
    examples: [
      { when: '즐거운 일이 하나도 없는 것 같을 때', how: '오늘 본 예쁜 것 사진 한 장 찍기' },
      { when: '할 일에 치일 때', how: '좋아하는 차 한 잔 내리는 시간 만들기' },
    ],
  },
  {
    kind: 'lettuce', name: '상추', src: ART.lettuce, theme: '숨 쉴 틈 만들기',
    examples: [
      { when: '숨이 턱 막힐 때', how: '휴대폰 두고 동네 한 바퀴 걷기' },
      { when: '화면만 보고 있을 때', how: '창문 열고 하늘 5분 보기' },
    ],
  },
  {
    // 재료 카드에는 잼 병, 빵 위에 올릴 때는 짜 올린 잼 (layerSrc)
    kind: 'jam', name: '잼', src: ART.jam, layerSrc: ART.jamSqueeze, theme: '달콤한 보상',
    examples: [
      { when: '큰일을 하나 끝냈을 때', how: '먹고 싶던 디저트 사 먹기' },
      { when: '애쓴 나를 알아주고 싶을 때', how: '나에게 작은 선물 하나' },
    ],
  },
  {
    kind: 'butter', name: '버터', src: ART.butter, theme: '몸을 부드럽게 풀기',
    examples: [
      { when: '어깨가 돌처럼 굳었을 때', how: '10분 스트레칭' },
      { when: '몸이 무거울 때', how: '반신욕 하면서 아무 생각 안 하기' },
    ],
  },
  {
    kind: 'cream-cheese', name: '크림치즈', src: ART.creamCheese, theme: '포근한 사람들',
    examples: [
      { when: '재미있는 게 하나도 없을 때', how: '다른 사람이 좋아하는 것 같이 좋아해 보기. 신나서 말하는 얘기를 듣다 보면 나도 신나요' },
      { when: '말할 데가 없을 때', how: '믿는 사람에게 "나 요즘 좀 지쳐" 말해 보기' },
    ],
  },
];

/** 빵 위에 올릴 때 쓰는 그림 (따로 없으면 재료 카드 그림 그대로) */
export const layerSrc = (kind) => INGREDIENT_BY_KIND[kind].layerSrc ?? INGREDIENT_BY_KIND[kind].src;

export const INGREDIENT_BY_KIND = Object.fromEntries(INGREDIENTS.map((i) => [i.kind, i]));
