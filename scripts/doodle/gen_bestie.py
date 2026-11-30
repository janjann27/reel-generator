"""DoodleCrashoutBestie ("which crashout bestie are you?"): from flamingo.app.reels viral DgDHiBRFDHd
"what kinda bestie are you? (Crashout Edition)" (Nov 22 2026: 180k reach, 32.7k shares). Own cast + captions.

usage: python gen_bestie.py sheet           # 2-bestie cast sheet (images.generate 1536x1024)
       python gen_bestie.py scenes [k ...]  # scenes edited from the sheet (1024²), whitened a>=243 -> 255
Outputs: carousel-vid/public/reels/doodle/bestie/
"""
import base64, os, sys
from concurrent.futures import ThreadPoolExecutor
from oa import client, DOODLE, QUALITY
from gen_hungry import STYLE, MODEL, cost, whiten

OUT = DOODLE / "bestie"; (OUT / "raw").mkdir(parents=True, exist_ok=True)
SHEET = OUT / "sheet.png"
SUFFIX = os.environ.get("SUFFIX", "")

CAST = (
    "ONLY these two original characters, two young women who are best friends, nobody else: "
    "BESTIE A (the loud one): short curly dark-brown hair in a big round puff, medium-brown skin, wearing a "
    "red hoodie, blue jeans and white sneakers. "
    "BESTIE B: straight blonde chin-length bob, light skin, wearing a lilac sweater, grey pants and white sneakers."
)
SCENES = {
    "hook": "Bestie A is crashing out: fists clenched, face red, steam puffs from her ears, a small lightning-bolt "
            "doodle above her head, mid-yell. Bestie B holds her back by the arm with both hands, eyes wide, sweat drops.",
    "1": "Bestie A yells with a huge open mouth, one finger pointing forward, big zigzag loud-sound lines coming "
         "out of her mouth. Bestie B behind her covers her own ears and squeezes her eyes shut, embarrassed, blushing.",
    "2": "Bestie B hugs her phone to her chest with a dreamy smile, eyes closed, floating pink hearts around her and "
         "a simple doodle wedding veil on her head. Bestie A stands next to her with a flat deadpan stare, arms crossed.",
    "3": "Bestie A hunches over her phone typing furiously with both thumbs, fast motion lines on her thumbs, steam "
         "puffs from her ears, intense narrowed eyes. Bestie B peeks over her shoulder, eyes huge, hand over her mouth.",
    "4": "Bestie B whispers into Bestie A's ear with a sneaky mischievous grin, one hand cupped by her mouth, other "
         "hand pointing off to the side. Bestie A's face is turning red with anger, small fire doodle over her head.",
}


def gen_sheet(c):
    p = (f"{STYLE}\n\nCharacter reference sheet for two original cartoon best friends. {CAST}\n"
         "Show each character once in a neutral standing pose, full body, side by side, front view, same scale, "
         "friendly smile. Keep designs simple and iconic so they are easy to redraw.")
    r = c.images.generate(model=MODEL, prompt=p, size="1536x1024", quality=QUALITY)
    print("sheet", QUALITY, cost(getattr(r, "usage", None)), flush=True)
    whiten(base64.b64decode(r.data[0].b64_json)).save(SHEET); print("wrote sheet", flush=True)


def gen_scene(c, key):
    p = (f"{STYLE}\n\nUse the attached character reference sheet: redraw these exact two characters with the same "
         f"hair, skin tone, outfits and proportions. {CAST}\n\nScene: {SCENES[key]}\n"
         "Funny and wholesome. Square composition, characters fill about 70% of the width, white background all around.")
    with open(SHEET, "rb") as f:
        r = c.images.edit(model=MODEL, image=[f], prompt=p, size="1024x1024", quality=QUALITY)
    print(key, QUALITY, cost(getattr(r, "usage", None)), flush=True)
    b = base64.b64decode(r.data[0].b64_json)
    (OUT / "raw" / f"{key}{SUFFIX}.png").write_bytes(b)
    whiten(b).save(OUT / f"{key}{SUFFIX}.png")
    print("wrote", key, flush=True)


if __name__ == "__main__":
    c = client()
    if sys.argv[1:2] == ["sheet"]:
        gen_sheet(c)
    else:
        keys = sys.argv[2:] or list(SCENES)
        with ThreadPoolExecutor(5) as ex:
            list(ex.map(lambda k: gen_scene(c, k), keys))
