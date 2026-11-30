"""DoodleJojoGirl ("which jojo girl are you?"): from flamingo.app.reels DgOXo1pEf1E
"what kinda jojo's bizarre adventure girl am i?" (Nov 27 2026: 17.5k reach, 2,055 shares).
Characters redrawn as our felt-tip doodles from WORD descriptions only (official art is never fed to the model).

usage: python gen_jojo.py [k ...]   # images.generate 1024², whitened a>=243 -> 255
Outputs: carousel-vid/public/reels/doodle/jojo/
"""
import base64, os, sys
from concurrent.futures import ThreadPoolExecutor
from oa import client, DOODLE, QUALITY
from gen_hungry import STYLE, MODEL, cost, whiten

OUT = DOODLE / "jojo"; (OUT / "raw").mkdir(parents=True, exist_ok=True)
SUFFIX = os.environ.get("SUFFIX", "")

JOLYNE = ("a tough young woman with yellow-green hair: two dark-blue hair buns on top of her head and one long braid "
          "down her back, green lipstick, a sleeveless dark-blue top with thin white spider-web lines, dark pants")
TRISH = ("a stylish young woman with short bright-pink curly hair, green eyes, a black choker, a purple crop top "
         "and purple pants")
LISA = ("an elegant calm woman with long wavy dark-brown hair, a big pink-and-dark-red checked scarf wrapped around "
        "her neck, a brown leather jacket and dark pants")
YUKAKO = ("a young woman with very long wavy black hair down to her waist, a navy-blue school uniform with a small "
          "red rose pinned on the chest, navy skirt")
LUCY = ("a petite young woman with wavy shoulder-length pale-blonde hair, a pink ruffled off-shoulder dress with a "
        "small pink rose on the shoulder")
ERMES = ("a strong tough woman with tan skin, many long thin dark-purple braids held under a green-and-purple "
         "striped head wrap, green lipstick, an olive-green striped sleeveless jumpsuit, muscular arms")
ERINA = ("a sweet gentle young woman with short wavy golden-blonde hair, a navy-blue old-fashioned dress with puffy "
         "sleeves, a big white collar and a small blue cameo brooch at the neck")

SCENES = {
    "hook": f"Four women standing side by side in a line, each striking a dramatic confident pose: (1) {JOLYNE}; "
            f"(2) {TRISH}; (3) {LISA}; (4) {YUKAKO}. Full body, same scale.",
    "1": f"One character only: {JOLYNE}. Arms crossed, smirking with one eyebrow raised, unbothered, a small "
         "doodle lightning bolt beside her.",
    "2": f"One character only: {TRISH}. Hand on hip, holding a phone up to take a mirror fit-check selfie, sassy "
         "pout, a few small sparkle doodles drawn as simple plus signs.",
    "3": f"One character only: {LISA}. Standing very calm and composed with eyes closed, holding a small teacup "
         "and saucer, completely unbothered while tiny scribble drama clouds float around her.",
    "4": f"One character only: {YUKAKO}. Hugging her phone tightly to her chest, huge intense round eyes, slightly "
         "obsessed smile, small floating hearts and one small dark scribble cloud.",
    "5": f"One character only: {LUCY}. Holding a magnifying glass up to one eye with a sly knowing smile, "
         "one small doodle question mark and one exclamation mark beside her.",
    "6": f"One character only: {ERMES}. Standing in a protective stance with one arm out to the side and the other "
         "hand pointing forward, fierce frown, small anger vein doodle, motion lines.",
    "7": f"One character only: {ERINA}. Smiling softly while typing a message on her phone with both hands, "
         "small floating hearts and a tiny doodle sun.",
}


def gen_scene(c, key):
    p = (f"{STYLE}\n\nScene: {SCENES[key]}\n"
         "Funny and wholesome, fully clothed. Square composition, whole figure visible head to feet with white margin, "
         "not cropped, white background all around.")
    r = c.images.generate(model=MODEL, prompt=p, size="1024x1024", quality=QUALITY)
    print(key, QUALITY, cost(getattr(r, "usage", None)), flush=True)
    b = base64.b64decode(r.data[0].b64_json)
    (OUT / "raw" / f"{key}{SUFFIX}.png").write_bytes(b)
    whiten(b).save(OUT / f"{key}{SUFFIX}.png")
    print("wrote", key, flush=True)


if __name__ == "__main__":
    c = client()
    keys = sys.argv[1:] or list(SCENES)
    with ThreadPoolExecutor(5) as ex:
        list(ex.map(lambda k: gen_scene(c, k), keys))
