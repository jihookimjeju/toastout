// 완성 레시피 카드에 무엇을 어떤 순서로 적을지 정한다 (순수 함수 — 그리기와 따로 테스트)
import { toastTitle } from './profile.js';
import { INGREDIENT_BY_KIND } from './ingredients.js';

/** 내 토스트 → 카드에 들어갈 내용 */
export function cardContent(myToast, today = new Date()) {
  const p = myToast.profile ?? {};
  const facts = [
    ['구움 정도', myToast.bake?.levelName],
    ['특징', p.feature],
    ['맛', p.taste],
    ['왜 토스트처럼 구워졌나요?', p.why],
  ].filter(([, v]) => v);
  const recipes = (myToast.layers ?? []).map((r) => ({
    kind: r.kind,
    name: INGREDIENT_BY_KIND[r.kind]?.name ?? '',
    when: r.when,
    how: r.how,
  }));
  const date = `${today.getFullYear()}.${String(today.getMonth() + 1).padStart(2, '0')}.${String(today.getDate()).padStart(2, '0')}`;
  return {
    title: toastTitle(p.name),
    facts,
    recipes,
    lucky: myToast.lucky?.lucky ? myToast.lucky.phrase : '',
    footer: `토스트아웃 · ${date}`,
  };
}

/**
 * 글을 주어진 너비 안에서 줄바꿈한다. 한국어는 낱말(띄어쓰기) 단위로, 너무 긴 낱말은 글자 단위로 자른다.
 * measure(text) 는 글 너비를 돌려주는 함수 (캔버스의 measureText 를 넣는다).
 */
export function wrapText(text, maxWidth, measure) {
  const lines = [];
  for (const para of String(text ?? '').split('\n')) {
    let line = '';
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const tryLine = line ? `${line} ${word}` : word;
      if (measure(tryLine) <= maxWidth) {
        line = tryLine;
        continue;
      }
      if (line) lines.push(line);
      // 낱말 하나가 한 줄보다 길면 글자 단위로 자른다
      line = '';
      for (const ch of word) {
        if (measure(line + ch) > maxWidth && line) {
          lines.push(line);
          line = ch;
        } else line += ch;
      }
    }
    lines.push(line);
  }
  return lines;
}

/** 카드 이미지 설명(대체 글): 그림을 볼 수 없는 사람도 내용을 알 수 있게 */
export function cardAltText(content) {
  const recipes = content.recipes.map((r) => `${r.name}: ${r.when ? `${r.when} → ` : ''}${r.how}`).join(', ');
  return `${content.title} 레시피 카드. ${content.facts.map(([k, v]) => `${k} ${v}`).join(', ')}. 회복 레시피 ${recipes}.${content.lucky ? ` 행운 문구: ${content.lucky}` : ''}`;
}
