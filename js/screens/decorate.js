// 토스트 꾸미기 판: 아래 토핑을 누르면 토스트에 붙고, 끌어서 옮기고, 눌러 고른 뒤 크기·방향을 바꾼다.
import { BRAND } from '../brand.js';
import { STICKERS, STICKER_BY_KIND } from '../stickers.js';
import {
  addSticker, moveSticker, scaleSticker, rotateSticker, removeSticker, bringToFront, cleanDecor,
} from '../decor.js';
import { loadDraft, saveDraft } from '../draft.js';

const DRAFT_KEY = 'toastout:decor';

export function setupDecorate() {
  const board = document.querySelector('#decor-board');
  const layer = document.querySelector('#decor-layer');
  const tray = document.querySelector('#decor-tray');
  const tools = document.querySelector('#decor-tools');
  const T = BRAND.decor;

  document.querySelector('#decor-label').textContent = T.label;

  let list = cleanDecor(loadDraft(DRAFT_KEY, { items: [] }).items);
  let selected = null;

  const commit = (next) => {
    list = next;
    saveDraft(DRAFT_KEY, { items: list });
    render();
  };

  function render() {
    const width = board.clientWidth;
    layer.replaceChildren(
      ...list.map((s) => {
        const info = STICKER_BY_KIND[s.kind];
        const img = document.createElement('img');
        img.src = info.src;
        img.alt = info.label;
        img.draggable = false;
        img.className = 'sticker' + (s.id === selected ? ' is-selected' : '');
        img.dataset.id = s.id;
        img.style.width = `${info.size * s.scale * width}px`;
        img.style.left = `${s.x * 100}%`;
        img.style.top = `${s.y * 100}%`;
        img.style.transform = `translate(-50%, -50%) rotate(${s.rot}deg)`;
        return img;
      }),
    );
    tools.hidden = selected === null || !list.some((s) => s.id === selected);
  }

  // 토핑 고르는 줄
  tray.replaceChildren(
    ...STICKERS.map((s) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tray-item';
      btn.innerHTML = `<img alt="" src="${s.src}"><span></span>`;
      btn.querySelector('span').textContent = s.label;
      btn.addEventListener('click', () => {
        const next = addSticker(list, s.kind);
        if (next === list) return; // 가득 찼다
        selected = next.at(-1).id;
        commit(next);
      });
      return btn;
    }),
  );

  // 끌어서 옮기기 (손가락·마우스 모두 pointer 이벤트로)
  let drag = null;
  layer.addEventListener('pointerdown', (e) => {
    const el = e.target.closest('.sticker');
    if (!el) return;
    e.preventDefault();
    const id = Number(el.dataset.id);
    selected = id;
    list = bringToFront(list, id);
    drag = { id, pointer: e.pointerId };
    layer.setPointerCapture(e.pointerId);
    render();
  });
  layer.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.pointer) return;
    const r = board.getBoundingClientRect();
    list = moveSticker(list, drag.id, (e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height);
    render();
  });
  const endDrag = () => {
    if (!drag) return;
    drag = null;
    commit(list);
  };
  layer.addEventListener('pointerup', endDrag);
  layer.addEventListener('pointercancel', endDrag);

  // 빈 곳을 누르면 고르기 해제
  board.addEventListener('pointerdown', (e) => {
    if (!e.target.closest('.sticker')) {
      selected = null;
      render();
    }
  });

  const actions = {
    smaller: () => commit(scaleSticker(list, selected, 1 / 1.2)),
    bigger: () => commit(scaleSticker(list, selected, 1.2)),
    rotate: () => commit(rotateSticker(list, selected, 30)),
    remove: () => {
      const next = removeSticker(list, selected);
      selected = null;
      commit(next);
    },
  };
  for (const [name, run] of Object.entries(actions)) {
    const btn = tools.querySelector(`[data-act="${name}"]`);
    btn.textContent = T.tools[name];
    btn.addEventListener('click', run);
  }
  const clear = document.querySelector('#decor-clear');
  clear.textContent = T.clear;
  clear.addEventListener('click', () => {
    selected = null;
    commit([]);
  });

  // 화면 너비가 바뀌면 스티커 크기를 다시 잰다
  new ResizeObserver(render).observe(board);
  render();

  return { get: () => list.map((s) => ({ ...s })) };
}
