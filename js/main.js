import { BRAND } from './brand.js';
import { ART } from './art.js';
import { showScreen } from './router.js';
import { setupMe } from './screens/me.js';
import { setupBake } from './screens/bake.js';
import { setupGather } from './screens/gather.js';
import { setupStack } from './screens/stack.js';
import { setupCard } from './screens/card.js';
import { setupCrush } from './screens/crush.js';
import { setupEat } from './screens/eat.js';
import { isMuted, setMuted } from './sound.js';

const $ = (sel) => document.querySelector(sel);
const screens = () => document.querySelectorAll('[data-screen]');
const go = (id) => {
  showScreen(screens(), id);
  window.scrollTo(0, 0);
};

// 지금 만들고 있는 나의 토스트. 화면을 지날 때마다 채워진다.
const myToast = { profile: null, bake: null, recipes: [], layers: [], sandwich: false, lucky: null };

// 문구·그림을 brand.js / art.js 에서 채운다 (HTML 에 같은 글을 두 번 적지 않도록)
function fill() {
  document.title = `${BRAND.title} — ${BRAND.name}`;
  $('#title').textContent = BRAND.title;
  $('#tagline').textContent = BRAND.tagline;
  $('#hero').src = ART.luckyToast;
  $('#question').textContent = BRAND.question;
  $('#answer').textContent = BRAND.answer;
  $('#steps').replaceChildren(...BRAND.steps.map((s) => Object.assign(document.createElement('li'), { textContent: s })));
  $('#start').textContent = BRAND.start;
  $('#contact-text').textContent = BRAND.contactText;
  const link = $('#contact-link');
  link.textContent = BRAND.contactLink;
  link.href = BRAND.contactUrl;
}

fill();
setupMe({
  onNext: ({ profile }) => {
    myToast.profile = profile;
    go('bake');
  },
  onBack: () => go('start'),
});
const bake = setupBake({
  onNext: (bake) => {
    myToast.bake = bake;
    go('gather');
  },
  onBack: () => go('me'),
});

const stack = setupStack({
  onNext: ({ layers, sandwich, lucky }) => {
    myToast.layers = layers;
    myToast.sandwich = sandwich;
    myToast.lucky = lucky;
    card.show(myToast);
    go('card');
  },
  onBack: () => go('gather'),
});
setupGather({
  onNext: (recipes) => {
    myToast.recipes = recipes;
    stack.show(myToast);
    go('stack');
  },
});
const card = setupCard({
  onBag: () => {
    eat.show(myToast);
    go('eat');
  },
  onCrush: () => {
    crush.show(myToast);
    go('crush');
  },
  // 처음부터: 쓰던 내용은 남겨 두고(고쳐 쓰기 쉽게) 첫 화면으로
  onAgain: () => {
    bake.reset();
    go('start');
  },
  onBack: () => go('stack'),
});
const eat = setupEat({
  onBack: () => go('card'),
  onAgain: () => {
    bake.reset();
    go('start');
  },
});
const crush = setupCrush({
  onBack: () => go('card'),
  onAgain: () => {
    bake.reset();
    go('start');
  },
});

// 소리 켜고 끄기 (기본은 켬, 고른 것은 이 브라우저에 기억)
const soundBtn = $('#sound-toggle');
const paintSound = () => {
  soundBtn.textContent = isMuted() ? BRAND.sound.off : BRAND.sound.on;
  soundBtn.setAttribute('aria-pressed', String(!isMuted()));
};
soundBtn.addEventListener('click', () => {
  setMuted(!isMuted());
  paintSound();
});
paintSound();
showScreen(screens(), 'start');
$('#start').addEventListener('click', () => go('me'));
$('#back').addEventListener('click', () => {
  bake.reset();
  go('bake');
});
