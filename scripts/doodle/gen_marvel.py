"""DoodleMarvelFriend ("which marvel friend are you?"): from the top-shared post in posts.json,
"WHAT KINDA FRIEND AM I? spider-man friend • captain america friend • iron man friend" (313k shares, 2.3M reach).
Characters redrawn as our felt-tip doodles from WORD descriptions only (official art is never fed to the model);
no logos, emblems or insignia.

usage: python gen_marvel.py [k ...]   # images.generate 1024², whitened a>=243 -> 255
Outputs: carousel-vid/public/reels/doodle/marvel/
"""
import base64, os
from concurrent.futures import ThreadPoolExecutor
from oa import client, DOODLE, QUALITY
from gen_hungry import STYLE, MODEL, cost, whiten

OUT = DOODLE / "marvel"; (OUT / "raw").mkdir(parents=True, exist_ok=True)
SUFFIX = os.environ.get("SUFFIX", "")

SPIDEY = ("a slim young hero in a red-and-blue full-body suit with thin black web lines on the red parts, a full "
          "face mask with two big white teardrop eyes, no chest emblem")
CAP = ("a tall broad-shouldered blond man with short neat hair, a navy-blue suit with red-and-white stripes across the "
       "stomach and one small white star on the chest, carrying a round red-white-and-blue striped shield")
IRON = ("a confident man with dark styled hair and a neat goatee, wearing a red-and-gold armored suit with a small "
        "glowing round light in the middle of the chest, helmet off")
THOR = ("a huge muscular man with long blond hair and a short beard, dark armor with round silver discs on the chest, "
        "a long red cape, holding a short square-headed hammer")
HULK = ("a giant very muscular man with green skin, messy black hair, and torn purple shorts, no shirt")
WIDOW = ("a sleek woman with shoulder-length red hair in a black one-piece tactical suit with a belt, arms "
         "crossed")
LOKI = ("a slim pale man with long slicked-back black hair, a dark green-and-black long coat with gold trim and "
        "a gold horned helmet with two long curved horns")

SCENES = {
    "hook": f"Four heroes standing side by side in a line, each striking a confident group-photo pose: (1) {SPIDEY}; "
            f"(2) {CAP}; (3) {IRON}; (4) {THOR}. Full body, same scale.",
    "1": f"One character only: {SPIDEY}. Running in late out of breath, holding a slightly squashed pizza box out as "
         "an apology, small sweat drops and motion lines.",
    "2": f"One character only: {CAP}. Holding a phone up to his ear with a concerned dad face, other hand on his hip, "
         "a tiny doodle house with a check mark floating beside him.",
    "3": f"One character only: {IRON}. Smirking smugly while holding up a long paper receipt, one eyebrow raised, "
         "a few small doodle dollar signs floating around him.",
    "4": f"One character only: {THOR}. Laughing loudly with his head thrown back, arms wide open for a giant hug, "
         "small doodle hearts and motion lines.",
    "5": f"One character only: {HULK}. Sitting cross-legged peacefully, eyes closed, holding a tiny cup of tea, "
         "with one small dark scribble anger cloud floating above his head.",
    "6": f"One character only: {WIDOW}. Holding one finger to her lips in a 'shh' gesture with a knowing smirk, "
         "a small doodle padlock floating beside her.",
    "7": f"One character only: {LOKI}. Holding a bowl of popcorn with a fake innocent shocked face, eyes wide, "
         "small doodle scribble drama clouds and a tiny lightning bolt around him.",
}


def prompt(key):
    return (f"{STYLE}\n\nScene: {SCENES[key]}\n"
            "Funny and wholesome, fully clothed. Square composition, whole figure visible head to feet with white "
            "margin, not cropped, white background all around.")


def save(key, b):
    (OUT / "raw" / f"{key}{SUFFIX}.png").write_bytes(b)
    whiten(b).save(OUT / f"{key}{SUFFIX}.png")
    print("wrote", key, flush=True)


def gen_openai(c, key):
    r = c.images.generate(model=MODEL, prompt=prompt(key), size="1024x1024", quality=QUALITY)
    print(key, QUALITY, cost(getattr(r, "usage", None)), flush=True)
    save(key, base64.b64decode(r.data[0].b64_json))


# PROVIDER=gemini (default here: OpenAI's output moderation blocked most of these characters on Dec 1 2026).
# Key: GEMINI_API_KEY env, else Secret Manager TEAM_GOOGLE_API_KEY in posting-bot-f290a via gcloud.
GEMINI_MODEL = os.environ.get("GEMINI_MODEL", "gemini-3.1-flash-image")


def gemini_key():
    if os.environ.get("GEMINI_API_KEY"):
        return os.environ["GEMINI_API_KEY"]
    import subprocess
    out = subprocess.run("gcloud secrets versions access latest --secret=TEAM_GOOGLE_API_KEY --project=posting-bot-f290a",
                         shell=True, capture_output=True, text=True, check=True)
    return out.stdout.strip()


def gen_gemini(api_key, key):
    import json, urllib.request
    body = {"contents": [{"parts": [{"text": prompt(key)}]}],
            "generationConfig": {"responseModalities": ["IMAGE"], "imageConfig": {"aspectRatio": "1:1"}}}
    req = urllib.request.Request(
        f"https://generativelanguage.googleapis.com/v1beta/models/{GEMINI_MODEL}:generateContent",
        data=json.dumps(body).encode(), headers={"Content-Type": "application/json", "x-goog-api-key": api_key})
    with urllib.request.urlopen(req, timeout=300) as resp:
        data = json.load(resp)
    cand = (data.get("candidates") or [{}])[0]
    parts = (cand.get("content") or {}).get("parts") or []
    img = next((p["inlineData"]["data"] for p in parts if "inlineData" in p), None)
    if img is None:
        print(key, "NO IMAGE", cand.get("finishReason"), data.get("promptFeedback"), flush=True)
        return
    print(key, GEMINI_MODEL, data.get("usageMetadata"), flush=True)
    save(key, base64.b64decode(img))


if __name__ == "__main__":
    import sys
    keys = sys.argv[1:] or list(SCENES)
    if os.environ.get("PROVIDER", "gemini") == "openai":
        c = client()
        run = lambda k: gen_openai(c, k)
    else:
        api_key = gemini_key()
        run = lambda k: gen_gemini(api_key, k)

    def safe(k):
        try:
            run(k)
        except Exception as e:  # one refusal must not stop the rest of the batch
            print(k, "FAILED", str(e)[:300], flush=True)

    with ThreadPoolExecutor(4) as ex:
        list(ex.map(safe, keys))
