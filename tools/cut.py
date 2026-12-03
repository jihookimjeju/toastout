"""손그림 시트를 그림 하나씩 투명 배경 그림(webp)으로 잘라 assets/ 에 저장한다.

쓰는 법:  python tools/cut.py
- 원본 시트는 폴더 맨 위에 그대로 두고(무거워서 git 에는 안 올림), 잘린 결과만 assets/ 에 둔다.
- 흰 바탕을 바깥에서부터 지워서, 달걀 흰자처럼 '선 안쪽의 흰색'은 남긴다.
"""
from collections import deque
from pathlib import Path

from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "assets"
SMALL = 8          # 덩어리 찾기는 1/8 크기에서 해야 빠르다
MAX_SIDE = 640     # 웹에서 쓰기 알맞은 크기
MAGENTA = (255, 0, 255)

# 시트 → 옵션과 (위→아래, 왼→오 순서로 찾은 덩어리 번호: 저장 이름)
# grow: 덩어리를 얼마나 부풀려 이을지(가까운 그림끼리 붙으면 줄인다)
# thresh: 흰 바탕으로 볼 범위(연한 색을 칠한 그림은 줄인다)
SHEETS = {
    "IMG_2125.png": {"grow": 9, "thresh": 14, "names": {0: "bread", 1: "cream-cheese", 2: "dog", 3: "green-swirl"}  # 4번(사과 슬라이스)은 재료에서 뺌},
    "IMG_2126.png": {"grow": 5, "thresh": 40, "names": {2: "lettuce", 3: "jam", 4: "butter-can", 5: "butter"}},
    "KakaoTalk_20261203_101731732_03.jpg": {"grow": 5, "thresh": 40, "names": {0: "cheese", 1: "ham", 2: "egg", 3: "tomato", 4: "basil"}},
    "토스트아웃 (1).png": {"grow": 5, "thresh": 40, "names": {0: "pan"}},
    "토스트아웃 (2).png": {"grow": 1, "thresh": 40, "names": {0: "lucky-toast", 1: "toast-friend"}},
    "토스트아웃.png": {"grow": 5, "thresh": 40, "names": {0: "spatula"}},
}


def find_blobs(im: Image.Image, grow: int = 5, min_area: int = 40):
    """흰색이 아닌 덩어리를 찾는다. [(상자, 작은 크기의 모양 마스크)] 를 돌려준다.

    노른자처럼 다른 덩어리 안에 쏙 들어간 덩어리는 따로 두지 않고 바깥 덩어리에 합친다.
    """
    gray = im.convert("L")
    small = gray.resize((gray.width // SMALL, gray.height // SMALL), Image.BOX)
    ink = small.point(lambda v: 255 if v < 245 else 0)
    if grow > 1:
        ink = ink.filter(ImageFilter.MaxFilter(grow))
    w, h = ink.size
    px = list(ink.get_flattened_data())
    seen = bytearray(w * h)
    blobs = []
    for start in range(w * h):
        if not px[start] or seen[start]:
            continue
        queue = deque([start])
        seen[start] = 1
        cells = []
        while queue:
            i = queue.popleft()
            cells.append(i)
            x = i % w
            for j in (i - 1, i + 1, i - w, i + w):
                if 0 <= j < w * h and px[j] and not seen[j] and abs(j % w - x) <= 1:
                    seen[j] = 1
                    queue.append(j)
        if len(cells) >= min_area:
            xs = [i % w for i in cells]
            ys = [i // w for i in cells]
            blobs.append({"box": (min(xs), min(ys), max(xs) + 1, max(ys) + 1), "cells": cells})

    def inside(a, b):
        return a != b and b[0] <= a[0] and b[1] <= a[1] and a[2] <= b[2] and a[3] <= b[3]

    kept = [b for b in blobs if not any(inside(b["box"], o["box"]) for o in blobs)]
    for b in kept:
        b["cells"] += [c for o in blobs if inside(o["box"], b["box"]) for c in o["cells"]]

    result = []
    for b in kept:
        mask = Image.new("L", (w, h), 0)
        mask.putdata([0] * (w * h))
        mpx = mask.load()
        for i in b["cells"]:
            mpx[i % w, i // w] = 255
        # 선 안쪽 빈 곳(달걀 흰자 등)도 그림에 포함되도록 구멍을 메운다
        holes = Image.new("L", (w + 2, h + 2), 0)
        holes.paste(mask, (1, 1))
        ImageDraw.floodfill(holes, (0, 0), 128)
        filled = holes.crop((1, 1, w + 1, h + 1)).point(lambda v: 0 if v == 128 else 255)
        x0, y0, x1, y1 = b["box"]
        result.append(((x0 * SMALL, y0 * SMALL, x1 * SMALL, y1 * SMALL), filled))
    # 한 줄에 있는 것끼리 왼→오가 되도록 줄 단위로 묶어 정렬
    return sorted(result, key=lambda r: (r[0][1] // (im.height // 12), r[0][0]))


def cut_out(im: Image.Image, box, shape: Image.Image, thresh: int) -> Image.Image:
    """상자 안을 잘라, 그 덩어리 모양 밖은 지우고 바깥쪽 흰 바탕만 투명하게 만든다."""
    pad = SMALL
    x0, y0, x1, y1 = (max(0, box[0] - pad), max(0, box[1] - pad), min(im.width, box[2] + pad), min(im.height, box[3] + pad))
    crop = im.convert("RGB").crop((x0, y0, x1, y1))
    # 작은 마스크를 원래 크기로 키워, 옆 그림 조각이 끼어들지 않게 한다
    clip = shape.resize((im.width // SMALL * SMALL, im.height // SMALL * SMALL), Image.NEAREST)
    clip = clip.crop((x0, y0, x1, y1)).filter(ImageFilter.MaxFilter(9))
    framed = Image.new("RGB", (crop.width + 2, crop.height + 2), "white")
    framed.paste(crop, (1, 1))
    ImageDraw.floodfill(framed, (0, 0), MAGENTA, thresh=thresh)
    rgba = framed.crop((1, 1, crop.width + 1, crop.height + 1)).convert("RGBA")
    cpx = clip.load()
    data = list(rgba.get_flattened_data())
    out = []
    for k, p in enumerate(data):
        x, y = k % crop.width, k // crop.width
        out.append((0, 0, 0, 0) if p[:3] == MAGENTA or not cpx[x, y] else p)
    rgba.putdata(out)
    rgba = rgba.crop(rgba.getbbox())
    rgba.thumbnail((MAX_SIDE, MAX_SIDE), Image.LANCZOS)
    return rgba


def save_poster():
    """포스터는 잘라 쓰지 않고 왼쪽(노란 면)·오른쪽(설명 면)으로 나눠 시작 화면에 쓴다."""
    im = Image.open(ROOT / "IMG_2522.png").convert("RGB")
    half = im.width // 2
    for name, box in (("poster-left", (0, 0, half, im.height)), ("poster-right", (half, 0, im.width, im.height))):
        part = im.crop(box)
        part.thumbnail((900, 900), Image.LANCZOS)
        part.save(OUT / f"{name}.jpg", quality=82)


def main(preview: bool = False):
    OUT.mkdir(exist_ok=True)
    for sheet, opt in SHEETS.items():
        im = Image.open(ROOT / sheet)
        blobs = find_blobs(im, grow=opt["grow"])
        print(sheet, "덩어리", len(blobs))
        for n, (box, shape) in enumerate(blobs):
            name = f"_{Path(sheet).stem}_{n}" if preview else opt["names"].get(n)
            if name:
                cut_out(im, box, shape, opt["thresh"]).save(OUT / f"{name}.webp", quality=86)  # webp: PNG 보다 훨씬 가볍고 투명도 유지
    if not preview:
        save_poster()


if __name__ == "__main__":
    import sys
    main(preview="--preview" in sys.argv)
