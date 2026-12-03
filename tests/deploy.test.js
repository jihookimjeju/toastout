import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

// GitHub Pages 는 사이트를 https://아이디.github.io/toastout/ 처럼 하위 주소에 올린다.
// '/assets/...' 처럼 / 로 시작하는 주소는 아이디.github.io/assets 를 찾아 깨지므로, 상대 주소만 쓴다.
const files = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? files(join(dir, e.name)) : [join(dir, e.name)]));

test('화면 파일은 / 로 시작하는 주소를 쓰지 않는다 (하위 주소에서도 열리게)', () => {
  const targets = ['index.html', ...files('js'), ...files('css')];
  const bad = /(?:src|href)\s*=\s*["']\/(?!\/)|url\(\s*["']?\/(?!\/)|["']\/(?:assets|js|css)\//;
  const found = targets.filter((f) => bad.test(readFileSync(f, 'utf8')));
  assert.deepEqual(found, []);
});

test('art.js 의 그림 파일이 모두 저장소에 있다', async () => {
  const { ART } = await import('../js/art.js');
  const paths = Object.values(ART).flatMap((v) => (typeof v === 'string' ? [v] : Object.values(v)));
  const missing = paths.filter((p) => typeof p === 'string' && !existsSync(p));
  assert.deepEqual(missing, []);
});

test('GitHub Pages 가 파일을 거르지 않게 .nojekyll 이 있다', () => {
  assert.ok(existsSync('.nojekyll'));
});
