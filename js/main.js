import { BRAND } from './brand.js';
import { ART } from './art.js';
import { showScreen } from './router.js';

const $ = (sel) => document.querySelector(sel);
const screens = () => document.querySelectorAll('[data-screen]');

// 문구·그림을 brand.js / art.js 에서 채운다 (HTML 에 같은 글을 두 번 적지 않도록)
function fill() {
  document.title = `${BRAND.name} — 나만의 회복 토스트 레시피`;
  $('#title').textContent = BRAND.name;
  $('#tagline').textContent = BRAND.tagline;
  $('#hero').src = ART.luckyToast;
  $('#question').textContent = BRAND.question;
  $('#answer').textContent = BRAND.answer;
  $('#steps').replaceChildren(...BRAND.steps.map((s) => Object.assign(document.createElement('li'), { textContent: s })));
  $('#start').textContent = BRAND.start;
  $('#coming').textContent = BRAND.comingSoon;
  $('#contact-text').textContent = BRAND.contactText;
  const link = $('#contact-link');
  link.textContent = BRAND.contactLink;
  link.href = BRAND.contactUrl;
}

fill();
showScreen(screens(), 'start');
$('#start').addEventListener('click', () => showScreen(screens(), 'me'));
$('#back').addEventListener('click', () => showScreen(screens(), 'start'));
