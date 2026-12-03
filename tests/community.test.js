import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createCommunity, fromRow, PAGE } from '../js/community.js';
import { shareProblem } from '../js/shareable.js';
import { SUPABASE_KEY } from '../js/config.js';

// 서버 대신 부르는 가짜 fetch: 무엇을 불렀는지 기록하고, 정해 둔 답을 돌려준다
function fakeFetch(reply = {}) {
  const calls = [];
  const fn = async (url, opts) => {
    calls.push({ url, opts });
    return {
      ok: reply.ok ?? true,
      status: reply.status ?? 200,
      json: async () => reply.body ?? [],
      headers: { get: (h) => (h === 'content-range' ? reply.range ?? null : null) },
    };
  };
  return { fn, calls };
}
const make = (f) => createCommunity({ url: 'https://x.supabase.co', key: 'pub', fetchFn: f.fn });

test('공개(publishable) 키만 쓴다 — 비밀 키가 코드에 들어가면 안 된다', () => {
  assert.match(SUPABASE_KEY, /^sb_publishable_/);
});

test('재료 하나의 최근 레시피를 정해진 수만큼 불러오고, 이상한 줄은 버린다', async () => {
  const f = fakeFetch({ body: [
    { id: 1, kind: 'egg', when_text: '지칠 때', how_text: '낮잠' },
    { id: 2, kind: 'pizza', when_text: '', how_text: '먹기' },
    { id: 'x', kind: 'egg', when_text: '', how_text: '산책' },
  ] });
  const list = await make(f).list('egg');
  assert.deepEqual(list, [{ id: 1, kind: 'egg', when: '지칠 때', how: '낮잠', source: 'others' }]);
  assert.match(f.calls[0].url, /toastout_recipes\?select=.*kind=eq\.egg.*order=created_at\.desc.*limit=/);
  assert.ok(f.calls[0].url.includes(`limit=${PAGE}`));
  assert.equal(f.calls[0].opts.headers.apikey, 'pub');
});

test('나누기는 재료 · 이럴 때 · 이렇게 세 칸만 보낸다', async () => {
  const f = fakeFetch({ status: 201 });
  await make(f).share({ kind: 'egg', when: ' 지칠 때 ', how: '낮잠', source: 'mine', name: '비밀' });
  assert.equal(f.calls[0].opts.method, 'POST');
  assert.deepEqual(JSON.parse(f.calls[0].opts.body), { kind: 'egg', when_text: '지칠 때', how_text: '낮잠' });
});

test('쓸 수 없는 레시피는 보내지 않는다', async () => {
  const f = fakeFetch();
  await assert.rejects(make(f).share({ kind: 'egg', how: '  ' }));
  assert.equal(f.calls.length, 0);
});

test('서버가 실패하면 오류로 알려 준다 (화면이 오류 상태를 보여 줄 수 있게)', async () => {
  await assert.rejects(make(fakeFetch({ ok: false, status: 500 })).list('egg'), /500/);
});

test('모인 레시피 수는 content-range 의 전체 수, 없으면 0', async () => {
  assert.equal(await make(fakeFetch({ range: '0-0/42' })).count(), 42);
  assert.equal(await make(fakeFetch({ range: null })).count(), 0);
});

test('신고는 신고 함수만 부른다', async () => {
  const f = fakeFetch();
  await make(f).report(7);
  assert.match(f.calls[0].url, /rpc\/toastout_report_recipe$/);
  assert.deepEqual(JSON.parse(f.calls[0].opts.body), { recipe_id: 7 });
});

test('fromRow 는 빈 값에도 죽지 않는다', () => {
  assert.equal(fromRow(null), null);
  assert.equal(fromRow({}), null);
});

test('개인 정보 · 아픈 말은 나누기 전에 걸러 낸다', () => {
  assert.equal(shareProblem('지칠 때', '따뜻한 물로 샤워하기'), null);
  assert.match(shareProblem('', '010-1234-5678 로 연락 주세요'), /전화번호/);
  assert.match(shareProblem('', 'me@test.com'), /이메일/);
  assert.match(shareProblem('', 'www.example.com 가 보기'), /링크/);
  assert.match(shareProblem('', '카톡 아이디: toast123'), /연락처/);
  assert.match(shareProblem('시 발', '다 꺼 져'), /다정한/);
  assert.equal(shareProblem('3시에', '10분 걷기'), null); // 평범한 숫자는 괜찮다
});
