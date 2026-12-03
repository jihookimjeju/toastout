# 프라이팬 그림(assets/pan.webp)에 같이 그려진 노란 버터를 떼어 낸다.
#   assets/pan-empty.webp  : 버터 자리를 팬 색으로 메운 빈 팬
#   assets/pan-butter.webp : 버터만 (투명 바탕) — 굽기 화면에서 천천히 녹인다
# tools/cut.py 로 pan.webp 를 다시 만들었다면 이것도 다시 돌린다:  python tools/split_butter.py
from pathlib import Path
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
pan = Image.open(ROOT / "assets/pan.webp").convert("RGBA")
W, H = pan.size
px = pan.load()

# 1) 버터 = 노란 점들 (테두리 선까지 품도록 조금 넓힌다)
yellow = Image.new("L", (W, H), 0)
yp = yellow.load()
for y in range(H):
    for x in range(W):
        r, g, b, a = px[x, y]
        if a > 200 and r > 170 and g > 140 and b < 150:
            yp[x, y] = 255
butter_mask = yellow.filter(ImageFilter.MaxFilter(5))
box = butter_mask.getbbox()
print("버터 자리", box, "그림 크기", (W, H))

# 2) 버터만 오려 내기
butter = Image.new("RGBA", (W, H), (0, 0, 0, 0))
butter.paste(pan, (0, 0), butter_mask)
butter.crop(box).save(ROOT / "assets/pan-butter.webp", quality=90)

# 3) 빈 팬: 버터 자리를 둘레의 팬 색으로 메운다
fill = butter_mask.filter(ImageFilter.MaxFilter(5))
empty = pan.copy()
ep = empty.load()
fp = fill.load()
x0, y0 = box[0] - 8, box[1] - 8
pan_color = px[max(0, x0), max(0, y0)]
for y in range(H):
    for x in range(W):
        # 버터 테두리 바깥에 남는 밝은 점(얼굴 반짝이 등)까지 지우려고 네모 안의 밝은 점도 메운다
        near = box[0] - 6 <= x <= box[2] + 6 and box[1] - 6 <= y <= box[3] + 6
        r, g, b, a = px[x, y]
        if fp[x, y] or (near and r + g + b > 150):
            ep[x, y] = pan_color
empty.save(ROOT / "assets/pan-empty.webp", quality=90)

# 화면에서 버터를 놓을 자리 (팬 그림 대비 %) — css 의 .pan-butter 값과 맞춘다
cx = (box[0] + box[2]) / 2 / W * 100
cy = (box[1] + box[3]) / 2 / H * 100
bw = (box[2] - box[0]) / W * 100
print(f"left {cx:.1f}%  top {cy:.1f}%  width {bw:.1f}%")
