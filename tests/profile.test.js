import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cleanProfile, isReady, toastTitle, LIMITS } from '../js/profile.js';
import { BRAND } from '../js/brand.js';

test('앞뒤 빈칸을 지우고 모르는 칸은 버린다', () => {
  const p = cleanProfile({ name: '  바삭 ', taste: '달콤', hacker: 'x', why: 3 });
  assert.deepEqual(p, { name: '바삭', feature: '', taste: '달콤', why: '' });
});

test('칸마다 글자 수를 자른다 (이모지도 한 글자)', () => {
  const p = cleanProfile({ name: '🍞'.repeat(20), why: '가'.repeat(500) });
  assert.equal([...p.name].length, LIMITS.name);
  assert.equal(p.why.length, LIMITS.why);
});

test('이름이 있어야만 다음으로 갈 수 있다', () => {
  assert.equal(isReady({ name: '   ' }), false);
  assert.equal(isReady({}), false);
  assert.equal(isReady({ name: '말랑' }), true);
});

test('토스트 이름은 "OO 토스트" 로, 토스트를 두 번 붙이지 않는다', () => {
  assert.equal(toastTitle('바삭'), '바삭 토스트');
  assert.equal(toastTitle('바삭 토스트'), '바삭 토스트');
  assert.equal(toastTitle(''), '(    ) 토스트');
});

test('워크시트의 모든 칸에 이름표와 예시 문구가 있다', () => {
  for (const key of Object.keys(LIMITS)) {
    assert.ok(BRAND.me.labels[key], key);
    assert.ok(BRAND.me.placeholders[key], key);
  }
});
