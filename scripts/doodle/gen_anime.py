"""AnimeIfILeft ("what would your boyfriend do if you left him?") — ORG-226 sample in the anime-film style
(user's pick from style_test.py). Hook is generated first; scenes 1-4 are edits with the hook as the
character reference, so the couple stays the same.

usage: python gen_anime.py hook          # first
       python gen_anime.py [1 2 3 4]     # scenes (default all four)
QUALITY env (default low; sample uses medium); LOOK env anime|clay|claycut|claycut2|webtoon (clay on solid-color paper; gpt-image-2 has no transparent bg). Outputs: carousel-vid/public/reels/<LOOK>/ifileft/
"""
import base64, sys
from concurrent.futures import ThreadPoolExecutor
from oa import client, DOODLE, QUALITY
from gen_hungry import cost

MODEL = "gpt-image-2"
import os
LOOK = os.environ.get("LOOK", "anime")  # anime | clay | claycut (clay characters, transparent bg)
CUT = LOOK in ("claycut", "claycut2")
OUT = DOODLE.parent / LOOK / "ifileft"; OUT.mkdir(parents=True, exist_ok=True)
# claycut: all from the clay hook. claycut2: hook re-sculpted from claycut/hook, scenes from the new hook.
REF = DOODLE.parent / "clay" / "ifileft" / "hook.png" if LOOK == "claycut" else OUT / "hook.png"
HOOK_REF = DOODLE.parent / "claycut" / "ifileft" / "hook.png"

LOOKS = {
    "anime": "Style: soft romantic anime film still, painterly backgrounds, glowing lights, emotional cinematic lighting, "
             "detailed but clean faces.",
    "clay": "Style: handmade claymation / stop-motion film still. Characters are plasticine puppets with visible fingerprint "
            "texture and soft matte surfaces; cute appealing faces with big glossy bead eyes, small rounded noses, soft "
            "rounded features, gentle expressive eyebrows (NOT creepy, NOT realistic skin). Miniature handmade set: felt, "
            "paper and painted-wood props, tiny practical lights, cotton-wool or thin acrylic rain, shallow depth of field, "
            "warm soft studio lighting.",
}
LOOKS["webtoon"] = ("Style: clean Korean webtoon panel, crisp confident line art, soft cel shading with gentle gradients, "
                     "pastel night palette, expressive faces with simple readable emotions, light screen-tone texture, "
                     "backgrounds simplified and slightly blurred so the characters pop.")
LOOKS["claycut"] = (LOOKS["clay"].split(" Miniature handmade set")[0] + " Soft even studio lighting. Only the characters and the "
                    "few props named in the scene, standing on a seamless SOLID-COLOR studio paper backdrop (color given "
                    "below) that fills the whole frame edge to edge: no set, no walls, no sky, no city, no rain, no other "
                    "objects; just a soft contact shadow under them, like a toy product photo.")
# claycut2: less "AI" — real hobby stop-motion puppets photographed with a real camera.
LOOKS["claycut2"] = (
    "Style: a real photo of handmade stop-motion clay puppets, sculpted by hand in plasticine, NOT CGI, NOT a 3D render, "
    "NOT AI-perfect. Simple chunky shapes, slightly lumpy and asymmetric, visible thumbprints, small tool marks and a few "
    "tiny cracks. Hair is sculpted from SOLID clay in a few chunky shapes with scored lines (NOT yarn, NOT fuzzy, NOT "
    "felt). Faces: very simple, two small painted black bead eyes, a small clay ball nose, a simple carved mouth, eyebrows "
    "as thin clay strips; cheeks slightly uneven. Clothes are flat clay sheets with soft creases, matte, no fabric weave, "
    "no fine detail. Props are simple and handmade, a bit wonky. Low detail overall. Photographed on a seamless paper "
    "backdrop (color below) that gently curves from floor to wall, with a faint paper wrinkle; one soft key light from "
    "the left, soft natural shadow, slight lens softness and shallow depth of field, a little real camera grain, "
    "true-to-life slightly muted colors. Only the characters and the few props named in the scene, nothing else.")
CUT_BG = {"hook": "dusty rose pink (#E8B4B0)", "1": "soft peach (#F2C4A0)", "2": "muted dusty blue (#A9BCD0)",
          "3": "warm butter yellow (#F2D98C)", "4": "soft sage green (#B9C9A8)"}
STYLE = (LOOKS[LOOK] + " Original characters. No text, no letters, no logos, no watermark, no speech bubbles. "
         "Vertical 2:3 frame; keep the faces and the key action in the middle 60% of the height (top and bottom will "
         "carry captions).")
CAST = ("SHE: young woman, long dark-brown hair in a high ponytail, mustard-yellow knit cardigan over a white top, "
        "long cream floral skirt, small brown shoulder bag. HE: young man, short messy black hair, navy-blue t-shirt, dark jeans.")

SCENES = {
    "hook": "Night, rainy city street. She walks away toward the viewer pulling a small grey suitcase, glancing back over "
            "her shoulder with teary eyes. Behind her, under a streetlight, he stands frozen, one hand reaching out, shocked.",
    "1": "Night, heavy rain, wet glowing street. She has stopped with her suitcase and turned back, hand over her mouth, "
         "touched and teary. He runs toward her soaking wet holding a big bouquet of flowers, desperate hopeful face.",
    "2": "Night, inside his parked car, rain streaking the windshield, city lights blurred outside. He sits alone with his "
         "forehead resting on the steering wheel, crying quietly. Only him in the frame.",
    "3": "Evening, bright cozy apartment, wall clock showing 9 o'clock. He lounges on a couch with a smug relaxed grin, "
         "texting on his phone, the screen glowing with a small pink heart. Only him in the frame.",
    "4": "Night, messy dim bedroom lit by a laptop: empty pizza boxes and crumpled tissues around him on the floor. He gives "
         "a big forced smile and a thumbs up toward a phone on a video call, but his eyes are red and puffy with tears. Only him in the frame.",
}


def save(key, r):
    print(key, QUALITY, cost(getattr(r, "usage", None)), flush=True)
    (OUT / f"{key}.png").write_bytes(base64.b64decode(r.data[0].b64_json)); print("wrote", key, flush=True)


CUT_SCENES = {
    "hook": "She walks toward the viewer pulling a small grey suitcase, glancing back over her shoulder with teary eyes. "
            "Behind her he stands frozen, one hand reaching out, shocked. Props: suitcase, her shoulder bag only.",
    "1": "She has stopped with her suitcase and turned back, hand over her mouth, touched and teary. He runs toward her, hair "
         "and clothes soaking wet with a few water drops, holding a big bouquet of flowers, desperate hopeful face. Props: suitcase, bouquet only.",
    "2": "Only him: he sits on a car seat, forehead resting on a steering wheel he holds with both hands, crying quietly. "
         "Props: just the seat and the steering wheel, floating, nothing else of the car.",
    "3": "Only him: he lounges on a small two-seat couch with a smug relaxed grin, texting on his phone, the screen glowing "
         "with a small pink heart. Props: couch and phone only.",
    "4": "Only him: he sits on the floor between a few empty pizza boxes and crumpled tissues, giving a big forced smile and "
         "a thumbs up, eyes red and puffy with tears. Props: pizza boxes, tissues only.",
}


def gen(c, key):
    p = f"{STYLE}\n\nCharacters: {CAST}\n\nScene: {(CUT_SCENES if CUT else SCENES)[key]}"
    if CUT:
        p += f"\n\nBackdrop color: plain flat {CUT_BG[key]}, the same color everywhere."
    if CUT:
        ref = open(HOOK_REF if (LOOK == "claycut2" and key == "hook") else REF, "rb")
        p = ("Use the attached image ONLY as the character + style reference: same two characters (faces, hair, outfits) and "
             + (f"the same claymation rendering. Drop its background entirely.\n\n{p}" if LOOK == "claycut" else
             "but re-sculpt them in the simpler, rougher handmade style described below (do NOT copy its rendering).\n\n" + p))
        return save(key, c.images.edit(model=MODEL, image=[ref], prompt=p, size="1024x1536", quality=QUALITY))
    if key == "hook":
        return save(key, c.images.generate(model=MODEL, prompt=p, size="1024x1536", quality=QUALITY))
    ref = open(OUT / "hook.png", "rb")
    p = ("Use the attached image ONLY as the character + style reference: same two characters (faces, hair, outfits) and "
         f"the same rendering style. New scene below.\n\n{p}")
    save(key, c.images.edit(model=MODEL, image=[ref], prompt=p, size="1024x1536", quality=QUALITY))


if __name__ == "__main__":
    c = client()
    keys = sys.argv[1:] or ["1", "2", "3", "4"]
    with ThreadPoolExecutor(4) as ex:
        list(ex.map(lambda k: gen(c, k), keys))
