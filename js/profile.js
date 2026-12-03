// '나는 어떤 토스트?' 워크시트에 적은 내용을 다루는 순수 함수들 (화면 없이 테스트한다)

// 칸마다 너무 길면 카드에 안 들어가서 글자 수를 제한한다
export const LIMITS = { name: 12, feature: 60, taste: 60, why: 120 };

export const EMPTY_PROFILE = { name: '', feature: '', taste: '', why: '' };

/** 앞뒤 빈칸을 지우고 칸마다 글자 수를 자른다. 모르는 칸은 버린다. */
export function cleanProfile(input = {}) {
  const out = {};
  for (const [key, max] of Object.entries(LIMITS)) {
    const value = typeof input[key] === 'string' ? input[key] : '';
    out[key] = [...value.trim()].slice(0, max).join('');
  }
  return out;
}

/** 이름만 있으면 다음으로 갈 수 있다. 나머지는 쓰고 싶은 만큼만. */
export function isReady(profile) {
  return cleanProfile(profile).name.length > 0;
}

/** "말랑" → "말랑 토스트". 이미 '토스트'로 끝나면 한 번만 붙인다. */
export function toastTitle(name) {
  const n = (name ?? '').trim().replace(/\s*토스트$/, '');
  return n ? `${n} 토스트` : '(    ) 토스트';
}
