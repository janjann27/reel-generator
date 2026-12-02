"""DoodleGreekBestie ("which greek god bestie are you?"): public-domain cast (Greek myth), so no likeness blocks.
posts.json: 29 greek-god posts, top 27k shares / 163k reach. Gods drawn as our felt-tip doodle people.

usage: python gen_greek.py [k ...]   # Gemini image (default) or PROVIDER=openai, whitened a>=243 -> 255
Outputs: carousel-vid/public/reels/doodle/greek/
"""
import base64, json, os, sys, urllib.request
from concurrent.futures import ThreadPoolExecutor
from oa import DOODLE
from gen_hungry import STYLE, whiten
from gen_marvel import GEMINI_MODEL, gemini_key

OUT = DOODLE / "greek"; (OUT / "raw").mkdir(parents=True, exist_ok=True)
SUFFIX = os.environ.get("SUFFIX", "")

ZEUS = "a tall broad man with a big white beard and white hair, a white toga with a gold belt, holding a small yellow lightning bolt"
HERA = "a regal woman with dark hair in an elegant updo, a small gold crown, a long royal-blue gown and a peacock feather"
APHRODITE = "a pretty woman with long wavy pink-blonde hair, a soft pink draped dress and a seashell hair clip"
ATHENA = "a calm woman with a brown braid, a simple bronze helmet pushed up on her head, a grey dress, a little owl on her shoulder"
HADES = "a pale gloomy man with messy black hair, dark purple robes and dark circles under his eyes"
POSEIDON = "a muscular man with long wavy teal hair and a beard, a sea-green toga, holding a three-pronged trident"
DIONYSUS = "a relaxed curly-haired man with a leaf crown, a purple toga, holding a big cup of grape juice"

SCENES = {
    "hook": f"Four gods standing side by side in a line, each striking a dramatic group-photo pose: (1) {ZEUS}; "
            f"(2) {APHRODITE}; (3) {HADES}; (4) {POSEIDON}. Full body, same scale.",
    "1": f"One character only: {ZEUS}. Pointing forward bossily like he is giving orders, chest puffed out, "
         "a tiny doodle lightning bolt crackling beside him.",
    "2": f"One character only: {HERA}. Arms crossed with a suspicious side-eye glare, tapping her foot, "
         "a small scribble anger cloud above her head.",
    "3": f"One character only: {APHRODITE}. Holding a phone up taking a selfie, blowing a kiss, small floating hearts.",
    "4": f"One character only: {ATHENA}. Reading a big open book with glasses on, one finger raised like she is "
         "correcting someone, a small doodle lightbulb above her head.",
    "5": f"One character only: {HADES}. Wrapped in a blanket holding a mug, deadpan tired face, a tiny rain cloud "
         "above his head, but giving a small thumbs up.",
    "6": f"One character only: {POSEIDON}. Dramatically flipping his wet hair, a big splash of water around his "
         "feet, motion lines.",
    "7": f"One character only: {DIONYSUS}. Dancing happily with arms in the air, a party hat on top of his leaf "
         "crown, small doodle music notes and confetti dots.",
}


def prompt(key):
    return (f"{STYLE}\n\nScene: {SCENES[key]}\n"
            "Funny and wholesome, fully clothed. Square composition, whole figure visible head to feet with white "
            "margin, not cropped, white background all around.")


def gen(api_key, key):
    body = {"contents": [{"parts": [{"text": prompt(key)}]}],
            "generationConfig": {"responseModalities": ["IMAGE"], "imageConfig": {"aspectRatio": "1:1"}}}
    req = urllib.request.Request(
        f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent",
        data=json.dumps(body).encode(), headers={"Content-Type": "application/json", "x-goog-api-key": api_key})
    with urllib.request.urlopen(req, timeout=300) as resp:
        data = json.load(resp)
    cand = (data.get("candidates") or [{}])[0]
    img = next((p["inlineData"]["data"] for p in (cand.get("content") or {}).get("parts") or [] if "inlineData" in p), None)
    if img is None:
        print(key, "NO IMAGE", cand.get("finishReason"), flush=True)
        return
    b = base64.b64decode(img)
    (OUT / "raw" / f"{key}{SUFFIX}.png").write_bytes(b)
    whiten(b).save(OUT / f"{key}{SUFFIX}.png")
    print("wrote", key, (data.get("usageMetadata") or {}).get("candidatesTokenCount"), "tokens", flush=True)


if __name__ == "__main__":
    api_key = gemini_key()
    keys = sys.argv[1:] or list(SCENES)

    def safe(k):
        try:
            gen(api_key, k)
        except Exception as e:
            print(k, "FAILED", str(e)[:300], flush=True)

    with ThreadPoolExecutor(4) as ex:
        list(ex.map(safe, keys))
