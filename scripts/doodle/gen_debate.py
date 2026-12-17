"""DebateCheating ("is it cheating?" his answer vs hers) — ORG-226 sample, design #1.

Reuses the hungry/ people cast sheet. One character per image (crop of the sheet) so the model
draws only that person; the hook/end images use the full sheet.

usage: python gen_debate.py [key ...]     # default: all; QUALITY env (default low; sample uses medium)
Outputs: carousel-vid/public/reels/doodle/debate/
"""
import base64, io, sys
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from oa import client, DOODLE, QUALITY
from gen_hungry import STYLE, whiten, cost, SHEET

MODEL = "gpt-image-2"
OUT = DOODLE / "debate"; (OUT / "raw").mkdir(parents=True, exist_ok=True)

GF = ("GIRLFRIEND: young woman, long dark-brown hair in a high ponytail with straight bangs, light skin, "
      "mustard-yellow cardigan over a plain white t-shirt, black leggings, white sneakers.")
BF = ("BOYFRIEND: young man, short black hair with a small cowlick, light-tan skin, plain navy-blue t-shirt, "
      "khaki pants, white sneakers.")
CROP = {"gf": (420, 90, 770, 1000), "bf": (760, 20, 1100, 1000), "both": None}

SCENES = {
    # key: (who, scene)
    "hook": ("both", "The two stand back to back, both with arms crossed tightly, both turned away from each other with "
                     "annoyed pouting faces, eyes closed, a small dark scribble cloud between their heads."),
    "gf_yes": ("gf", "She stands alone, leaning forward, pointing one finger firmly forward, outraged face with huge round "
                     "eyes and open shouting mouth, a small red anger mark on her forehead."),
    "gf_no": ("gf", "She stands alone, relaxed, shrugging with both palms up and a small carefree smile, eyes closed, "
                    "one hip popped, totally unbothered."),
    "bf_yes": ("bf", "He stands alone with arms crossed, serious stern face, nodding firmly, eyebrows down, "
                     "like a strict judge."),
    "bf_no": ("bf", "He stands alone shrugging with both palms up, confused awkward smile, one big sweat drop on his head, "
                    "eyebrows raised."),
    "end": ("both", "The two stand side by side facing the viewer: she points at him with a suspicious squint, "
                    "he points at her with a nervous grin and a sweat drop, a small question mark above each head."),
}


def ref_png(who):
    im = Image.open(SHEET).convert("RGB")
    if CROP[who]:
        im = im.crop(CROP[who])
    b = io.BytesIO(); im.save(b, "PNG"); b.name = f"ref_{who}.png"; b.seek(0)
    return b


def gen(c, key):
    who, scene = SCENES[key]
    cast = {"gf": f"ONLY this one character, alone, nobody else in the image: {GF}",
            "bf": f"ONLY this one character, alone, nobody else in the image: {BF}",
            "both": f"ONLY these two original characters, nobody else: {GF} {BF}"}[who]
    p = (f"{STYLE}\n\nUse the attached character reference: redraw the exact same character design (hair, skin tone, "
         f"outfit, proportions). {cast}\n\nScene: {scene}\n"
         "Square composition, full body, character(s) fill about 70% of the height, white background all around.")
    r = c.images.edit(model=MODEL, image=[ref_png(who)], prompt=p, size="1024x1024", quality=QUALITY)
    print(key, QUALITY, cost(getattr(r, "usage", None)), flush=True)
    b = base64.b64decode(r.data[0].b64_json)
    (OUT / "raw" / f"{key}.png").write_bytes(b); whiten(b).save(OUT / f"{key}.png"); print("wrote", key, flush=True)


if __name__ == "__main__":
    c = client()
    keys = sys.argv[1:] or list(SCENES)
    with ThreadPoolExecutor(6) as ex:
        list(ex.map(lambda k: gen(c, k), keys))
