"""ORG-226: one scene ("he runs after her in the rain with flowers") in several art styles, to pick a non-doodle look.
usage: QUALITY=low python style_test.py  -> public/reels/style_test/{key}.png"""
import base64
from concurrent.futures import ThreadPoolExecutor
from oa import client, DOODLE, QUALITY
from gen_hungry import cost

OUT = DOODLE.parent / "style_test"; OUT.mkdir(parents=True, exist_ok=True)
SCENE = ("A young couple on a city street at night in heavy rain. She (long dark-brown ponytail, mustard-yellow cardigan) "
         "stops pulling a small suitcase and turns back, hand over her mouth, touched. He (short black hair, navy t-shirt, "
         "soaking wet) runs toward her holding a big bouquet of flowers, desperate hopeful face. Original characters. "
         "No text, no logos, no watermark. Vertical-friendly composition, characters centered.")
STYLES = {
    "3d": "Style: cute 3D animated movie look, soft rounded stylized characters, warm cinematic lighting, shallow depth of field, glossy rain reflections.",
    "anime": "Style: soft romantic anime film still, painterly backgrounds, glowing street lights, detailed rain, emotional lighting.",
    "clay": "Style: handmade claymation / stop-motion, plasticine characters with fingerprints and texture, miniature set, felt and paper props, soft studio light.",
    "photo": "Style: candid cinematic film photo, 35mm, natural faces, moody neon reflections on wet street, realistic, like a still from a romance movie.",
    "webtoon": "Style: clean Korean webtoon panel, crisp line art, soft cel shading, pastel night palette, expressive faces.",
}

def gen(c, k):
    r = c.images.generate(model="gpt-image-2", prompt=f"{STYLES[k]}\n\n{SCENE}", size="1024x1536", quality=QUALITY)
    print(k, cost(getattr(r, "usage", None)), flush=True)
    (OUT / f"{k}.png").write_bytes(base64.b64decode(r.data[0].b64_json))

if __name__ == "__main__":
    c = client()
    with ThreadPoolExecutor(5) as ex: list(ex.map(lambda k: gen(c, k), STYLES))
