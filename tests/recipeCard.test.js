import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cardContent, wrapText, cardAltText } from '../js/recipeCard.js';

const measure = (t) => [...t].length; // 글자 하나 = 너비 1 로 보는 가짜 자

const toast = {
  profile: { name: '바삭', feature: '겉바속촉', taste: '', why: '일이 몰려서' },
  bake: { levelName: '노릇노릇' },
  layers: [
    { kind: 'egg', when: '잠이 안 올 때', how: '따뜻한 샤워' },
    { kind: 'tomato', when: '', how: '노래 부르기' },
  ],
  lucky: { lucky: true, phrase: '오늘도 잘했어요.' },
};

test('카드 내용: 제목 · 빈 칸은 빼고 · 재료 이름 · 행운 문구 · 날짜', () => {
  const c = cardContent(toast, new Date(2026, 11, 3));
  assert.equal(c.title, '바삭 토스트');
  assert.deepEqual(c.facts, [['구움 정도', '노릇노릇'], ['특징', '겉바속촉'], ['왜 토스트처럼 구워졌나요?', '일이 몰려서']]);
  assert.deepEqual(c.recipes.map((r) => r.name), ['달걀', '토마토']);
  assert.equal(c.lucky, '오늘도 잘했어요.');
  assert.equal(c.footer, '토스트아웃 · 2026.12.03');
});

test('행운 토스트가 안 나왔거나 정보가 비어도 카드는 만들어진다', () => {
  const c = cardContent({});
  assert.equal(c.lucky, '');
  assert.deepEqual(c.facts, []);
  assert.deepEqual(c.recipes, []);
  assert.equal(c.title, '(    ) 토스트');
});

test('줄바꿈은 낱말 단위, 너무 긴 낱말은 글자 단위', () => {
  assert.deepEqual(wrapText('오늘 잘한 일 세 가지 적기', 7, measure), ['오늘 잘한 일', '세 가지 적기']);
  assert.deepEqual(wrapText('가나다라마바사아', 3, measure), ['가나다', '라마바', '사아']);
  assert.deepEqual(wrapText('첫 줄\n둘째 줄', 10, measure), ['첫 줄', '둘째 줄']);
  assert.deepEqual(wrapText('', 10, measure), ['']);
});

test('이미지 대체 글에 제목 · 레시피 · 행운 문구가 들어간다', () => {
  const alt = cardAltText(cardContent(toast));
  assert.match(alt, /바삭 토스트/);
  assert.match(alt, /달걀: 잠이 안 올 때 → 따뜻한 샤워/);
  assert.match(alt, /토마토: 노래 부르기/);
  assert.match(alt, /오늘도 잘했어요/);
});
