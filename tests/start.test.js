import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { showScreen } from '../js/router.js';
import { ART } from '../js/art.js';
import { BRAND } from '../js/brand.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const fakeScreens = () => ['start', 'me'].map((screen) => ({ dataset: { screen }, hidden: false }));

test('고른 화면 하나만 보이고 나머지는 숨는다', () => {
  const screens = fakeScreens();
  showScreen(screens, 'me');
  assert.deepEqual(screens.map((s) => s.hidden), [true, false]);
});

test('없는 화면을 부르면 알려 준다', () => {
  assert.throws(() => showScreen(fakeScreens(), 'nope'), /없는 화면/);
});

test('art.js 의 그림 파일이 모두 assets/ 에 있다', () => {
  const missing = Object.values(ART).filter((p) => !existsSync(root + p));
  assert.deepEqual(missing, []);
});

test('문의 링크는 듀더지 노션 주소다', () => {
  assert.match(BRAND.contactUrl, /^https:\/\/serendipityalways\.notion\.site\//);
  assert.equal(BRAND.steps.length, 3);
});
