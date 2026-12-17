/**
 * DoodleListicle — "which boyfriend is yours when ___?" doodle reel.
 *
 * Format: hook card (title + scene) → 5 numbered archetypes (label, big title,
 * scene, 2-line caption, red cta) with hard cuts → "which one is he?" end card
 * with 5 numbered thumbnails. Scenes are gpt-image-2 stills generated from a
 * cast sheet (_ops/doodle_listicle_2026-11-23/gen.py), brought to life here
 * with a pop-in, breathing squash and a stepped "line boil" wobble.
 */
import React from "react";
import {
  AbsoluteFill,
  Easing,
  Audio,
  Img,
  Sequence,
  interpolate,
  random,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { loadFont as loadSchoolbell } from "@remotion/google-fonts/Schoolbell";

// Picked from a 5-font test (Gochi Hand, Gaegu, Short Stack, Schoolbell, Patrick Hand):
// Schoolbell is the closest to the reference's marker hand.
export const FONTS = {
  schoolbell: loadSchoolbell().fontFamily,
} as const;
export type FontKey = keyof typeof FONTS;

const INK = "#141414";
const RED = "#d8262f";

export type DoodleItem = {
  label: string; // "number one"
  title: string; // "THE BODYGUARD" (use \n to break)
  caption: string; // 2 lines, \n separated
  img: string; // public path
  cta?: string; // default "follow for more"
};

export type DoodleListicleProps = {
  font: FontKey;
  hookTop: string; // "WHICH"
  hookMid: string; // "boyfriend is yours"
  hookBig: string; // "WHEN A GUY\nFLIRTS WITH YOU?"
  hookImg: string;
  /** Two doodle icons beside hookTop. Omit = auto-picked from the hook text (see pickHookIcons). */
  hookIcons?: [HookIcon, HookIcon];
  items: DoodleItem[];
  endTitle: string; // "WHICH ONE\nIS HE?"
  endLines: string[]; // ["drop the number below", "send this to him"]
  music?: string;
  /** Seconds into the music file to start from (e.g. skip to the chorus). Default 0. */
  musicStart?: number;
  /** Optional closing app CTA card after the end card. */
  cta?: DoodleCta;
  /** Optional timing overrides (frames); defaults HOOK_F / ITEM_F / END_F. */
  /** true = scene images never move (no per-step tilt/nudge); text still boils. */
  stillImages?: boolean;
  /** Item scene image size (px, square, top 640). Default 820 (bottom 1460, caption at 1420). */
  itemImgW?: number;
  hookF?: number;
  itemF?: number;
  endF?: number;
};

export type DoodleCta = {
  title: string; // "want more\ncouple questions?"
  line: string; // "search flamingo on the app store"
  img: string; // 1080x1650 App Store search mock (mock-02 + 300px phone body), bottom-anchored
};

export const FLAMINGO_CTA: DoodleCta = {
  title: "WANT MORE\nQUESTIONS?",
  line: "search flamingo on the app store",
  img: "reels/cta/flamingo-search.png",
};

export const HOOK_F = 90; // 3.0s  (6 beats @120bpm)
export const ITEM_F = 105; // 3.5s (7 beats)
export const END_F = 150; // 5.0s
export const CTA_F = 105; // 3.5s
const timing = (p: DoodleListicleProps) => {
  const hook = p.hookF ?? HOOK_F, item = p.itemF ?? ITEM_F, end = p.endF ?? END_F;
  const endAt = hook + p.items.length * item;
  return { hook, item, end, endAt, ctaAt: endAt + end };
};
export const doodleDuration = (p: DoodleListicleProps) => timing(p).ctaAt + (p.cta ? CTA_F : 0);

/* ---------- motion ---------- */

/*
 * "Boil": like the reference, every BOIL_STEP frames the drawing is redrawn a
 * little differently and holds in between. Text: each LETTER gets its own small
 * tilt + nudge per step (weight stays constant). Images: mild SVG turbulence
 * displacement with a new seed per step.
 */
const BOIL_STEP = 6; // reference redraws every 6 frames (5/s)
const BOIL_N = 4;
const LETTER_ROT = 3.5; // max deg per letter
const LETTER_Y = 0.025; // max vertical nudge, fraction of font size
const LETTER_X = 0.012;

export const useBoilStep = (offset = 0) => Math.floor((useCurrentFrame() + offset) / BOIL_STEP) % BOIL_N;

const IMG_ROT = 0.8; // max deg, whole image
const IMG_SHIFT = 3; // max px

/** Same cadence as the text: holds still, then a small new tilt/nudge every BOIL_STEP frames. */
const LivingImage: React.FC<{ src: string; width: number; seed?: number; still?: boolean }> = ({ src, width, seed = 0, still }) => {
  const boil = useBoilStep();
  const step = still ? 0 : boil;
  const k = `${src}-${seed}-${step}`;
  const r = still ? 0 : (random(`r${k}`) * 2 - 1) * IMG_ROT;
  const x = still ? 0 : (random(`x${k}`) * 2 - 1) * IMG_SHIFT;
  const y = still ? 0 : (random(`y${k}`) * 2 - 1) * IMG_SHIFT;
  return (
    <div style={{ width, height: width, transform: `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${r.toFixed(2)}deg)` }}>
      <Img src={staticFile(src)} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
    </div>
  );
};

/* ---------- text ---------- */

/** Text whose letters each tilt/nudge independently every BOIL_STEP frames. */
export const BoilText: React.FC<{ text: string; size: number; seed: string }> = ({ text, size, seed }) => {
  const step = useBoilStep();
  let n = 0;
  return (
    <>
      {text.split("\n").map((line, li) => (
        <React.Fragment key={li}>
          {li > 0 ? <br /> : null}
          {line.split(" ").map((word, wi) => (
            <React.Fragment key={wi}>
              {wi > 0 ? " " : null}
              <span style={{ display: "inline-block", whiteSpace: "nowrap" }}>
                {Array.from(word).map((ch) => {
                  const k = `${seed}-${n++}-${step}`;
                  const r = (random(`r${k}`) * 2 - 1) * LETTER_ROT;
                  const y = (random(`y${k}`) * 2 - 1) * LETTER_Y * size;
                  const x = (random(`x${k}`) * 2 - 1) * LETTER_X * size;
                  return (
                    <span key={n} style={{ display: "inline-block", transform: `translate(${x.toFixed(2)}px, ${y.toFixed(2)}px) rotate(${r.toFixed(2)}deg)` }}>
                      {ch}
                    </span>
                  );
                })}
              </span>
            </React.Fragment>
          ))}
        </React.Fragment>
      ))}
    </>
  );
};

const Txt: React.FC<{ font: FontKey; size: number; top: number; children: string; color?: string; lh?: number; underline?: boolean }> = ({
  font,
  size,
  top,
  children,
  color = INK,
  lh = 0.95,
  underline,
}) => (
  <div
    style={{
      position: "absolute",
      top,
      left: 40,
      right: 40,
      textAlign: "center",
      fontFamily: FONTS[font],
      fontSize: size,
      lineHeight: lh,
      color,
      WebkitTextStroke: `${(size / 40).toFixed(2)}px ${color}`,
    }}
  >
    <span style={underline ? { borderBottom: `4px solid ${INK}`, paddingBottom: 4 } : undefined}>
      <BoilText text={children} size={size} seed={`${top}-${children}`} />
    </span>
  </div>
);

/* ---------- hook icons ---------- */

const YELLOW = "#f6c431";
const svgBox = (size: number, children: React.ReactNode) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ display: "inline-block", verticalAlign: "middle", overflow: "visible" }}
    strokeLinejoin="round" strokeLinecap="round">
    {children}
  </svg>
);
const HEART_D = "M12 21s-7.5-4.6-9.6-9.3C.9 8.3 3 4.5 6.6 4.5c2.2 0 3.9 1.3 5.4 3.2 1.5-1.9 3.2-3.2 5.4-3.2 3.6 0 5.7 3.8 4.2 7.2C19.5 16.4 12 21 12 21z";

/** Flat-fill doodle icons, ink outline, 24x24 viewBox. */
const ICONS = {
  star: <path d="M12 2.5l2.8 6.1 6.6.7-5 4.5 1.4 6.6L12 17l-5.8 3.4 1.4-6.6-5-4.5 6.6-.7z" fill={YELLOW} stroke={INK} strokeWidth={1.4} />,
  heart: <path d={HEART_D} fill={RED} stroke={INK} strokeWidth={1.2} />,
  brokenHeart: (
    <>
      <path d={HEART_D} fill={RED} stroke={INK} strokeWidth={1.2} />
      <path d="M12 7.7 L10.2 11.2 L13.4 13.4 L11 16.8 L12 20.6" fill="none" stroke={INK} strokeWidth={1.4} />
    </>
  ),
  tear: <path d="M12 2.5C12 2.5 5 10.8 5 15a7 7 0 0 0 14 0C19 10.8 12 2.5 12 2.5z" fill="#8fd0ff" stroke={INK} strokeWidth={1.3} />,
  fire: (
    <>
      <path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-7 .5 2.5 2 3 2 3-.5-3 0-5.5 1-8z" fill="#ff8a3d" stroke={INK} strokeWidth={1.3} />
      <path d="M12 12.2c1 1.5 2.8 2.4 2.8 4.3a2.8 2.8 0 0 1-5.6 0c0-1.5 1.4-2.4 2.8-4.3z" fill={YELLOW} stroke={INK} strokeWidth={1} />
    </>
  ),
  moon: <path d="M15.5 3a8.8 8.8 0 1 0 5.5 14.6A7.6 7.6 0 0 1 15.5 3z" fill={YELLOW} stroke={INK} strokeWidth={1.3} />,
  bolt: <path d="M13.5 2 5 13.5h6L9.5 22 19 9.5h-6.2z" fill={YELLOW} stroke={INK} strokeWidth={1.3} />,
  burger: (
    <>
      <path d="M3 11.2C3 5.5 21 5.5 21 11.2z" fill="#e8a54b" stroke={INK} strokeWidth={1.2} />
      <path d="M2.6 12.6q1.6 1.6 3.2 0t3.2 0 3.2 0 3.2 0 3.2 0 3.2 0" fill="none" stroke="#5fb85a" strokeWidth={1.6} />
      <rect x={3} y={13.8} width={18} height={3} rx={1.5} fill="#7a4a2a" stroke={INK} strokeWidth={1.1} />
      <rect x={3} y={17.4} width={18} height={3.4} rx={1.7} fill="#e8a54b" stroke={INK} strokeWidth={1.2} />
    </>
  ),
  fries: (
    <>
      {[[7, 3.5, -8], [10, 2.5, -3], [13, 2.8, 4], [15.6, 4, 9]].map(([x, y, r], i) => (
        <rect key={i} x={x} y={y} width={2.3} height={9} rx={0.6} fill={YELLOW} stroke={INK} strokeWidth={1} transform={`rotate(${r} ${x + 1} ${y + 9})`} />
      ))}
      <path d="M5.5 10.5h13l-1.6 10.8H7.1z" fill={RED} stroke={INK} strokeWidth={1.2} />
    </>
  ),
  question: (
    <>
      <path d="M8.5 8.2C8.5 5.4 10.4 3.8 12.3 3.8c2.3 0 3.8 1.6 3.8 3.7 0 2.9-3.6 3.3-3.6 6.3" fill="none" stroke={INK} strokeWidth={5} />
      <path d="M8.5 8.2C8.5 5.4 10.4 3.8 12.3 3.8c2.3 0 3.8 1.6 3.8 3.7 0 2.9-3.6 3.3-3.6 6.3" fill="none" stroke="#9b6bd6" strokeWidth={2.6} />
      <circle cx={12.5} cy={18.8} r={1.9} fill="#9b6bd6" stroke={INK} strokeWidth={1.1} />
    </>
  ),
  spiral: <path d="M12 12c1 0 1.5 1 1 1.8-.8 1.2-3 .8-3.3-.8-.4-2 1.8-3.6 3.8-3.2 2.6.5 3.6 3.6 2.4 5.9-1.4 2.7-5.4 3.2-7.6 1.2-2.6-2.4-2.2-6.8.6-8.8 3-2.2 7.6-1.4 9.4 1.8" fill="none" stroke={INK} strokeWidth={1.8} />,
} satisfies Record<string, React.ReactNode>;
export type HookIcon = keyof typeof ICONS;

const HookIconSvg: React.FC<{ icon: HookIcon; size: number }> = ({ icon, size }) => svgBox(size, ICONS[icon]);

/** First matching rule wins; falls back to star + heart. Matches hookMid + hookBig. */
const ICON_RULES: [RegExp, [HookIcon, HookIcon]][] = [
  [/\b(cry|cries|crying|sad|tears?|upset)\b/, ["tear", "brokenHeart"]],
  [/\b(hungry|food|eat|eating|snack|dinner|lunch)\b/, ["burger", "fries"]],
  [/\b(jealous|flirt|flirts|flirting|ex)\b/, ["fire", "brokenHeart"]],
  [/\b(angry|mad|fight|fighting|argue|annoyed|crash ?outs?|crashing out)\b/, ["bolt", "fire"]],
  [/\b(weird|strange|odd|confused)\b/, ["question", "spiral"]],
  [/\b(bed|sleep|sleeping|asleep|night)\b/, ["moon", "heart"]],
];
export const pickHookIcons = (p: Pick<DoodleListicleProps, "hookMid" | "hookBig" | "hookIcons">): [HookIcon, HookIcon] => {
  if (p.hookIcons) return p.hookIcons;
  const text = `${p.hookMid} ${p.hookBig}`.toLowerCase().replace(/[’']/g, "");
  return ICON_RULES.find(([re]) => re.test(text))?.[1] ?? ["star", "heart"];
};

/* ---------- cards ---------- */

const HookCard: React.FC<DoodleListicleProps> = (p) => {
  const step = useBoilStep();
  const tilt = (k: string) => `rotate(${((random(`${k}${step}`) * 2 - 1) * 6).toFixed(1)}deg)`;
  const [iconL, iconR] = pickHookIcons(p);
  return (
  <AbsoluteFill style={{ background: "#fff" }}>
    <div style={{ position: "absolute", top: 250, left: 0, right: 0, textAlign: "center", fontFamily: FONTS[p.font], fontSize: 132, color: INK, WebkitTextStroke: `3.3px ${INK}` }}>
      <span style={{ display: "inline-block", transform: tilt("iconL") }}><HookIconSvg icon={iconL} size={84} /></span> <BoilText text={p.hookTop} size={132} seed="hookTop" />{" "}
      <span style={{ display: "inline-block", transform: tilt("iconR") }}><HookIconSvg icon={iconR} size={84} /></span>
    </div>
    <Txt font={p.font} size={66} top={400}>
      {p.hookMid}
    </Txt>
    <Txt font={p.font} size={112} top={480}>
      {p.hookBig}
    </Txt>
    <AbsoluteFill style={{ top: 720, alignItems: "center" }}>
      <LivingImage src={p.hookImg} width={960} still={p.stillImages} />
    </AbsoluteFill>
  </AbsoluteFill>
  );
};

const ItemCard: React.FC<{ item: DoodleItem; font: FontKey; seed: number; still?: boolean; imgW?: number }> = ({ item, font, seed, still, imgW = 820 }) => (
  <AbsoluteFill style={{ background: "#fff" }}>
    <Txt font={font} size={64} top={270}>
      {item.label}
    </Txt>
    <Txt font={font} size={140} top={345} lh={0.88}>
      {item.title}
    </Txt>
    <AbsoluteFill style={{ top: 640, alignItems: "center" }}>
      <LivingImage src={item.img} width={imgW} seed={seed} still={still} />
    </AbsoluteFill>
    <Txt font={font} size={72} top={1420} lh={1.05}>
      {item.caption}
    </Txt>
    <Txt font={font} size={48} top={1580} color={RED}>
      {item.cta ?? "follow for more"}
    </Txt>
  </AbsoluteFill>
);

const EndCard: React.FC<DoodleListicleProps> = (p) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const step = useBoilStep(2);
  return (
    <AbsoluteFill style={{ background: "#fff" }}>
      <Txt font={p.font} size={150} top={250} lh={0.88}>
        {p.endTitle}
      </Txt>
      {p.endLines.map((l, i) => (
        <Txt key={l} font={p.font} size={76} top={560 + i * 100} underline={i === p.endLines.length - 1}>
          {l}
        </Txt>
      ))}
      <div style={{ position: "absolute", top: 860, left: 60, right: 60, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: p.items.length === 4 ? 18 : 28 }}>
        {p.items.map((it, i) => {
          const s = spring({ frame: frame - 10 - i * 5, fps, config: { damping: 12, stiffness: 160 } });
          return (
            <div
              key={it.img}
              style={{
                width: p.items.length === 4 ? 226 : 300, // 4 fit one row in 960px (border-box)
                transform: `translateY(${interpolate(s, [0, 1], [500, 0])}px) rotate(${(i % 2 ? 1 : -1) * 2}deg)`,
                border: `5px solid ${INK}`,
                borderRadius: 28,
                background: "#fff",
                padding: "10px 10px 4px",
                textAlign: "center",
              }}
            >
              <Img src={staticFile(it.img)} style={{ width: "100%", transform: p.stillImages ? undefined : `rotate(${((random(`t${i}-${step}`) * 2 - 1) * IMG_ROT * 1.5).toFixed(2)}deg)` }} />
              <div style={{ fontFamily: FONTS[p.font], fontSize: 72, lineHeight: 1, color: INK, WebkitTextStroke: `1.8px ${INK}` }}>
                <BoilText text={String(i + 1)} size={72} seed={`end${i}`} />
              </div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/** App CTA: doodle headline, the App Store search mock slides up from the bottom,
 *  then a hand-drawn red ring is drawn around "Get". The mock stays crisp (no boil). */
const CtaCard: React.FC<{ cta: DoodleCta; font: FontKey }> = ({ cta, font }) => {
  const frame = useCurrentFrame();
  // Eased slide-up, no overshoot (the old spring bounced past its rest point).
  const s = interpolate(frame, [4, 22], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.out(Easing.cubic) });
  const draw = interpolate(frame, [26, 44], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ background: "#fff" }}>
      <Txt font={font} size={140} top={400} lh={0.88}>
        {cta.title}
      </Txt>
      <Txt font={font} size={64} top={700} color={RED}>
        {cta.line}
      </Txt>
      <div style={{ position: "absolute", left: 0, bottom: 0, width: 1080, height: 1650, transform: `translateY(${interpolate(s, [0, 1], [700, 0])}px)` }}>
        <Img
          src={staticFile(cta.img)}
          style={{
            width: "100%",
            height: "100%",
          }}
        />
        {/* ring around the Get button (mock coords ~453-590 x 1208-1268) */}
        <svg width={300} height={160} viewBox="0 0 300 160" style={{ position: "absolute", left: 371, top: 1158, overflow: "visible" }}>
          <path
            d="M40 92 C 30 40, 140 18, 220 30 C 290 42, 292 112, 210 132 C 130 150, 34 140, 30 96 C 28 70, 70 50, 110 44"
            fill="none"
            stroke={RED}
            strokeWidth={9}
            strokeLinecap="round"
            pathLength={1}
            strokeDasharray={1}
            strokeDashoffset={draw}
          />
        </svg>
      </div>
    </AbsoluteFill>
  );
};

/* ---------- main ---------- */

export const DoodleListicle: React.FC<DoodleListicleProps> = (p) => {
  const total = doodleDuration(p);
  const t = timing(p);
  // endF: 0 drops the "which one is he?" end card (items go straight to the CTA card).
  const cuts = [0, ...p.items.map((_, i) => t.hook + i * t.item), ...(t.end > 0 ? [t.endAt] : []), ...(p.cta ? [t.ctaAt] : [])];
  return (
    <AbsoluteFill style={{ background: "#fff" }}>
      <Sequence durationInFrames={t.hook}>
        <HookCard {...p} />
      </Sequence>
      {p.items.map((it, i) => (
        <Sequence key={it.img} from={t.hook + i * t.item} durationInFrames={t.item}>
          <ItemCard item={it} font={p.font} seed={i * 3 + 1} still={p.stillImages} imgW={p.itemImgW} />
        </Sequence>
      ))}
      {t.end > 0 ? (
        <Sequence from={t.endAt} durationInFrames={t.end}>
          <EndCard {...p} />
        </Sequence>
      ) : null}
      {p.cta ? (
        <Sequence from={t.ctaAt} durationInFrames={CTA_F}>
          <CtaCard cta={p.cta} font={p.font} />
        </Sequence>
      ) : null}
      {p.music ? (
        <Audio
          src={staticFile(p.music)}
          trimBefore={Math.round((p.musicStart ?? 0) * 30)}
          loop
          volume={(f) => interpolate(f, [0, 8, total - 20, total], [0, 0.55, 0.55, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })}
        />
      ) : null}
      {cuts.slice(1).map((c) => (
        <Sequence key={c} from={c} durationInFrames={20}>
          <Audio src={staticFile("reels/audio/pop.wav")} volume={0.5} />
        </Sequence>
      ))}
    </AbsoluteFill>
  );
};

/* ---------- data ---------- */

const D = "reels/doodle/cats";

export const JEALOUS_BF: DoodleListicleProps = {
  font: "schoolbell",
  hookTop: "WHICH",
  hookMid: "boyfriend is yours",
  hookBig: "WHEN A GUY\nFLIRTS WITH YOU?",
  hookImg: `${D}/hook.png`,
  items: [
    { label: "number one", title: "THE\nBODYGUARD", caption: "suddenly twice his size\nand standing very close", img: `${D}/1.png` },
    { label: "number two", title: "THE TOO\nCHILL ONE", caption: "\"he seems nice\"\n...sir??", img: `${D}/2.png` },
    { label: "number three", title: "THE PDA\nATTACK", caption: "holds you like a trophy\nfor the rest of the night", img: `${D}/3.png` },
    { label: "number four", title: "THE\nSULKER", caption: "\"i'm fine\"\nhe is not fine", img: `${D}/4.png` },
    { label: "number five", title: "THE\nSTARE", caption: "says nothing.\ndoes not blink.", img: `${D}/5.png` },
  ],
  endTitle: "WHICH ONE\nIS HE?",
  endLines: ["drop the number below", "send this to him"],
  music: "reels/audio/mixkit_87.mp3",
  cta: FLAMINGO_CTA,
};

/* Nov 24 2026: v2 of the format after the first readout (DoodleJealousBf avg watch 9.0s of 25.5s,
   2 comments on 39k reach). Shorter (4 items, 2s hook, 2.5s items = 19.5s incl. CTA) and the comment
   ask is on every item card instead of only the end card. Own script; same cat couple (cry/ assets
   from _ops/doodle_cry_2026-11-24/gen.py). */
const C = "reels/doodle/cry";

export const CRY_BF: DoodleListicleProps = {
  font: "schoolbell",
  hookTop: "WHICH",
  hookMid: "boyfriend is yours",
  hookBig: "WHEN YOU CRY?",
  hookImg: `${C}/hook.png`,
  items: [
    { label: "number one", title: "THE\nPANIC", caption: "\"WHO DID THIS??\"\nruns around with tissues", img: `${C}/1.png`, cta: "comment 1 if this is him" },
    { label: "number two", title: "THE SNACK\nDEALER", caption: "says nothing\nreturns with all your snacks", img: `${C}/2.png`, cta: "comment 2 if this is him" },
    { label: "number three", title: "THE\nFIXER", caption: "\"ok here's a 5-step plan\"\nyou wanted a hug", img: `${C}/3.png`, cta: "comment 3 if this is him" },
    { label: "number four", title: "THE ONE\nWHO CRIES TOO", caption: "sees one tear\ncries louder than you", img: `${C}/4.png`, cta: "comment 4 if this is him" },
  ],
  endTitle: "WHICH ONE\nIS HE?",
  endLines: ["comment the number", "send this to him"],
  music: "reels/audio/mixkit_87.mp3",
  cta: FLAMINGO_CTA,
  stillImages: true,
  hookF: 60,
  itemF: 75,
  endF: 105,
};

/* Nov 24 2026: same v2 format as CRY_BF, first PEOPLE cast (original couple, coral sweater gf +
   cream overshirt bf; _ops/doodle_hungry_2026-11-24/gen.py). */
const H = "reels/doodle/hungry";

export const HUNGRY_BF: DoodleListicleProps = {
  ...CRY_BF,
  hookMid: "boyfriend is yours",
  hookBig: "WHEN YOU'RE\nHUNGRY?",
  hookImg: `${H}/hook.png`,
  items: [
    { label: "number one", title: "THE\nCHEF", caption: "you wanted a snack\nhe made a 3-course dinner", img: `${H}/1.png`, cta: "comment 1 if this is him" },
    { label: "number two", title: "THE\nINDECISIVE ONE", caption: "\"where do you wanna eat?\"\nasks for 45 minutes", img: `${H}/2.png`, cta: "comment 2 if this is him" },
    { label: "number three", title: "THE FRY\nTHIEF", caption: "\"i'm not hungry\"\neats half your fries", img: `${H}/3.png`, cta: "comment 3 if this is him" },
    { label: "number four", title: "THE\nDELIVERY GUY", caption: "you said \"i'm hungry\" once\nfood shows up in 20 min", img: `${H}/4.png`, cta: "comment 4 if this is him" },
  ],
};
const CO = "reels/doodle/crashout";
export const CRASHOUT_GF: DoodleListicleProps = {
  ...CRY_BF,
  hookMid: "crashout is your",
  hookBig: "GIRLFRIEND?",
  hookImg: `${CO}/hook.png`,
  items: [
    { label: "number one", title: "THE\nESSAY", caption: "sends 14 paragraphs.\nthen \"nvm.\"", img: `${CO}/1.png`, cta: "comment 1 if this is her" },
    { label: "number two", title: "THE RECEIPT\nKEEPER", caption: "remembers what you said\non march 3rd, 2023.", img: `${CO}/2.png`, cta: "comment 2 if this is her" },
    { label: "number three", title: "THE FAKE\nSLEEPER", caption: "\"goodnight.\"\nis wide awake and furious.", img: `${CO}/3.png`, cta: "comment 3 if this is her" },
    { label: "number four", title: "THE\nHANGRY ONE", caption: "not mad at you.\nmad there's no food.", img: `${CO}/4.png`, cta: "comment 4 if this is her" },
  ],
  endTitle: "WHICH ONE\nIS SHE?",
  endLines: ["comment the number", "send this to her"],
  endF: 0, // no end card: shorter reel
  music: "reels/audio/hungry_cat.mp3",
};

const IB = "reels/doodle/inbed";
export const INBED_GF: DoodleListicleProps = {
  ...CRASHOUT_GF,
  hookTop: "HAS",
  hookMid: "your girlfriend ever done this",
  hookBig: "IN BED?",
  hookImg: `${IB}/hook.png`,
  items: [
    { label: "number one", title: "THE\nSTARFISH", caption: "takes 90% of the bed.\nyou get the edge.", img: `${IB}/1.png`, cta: "comment 1 if she does this" },
    { label: "number two", title: "THE ICE\nFEET", caption: "puts frozen feet\non your legs. on purpose.", img: `${IB}/2.png`, cta: "comment 2 if she does this" },
    { label: "number three", title: "\"ARE YOU\nAWAKE?\"", caption: "you were asleep.\nnow you're discussing life.", img: `${IB}/3.png`, cta: "comment 3 if she does this" },
    { label: "number four", title: "THE 5-MINUTE\nCUDDLE", caption: "\"cuddle me.\"\n5 min later: \"you're too hot.\"", img: `${IB}/4.png`, cta: "comment 4 if she does this" },
  ],
  music: "reels/audio/i_cant_wait.mp3",
};

/* Nov 30 2026: from flamingo.app.reels viral DgDHiBRFDHd "what kinda bestie are you? (Crashout Edition)"
   (Nov 22: 180k reach, 32.7k shares). Own bestie cast + captions (scripts/doodle/gen_bestie.py). */
const BE = "reels/doodle/bestie";
export const CRASHOUT_BESTIE: DoodleListicleProps = {
  ...CRASHOUT_GF,
  hookTop: "WHICH",
  hookMid: "crashout bestie",
  hookBig: "ARE YOU?",
  hookImg: `${BE}/hook.png`,
  items: [
    { label: "number one", title: "THE\nYELLER", caption: "fights the waiter for you.\nyou didn't even ask.", img: `${BE}/1.png`, cta: "comment 1 if this is you" },
    { label: "number two", title: "THE\nDELULU ONE", caption: "\"he liked my story\"\nalready picked the dress.", img: `${BE}/2.png`, cta: "comment 2 if this is you" },
    { label: "number three", title: "THE KEYBOARD\nWARRIOR", caption: "3 paragraphs to a stranger.\ndeletes it. wins anyway.", img: `${BE}/3.png`, cta: "comment 3 if this is you" },
    { label: "number four", title: "THE\nINSTIGATOR", caption: "\"you're letting that slide??\"\nhands you the phone.", img: `${BE}/4.png`, cta: "comment 4 if this is you" },
  ],
  endTitle: "WHICH ONE\nARE YOU?",
  endLines: ["comment the number", "tag your bestie"],
  music: "reels/audio/hungry_cat.mp3",
};

/* Nov 30 2026: from flamingo.app.reels DgOXo1pEf1E "what kinda jojo's bizarre adventure girl am i?"
   (Nov 27: 17.5k reach, 2,055 shares). Characters redrawn as doodles from word descriptions (scripts/doodle/gen_jojo.py). */
const JJ = "reels/doodle/jojo";
export const JOJO_GIRL: DoodleListicleProps = {
  ...CRASHOUT_BESTIE,
  hookTop: "WHICH",
  hookMid: "jojo girl",
  hookBig: "ARE YOU?",
  hookIcons: ["star", "bolt"],
  hookImg: `${JJ}/hook.png`,
  items: [
    { label: "number one", title: "JOLYNE\nGIRL", caption: "claps back first.\nhates being controlled.", img: `${JJ}/1.png`, cta: "comment 1 if this is you" },
    { label: "number two", title: "TRISH\nGIRL", caption: "roasts your bad fit.\nthen posts a fit check.", img: `${JJ}/2.png`, cta: "comment 2 if this is you" },
    { label: "number three", title: "LISA LISA\nGIRL", caption: "ignores petty drama.\ngives blunt advice.", img: `${JJ}/3.png`, cta: "comment 3 if this is you" },
    { label: "number four", title: "YUKAKO\nGIRL", caption: "double texts.\nhas every pic of her crush.", img: `${JJ}/4.png`, cta: "comment 4 if this is you" },
    { label: "number five", title: "LUCY\nGIRL", caption: "notices every shady detail.\nalways has a backup plan.", img: `${JJ}/5.png`, cta: "comment 5 if this is you" },
    { label: "number six", title: "ERMES\nGIRL", caption: "defends her friends.\ncalls out disrespect. loudly.", img: `${JJ}/6.png`, cta: "comment 6 if this is you" },
    { label: "number seven", title: "ERINA\nGIRL", caption: "keeps every promise.\nsends good morning texts.", img: `${JJ}/7.png`, cta: "comment 7 if this is you" },
  ],
  itemImgW: 720, // image bottom 1360, clear of the caption at 1420
  music: "reels/audio/roundabout.mp3", // Yes - Roundabout (2008 Remaster), JoJo part 1 ED (user-supplied, copyrighted)
  musicStart: 40.4, // 0-40s piano swell + quiet acoustic intro; full band/bass riff hits 40.5s
};

/* Nov 30 2026: from flamingo.app.reels DgJa-azlKiD "what kinda transformer guy am i?" (Nov 25: 13k reach,
   1,576 shares). Robots redrawn as doodles from word descriptions, no faction logos (scripts/doodle/gen_tf.py). */
const TF = "reels/doodle/tf";
export const TRANSFORMER_GUY: DoodleListicleProps = {
  ...CRASHOUT_BESTIE,
  hookTop: "WHICH",
  hookMid: "transformer guy",
  hookBig: "ARE YOU?",
  hookIcons: ["bolt", "star"],
  hookImg: `${TF}/hook.png`,
  items: [
    { label: "number one", title: "OPTIMUS\nPRIME GUY", caption: "leads the group chat.\nprotects everyone in it.", img: `${TF}/1.png`, cta: "comment 1 if this is you" },
    { label: "number two", title: "BUMBLEBEE\nGUY", caption: "golden retriever energy.\ntalks in song lyrics.", img: `${TF}/2.png`, cta: "comment 2 if this is you" },
    { label: "number three", title: "MEGATRON\nGUY", caption: "boss energy 24/7.\nalready has a 5-year plan.", img: `${TF}/3.png`, cta: "comment 3 if this is you" },
    { label: "number four", title: "STARSCREAM\nGUY", caption: "big ambitions.\neven bigger volume.", img: `${TF}/4.png`, cta: "comment 4 if this is you" },
    { label: "number five", title: "SOUNDWAVE\nGUY", caption: "says nothing.\nknows everything.", img: `${TF}/5.png`, cta: "comment 5 if this is you" },
    { label: "number six", title: "CLIFFJUMPER\nGUY", caption: "fearless friend.\nturns everything into a race.", img: `${TF}/6.png`, cta: "comment 6 if this is you" },
    { label: "number seven", title: "JAZZ\nGUY", caption: "smooth talker.\nbest dressed. every time.", img: `${TF}/7.png`, cta: "comment 7 if this is you" },
  ],
  itemImgW: 720,
  music: "reels/audio/i_cant_wait.mp3", // user pick ("I Can't Wait.mp3")
};

/* From flamingo.app.reels viral quiz DdxQvKqDy1S "what kinda weird boyfriend am i?"
   (Sep 26 2026: 926k reach, 121k shares). Captions reuse that post's trait lines;
   cast is our own (_ops/doodle_far_viral_2026-11-23/gen.py). */
const W = "reels/doodle/weirdbf";

export const WEIRD_BF: DoodleListicleProps = {
  font: "schoolbell",
  hookTop: "WHICH",
  hookMid: "weird boyfriend",
  hookBig: "IS YOURS?",
  hookImg: `${W}/hook.png`,
  items: [
    { label: "number one", title: "THE\nMONKE", caption: "steals your snacks\nclimbs on everything", img: `${W}/1.png` },
    { label: "number two", title: "THE\nPENGUIN", caption: "waddles behind you everywhere\npicks one person forever", img: `${W}/2.png` },
    { label: "number three", title: "THE\nCRAB", caption: "permanently a little annoyed\nacts tough, needs affection", img: `${W}/3.png` },
    { label: "number four", title: "THE\nCAPYBARA", caption: "zero thoughts, just vibes\nsomehow still very chill", img: `${W}/4.png` },
    { label: "number five", title: "THE\nBEAR", caption: "looks scary, acts soft\ngiant cuddle machine", img: `${W}/5.png` },
  ],
  endTitle: "WHICH ONE\nIS HE?",
  endLines: ["drop the number below", "send this to him"],
  music: "reels/audio/mixkit_87.mp3",
  cta: FLAMINGO_CTA,
};

/* Dec 16 2026 (ORG-226): Studio question "If I left you, what would you really do?" with its 4 answers
 * acted out (same people cast as HUNGRY_BF). Images: scripts/doodle/gen_ifileft.py; hook = quizguess/hook.png. */
const IL = "reels/doodle/ifileft";
export const IF_I_LEFT_BF: DoodleListicleProps = {
  ...HUNGRY_BF,
  hookTop: "WHAT",
  hookMid: "would your boyfriend do",
  hookBig: "IF YOU\nLEFT HIM?",
  hookImg: "reels/doodle/quizguess/hook.png",
  music: "reels/audio/hungry_cat.mp3",
  items: [
    { label: "number one", title: "WINS YOU\nBACK", caption: "flowers. rain.\nthe whole movie scene.", img: `${IL}/1.png`, cta: "comment 1 if this is him" },
    { label: "number two", title: "\"OKAY.\"", caption: "lets you go politely.\ncries in the car after.", img: `${IL}/2.png`, cta: "comment 2 if this is him" },
    { label: "number three", title: "MOVES ON\nBY 9PM", caption: "you left at 8.\nhe's already texting someone.", img: `${IL}/3.png`, cta: "comment 3 if this is him" },
    { label: "number four", title: "\"I'M\nFINE.\"", caption: "says he's totally fine.\nhasn't showered in 3 days.", img: `${IL}/4.png`, cta: "comment 4 if this is him" },
  ],
};
