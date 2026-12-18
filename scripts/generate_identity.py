"""Regenerate the 512x512 submission logo using only Pillow.

    py -3 scripts/generate_identity.py
"""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

SIZE = 512
BG = (16, 24, 28, 255)
LINE = (48, 69, 77, 255)
LIME = (156, 230, 176, 255)
AMBER = (240, 179, 91, 255)
TEXT = (232, 238, 240, 255)


def arc(draw, radius, width, colour, start, end):
    box = (256 - radius, 256 - radius, 256 + radius, 256 + radius)
    draw.arc(box, start, end, fill=colour, width=width)


def main():
    image = Image.new("RGBA", (SIZE, SIZE), (0, 0, 0, 0))
    draw = ImageDraw.Draw(image)
    draw.rounded_rectangle((0, 0, SIZE - 1, SIZE - 1), radius=96, fill=BG)
    arc(draw, 178, 14, LINE, 0, 360)
    # Broken rings suggest separate wavefronts agreeing on one epicentre.
    for start, end in ((18, 118), (150, 242), (268, 350)):
        arc(draw, 128, 14, LIME, start, end)
    for start, end in ((70, 142), (196, 300), (326, 400)):
        arc(draw, 76, 14, AMBER, start, end)
    draw.ellipse((230, 230, 282, 282), fill=LIME)
    font_path = Path("C:/Windows/Fonts/segoeuib.ttf")
    font = ImageFont.truetype(str(font_path), 42) if font_path.exists() else None
    draw.text((256, 432), "SA", anchor="mm", fill=TEXT, font=font)
    output = Path(__file__).resolve().parents[1] / "public" / "identity-512.png"
    image.convert("RGB").save(output, "PNG", optimize=True)
    print(f"wrote {output} ({output.stat().st_size} bytes)")


if __name__ == "__main__":
    main()
