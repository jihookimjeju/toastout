// 화면은 한 번에 하나만 보인다. [data-screen] 요소들 중 고른 것만 보이고 나머지는 숨긴다.
// DOM 없이도 테스트할 수 있게, dataset·hidden 만 있으면 되는 모양으로 받는다.
export function showScreen(screens, id) {
  let found = false;
  for (const el of screens) {
    const match = el.dataset.screen === id;
    el.hidden = !match;
    if (match) found = true;
  }
  if (!found) throw new Error(`없는 화면: ${id}`);
  return id;
}
