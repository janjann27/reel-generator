/**
 * DebateReel: "is it cheating?" with his answer vs her answer (ORG-226 sample, design #1).
 *
 * Format: hook card → N question beats (question on screen at frame 0, her answer pops in,
 * then his, then an AGREE / DISAGREE stamp) → "who's right? comment HER or HIM" end card.
 * Same doodle look as DoodleListicle (Schoolbell + per-letter boil, white background).
 * Images: scripts/doodle/gen_debate.py → public/reels/doodle/debate/.
 */
import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { BoilText, FONTS, useBoilStep } from "../doodle/DoodleListicle";

const INK = "#141414";
const RED = "#d8262f";
const GREEN = "#2f9e44";
const FONT = FONTS.schoolbell;

export type Answer = { pose: "yes" | "no"; text: string };
export type DebateBeat = { q: string; her: Answer; him: Answer };
export type DebateProps = {
  hook: string;
  hookSub: string;
  beats: DebateBeat[];
  endTitle: string;
  endAsk: string;
  endSend: string;
  dir: string; // public image dir
  music?: string;
  musicStart?: number;
};

export const HOOK_F = 75;
export const BEAT_F = 120;
export const END_F = 120;
const HER_AT = 12;
const HIM_AT = 40;
const STAMP_AT = 76;
export const debateDuration = (p: DebateProps) => HOOK_F + p.beats.length * BEAT_F + END_F;

const T: React.FC<{ text: string; size: number; top: number; color?: string; lh?: number }> = ({ text, size, top, color = INK, lh = 0.95 }) => (
  <div style={{ position: "absolute", top, left: 40, right: 40, textAlign: "center", fontFamily: FONT, fontSize: size, lineHeight: lh, color, WebkitTextStroke: `${(size / 40).toFixed(2)}px ${color}` }}>
    <BoilText text={text} size={size} seed={`${top}-${text}`} />
  </div>
);

/** Pop-in scale from frame `at` (0 before). */
const usePop = (at: number) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return f < at ? 0 : spring({ frame: f - at, fps, config: { damping: 11, stiffness: 180 } });
};

/** Image that holds still and gets a tiny new tilt every boil step (matches the letters). */
const Pic: React.FC<{ src: string; w: number; seed: string }> = ({ src, w, seed }) => {
  const s = useBoilStep();
  const r = (random(`${seed}-${s}`) * 2 - 1) * 0.8;
  return <Img src={staticFile(src)} style={{ width: w, height: w, objectFit: "contain", transform: `rotate(${r.toFixed(2)}deg)` }} />;
};

const Bubble: React.FC<{ text: string; side: "left" | "right" }> = ({ text, side }) => {
  const s = useBoilStep();
  const tilt = (random(`b${text}${s}`) * 2 - 1) * 1.2;
  return (
    <div style={{ position: "relative", background: "#fff", border: `6px solid ${INK}`, borderRadius: 44, padding: "18px 22px", transform: `rotate(${tilt.toFixed(2)}deg)` }}>
      <div style={{ fontFamily: FONT, fontSize: 56, lineHeight: 1, color: INK, WebkitTextStroke: `1.4px ${INK}`, textAlign: "center" }}>
        <BoilText text={text} size={56} seed={`bub-${text}`} />
      </div>
      {/* tail */}
      <div style={{ position: "absolute", bottom: -34, [side === "left" ? "left" : "right"]: 90, width: 0, height: 0,
        borderLeft: "22px solid transparent", borderRight: "22px solid transparent", borderTop: `36px solid ${INK}` } as React.CSSProperties} />
      <div style={{ position: "absolute", bottom: -24, [side === "left" ? "left" : "right"]: 97, width: 0, height: 0,
        borderLeft: "15px solid transparent", borderRight: "15px solid transparent", borderTop: "26px solid #fff" } as React.CSSProperties} />
    </div>
  );
};

const Side: React.FC<{ who: "her" | "him"; a: Answer; at: number; dir: string }> = ({ who, a, at, dir }) => {
  const k = usePop(at);
  const left = who === "her";
  return (
    <div style={{ position: "absolute", top: 540, [left ? "left" : "right"]: 10, width: 530, display: "flex", flexDirection: "column", alignItems: "center" } as React.CSSProperties}>
      <div style={{ fontFamily: FONT, fontSize: 60, lineHeight: 1, color: left ? "#c58a00" : "#1f3a6b", WebkitTextStroke: "1.6px currentColor" }}>
        <BoilText text={left ? "her" : "him"} size={60} seed={`lbl-${who}`} />
      </div>
      <div style={{ height: 210, display: "flex", alignItems: "flex-end", transform: `scale(${k})`, transformOrigin: left ? "30% 100%" : "70% 100%" }}>
        <Bubble text={a.text} side={left ? "left" : "right"} />
      </div>
      <div style={{ marginTop: 30, opacity: k > 0 ? 1 : 0.12, transform: `scale(${0.9 + 0.1 * k})` }}>
        <Pic src={`${dir}/${left ? "gf" : "bf"}_${k > 0 ? a.pose : "no"}.png`} w={600} seed={who} />
      </div>
    </div>
  );
};

const Stamp: React.FC<{ agree: boolean }> = ({ agree }) => {
  const k = usePop(STAMP_AT);
  const c = agree ? GREEN : RED;
  return (
    <div style={{ position: "absolute", top: 1330, left: 0, right: 0, display: "flex", justifyContent: "center", opacity: k > 0 ? 1 : 0 }}>
      <div style={{ transform: `rotate(-8deg) scale(${1.6 - 0.6 * k})`, border: `10px solid ${c}`, borderRadius: 24, padding: "6px 34px", background: "rgba(255,255,255,0.9)",
        fontFamily: FONT, fontSize: 110, color: c, WebkitTextStroke: `3px ${c}`, lineHeight: 1.05 }}>
        <BoilText text={agree ? "we agree" : "DISAGREE"} size={110} seed={`st-${agree}`} />
      </div>
    </div>
  );
};

const Beat: React.FC<{ b: DebateBeat; i: number; n: number; dir: string }> = ({ b, i, n, dir }) => (
  <AbsoluteFill style={{ background: "#fff" }}>
    <T text={`is it cheating? (${i + 1}/${n})`} size={58} top={215} color={RED} />
    <T text={b.q} size={104} top={300} />
    <Side who="her" a={b.her} at={HER_AT} dir={dir} />
    <Side who="him" a={b.him} at={HIM_AT} dir={dir} />
    <Stamp agree={b.her.pose === b.him.pose} />
  </AbsoluteFill>
);

const Hook: React.FC<DebateProps> = (p) => (
  <AbsoluteFill style={{ background: "#fff" }}>
    <T text={p.hook} size={150} top={250} />
    <T text={p.hookSub} size={70} top={440} color={RED} />
    <div style={{ position: "absolute", top: 600, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      <Pic src={`${p.dir}/hook.png`} w={860} seed="hook" />
    </div>
  </AbsoluteFill>
);

const End: React.FC<DebateProps> = (p) => (
  <AbsoluteFill style={{ background: "#fff" }}>
    <T text={p.endTitle} size={120} top={230} />
    <T text={p.endAsk} size={84} top={480} color={RED} />
    <div style={{ position: "absolute", top: 640, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      <Pic src={`${p.dir}/end.png`} w={760} seed="end" />
    </div>
    <T text={p.endSend} size={64} top={1400} />
  </AbsoluteFill>
);

export const DebateReel: React.FC<DebateProps> = (p) => {
  const total = debateDuration(p);
  const beatAt = (i: number) => HOOK_F + i * BEAT_F;
  const pops = p.beats.flatMap((_, i) => [beatAt(i), beatAt(i) + HER_AT, beatAt(i) + HIM_AT, beatAt(i) + STAMP_AT]).concat([HOOK_F + p.beats.length * BEAT_F]);
  return (
    <AbsoluteFill style={{ background: "#fff" }}>
      <Sequence durationInFrames={HOOK_F}><Hook {...p} /></Sequence>
      {p.beats.map((b, i) => (
        <Sequence key={i} from={beatAt(i)} durationInFrames={BEAT_F}><Beat b={b} i={i} n={p.beats.length} dir={p.dir} /></Sequence>
      ))}
      <Sequence from={HOOK_F + p.beats.length * BEAT_F} durationInFrames={END_F}><End {...p} /></Sequence>
      {p.music ? (
        <Audio src={staticFile(p.music)} trimBefore={Math.round((p.musicStart ?? 0) * 30)} loop
          volume={(f) => interpolate(f, [0, 8, total - 20, total], [0, 0.5, 0.5, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      ) : null}
      {pops.map((c) => (
        <Sequence key={c} from={c} durationInFrames={20}><Audio src={staticFile("reels/audio/pop.wav")} volume={0.45} /></Sequence>
      ))}
    </AbsoluteFill>
  );
};

export const DEBATE_CHEATING: DebateProps = {
  hook: "is it cheating?",
  hookSub: "we did NOT agree on these",
  dir: "reels/doodle/debate",
  music: "reels/audio/hungry_cat.mp3",
  beats: [
    { q: "liking your ex's\nthirst trap", her: { pose: "yes", text: "YES.\nobviously." }, him: { pose: "no", text: "it's literally\njust a like??" } },
    { q: "texting someone\n\"goodnight\" every night", her: { pose: "yes", text: "100%\ncheating" }, him: { pose: "yes", text: "yeah...\nthat's cheating" } },
    { q: "keeping your ex's\nold hoodie", her: { pose: "no", text: "it's comfy\ntho" }, him: { pose: "yes", text: "throw.\nit. out." } },
    { q: "having a secret\nsecond account", her: { pose: "yes", text: "why is it\nSECRET??" }, him: { pose: "no", text: "depends\nwhat's on it" } },
  ],
  endTitle: "so... who's right?",
  endAsk: "comment HER or HIM",
  endSend: "send this to your person",
};
