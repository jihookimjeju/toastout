// 모두의 레시피: Supabase 표(toastout_recipes)를 읽고 쓰고 신고한다.
// 라이브러리 없이 fetch 로 REST 주소를 부른다. 테스트에서는 가짜 fetch 를 넣어 서버 없이 확인한다.
import { SUPABASE_URL, SUPABASE_KEY } from './config.js';
import { cleanRecipe } from './basket.js';

const TABLE = 'toastout_recipes';
export const PAGE = 20; // 재료 하나에 최근 레시피 몇 개까지 보여 줄지
const TIMEOUT_MS = 8000; // 서버가 느려도 화면이 멈춰 있지 않게

/** DB 한 줄 → 화면에서 쓰는 레시피 모양. 이상한 줄은 null */
export function fromRow(row) {
  const recipe = cleanRecipe({ kind: row?.kind, when: row?.when_text, how: row?.how_text, source: 'others' });
  return recipe && Number.isInteger(row.id) ? { ...recipe, id: row.id } : null;
}

export function createCommunity({ url = SUPABASE_URL, key = SUPABASE_KEY, fetchFn = (...args) => globalThis.fetch(...args) } = {}) {
  const base = `${url}/rest/v1`;
  const headers = { apikey: key, 'Content-Type': 'application/json' };

  async function call(path, options = {}) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
    try {
      const res = await fetchFn(`${base}/${path}`, { ...options, headers: { ...headers, ...options.headers }, signal: ctrl.signal });
      if (!res.ok) throw new Error(`서버 오류 ${res.status}`);
      return res;
    } finally {
      clearTimeout(timer);
    }
  }

  return {
    /** 재료 하나의 최근 레시피 */
    async list(kind) {
      const q = `select=id,kind,when_text,how_text&kind=eq.${encodeURIComponent(kind)}&order=created_at.desc&limit=${PAGE}`;
      const rows = await (await call(`${TABLE}?${q}`)).json();
      return (Array.isArray(rows) ? rows : []).map(fromRow).filter(Boolean);
    },

    /** 지금까지 모인 레시피 수 (숨긴 것은 빼고) */
    async count() {
      const res = await call(`${TABLE}?select=id&limit=1`, { headers: { Prefer: 'count=exact' } });
      const total = Number(res.headers.get('content-range')?.split('/')[1]);
      return Number.isFinite(total) ? total : 0;
    },

    /** 내 레시피를 모두의 레시피로 나눈다. 이름 같은 개인 정보는 보내지 않는다 (세 칸만). */
    async share(recipe) {
      const r = cleanRecipe(recipe);
      if (!r) throw new Error('나눌 수 없는 레시피');
      await call(TABLE, {
        method: 'POST',
        headers: { Prefer: 'return=minimal' },
        body: JSON.stringify({ kind: r.kind, when_text: r.when, how_text: r.how }),
      });
    },

    async report(id) {
      await call('rpc/toastout_report_recipe', { method: 'POST', body: JSON.stringify({ recipe_id: id }) });
    },
  };
}
