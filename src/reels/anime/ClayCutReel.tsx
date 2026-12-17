/**
 * ClayCutReel: claymation couple on solid-color paper backdrops (ORG-226 sample, user's "no busy background" ask).
 * Layout: text block on top (number / title / caption / comment ask), clay scene below with its edges faded
 * into the scene's backdrop color, light paper grain over everything, 2x2 "which one is he?" end card.
 * Images: LOOK=claycut scripts/doodle/gen_anime.py → public/reels/claycut/<set>/ (bg colors sampled from them).
 */
import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { loadFont } from "@remotion/google-fonts/Montserrat";

const { fontFamily } = loadFont("normal", { weights: ["700", "800", "900"], subsets: ["latin"] });
const INK = "#2e1f2b";

export type ClayItem = { title: string; caption: string; img: string; bg: string };
export type ClayCutProps = {
  hookSmall: string;
  hookBig: string;
  hookImg: string;
  hookBg: string;
  items: ClayItem[];
  endTitle: string;
  endLines: string[];
  endBg: string;
  music?: string;
  musicStart?: number;
};

const HOOK_F = 75;
const ITEM_F = 90;
const END_F = 120;
export const clayCutDuration = (p: ClayCutProps) => HOOK_F + p.items.length * ITEM_F + END_F;
const NUM = ["ONE", "TWO", "THREE", "FOUR", "FIVE", "SIX"];

/** Static paper grain + soft vignette. */
const Grain: React.FC = () => {
  const seed = 0;
  return (
    <>
      <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: 0.2, mixBlendMode: "multiply" }}>
        <filter id={`grain${seed}`}><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={seed + 3} /><feColorMatrix type="saturate" values="0" /></filter>
        <rect width="100%" height="100%" filter={`url(#grain${seed})`} />
      </svg>
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse 75% 65% at 50% 50%, rgba(0,0,0,0) 60%, rgba(40,20,20,.22) 100%)" }} />
    </>
  );
};

/** Scene image below the text, slow push-in, edges faded into the backdrop. */
const Scene: React.FC<{ src: string; dur: number; top?: number; w?: number }> = ({ src, dur, top = 735, w = 820 }) => {
  const f = useCurrentFrame();
  // steady: smooth slow push-in only (user: no shake)
  const s = interpolate(f, [0, dur], [1.0, 1.04], { extrapolateRight: "clamp" });
  // thin fade on each edge only (backdrop color ≈ page color, so the seam disappears)
  const mask = "linear-gradient(to right, transparent, #000 7%, #000 93%, transparent), linear-gradient(to bottom, transparent, #000 6%, #000 94%, transparent)";
  return (
    <div style={{ position: "absolute", top, left: (1080 - w) / 2, width: w, height: w * 1.5, transform: `scale(${s})`, transformOrigin: "50% 40%",
      WebkitMaskImage: mask, maskImage: mask, WebkitMaskComposite: "source-in", maskComposite: "intersect" } as React.CSSProperties}>
      <Img src={staticFile(src)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
    </div>
  );
};

const In: React.FC<{ at: number; children: React.ReactNode; style: React.CSSProperties }> = ({ at, children, style }) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [at, at + 7], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return <div style={{ ...style, opacity: k, transform: `translateY(${(1 - k) * 20}px)` }}>{children}</div>;
};
const Lines: React.FC<{ text: string }> = ({ text }) => <>{text.split("\n").map((l, i) => <div key={i}>{l}</div>)}</>;
const center: React.CSSProperties = { position: "absolute", left: 40, right: 40, textAlign: "center", fontFamily, color: INK };

const Hook: React.FC<{ p: ClayCutProps }> = ({ p }) => (
  <AbsoluteFill style={{ background: p.hookBg }}>
    <Scene src={p.hookImg} dur={HOOK_F} top={620} w={900} />
    <Grain />
    <In at={2} style={{ ...center, top: 235, fontWeight: 800, fontSize: 56 }}>{p.hookSmall}</In>
    <In at={7} style={{ ...center, top: 310, fontWeight: 900, fontSize: 140, lineHeight: 0.98, color: "#fff", textShadow: `0 6px 0 ${INK}` }}><Lines text={p.hookBig} /></In>
  </AbsoluteFill>
);

const Item: React.FC<{ it: ClayItem; i: number }> = ({ it, i }) => (
  <AbsoluteFill style={{ background: it.bg }}>
    <Scene src={it.img} dur={ITEM_F} />
    <Grain />
    <In at={0} style={{ ...center, top: 215, fontWeight: 800, fontSize: 42, letterSpacing: 6 }}>{`NUMBER ${NUM[i]}`}</In>
    <In at={2} style={{ ...center, top: 268, fontWeight: 900, fontSize: 112, lineHeight: 0.98, color: "#fff", textShadow: `0 6px 0 ${INK}` }}><Lines text={it.title} /></In>
    <In at={10} style={{ ...center, top: 520, fontWeight: 700, fontSize: 46, lineHeight: 1.2 }}><Lines text={it.caption} /></In>
    <In at={20} style={{ ...center, top: 655, display: "flex", justifyContent: "center" }}>
      <div style={{ background: INK, color: "#fff", fontWeight: 800, fontSize: 36, borderRadius: 40, padding: "10px 30px" }}>{`comment ${i + 1} if this is him`}</div>
    </In>
  </AbsoluteFill>
);

const End: React.FC<{ p: ClayCutProps }> = ({ p }) => (
  <AbsoluteFill style={{ background: p.endBg }}>
    <Grain />
    <In at={0} style={{ ...center, top: 220, fontWeight: 900, fontSize: 118, lineHeight: 0.98, color: "#fff", textShadow: `0 6px 0 ${INK}` }}><Lines text={p.endTitle} /></In>
    <div style={{ position: "absolute", top: 500, left: 0, right: 0, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 24, padding: "0 46px" }}>
      {p.items.map((it, i) => (
        <In key={i} at={6 + i * 5} style={{ position: "relative", width: 470, height: 400, borderRadius: 28, overflow: "hidden", background: it.bg, border: `5px solid ${INK}` }}>
          <Img src={staticFile(it.img)} style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "50% 45%" }} />
          <div style={{ position: "absolute", left: 14, top: 14, width: 76, height: 76, borderRadius: 38, background: INK, color: "#fff", display: "flex", alignItems: "center",
            justifyContent: "center", fontFamily, fontWeight: 900, fontSize: 48 }}>{i + 1}</div>
        </In>
      ))}
    </div>
    <In at={30} style={{ ...center, top: 1370, fontWeight: 800, fontSize: 56, lineHeight: 1.3 }}>
      {p.endLines.map((l, i) => <div key={i}>{l}</div>)}
    </In>
  </AbsoluteFill>
);

export const ClayCutReel: React.FC<ClayCutProps> = (p) => {
  const total = clayCutDuration(p);
  return (
    <AbsoluteFill>
      <Sequence durationInFrames={HOOK_F}><Hook p={p} /></Sequence>
      {p.items.map((it, i) => (
        <Sequence key={i} from={HOOK_F + i * ITEM_F} durationInFrames={ITEM_F}><Item it={it} i={i} /></Sequence>
      ))}
      <Sequence from={HOOK_F + p.items.length * ITEM_F} durationInFrames={END_F}><End p={p} /></Sequence>
      {p.music ? (
        <Audio src={staticFile(p.music)} trimBefore={Math.round((p.musicStart ?? 0) * 30)} loop
          volume={(f) => interpolate(f, [0, 10, total - 25, total], [0, 0.6, 0.6, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      ) : null}
      {p.items.map((_, i) => (
        <Sequence key={`pop${i}`} from={HOOK_F + i * ITEM_F} durationInFrames={20}><Audio src={staticFile("reels/audio/pop.wav")} volume={0.4} /></Sequence>
      ))}
    </AbsoluteFill>
  );
};

const CC = "reels/claycut/ifileft";
export const CLAYCUT_IF_I_LEFT: ClayCutProps = {
  hookSmall: "what would your boyfriend do",
  hookBig: "IF YOU\nLEFT HIM?",
  hookImg: `${CC}/hook.png`,
  hookBg: "#e3938c",
  items: [
    { title: "WINS YOU\nBACK", caption: "flowers. rain.\nthe whole movie scene.", img: `${CC}/1.png`, bg: "#f5b383" },
    { title: "\"OKAY.\"", caption: "lets you go politely.\ncries in the car after.", img: `${CC}/2.png`, bg: "#a6b9ca" },
    { title: "MOVES ON\nBY 9PM", caption: "you left at 8.\nhe's already texting someone.", img: `${CC}/3.png`, bg: "#fdd773" },
    { title: "\"I'M FINE.\"", caption: "says he's totally fine.\nhasn't showered in 3 days.", img: `${CC}/4.png`, bg: "#adb68a" },
  ],
  endTitle: "WHICH ONE\nIS HE?",
  endLines: ["comment the number", "send this to him"],
  endBg: "#f1dfd2",
  music: "reels/audio/hungry_cat.mp3",
};

/** Handmade re-sculpt (LOOK=claycut2): rougher clay, real-photo feel. */
const C2 = "reels/claycut2/ifileft";
export const CLAYCUT2_IF_I_LEFT: ClayCutProps = {
  ...CLAYCUT_IF_I_LEFT,
  hookImg: `${C2}/hook.png`,
  hookBg: "#e4938c",
  items: CLAYCUT_IF_I_LEFT.items.map((it, i) => ({ ...it, img: `${C2}/${i + 1}.png`, bg: ["#f1b388", "#a5b8c7", "#edca6e", "#a6ad8b"][i] })),
};
