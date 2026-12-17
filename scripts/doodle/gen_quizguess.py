"""QuizGuess ("she guesses his pick, then his real answer") — ORG-226 sample, doodle remake of the
Studio question reels (4-choice question cards). Same cast + style as gen_debate.py.

usage: python gen_quizguess.py [key ...]   # default: all; QUALITY env (default low; sample uses medium)
Outputs: carousel-vid/public/reels/doodle/quizguess/  (wrong-guess poses + end card reuse debate/)
"""
import base64, sys
from concurrent.futures import ThreadPoolExecutor
from oa import client, DOODLE, QUALITY
from gen_hungry import STYLE, whiten, cost
from gen_debate import GF, BF, ref_png, MODEL

OUT = DOODLE / "quizguess"; (OUT / "raw").mkdir(parents=True, exist_ok=True)

SCENES = {
    "hook": ("both", "She walks away pulling a small suitcase, looking back over her shoulder with a sly testing smile; "
                     "he reaches toward her with both arms, panicked face, huge round eyes and a big sweat drop."),
    "gf_think": ("gf", "She stands alone holding a pencil to her chin, squinting with a confident little smirk, "
                       "a small thought bubble with a question mark above her head."),
    "bf_think": ("bf", "He stands alone scratching the back of his head, eyes looking up, mouth pressed in a nervous "
                       "line, a small thought bubble with three dots above his head."),
    "gf_happy": ("gf", "She stands alone jumping with both fists in the air, huge happy open-mouth grin, eyes closed, "
                       "small sparkles around her."),
    "bf_happy": ("bf", "He stands alone giving a big thumbs up with a relieved happy grin, small sparkles around him."),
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
    with ThreadPoolExecutor(5) as ex:
        list(ex.map(lambda k: gen(c, k), keys))
