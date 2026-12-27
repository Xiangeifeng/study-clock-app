"""Generate the study-clock app icon and splash set (Pillow, no external assets)."""
import os
from PIL import Image, ImageDraw, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RES = os.path.join(ROOT, "android", "app", "src", "main", "res")
ASSETS = os.path.join(ROOT, "assets", "icon")

# ---- design tokens -------------------------------------------------------
BG_TOP = (20, 24, 31)
BG_BOTTOM = (10, 13, 17)
CARD_TOP = (48, 51, 57)
CARD_BOTTOM = (22, 23, 27)
EDGE = (86, 90, 100)
SEAM = (6, 7, 9)
SEAM_HL = (46, 48, 54)
DIGIT = (246, 248, 251)
ACCENT = (242, 180, 65)

FONT_CANDIDATES = [
    r"C:\Windows\Fonts\segoeuib.ttf",
    r"C:\Windows\Fonts\seguisb.ttf",
    r"C:\Windows\Fonts\arialbd.ttf",
]


def load_font(size):
    for path in FONT_CANDIDATES:
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def vgrad(w, h, top, bottom):
    strip = Image.new("RGB", (1, h))
    for y in range(h):
        t = y / max(1, h - 1)
        strip.putpixel((0, y), tuple(round(top[i] + (bottom[i] - top[i]) * t) for i in range(3)))
    return strip.resize((w, h), Image.BILINEAR)


def rounded_mask(w, h, radius):
    mask = Image.new("L", (w, h), 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, w - 1, h - 1], radius=radius, fill=255)
    return mask


def draw_card(canvas, cx, cy, cw, ch):
    """Draw one split-flap card centred at (cx, cy) on an RGBA canvas."""
    x0, y0 = int(cx - cw / 2), int(cy - ch / 2)
    radius = max(6, int(cw * 0.13))

    card = vgrad(cw, ch, CARD_TOP, CARD_BOTTOM).convert("RGBA")
    draw = ImageDraw.Draw(card)

    # top edge highlight (clipped by the rounded mask on paste)
    hl_h = max(1, int(ch * 0.012))
    inset = max(2, int(cw * 0.07))
    draw.rectangle([inset, max(1, int(ch * 0.01)), cw - inset, hl_h], fill=EDGE)

    # seam
    seam_h = max(2, int(ch * 0.014))
    seam_y = (ch - seam_h) // 2
    draw.rectangle([0, seam_y, cw, seam_y + seam_h - 1], fill=SEAM)
    draw.rectangle([0, seam_y + seam_h, cw, seam_y + seam_h + max(1, int(ch * 0.005))], fill=SEAM_HL)

    # digits: fill the card width
    font_size = max(10, int(ch * 0.5 / 0.70))
    font = load_font(font_size)
    while font_size > 8:
        font = load_font(font_size)
        box = draw.textbbox((0, 0), "12", font=font)
        w, h = box[2] - box[0], box[3] - box[1]
        if w <= cw * 0.9 and h <= ch * 0.58:
            break
        font_size = max(8, int(font_size * 0.95))

    box = draw.textbbox((0, 0), "12", font=font)
    tw, th = box[2] - box[0], box[3] - box[1]
    draw.text(((cw - tw) / 2 - box[0], (ch - th) / 2 - box[1]), "12", font=font, fill=DIGIT)

    canvas.paste(card, (x0, y0), rounded_mask(cw, ch, radius))


def make_square(size, card_ratio=0.62, transparent=False):
    """Square icon: background + one card."""
    SS = 4 if size <= 256 else 2
    work = size * SS
    canvas = Image.new("RGBA", (work, work), (0, 0, 0, 0))
    if not transparent:
        bg = vgrad(work, work, BG_TOP, BG_BOTTOM).convert("RGBA")
        canvas.paste(bg, (0, 0))
    cw = int(work * card_ratio)
    ch = int(cw * 1.10)
    draw_card(canvas, work / 2, work / 2, cw, ch)
    return canvas.resize((size, size), Image.LANCZOS)


def make_round(size):
    square = make_square(size, 0.62)
    mask = Image.new("L", (size, size), 0)
    ImageDraw.Draw(mask).ellipse([0, 0, size - 1, size - 1], fill=255)
    out = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    out.paste(square, (0, 0), mask)
    return out


def make_foreground(size):
    """Adaptive foreground: transparent, art inside the 66/108 safe zone."""
    SS = 4
    work = size * SS
    canvas = Image.new("RGBA", (work, work), (0, 0, 0, 0))
    cw = int(work * 0.46)
    ch = int(cw * 1.10)
    draw_card(canvas, work / 2, work / 2, cw, ch)
    return canvas.resize((size, size), Image.LANCZOS)


def make_splash(w, h):
    canvas = Image.new("RGB", (w, h), (11, 14, 18))
    icon_size = int(min(w, h) * 0.34)
    icon = make_square(icon_size, 0.56)
    icon = icon.resize((icon_size, icon_size), Image.LANCZOS)
    canvas.paste(icon, ((w - icon_size) // 2, (h - icon_size) // 2), icon)
    return canvas


# ---- outputs -------------------------------------------------------------
os.makedirs(ASSETS, exist_ok=True)

master = make_square(1024, 0.58)
master.save(os.path.join(ASSETS, "icon-1024.png"))
make_square(512, 0.58).save(os.path.join(ASSETS, "icon-512.png"))
make_square(192, 0.58).save(os.path.join(ASSETS, "icon-192.png"))
make_square(180, 0.58).save(os.path.join(ASSETS, "apple-touch-icon.png"))
make_square(32, 0.60).save(os.path.join(ASSETS, "favicon-32.png"))

DENSITIES = {
    "mdpi": 48,
    "hdpi": 72,
    "xhdpi": 96,
    "xxhdpi": 144,
    "xxxhdpi": 192,
}

for name, px in DENSITIES.items():
    folder = os.path.join(RES, "mipmap-" + name)
    make_square(px, 0.58).save(os.path.join(folder, "ic_launcher.png"))
    make_round(px).save(os.path.join(folder, "ic_launcher_round.png"))
    make_foreground(int(px * 2.25)).save(os.path.join(folder, "ic_launcher_foreground.png"))

SPLASHES = {
    "drawable": (480, 320),
    "drawable-land-mdpi": (480, 320),
    "drawable-land-hdpi": (800, 480),
    "drawable-land-xhdpi": (1280, 720),
    "drawable-land-xxhdpi": (1600, 960),
    "drawable-land-xxxhdpi": (1920, 1280),
    "drawable-port-mdpi": (320, 480),
    "drawable-port-hdpi": (480, 800),
    "drawable-port-xhdpi": (720, 1280),
    "drawable-port-xxhdpi": (960, 1600),
    "drawable-port-xxxhdpi": (1280, 1920),
}

for folder, (w, h) in SPLASHES.items():
    make_splash(w, h).save(os.path.join(RES, folder, "splash.png"))

# web copies
for name in ("icon-192.png", "icon-512.png", "apple-touch-icon.png", "favicon-32.png"):
    src = os.path.join(ASSETS, name)
    dst = os.path.join(ROOT, "dist", name)
    Image.open(src).save(dst)

print("icons + splashes generated")
