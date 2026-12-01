"""DoodleTransformerGuy ("which transformer guy are you?"): from flamingo.app.reels DgJa-azlKiD
"what kinda transformer guy am i?" (Nov 25 2026: 13k reach, 1,576 shares).
Robots redrawn as our felt-tip doodles from WORD descriptions only (post art never fed to the model);
no faction logos/insignia (trademarks).

usage: python gen_tf.py [k ...]   # images.generate 1024², whitened a>=243 -> 255
Outputs: carousel-vid/public/reels/doodle/tf/
"""
import base64, os, sys
from concurrent.futures import ThreadPoolExecutor
from oa import client, DOODLE, QUALITY
from gen_hungry import MODEL, cost, whiten

OUT = DOODLE / "tf"; (OUT / "raw").mkdir(parents=True, exist_ok=True)
SUFFIX = os.environ.get("SUFFIX", "")

STYLE = (
    "Looks drawn quickly by a human cartoonist with a thick black felt-tip marker, like a funny instagram doodle "
    "comic. NOT polished, NOT vector-perfect, NOT AI-looking: line weight varies, lines wobble, a few lines overshoot "
    "or leave small gaps, slight asymmetry, flat color fills that are a little uneven and sometimes miss the outline "
    "by a hair. Chunky cute cartoon robots with a slightly big head and short stubby legs; eyes are simple flat "
    "colored visor shapes with expressive eyebrows drawn as panel lines; very few panel lines, LOW detail. "
    "NO logos, NO insignia, NO emblems or symbols anywhere on the body. No sparkles, no glitter, no glossy "
    "highlights, no glow, no metallic shading, no gradients. Cartoon effects drawn simply: motion lines, sweat drops, "
    "music notes. NO room, NO floor line, pure flat white background (#FFFFFF). No text, no letters, no numbers, no "
    "speech bubbles, no watermark. Whole figure visible head to feet with white margin, centered like a sticker."
)

OPTIMUS = ("a tall heroic robot with a blue helmet with two tall side antenna fins and a silver mouth plate, a red "
           "chest with two square light-blue window panels, red arms, blue legs and grey hips")
BEE = ("a small friendly yellow robot with black accents, a round yellow head with two little horn antennae, a "
       "light-blue visor and a grey face plate")
MEGA = ("a big silver-grey robot with a tall bucket-shaped helmet, narrow red eyes, a black chest belt, and a "
        "chunky black cannon mounted on his right forearm")
STAR = ("a sleek jet robot with red, white and blue armor, a black face with red eyes, a tall pointed grey helmet "
        "crest, and white jet wings sticking out behind his shoulders")
SOUND = ("a blocky dark-blue robot with a red visor and silver mouth plate, a yellow-framed cassette-deck window in "
         "his chest, and a round speaker disc on one shoulder")
CLIFF = ("a small red robot with two short horns on his red helmet, a light-blue visor, grey arms and red legs")
JAZZ = ("a cool white-and-blue sports-car robot with a black head and blue visor, a blue and red stripe down his "
        "white chest, and white car-door wings on his back")

SCENES = {
    "hook": f"Three robots standing together as a squad, each in a confident pose: (1) {OPTIMUS}, in the middle; "
            f"(2) {BEE}, on the right, waving; (3) {MEGA}, on the left, arms crossed. Same scale, full body.",
    "1": f"One robot only: {OPTIMUS}. Heroic pose with fists on his hips, chest out, calm confident look, a few "
         "small doodle stars around him.",
    "2": f"One robot only: {BEE}. Wearing big black headphones, dancing happily mid-bounce, huge happy smile, "
         "music notes floating around, little motion lines like a wagging puppy.",
    "3": f"One robot only: {MEGA}. Smug boss pose, one hand pointing at a small standing chart board with a doodle "
         "arrow going steeply up (no letters or numbers), eyebrows raised confidently.",
    "4": f"One robot only: {STAR}. Dramatic yelling with one fist raised in the air, huge open mouth, wings flared, "
         "a few loud zigzag shout lines around his head.",
    "5": f"One robot only: {SOUND}. Standing perfectly still and silent with arms crossed, eyes narrowed watching "
         "something off to the side, a small thought cloud with three dots above his head.",
    "6": f"One robot only: {CLIFF}. Sprinting forward fast with a determined grin, strong motion lines and dust "
         "puffs behind him, holding a small black-and-white checkered race flag.",
    "7": f"One robot only: {JAZZ}. Smooth disco dance pose, one finger pointing up and hip out, relaxed cool smile, "
         "a couple of music notes floating nearby.",
}


def gen_scene(c, key):
    p = f"{STYLE}\n\nScene: {SCENES[key]}\nFunny and wholesome. Square composition, white background all around."
    r = c.images.generate(model=MODEL, prompt=p, size="1024x1024", quality=QUALITY)
    print(key, QUALITY, cost(getattr(r, "usage", None)), flush=True)
    b = base64.b64decode(r.data[0].b64_json)
    (OUT / "raw" / f"{key}{SUFFIX}.png").write_bytes(b)
    whiten(b).save(OUT / f"{key}{SUFFIX}.png")
    print("wrote", key, flush=True)


if __name__ == "__main__":
    c = client()
    keys = sys.argv[1:] or list(SCENES)
    with ThreadPoolExecutor(4) as ex:
        list(ex.map(lambda k: gen_scene(c, k), keys))
