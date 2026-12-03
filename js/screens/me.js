// 2. 나는 어떤 토스트? — 종이 워크시트를 화면으로 옮긴 것
import { BRAND } from '../brand.js';
import { ART } from '../art.js';
import { cleanProfile, isReady, toastTitle, LIMITS, EMPTY_PROFILE } from '../profile.js';
import { loadDraft, saveDraft } from '../draft.js';

const DRAFT_KEY = 'toastout:me';

export function setupMe({ onNext, onBack }) {
  const form = document.querySelector('#me-form');
  const title = document.querySelector('#me-title');
  const next = document.querySelector('#me-next');
  const T = BRAND.me;

  document.querySelector('#me-heading').textContent = T.heading;
  document.querySelector('#me-toast').src = ART.toastFriend;
  document.querySelector('#me-hint').textContent = T.hint;
  next.textContent = T.next;

  // 칸마다 이름표 · 예시 · 글자 수 제한을 brand.js / profile.js 에서 채운다
  for (const key of Object.keys(LIMITS)) {
    const field = form.elements[key];
    field.maxLength = LIMITS[key];
    field.placeholder = T.placeholders[key];
    const label = form.querySelector(`label[for="me-${key}"]`);
    if (!label) continue;
    label.textContent = T.labels[key];
    // 특징 · 맛 칸에 무엇을 적는지 짧은 물음을 붙인다
    if (T.guides[key]) label.append(Object.assign(document.createElement('span'), { className: 'label-guide', textContent: T.guides[key] }));
  }

  const draft = loadDraft(DRAFT_KEY, EMPTY_PROFILE);
  for (const key of Object.keys(LIMITS)) form.elements[key].value = draft[key];

  const read = () => cleanProfile(Object.fromEntries(new FormData(form)));
  const refresh = () => {
    const profile = read();
    title.textContent = toastTitle(profile.name);
    next.disabled = !isReady(profile);
    saveDraft(DRAFT_KEY, profile);
  };

  form.addEventListener('input', refresh);
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (isReady(read())) onNext({ profile: read() });
  });
  document.querySelector('#me-back').addEventListener('click', onBack);
  refresh();
}
