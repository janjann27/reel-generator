"""StoryXmas: narrated second-person story reel ("Your girlfriend takes you home for Christmas"),
flamingo couple cast, soft felt/clay stop-motion look. Pipeline:

  sheet   gpt-image-2 cast sheet (6 flamingos)               -> sheet.png
  set     gpt-image-2 living-room set reference               -> set.png
  shots   gpt-image-2 one 9:16 still per shot (refs: sheet+set) -> stills/<k>.png (720x1280)
  tts     gpt-4o-mini-tts per line + whisper word timings      -> vo/<k>.wav + timings
  video   Veo 3.1 Fast image-to-video (Vertex, posting-bot-f290a) -> clips/<k>.mp4
  data    writes src/reels/story/xmasData.ts for the Remotion comp StoryXmas

usage (backend venv python, from this folder):
  python gen_xmas.py sheet | set | shots [k..] | tts [k..] | video [k..] | data
Env: QUALITY (gpt-image-2, default medium here), VEO_MODEL, VEO_PROJECT.
Every step except `data` is PAID. Only run when asked.
"""
import base64, io, json, os, subprocess, sys, time, wave
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "doodle"))
from oa import client, REPO  # noqa: E402

import requests  # noqa: E402
from PIL import Image  # noqa: E402

QUALITY = os.environ.get("QUALITY", "medium")
OUT = REPO / "public" / "reels" / "story" / "xmas"
for d in ("stills", "raw", "vo", "clips"):
    (OUT / d).mkdir(parents=True, exist_ok=True)
SHEET, SET = OUT / "sheet.png", OUT / "set.png"
DATA_TS = REPO / "src" / "reels" / "story" / "xmasData.ts"

VEO_PROJECT = os.environ.get("VEO_PROJECT", "posting-bot-f290a")
VEO_MODEL = os.environ.get("VEO_MODEL", "veo-3.1-fast-generate-001")
VEO_URL = (f"https://us-central1-aiplatform.googleapis.com/v1/projects/{VEO_PROJECT}/locations/us-central1/"
           f"publishers/google/models/{VEO_MODEL}")

STYLE = (
    "Handmade stop-motion miniature look: characters are soft felt and matte clay puppets with visible fuzzy felt "
    "texture and tiny stitching, rounded chunky shapes, big glossy black bead eyes with simple painted eyebrows, "
    "small beaks. Set pieces are handcrafted miniatures (felt, wood, cardboard), warm cozy practical lighting, "
    "gentle shallow depth of field, soft shadows, slightly desaturated warm palette. NOT low-poly, NOT plastic, "
    "NOT anime, NOT 2D. No text, no letters, no logos, no watermark."
)
CAST = (
    "Original cast, all anthropomorphic flamingos standing upright on two thin legs, wings used like arms with "
    "feather-tip hands: "
    "GIRLFRIEND: bright bubblegum-pink flamingo, small red bow on top of her head, cream knit scarf. "
    "BOYFRIEND (the main character): pale off-white flamingo with almost no pink, navy-blue knit beanie, "
    "mustard-yellow hoodie, slightly awkward posture. "
    "DAD: big deep coral-red flamingo, round black glasses, burgundy sweater vest over a white collared shirt, stern brow. "
    "MOM: soft pink flamingo, pearl necklace, dark-green apron with a small holly pattern, warm smile. "
    "LITTLE BROTHER: small fluffy grey juvenile flamingo chick (grey down, no pink yet), holds a smartphone. "
    "GRANDMA: pale rose flamingo, lilac knitted shawl, small glasses on a beaded chain."
)
SET_DESC = (
    "Cozy family living room miniature at Christmas: olive-green velvet couch, decorated Christmas tree with warm "
    "fairy lights, brick fireplace with stockings, framed painting of a tropical lagoon, wooden floor with a "
    "round cream rug, snowy window at night."
)

# k: (voiceover line, still description, veo motion prompt)
SHOTS = {
    "01": ("Your girlfriend takes you home for Christmas.",
           "Exterior, night, light snow: the GIRLFRIEND and the BOYFRIEND stand side by side on the snowy porch of a "
           "small cozy house, front door with a Christmas wreath, warm porch lantern. She smiles excitedly, he looks "
           "nervous. Full bodies, wide shot.",
           "Snow falls gently. The girlfriend bounces slightly with excitement, the boyfriend fidgets nervously. Static camera."),
    "02": ("Her mom hugs you for eleven seconds. You counted.",
           "Entryway by the front door: the MOM hugs the BOYFRIEND very tightly with both wings, eyes closed, happy. "
           "The BOYFRIEND stands stiff as a board, wings pinned, eyes wide, staring at the camera. Medium shot.",
           "The mom squeezes and sways slightly in the long hug. The boyfriend stays completely stiff, only blinking. Static camera."),
    "03": ("Her dad shakes your hand. He doesn't let go.",
           "Living room: the DAD and the BOYFRIEND shake hands (feather-tip hands clasped) in the middle of the frame. "
           "The DAD stares down at him sternly over his glasses. The BOYFRIEND smiles nervously. Medium shot, both visible to the knees.",
           "Their hands stay clasped together for the ENTIRE clip, the dad never lets go and never pulls his hand back; he pumps the handshake slowly up and down. The boyfriend glances down at the hand nervously. Static camera."),
    "04": ("He asks if you can stand on one leg.",
           "Living room: close-up of the DAD standing perfectly balanced on one leg, other leg tucked up, wings "
           "crossed, stern serious face looking straight at the camera. Christmas tree softly blurred behind.",
           "The dad stays perfectly still and balanced on one leg, raises one eyebrow slowly. Very slight camera push-in."),
    "05": ("You've never tried. You say, all the time, sir.",
           "Living room: the BOYFRIEND attempts to stand on one leg, wobbling, wings spread out for balance, forced "
           "confident smile, a few sweat drops. Full body, couch behind him.",
           "The boyfriend wobbles back and forth on one leg, flapping his wings to keep balance. Static camera."),
    "06": ("Her little brother asks if you're the guy on her lock screen.",
           "Living room: the LITTLE BROTHER chick stands on the rug looking up at the BOYFRIEND, holding up his "
           "smartphone toward him (screen glowing, blank, no readable content). The BOYFRIEND looks down at him. Medium-wide shot.",
           "The little brother holds the phone up and tilts his head curiously. The boyfriend leans down slightly to look. Static camera."),
    "07": ("You are not the guy on her lock screen.",
           "Close-up of the BOYFRIEND's face and shoulders, deadpan blank stare straight at the camera, one eye "
           "slightly twitching. Living room blurred behind.",
           "The boyfriend holds a blank deadpan stare, blinks once slowly. Static camera."),
    "08": ("Grandma calls you Kevin. Twice. Nobody corrects her.",
           "Living room: the GRANDMA sits in a floral armchair by the fireplace, smiling sweetly and pointing a wing "
           "at the BOYFRIEND, who stands next to her with a frozen polite smile. Medium shot.",
           "Grandma pats the boyfriend's wing affectionately and nods. The boyfriend keeps a frozen polite smile. Fireplace flickers. Static camera."),
    "09": ("Dinner is shrimp. Lunch was also shrimp.",
           "Dining table, high angle: a huge platter piled with pink shrimp in the center, the whole flamingo family "
           "seated around eating happily, the BOYFRIEND among them staring at the platter. Candles and garland.",
           "The family happily picks up shrimp and eats. The boyfriend slowly looks at the giant platter. Candle flames flicker. Static camera."),
    "10": ("She says that's how the family stays this pink.",
           "Close-up of the GIRLFRIEND at the dinner table, shrugging casually with a shrimp in her wing, matter-of-fact smile.",
           "The girlfriend shrugs casually and smiles, then pops the shrimp into her beak. Static camera."),
    "11": ("Everyone gets matching sweaters. Yours is two sizes too small.",
           "Living room by the Christmas tree: the whole family wearing identical red knit Christmas sweaters with "
           "a white snowflake pattern. The BOYFRIEND (still wearing his navy beanie) wears the same red sweater but it is "
           "comically tiny, like a baby-size sweater: it ends high above his belly showing his white feathered tummy, "
           "sleeves stop halfway up his wings, knit stretched tight. He holds his wings out awkwardly. Wide shot, all six characters, no beanie on anyone but him.",
           "The family poses happily. The boyfriend tugs down the tiny sweater, it snaps back up. Static camera."),
    "12": ("Her dad is still holding your hand.",
           "On the olive-green couch: the DAD and the BOYFRIEND sit side by side in their red sweaters, the DAD still "
           "firmly holding the BOYFRIEND's hand, watching TV off-screen calmly. The BOYFRIEND stares at the camera. Medium shot.",
           "The dad calmly watches TV, their hands stay clasped the entire clip, he never lets go. The boyfriend slowly turns to look at the camera. TV light flickers. Static camera."),
    "13": ("Day three. You look in the mirror. You're a little pinker.",
           "Small cozy bathroom: the BOYFRIEND looks at himself in the mirror, his feathers (head, neck and wings) are now clearly "
           "salmon-pink instead of white, the same pink as the girlfriend, still wearing his navy beanie and yellow hoodie, holding his cheeks with both wings, shocked. Over-the-shoulder shot showing his reflection.",
           "The boyfriend touches his pink feathers and leans closer to the mirror in disbelief. Static camera."),
    "14": ("Merry Christmas from the family.",
           "Living room by the Christmas tree: the whole family on and around the couch in red sweaters, waving at "
           "the camera, the BOYFRIEND in the middle now fully pink like everyone else, the DAD still holding his hand. Wide shot.",
           "Everyone waves warmly at the camera, the tree lights twinkle, snow falls outside the window. Static camera."),
}

# who is in frame (the cast sheet otherwise pulls the whole family into every shot)
WHO = {"01": "GIRLFRIEND, BOYFRIEND", "02": "MOM, BOYFRIEND", "03": "DAD, BOYFRIEND", "04": "DAD",
       "05": "BOYFRIEND", "06": "LITTLE BROTHER, BOYFRIEND", "07": "BOYFRIEND", "08": "GRANDMA, BOYFRIEND",
       "09": "all six", "10": "GIRLFRIEND", "11": "all six", "12": "DAD, BOYFRIEND", "13": "BOYFRIEND",
       "14": "all six"}

# gpt-image-2 token prices (USD per 1M): text in 5, image in 8, image out 30
def img_cost(u):
    if u is None: return "usage n/a"
    d = getattr(u, "input_tokens_details", None)
    ti = getattr(d, "text_tokens", 0) if d else 0; ii = getattr(d, "image_tokens", 0) if d else 0
    return f"${(ti*5 + ii*8 + u.output_tokens*30)/1e6:.4f}"


def gen_sheet(c):
    p = (f"{STYLE}\n\nCharacter reference sheet photo of six original handmade flamingo puppets. {CAST}\n"
         "Show each character once, full body, standing in a row, front view, same scale, neutral friendly pose, "
         "plain warm light-grey studio backdrop. Order left to right: girlfriend, boyfriend, dad, mom, little brother, grandma.")
    r = c.images.generate(model="gpt-image-2", prompt=p, size="1536x1024", quality=QUALITY)
    print("sheet", QUALITY, img_cost(getattr(r, "usage", None)), flush=True)
    SHEET.write_bytes(base64.b64decode(r.data[0].b64_json))


def gen_set(c):
    p = f"{STYLE}\n\nEmpty miniature set, no characters. {SET_DESC} Vertical composition, eye-level wide view."
    r = c.images.generate(model="gpt-image-2", prompt=p, size="1024x1536", quality=QUALITY)
    print("set", QUALITY, img_cost(getattr(r, "usage", None)), flush=True)
    SET.write_bytes(base64.b64decode(r.data[0].b64_json))


def to_916(b):
    im = Image.open(io.BytesIO(b)).convert("RGB")
    w, h = im.size; tw = round(h * 9 / 16)
    if tw < w:
        x = (w - tw) // 2; im = im.crop((x, 0, x + tw, h))
    return im.resize((720, 1280), Image.LANCZOS)


def gen_shot(c, k):
    p = (f"{STYLE}\n\nImage 1 is the character reference sheet: redraw these exact flamingo puppets with the same "
         f"colors, accessories and proportions. Image 2 is the house interior set: keep the same furniture, colors "
         f"and decor whenever the scene is indoors. {CAST}\n\nScene: {SHOTS[k][1]}\n"
         + (f"IN FRAME: ONLY {WHO[k]}. No other characters anywhere in the frame, not even in the background.\n"
            if WHO[k] != "all six" else "") +
         "Vertical 9:16 film still. Keep all characters inside the central 80% of the width with headroom; "
         "leave the lower quarter of the frame calm (floor/rug/table) because captions go there.")
    with open(SHEET, "rb") as f1, open(SET, "rb") as f2:
        r = c.images.edit(model="gpt-image-2", image=[f1, f2], prompt=p, size="1024x1536", quality=QUALITY)
    b = base64.b64decode(r.data[0].b64_json)
    (OUT / "raw" / f"{k}.png").write_bytes(b)
    to_916(b).save(OUT / "stills" / f"{k}.png")
    print("shot", k, QUALITY, img_cost(getattr(r, "usage", None)), flush=True)


TTS_VOICE = os.environ.get("TTS_VOICE", "ash")
TTS_INSTR = ("Energetic, sarcastic comedic storyteller doing a viral TikTok voiceover. Fast pace, punchy and "
             "playful, leans hard on the funny words, sounds amused and slightly exasperated, never flat or "
             "sleepy. Young American male, natural not cartoonish. Rapid delivery: run sentences together with "
             "almost no pause between them.")
LEAD, TAIL = 0.04, 0.18  # seconds kept before the first word / after the last word of each shot
TTS_TEMPO = float(os.environ.get("TTS_TEMPO", "1.12"))  # speed-up, pitch kept (atempo)
FFMPEG = REPO / "node_modules" / "@remotion" / "compositor-win32-x64-msvc" / "ffmpeg.exe"
MAX_PAUSE = 0.15  # s; Remotion's bundled ffmpeg has no silenceremove, so pauses are capped in numpy


def cap_pauses(raw, out):
    """Shorten every silent run (10 ms RMS < -40 dBFS) to MAX_PAUSE inside the line, ~30 ms at the ends."""
    import numpy as np
    with wave.open(str(raw), "rb") as w:
        rate, ch, sw = w.getframerate(), w.getnchannels(), w.getsampwidth()
    a = np.frombuffer(Path(raw).read_bytes()[44:], dtype="<i2")[:: ch]
    win = rate // 100
    n = len(a) // win
    rms = np.sqrt((a[: n * win].astype(np.float64).reshape(n, win) ** 2).mean(1)) / 32768
    loud = rms > 10 ** (-40 / 20)
    if not loud.any():
        keep = a
    else:
        first, last = int(np.argmax(loud)), int(n - 1 - np.argmax(loud[::-1]))
        edge, cap = 3, int(MAX_PAUSE * 100)
        segs, i = [], max(0, first - edge)
        while i <= min(n - 1, last + edge):
            j = i
            if not loud[i]:
                while j < n and j <= last + edge and not loud[j]: j += 1
                run = j - i
                take = run if run <= cap else cap
                segs.append(a[i * win:(i + take) * win]); i = j if j > i else i + 1
            else:
                while j <= last + edge and j < n and loud[j]: j += 1
                segs.append(a[i * win:j * win]); i = j
        keep = np.concatenate(segs)
    with wave.open(str(out), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate); w.writeframes(keep.astype("<i2").tobytes())


def gen_tts(c, k):
    line = SHOTS[k][0]
    wav = OUT / "vo" / f"{k}.wav"
    raw = OUT / "vo" / f"{k}_raw.wav"
    with c.audio.speech.with_streaming_response.create(model="gpt-4o-mini-tts", voice=TTS_VOICE, input=line,
                                                       instructions=TTS_INSTR, response_format="wav") as r:
        r.stream_to_file(raw)
    capped = OUT / "vo" / f"{k}_capped.wav"
    cap_pauses(raw, capped)
    subprocess.run([str(FFMPEG), "-y", "-v", "error", "-i", str(capped), "-af", f"atempo={TTS_TEMPO}", str(wav)], check=True)
    with open(wav, "rb") as f:
        tr = c.audio.transcriptions.create(model="whisper-1", file=f, response_format="verbose_json",
                                           timestamp_granularities=["word"], prompt=line)
    words = [{"w": w.word, "s": w.start, "e": w.end} for w in (tr.words or [])]
    (OUT / "vo" / f"{k}.json").write_text(json.dumps({"line": line, "words": words}, indent=1), encoding="utf-8")
    print("tts", k, f"{wav_len(wav):.2f}s", len(words), "words", flush=True)


def wav_len(p):
    # OpenAI streams wav with a placeholder size header; compute from file size (24 kHz mono 16-bit).
    with wave.open(str(p), "rb") as w:
        rate, ch, sw = w.getframerate(), w.getnchannels(), w.getsampwidth()
    return (p.stat().st_size - 44) / (rate * ch * sw)


def gtoken():
    return subprocess.run("gcloud auth print-access-token", shell=True, capture_output=True, text=True,
                          check=True).stdout.strip()


def shot_len(k):
    return wav_len(OUT / "vo" / f"{k}.wav") + 0.35


def gen_video(k):
    need = shot_len(k)
    dur = next((d for d in (4, 6, 8) if d >= need), 8)
    img = base64.b64encode((OUT / "stills" / f"{k}.png").read_bytes()).decode()
    prompt = (f"Handmade felt and clay stop-motion animation, subtle puppet movement, characters keep their exact "
              f"look and colors, no talking, no text. {SHOTS[k][2]}")
    body = {"instances": [{"prompt": prompt, "image": {"bytesBase64Encoded": img, "mimeType": "image/png"}}],
            "parameters": {"aspectRatio": "9:16", "durationSeconds": dur, "sampleCount": 1,
                           "generateAudio": False, "resolution": "720p", "personGeneration": "allow_adult"}}
    h = {"Authorization": f"Bearer {gtoken()}", "Content-Type": "application/json"}
    r = requests.post(f"{VEO_URL}:predictLongRunning", headers=h, json=body, timeout=120)
    if r.status_code != 200:
        print("veo", k, "ERR", r.status_code, r.text[:500], flush=True); return
    op = r.json()["name"]
    print("veo", k, f"{dur}s started", flush=True)
    for _ in range(90):
        time.sleep(10)
        p = requests.post(f"{VEO_URL}:fetchPredictOperation", headers=h, json={"operationName": op}, timeout=120).json()
        if p.get("done"):
            if "error" in p:
                print("veo", k, "ERR", p["error"], flush=True); return
            vids = p.get("response", {}).get("videos", [])
            if not vids:
                print("veo", k, "no video (filtered?)", json.dumps(p.get("response", {}))[:400], flush=True); return
            (OUT / "clips" / f"{k}.mp4").write_bytes(base64.b64decode(vids[0]["bytesBase64Encoded"]))
            print("veo", k, "done", flush=True); return
    print("veo", k, "timeout", op, flush=True)


LYRIA_URL = (f"https://us-central1-aiplatform.googleapis.com/v1/projects/{VEO_PROJECT}/locations/us-central1/"
             "publishers/google/models/lyria-002:predict")
MUSIC = {  # Lyria 2: ~33 s instrumental 48 kHz wav per sample
    "main": ("Mock-dramatic comedic orchestral tension underscore for an awkward funny family story, like a "
             "comedy movie trailer: sneaky pizzicato strings, low staccato cellos, soft timpani hits, suspenseful "
             "steady build, light Christmas sleigh bells and celesta on top, 100 bpm, instrumental, no vocals"),
    "finale": ("Warm joyful Christmas orchestral finale: bright sleigh bells, glockenspiel, swelling brass and "
               "strings resolving to a big happy cadence right away, festive and cozy, instrumental, no vocals"),
}
OUTRO = 1.2  # s held on the last shot so the finale sting lands
MUSIC_DIR = OUT / "music"


def gen_music(name, n=2):
    MUSIC_DIR.mkdir(exist_ok=True)
    body = {"instances": [{"prompt": MUSIC[name], "negative_prompt": "vocals, singing, speech, lyrics"}],
            "parameters": {"sample_count": n}}
    r = requests.post(LYRIA_URL, headers={"Authorization": f"Bearer {gtoken()}"}, json=body, timeout=300)
    if r.status_code != 200:
        print("lyria", name, "ERR", r.status_code, r.text[:400]); return
    for i, p in enumerate(r.json()["predictions"]):
        (MUSIC_DIR / f"{name}_{i}.wav").write_bytes(base64.b64decode(p["bytesBase64Encoded"]))
    print("lyria", name, n, "samples")


def build_bed(cuts, total):
    """music/bed.wav: main track (crossfade-looped) until the last shot, then the finale sting to the end."""
    import numpy as np
    from scipy.io import wavfile
    pick = os.environ.get("MUSIC_PICK", "0")
    def load(name):
        sr, a = wavfile.read(MUSIC_DIR / f"{name}_{pick}.wav")
        a = a.astype(np.float32); a = a if a.ndim == 2 else np.stack([a, a], 1)
        return sr, a / max(1e-6, np.abs(a).max()) * 0.89  # peak -1 dB
    sr, main = load("main"); _, fin = load("finale")
    at, n = int(cuts[-1] * sr), int(total * sr)
    xf = int(1.0 * sr)
    bed = main
    while len(bed) < at + sr:  # loop with 1 s crossfade
        ramp = np.linspace(0, 1, xf)[:, None]
        bed = np.concatenate([bed[:-xf], bed[-xf:] * (1 - ramp) + main[:xf] * ramp, main[xf:]])
    bed = bed[:at].copy()
    fo = int(0.25 * sr); bed[-fo:] *= np.linspace(1, 0, fo)[:, None]
    tail = fin[: n - at].copy()
    if len(tail) < n - at: tail = np.concatenate([tail, np.zeros((n - at - len(tail), 2), np.float32)])
    fo = int(0.8 * sr); tail[-fo:] *= np.linspace(1, 0, fo)[:, None]
    out = np.concatenate([bed, tail])
    wavfile.write(MUSIC_DIR / "bed.wav", sr, (out * 32767).astype(np.int16))
    print("bed", round(len(out) / sr, 2), "s, finale at", round(cuts[-1], 2))


def write_data():
    shots = []
    for k, (line, _, _) in SHOTS.items():
        t = json.loads((OUT / "vo" / f"{k}.json").read_text(encoding="utf-8"))
        script_words = line.split()
        ww = t["words"]
        dur = wav_len(OUT / "vo" / f"{k}.wav")
        if len(ww) == len(script_words):
            words = [{"w": sw, "s": round(x["s"], 3), "e": round(x["e"], 3)} for sw, x in zip(script_words, ww)]
        else:  # spread script words over the spoken span by character length
            s0 = ww[0]["s"] if ww else 0.05; s1 = ww[-1]["e"] if ww else dur
            tot = sum(len(w) for w in script_words); acc = 0; words = []
            for sw in script_words:
                a = s0 + (s1 - s0) * acc / tot; acc += len(sw)
                words.append({"w": sw, "s": round(a, 3), "e": round(s0 + (s1 - s0) * acc / tot, 3)})
        # Tight cut: drop TTS lead-in/trailing silence; the shot ends TAIL s after the last word.
        vo_from = max(0.0, words[0]["s"] - LEAD)
        end = min(dur, words[-1]["e"] + TAIL)
        words = [{"w": w["w"], "s": round(w["s"] - vo_from, 3), "e": round(w["e"] - vo_from, 3)} for w in words]
        shots.append({"k": k, "clip": f"reels/story/xmas/clips/{k}.mp4", "still": f"reels/story/xmas/stills/{k}.png",
                      "vo": f"reels/story/xmas/vo/{k}.wav", "voFrom": round(vo_from, 3),
                      "dur": round(end - vo_from, 3), "words": words})
    shots[-1]["dur"] = round(shots[-1]["dur"] + OUTRO, 3)
    fr = [round(s["dur"] * 30) for s in shots]  # same frame rounding as StoryReel
    cuts = [sum(fr[:i]) / 30 for i in range(len(fr))]
    music = None
    if (MUSIC_DIR / "main_0.wav").exists() and (MUSIC_DIR / "finale_0.wav").exists():
        build_bed(cuts, sum(fr) / 30); music = "reels/story/xmas/music/bed.wav"
    DATA_TS.parent.mkdir(parents=True, exist_ok=True)
    DATA_TS.write_text("// generated by scripts/story/gen_xmas.py data\nimport type { StoryShot } from \"./StoryReel\";\n\n"
                       f"export const XMAS_SHOTS: StoryShot[] = {json.dumps(shots, indent=1)};\n"
                       f"export const XMAS_MUSIC: string | undefined = {json.dumps(music) if music else 'undefined'};\n",
                       encoding="utf-8")
    print("wrote", DATA_TS, "total", round(sum(s["dur"] for s in shots), 2), "s")


if __name__ == "__main__":
    cmd, keys = sys.argv[1], sys.argv[2:] or list(SHOTS)
    if cmd == "data": write_data(); sys.exit()
    if cmd == "music":
        for name in keys if keys != list(SHOTS) else list(MUSIC): gen_music(name)
        sys.exit()
    if cmd == "video":
        with ThreadPoolExecutor(4) as ex: list(ex.map(gen_video, keys))
        sys.exit()
    c = client()
    if cmd == "sheet": gen_sheet(c)
    elif cmd == "set": gen_set(c)
    elif cmd == "shots":
        with ThreadPoolExecutor(5) as ex: list(ex.map(lambda k: gen_shot(c, k), keys))
    elif cmd == "tts":
        with ThreadPoolExecutor(5) as ex: list(ex.map(lambda k: gen_tts(c, k), keys))
