// 쓰던 내용을 이 브라우저에만 잠깐 보관한다 (새로고침해도 안 날아가게).
// 비공개 창 등에서는 저장소가 막힐 수 있으니 실패해도 조용히 넘어간다.
export function loadDraft(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? { ...fallback, ...JSON.parse(raw) } : { ...fallback };
  } catch {
    return { ...fallback };
  }
}

export function saveDraft(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* 저장이 안 돼도 화면은 그대로 쓸 수 있다 */
  }
}
