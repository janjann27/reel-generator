"""DoodleIfILeft ("what would your boyfriend do if you left?") — ORG-226 sample: the Studio question
"If I left you, what would you really do?" with each of its 4 answers acted out by the doodle couple,
in the DoodleListicle format (comment the number). Same cast + style as gen_debate.py.

usage: python gen_ifileft.py [key ...]   # default: all; QUALITY env (default low; sample uses medium)
Outputs: carousel-vid/public/reels/doodle/ifileft/  (hook reuses quizguess/hook.png)
"""
import base64, sys
from concurrent.futures import ThreadPoolExecutor
from oa import client, DOODLE, QUALITY
from gen_hungry import STYLE, whiten, cost
from gen_debate import GF, BF, ref_png, MODEL

OUT = DOODLE / "ifileft"; (OUT / "raw").mkdir(parents=True, exist_ok=True)

SCENES = {
    "1": ("both", "Heavy rain drawn as simple blue slanted lines. He runs after her holding a big bouquet of flowers, "
                  "soaking wet, desperate determined face; she stops and turns around with her hand on her mouth, touched, "
                  "pulling a small suitcase."),
    "2": ("bf", "He stands alone waving goodbye with one hand, forcing a tiny polite smile, while one big light-blue tear "
                "rolls down his cheek; his other hand holds his phone at his side."),
    "3": ("bf", "He sits on a couch with a smug relaxed grin, sunglasses pushed up on his head, scrolling his phone with one "
                "thumb, legs crossed, a small heart icon floating up from the phone screen."),
    "4": ("bf", "He sits on the floor in a messy pile of empty pizza boxes and crumpled tissues, wearing the same t-shirt, "
                "giving a big fake thumbs up with a huge forced smile while his eyes are red and puffy with light-blue tear streams."),
}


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
    with ThreadPoolExecutor(4) as ex:
        list(ex.map(lambda k: gen(c, k), keys))
