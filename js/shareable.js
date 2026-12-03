// 모두에게 보이는 곳에 올려도 되는 글인지 미리 살핀다 (순수 함수).
// 완벽한 거름망은 아니다. 놓친 것은 '신고'와 관리자가 숨긴다.

// 연락처·주소처럼 나도 모르게 개인 정보를 올리는 것을 막는다
const PRIVATE = [
  { re: /\d{2,4}[-.\s]?\d{3,4}[-.\s]?\d{4}/, reason: '전화번호처럼 보이는 숫자가 있어요' },
  { re: /[\w.+-]+@[\w-]+\.[\w.]+/, reason: '이메일 주소가 있어요' },
  { re: /(https?:\/\/|www\.|\.com\b|\.kr\b)/i, reason: '링크는 올릴 수 없어요' },
  { re: /(카톡|카카오톡|오픈채팅|인스타|instagram|텔레그램)\s*(아이디|id)?\s*[:：]?\s*@?\w{3,}/i, reason: '연락처 아이디가 있어요' },
];

// 다른 사람을 아프게 하는 말 (띄어쓰기·특수문자를 끼워도 걸리도록 지우고 본다)
const HURTFUL = ['씨발', '시발', '병신', '좆', '개새', '닥쳐', '죽어', '꺼져', '느금', '애미', '애비'];

const squash = (text) => text.replace(/[\s.,!?~_\-*^'"`·ㆍ]/g, '').toLowerCase();

/** 올릴 수 있으면 null, 아니면 이유 */
export function shareProblem(...texts) {
  const joined = texts.filter((t) => typeof t === 'string').join(' ');
  for (const { re, reason } of PRIVATE) if (re.test(joined)) return reason;
  const flat = squash(joined);
  if (HURTFUL.some((w) => flat.includes(w))) return '모두가 보는 곳이라 조금 더 다정한 말로 써 주세요';
  return null;
}
