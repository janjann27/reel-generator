/**
 * QuizGuessReel: doodle remake of the Studio 4-choice question reels (ORG-226 sample).
 *
 * Studio cut: title → 3-5 cards (question + 4 choices, ~2.6 s each) → app end card.
 * This cut: hook → one question per 4 s beat; the 4 choices sit on screen, "her guess" tag lands on
 * the letter she thinks he'll pick, then "his answer" lands on his real pick, then NAILED IT / WRONG
 * → end card with the score and "comment your 4 letters".
 * Same doodle look as DebateReel / DoodleListicle (Schoolbell + per-letter boil, white background).
 * Images: scripts/doodle/gen_quizguess.py → public/reels/doodle/quizguess/ (+ debate/ for wrong-guess poses).
 */
import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, random, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { BoilText, FONTS, useBoilStep } from "../doodle/DoodleListicle";

const INK = "#141414";
const RED = "#d8262f";
const GREEN = "#2f9e44";
const HER = "#e0a100";
const HIM = "#1f3a6b";
const FONT = FONTS.schoolbell;
const LETTERS = ["A", "B", "C", "D"];

export type GuessBeat = { q: string; choices: string[]; her: number; him: number };
export type QuizGuessProps = {
  hook: string;
  hookSub: string;
  header: string; // small red line on each beat, e.g. "if i left..."
  beats: GuessBeat[];
  endAsk: string;
  endSend: string;
  dir: string; // this reel's image dir
  poseDir: string; // dir with gf_yes / bf_no (wrong-guess poses) and end.png
  music?: string;
  musicStart?: number;
};

export const QG_HOOK_F = 75;
export const QG_BEAT_F = 120;
export const QG_END_F = 120;
const HER_AT = 38;
const HIM_AT = 70;
const STAMP_AT = 90;
export const quizGuessDuration = (p: QuizGuessProps) => QG_HOOK_F + p.beats.length * QG_BEAT_F + QG_END_F;

const T: React.FC<{ text: string; size: number; top: number; color?: string; lh?: number }> = ({ text, size, top, color = INK, lh = 0.95 }) => (
  <div style={{ position: "absolute", top, left: 40, right: 40, textAlign: "center", fontFamily: FONT, fontSize: size, lineHeight: lh, color, WebkitTextStroke: `${(size / 40).toFixed(2)}px ${color}` }}>
    <BoilText text={text} size={size} seed={`${top}-${text}`} />
  </div>
);

const usePop = (at: number) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return f < at ? 0 : spring({ frame: f - at, fps, config: { damping: 11, stiffness: 180 } });
};

const Pic: React.FC<{ src: string; w: number; seed: string }> = ({ src, w, seed }) => {
  const s = useBoilStep();
  const r = (random(`${seed}-${s}`) * 2 - 1) * 0.8;
  return <Img src={staticFile(src)} style={{ width: w, height: w, objectFit: "contain", transform: `rotate(${r.toFixed(2)}deg)` }} />;
};

/** Small rotated sticker ("her guess" / "his answer") pinned to a choice box corner. */
const Tag: React.FC<{ text: string; color: string; at: number; side: "left" | "right" }> = ({ text, color, at, side }) => {
  const k = usePop(at);
  if (k <= 0) return null;
  return (
    <div style={{ position: "absolute", top: -42, [side]: -10, transform: `rotate(${side === "left" ? -7 : 7}deg) scale(${k})`, background: color, borderRadius: 18,
      border: `5px solid ${INK}`, padding: "2px 16px", fontFamily: FONT, fontSize: 44, lineHeight: 1.05, color: "#fff", WebkitTextStroke: "1px #fff", zIndex: 3 } as React.CSSProperties}>
      <BoilText text={text} size={44} seed={`tag-${text}`} />
    </div>
  );
};

const Choice: React.FC<{ i: number; text: string; isHer: boolean; isHim: boolean }> = ({ i, text, isHer, isHim }) => {
  const s = useBoilStep();
  const f = useCurrentFrame();
  const tilt = (random(`c${i}${text}${s}`) * 2 - 1) * 0.9;
  const him = isHim && f >= HIM_AT;
  const her = isHer && f >= HER_AT;
  const fill = him ? "#dbe6f7" : her ? "#fff1c7" : "#fff";
  return (
    <div style={{ position: "relative", width: 490, height: 200, transform: `rotate(${tilt.toFixed(2)}deg)` }}>
      <div style={{ position: "absolute", inset: 0, background: fill, border: `6px solid ${INK}`, borderRadius: 30, display: "flex", alignItems: "center", padding: "0 18px", gap: 16 }}>
        <div style={{ flex: "0 0 74px", height: 74, borderRadius: 37, border: `5px solid ${INK}`, display: "flex", alignItems: "center", justifyContent: "center",
          fontFamily: FONT, fontSize: 54, color: INK, WebkitTextStroke: `1.4px ${INK}`, background: "#fff" }}>
          <BoilText text={LETTERS[i]} size={54} seed={`L${i}`} />
        </div>
        <div style={{ fontFamily: FONT, fontSize: 52, lineHeight: 0.98, color: INK, WebkitTextStroke: `1.3px ${INK}` }}>
          <BoilText text={text} size={52} seed={`ch-${text}`} />
        </div>
      </div>
      {isHer ? <Tag text="her guess" color={HER} at={HER_AT} side="left" /> : null}
      {isHim ? <Tag text="his answer" color={HIM} at={HIM_AT} side="right" /> : null}
    </div>
  );
};

const Stamp: React.FC<{ right: boolean }> = ({ right }) => {
  const k = usePop(STAMP_AT);
  if (k <= 0) return null;
  const c = right ? GREEN : RED;
  return (
    <div style={{ position: "absolute", top: 1200, left: 0, right: 0, display: "flex", justifyContent: "center", zIndex: 5 }}>
      <div style={{ transform: `rotate(-8deg) scale(${1.6 - 0.6 * k})`, border: `8px solid ${c}`, borderRadius: 20, padding: "4px 24px", background: "rgba(255,255,255,0.92)",
        fontFamily: FONT, fontSize: 86, color: c, WebkitTextStroke: `2.4px ${c}`, lineHeight: 1.05 }}>
        <BoilText text={right ? "NAILED IT" : "WRONG"} size={86} seed={`st-${right}`} />
      </div>
    </div>
  );
};

const Beat: React.FC<{ b: GuessBeat; i: number; p: QuizGuessProps }> = ({ b, i, p }) => {
  const f = useCurrentFrame();
  const right = b.her === b.him;
  const after = f >= STAMP_AT;
  const gf = !after ? `${p.dir}/gf_think.png` : right ? `${p.dir}/gf_happy.png` : `${p.poseDir}/gf_yes.png`;
  const bf = !after ? `${p.dir}/bf_think.png` : right ? `${p.dir}/bf_happy.png` : `${p.poseDir}/bf_no.png`;
  return (
    <AbsoluteFill style={{ background: "#fff" }}>
      <T text={`${p.header} (${i + 1}/${p.beats.length})`} size={56} top={205} color={RED} />
      <T text={b.q} size={78} top={280} />
      <div style={{ position: "absolute", top: 600, left: 30, right: 30, display: "flex", flexWrap: "wrap", gap: "40px 40px", justifyContent: "center" }}>
        {b.choices.map((c, ci) => <Choice key={ci} i={ci} text={c} isHer={ci === b.her} isHim={ci === b.him} />)}
      </div>
      <Stamp right={right} />
      <div style={{ position: "absolute", top: 1070, left: 20 }}><Pic src={gf} w={430} seed={`gf${i}`} /></div>
      <div style={{ position: "absolute", top: 1070, right: 20 }}><Pic src={bf} w={430} seed={`bf${i}`} /></div>
    </AbsoluteFill>
  );
};

const Hook: React.FC<QuizGuessProps> = (p) => (
  <AbsoluteFill style={{ background: "#fff" }}>
    <T text={p.hook} size={140} top={240} />
    <T text={p.hookSub} size={64} top={410} color={RED} />
    <div style={{ position: "absolute", top: 600, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      <Pic src={`${p.dir}/hook.png`} w={860} seed="hook" />
    </div>
  </AbsoluteFill>
);

const End: React.FC<QuizGuessProps> = (p) => {
  const score = p.beats.filter((b) => b.her === b.him).length;
  return (
    <AbsoluteFill style={{ background: "#fff" }}>
      <T text={`i got ${score}/${p.beats.length} right...`} size={120} top={230} />
      <T text={p.endAsk} size={74} top={400} color={RED} />
      <div style={{ position: "absolute", top: 620, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <Pic src={`${p.poseDir}/end.png`} w={740} seed="end" />
      </div>
      <T text={p.endSend} size={70} top={1370} />
    </AbsoluteFill>
  );
};

export const QuizGuessReel: React.FC<QuizGuessProps> = (p) => {
  const total = quizGuessDuration(p);
  const beatAt = (i: number) => QG_HOOK_F + i * QG_BEAT_F;
  const pops = p.beats.flatMap((_, i) => [beatAt(i), beatAt(i) + HER_AT, beatAt(i) + HIM_AT, beatAt(i) + STAMP_AT]).concat([QG_HOOK_F + p.beats.length * QG_BEAT_F]);
  return (
    <AbsoluteFill style={{ background: "#fff" }}>
      <Sequence durationInFrames={QG_HOOK_F}><Hook {...p} /></Sequence>
      {p.beats.map((b, i) => (
        <Sequence key={i} from={beatAt(i)} durationInFrames={QG_BEAT_F}><Beat b={b} i={i} p={p} /></Sequence>
      ))}
      <Sequence from={QG_HOOK_F + p.beats.length * QG_BEAT_F} durationInFrames={QG_END_F}><End {...p} /></Sequence>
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

/** Remake of today's Studio reel "If I left…" (flamingoappreels; source post 94.6k views / 2,227 shares). */
export const QUIZGUESS_IF_I_LEFT: QuizGuessProps = {
  hook: "if i left you...",
  hookSub: "i guessed his answers.\nthen he answered.",
  header: "if i left...",
  dir: "reels/doodle/quizguess",
  poseDir: "reels/doodle/debate",
  music: "reels/audio/hungry_cat.mp3",
  beats: [
    { q: "if i left you, what would\nyou really do?", choices: ["win me back", "let go", "move on", "pretend\nyou're fine"], her: 0, him: 3 },
    { q: "if someone tried to take\nme away, what would you do?", choices: ["get jealous", "act chill", "trust you", "step in"], her: 3, him: 3 },
    { q: "be honest... how attached\nare you to me?", choices: ["a little", "pretty deep", "too deep", "can't\nlose you"], her: 3, him: 1 },
    { q: "if i started acting distant,\nwhat would you do first?", choices: ["ask why", "give you\nspace", "get upset", "try harder"], her: 0, him: 1 },
  ],
  endAsk: "what would YOUR guy pick?\ncomment your 4 letters",
  endSend: "send this to him",
};
