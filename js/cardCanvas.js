// 완성 레시피 카드를 캔버스에 그린다 → 화면에 보여 주고, 그대로 이미지로 저장한다.
import { ART } from './art.js';
import { INGREDIENT_BY_KIND, layerSrc } from './ingredients.js';
import { layerPlace, TOP_BREAD } from './stack.js';
import { wrapText } from './recipeCard.js';

const W = 1080; // 휴대폰 사진 크기에 맞춘 너비
const PAD = 72;
const COLOR = { bg: '#fde94a', paper: '#fffaf0', ink: '#1d1a17', soft: '#5b5148', toast: '#f6b45a' };
const HAND = "'Gaegu', 'Malgun Gothic', sans-serif";
const BODY = "'Apple SD Gothic Neo', 'Malgun Gothic', system-ui, sans-serif";

const loadImage = (src) =>
  new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null); // 그림 하나가 안 불러와져도 카드는 그린다
    img.src = src;
  });

/** 구움 정도만큼 빵을 갈색으로 덮는다 (ctx.filter 가 없는 브라우저도 있어서 겹쳐 칠하는 방식) */
function bakedBread(img, doneness) {
  const c = document.createElement('canvas');
  c.width = img.naturalWidth;
  c.height = img.naturalHeight;
  const g = c.getContext('2d');
  g.drawImage(img, 0, 0);
  g.globalCompositeOperation = 'source-atop';
  const d = Math.min(1.1, Math.max(0, doneness / 100));
  g.fillStyle = `rgba(110, 55, 15, ${(d * 0.55).toFixed(2)})`;
  g.fillRect(0, 0, c.width, c.height);
  return c;
}

function roundRect(g, x, y, w, h, r) {
  g.beginPath();
  g.moveTo(x + r, y);
  g.arcTo(x + w, y, x + w, y + h, r);
  g.arcTo(x + w, y + h, x, y + h, r);
  g.arcTo(x, y + h, x, y, r);
  g.arcTo(x, y, x + w, y, r);
  g.closePath();
}

/** 카드 글자에 쓰는 손글씨 글꼴 조각을 미리 불러온다 (안 그러면 첫 그림에 기본 글꼴이 섞인다) */
async function loadFonts(content) {
  const text = [content.title, content.footer, content.lucky, ...content.facts.flat(), ...content.recipes.flatMap((r) => [r.name, r.when, r.how]), '나의 회복 레시피 행운 →'].join(' ');
  try {
    await Promise.all([document.fonts.load(`700 64px ${HAND}`, text), document.fonts.load(`400 40px ${HAND}`, text)]);
  } catch {
    /* 글꼴을 못 불러오면 기본 글꼴로 그린다 */
  }
}

// 토핑이 빵 밖으로 살짝 삐져나와도 잘리지 않게 둘레에 남겨 두는 여백 (빵 너비 대비)
const TOAST_MARGIN = 0.12;

/** 구운 빵 + 쌓은 재료만 그린 캔버스 (카드의 접시 위 · 뿌수기 화면에 같이 쓴다) */
function paintToast(bread, icons, layers, doneness, bw, sandwich = false) {
  if (!bread) return null;
  const bh = (bw * bread.naturalHeight) / bread.naturalWidth;
  const m = Math.round(bw * TOAST_MARGIN);
  const c = document.createElement('canvas');
  c.width = Math.round(bw + m * 2);
  c.height = Math.round(bh + m * 2);
  const g = c.getContext('2d');
  const cx = c.width / 2;
  const cy = c.height / 2;
  g.drawImage(bakedBread(bread, doneness), cx - bw / 2, cy - bh / 2, bw, bh);
  layers.forEach((r, i) => {
    const img = icons[i];
    if (!img) return;
    const p = layerPlace(i, r.kind);
    const w = bw * p.size;
    const h = (w * img.naturalHeight) / img.naturalWidth;
    g.save();
    g.translate(cx + (bw * p.dx) / 100, cy + (bh * p.dy) / 100);
    g.rotate((p.rot * Math.PI) / 180);
    g.drawImage(img, -w / 2, -h / 2, w, h);
    g.restore();
  });
  if (sandwich) {
    // 샌드위치 윗빵: 쌓기 화면과 같은 자리 · 같은 구움 정도
    g.save();
    g.translate(cx + (bw * TOP_BREAD.dx) / 100, cy + (bh * TOP_BREAD.dy) / 100);
    g.rotate((TOP_BREAD.rot * Math.PI) / 180);
    g.drawImage(bakedBread(bread, doneness), -bw / 2, -bh / 2, bw * TOP_BREAD.size, bh * TOP_BREAD.size);
    g.restore();
  }
  return c;
}

/** 완성 토스트 그림만 따로 (뿌수기 화면용). 빵 그림을 못 불러오면 null */
export async function drawToast({ layers = [], doneness = 50, sandwich = false }, width = 600) {
  const [bread, ...tops] = await Promise.all([
    loadImage(ART.bread),
    ...layers.map((r) => loadImage(layerSrc(r.kind))),
  ]);
  return paintToast(bread, tops, layers, doneness, width, sandwich);
}

export async function drawRecipeCard(content, { layers, doneness, sandwich = false }) {
  await loadFonts(content);
  // icons = 레시피 목록 옆 재료 그림, tops = 빵 위에 올린 모습 (잼은 둘이 다르다)
  const [bread, ...imgs] = await Promise.all([
    loadImage(ART.bread),
    ...layers.map((r) => loadImage(INGREDIENT_BY_KIND[r.kind].src)),
    ...layers.map((r) => loadImage(layerSrc(r.kind))),
  ]);
  const icons = imgs.slice(0, layers.length);
  const tops = imgs.slice(layers.length);

  // 높이를 미리 알 수 없으니 넉넉히 그리고 마지막에 잘라 낸다
  const big = document.createElement('canvas');
  big.width = W;
  big.height = 4000;
  const g = big.getContext('2d');
  const inner = W - PAD * 2;
  let y = PAD;

  // 제목
  g.fillStyle = COLOR.ink;
  g.textAlign = 'center';
  g.textBaseline = 'top';
  g.font = `700 88px ${HAND}`;
  for (const line of wrapText(content.title, inner, (t) => g.measureText(t).width)) {
    g.fillText(line, W / 2, y);
    y += 96;
  }
  y += 16;

  // 접시 위 토스트
  const plate = 640;
  const cx = W / 2;
  const cy = y + plate / 2;
  g.fillStyle = '#fff';
  g.beginPath();
  g.arc(cx, cy, plate / 2, 0, Math.PI * 2);
  g.fill();
  g.lineWidth = 6;
  g.strokeStyle = COLOR.ink;
  g.stroke();
  const toast = paintToast(bread, tops, layers, doneness, plate * 0.66, sandwich);
  if (toast) g.drawImage(toast, cx - toast.width / 2, cy - toast.height / 2);
  y += plate + 40;

  // 종이 한 장 위에 나에 대한 글과 레시피
  const paperTop = y;
  y += 44;
  g.textAlign = 'left';
  const write = (text, font, color, lineH, indent = 0) => {
    g.font = font;
    g.fillStyle = color;
    for (const line of wrapText(text, inner - 80 - indent, (t) => g.measureText(t).width)) {
      g.fillText(line, PAD + 40 + indent, y);
      y += lineH;
    }
  };
  // 종이 바탕을 글보다 먼저 칠해야 하므로, 1차로 글 높이만 재고 2차로 글을 쓴다
  const blocks = content.facts.map(([k, v]) => ({ k, v }));
  let h = 44;
  const lineCount = (text, font, indent = 0) => {
    g.font = font;
    return wrapText(text, inner - 80 - indent, (t) => g.measureText(t).width).length;
  };
  for (const b of blocks) h += 52 + lineCount(b.v, `400 40px ${BODY}`) * 54 + 14;
  if (content.recipes.length) {
    h += 76;
    for (const r of content.recipes) {
      h += r.when ? lineCount(`${r.when} →`, `400 34px ${BODY}`, 110) * 46 : 0;
      h += Math.max(lineCount(r.how, `700 42px ${BODY}`, 110) * 56, 60) + 22;
    }
  }
  h += 20;
  g.fillStyle = COLOR.paper;
  roundRect(g, PAD, paperTop, inner, h, 36);
  g.fill();
  g.lineWidth = 6;
  g.strokeStyle = COLOR.ink;
  g.stroke();

  // 2차: 글 쓰기
  for (const b of blocks) {
    write(b.k, `700 46px ${HAND}`, COLOR.soft, 52);
    write(b.v, `400 40px ${BODY}`, COLOR.ink, 54);
    y += 14;
  }
  if (content.recipes.length) {
    y += 12;
    write('나의 회복 레시피', `700 56px ${HAND}`, COLOR.ink, 64);
    content.recipes.forEach((r, i) => {
      const top = y;
      const img = icons[i];
      if (img) {
        const s = 84 / Math.max(img.naturalWidth, img.naturalHeight);
        g.drawImage(img, PAD + 40, top + 4, img.naturalWidth * s, img.naturalHeight * s);
      }
      if (r.when) write(`${r.when} →`, `400 34px ${BODY}`, COLOR.soft, 46, 110);
      write(r.how, `700 42px ${BODY}`, COLOR.ink, 56, 110);
      y = Math.max(y, top + 60) + 22;
    });
  }
  y = paperTop + h + 36;

  // 행운 문구
  if (content.lucky) {
    g.font = `700 50px ${HAND}`;
    const lines = wrapText(`🍀 ${content.lucky}`, inner - 80, (t) => g.measureText(t).width);
    const bh = lines.length * 60 + 50;
    g.fillStyle = COLOR.ink;
    roundRect(g, PAD, y, inner, bh, 36);
    g.fill();
    g.fillStyle = COLOR.paper;
    g.textAlign = 'center';
    lines.forEach((line, i) => g.fillText(line, W / 2, y + 25 + i * 60));
    y += bh + 36;
  }

  // 아래 서명
  g.textAlign = 'center';
  g.font = `700 40px ${HAND}`;
  g.fillStyle = COLOR.soft;
  g.fillText(content.footer, W / 2, y);
  y += 40 + PAD;

  // 노란 바탕을 깔고 잘라 낸다
  const out = document.createElement('canvas');
  out.width = W;
  out.height = y;
  const o = out.getContext('2d');
  o.fillStyle = COLOR.bg;
  o.fillRect(0, 0, W, y);
  o.drawImage(big, 0, 0);
  return out;
}
