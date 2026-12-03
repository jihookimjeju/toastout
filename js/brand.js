// 서비스 이름과 화면 문구는 여기 한 곳에 모은다 (문구만 바꿀 때 이 파일만 열면 되도록)
export const BRAND = {
  name: '토스트아웃',
  tagline: '번아웃까진 아닌데, 조금 지친 날을 위한\n나만의 회복 토스트 레시피',
  start: 'START',
  question: 'Q. 토스트아웃이란?',
  answer: '번아웃까진 아니지만, 피로감과 우울감이 서서히 쌓여 점점 감정적으로 지쳐 가는 상태',
  steps: [
    '어떤 토스트인지 소개하기',
    '아웃을 막아 줄 토스트 재료 모으기',
    '나만의 토스트 만들고 가져가기',
  ],
  contactText: '사람들과 모여서 이야기 나누며 직접 해 보고 싶다면',
  contactLink: '듀더지에게 문의하기',
  contactUrl: 'https://serendipityalways.notion.site/41d3ffbbd252801ba5d2d63063f7af74',
  me: {
    heading: '나는 어떤 토스트?',
    hint: '이름만 적어도 괜찮아요. 나머지는 쓰고 싶은 만큼만.',
    labels: { name: '이름', feature: '특징', taste: '맛', why: '왜 토스트가 됐나요?' },
    placeholders: {
      name: '예: 바삭',
      feature: '예: 겉은 바삭한데 속은 아직 말랑해요',
      taste: '예: 달콤한데 끝맛이 살짝 짭짤',
      why: '예: 요즘 일이 몰려서 바짝 구워지는 중이에요',
    },
    next: '프라이팬으로 →',
  },
  decor: {
    label: '토핑을 눌러 토스트를 꾸며 주세요',
    tools: { smaller: '작게', bigger: '크게', rotate: '돌리기', remove: '빼기' },
    clear: '다 떼기',
  },
  comingSoon:'다음 화면은 지금 굽는 중이에요… 🍞',
};
