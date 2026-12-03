// 6. 완성 레시피 카드 — 캔버스로 그린 카드를 그대로 보여 주고, 같은 그림을 이미지로 저장한다.
import { BRAND } from '../brand.js';
import { cardContent, cardAltText } from '../recipeCard.js';
import { drawRecipeCard } from '../cardCanvas.js';

export function setupCard({ onBag, onCrush, onAgain, onBack }) {
  const $ = (id) => document.getElementById(id);
  const T = BRAND.card;
  const img = $('card-img');
  const save = $('card-save');
  const state = $('card-state');
  let canvas = null;
  let drawId = 0;

  $('card-heading').textContent = T.heading;
  save.textContent = T.save;
  $('card-bag').textContent = T.bag;
  $('card-crush').textContent = T.crush;
  $('card-again').textContent = T.again;
  $('card-back-btn').textContent = T.back;

  const toBlob = () => new Promise((resolve) => canvas.toBlob(resolve, 'image/png'));

  save.addEventListener('click', async () => {
    if (!canvas) return;
    const blob = await toBlob();
    const file = new File([blob], T.fileName, { type: 'image/png' });
    // 휴대폰은 공유 창(사진에 저장)이 편하고, 컴퓨터는 바로 내려받기
    try {
      if (navigator.canShare?.({ files: [file] }) && matchMedia('(pointer: coarse)').matches) {
        await navigator.share({ files: [file], title: BRAND.name });
        $('card-saved').textContent = T.saved;
        return;
      }
    } catch {
      /* 공유를 닫았거나 안 되면 내려받기로 */
    }
    const url = URL.createObjectURL(blob);
    const a = Object.assign(document.createElement('a'), { href: url, download: T.fileName });
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    $('card-saved').textContent = T.saved;
  });

  $('card-bag').addEventListener('click', onBag);
  $('card-crush').addEventListener('click', onCrush);
  $('card-again').addEventListener('click', onAgain);
  $('card-back-btn').addEventListener('click', onBack);

  return {
    async show(myToast) {
      const id = ++drawId; // 그리는 도중 다시 들어오면 앞의 결과는 버린다
      canvas = null;
      save.disabled = true;
      img.hidden = true;
      $('card-saved').textContent = '';
      state.textContent = T.drawing;
      state.hidden = false;
      try {
        const content = cardContent(myToast);
        const drawn = await drawRecipeCard(content, { layers: myToast.layers, doneness: myToast.bake?.doneness ?? 50, sandwich: myToast.sandwich });
        if (id !== drawId) return;
        canvas = drawn;
        img.src = canvas.toDataURL('image/png');
        img.alt = cardAltText(content);
        img.hidden = false;
        state.hidden = true;
        save.disabled = false;
      } catch {
        if (id === drawId) state.textContent = T.failed;
      }
    },
  };
}
