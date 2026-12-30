"""Shape every piece of static lettering once and store it as SVG outlines in type.json.

GitHub shows README SVGs as plain images, so they cannot load web fonts. Outlines always render.
Only needed when wording changes:  python3 scripts/art/outline.py <folder with the fonts>
Needs fonttools and uharfbuzz. Fonts (all OFL, from github.com/google/fonts): CormorantGaramond,
CormorantGaramond-Italic, HankenGrotesk, JetBrainsMono, NotoNastaliqUrdu, Amiri-Bold, ReemKufi.
"""
import json, sys
from io import BytesIO
from pathlib import Path

import uharfbuzz as hb
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont

FONTS = Path(sys.argv[1])
FACES = {
    "display": ("CormorantGaramond", 600), "displayBold": ("CormorantGaramond", 700),
    "displayItalic": ("CormorantGaramond-Italic", 600), "ui": ("HankenGrotesk", 500), "uiBold": ("HankenGrotesk", 700),
    "mono": ("JetBrainsMono", 500), "nastaliq": ("NotoNastaliqUrdu", 700), "amiri": ("Amiri-Bold", None), "kufi": ("ReemKufi", 700),
}
STRINGS = json.loads((Path(__file__).parent / "strings.json").read_text(encoding="utf8"))
LIVE = {"display": "0123456789,", "ui": "0123456789,. abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ"}
cache = {}


def face(name):
    if name not in cache:
        file, weight = FACES[name]
        tt = TTFont(FONTS / f"{file}.ttf")
        if weight:
            tt = instantiateVariableFont(tt, {"wght": weight})
        buf = BytesIO(); tt.save(buf)
        cache[name] = (tt, tt.getGlyphSet(), hb.Font(hb.Face(buf.getvalue())))
    return cache[name]


def outline(name, text):
    tt, glyphs, font = face(name)
    k = 1000 / tt["head"].unitsPerEm
    buf = hb.Buffer(); buf.add_str(text); buf.guess_segment_properties(); hb.shape(font, buf, {"calt": name != "mono"})
    pen = SVGPathPen(glyphs, ntos=lambda v: str(round(v))); bounds = BoundsPen(glyphs)
    x = 0
    for info, pos in zip(buf.glyph_infos, buf.glyph_positions):
        gname = tt.getGlyphName(info.codepoint)
        m = (k, 0, 0, -k, (x + pos.x_offset) * k, -pos.y_offset * k)
        glyphs[gname].draw(TransformPen(pen, m)); glyphs[gname].draw(TransformPen(bounds, m))
        x += pos.x_advance
    b = bounds.bounds or (0, 0, 0, 0)
    return {"d": pen.getCommands(), "w": round(x * k), "b": [round(v) for v in b]}


out = {"text": {f: {s: outline(f, s) for s in sorted(set(strings))} for f, strings in STRINGS.items()},
       "glyphs": {f: {c: {k: v for k, v in outline(f, c).items() if k != "b"} for c in chars} for f, chars in LIVE.items()}}
(Path(__file__).parent / "type.json").write_text(json.dumps(out, ensure_ascii=False, separators=(",", ":")), encoding="utf8")
