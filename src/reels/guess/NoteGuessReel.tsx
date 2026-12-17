/**
 * NoteGuessReel: "she guesses his answer" on lined notebook paper (ORG-226 sample, design C).
 * Handwriting writes on; pink pen circles her guess, blue pen circles his answer, red teacher pen
 * draws ✓ / ✗ and keeps the running grade in the corner. No images: drawn in code.
 */
import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame } from "remotion";
import { loadFont as loadKalam } from "@remotion/google-fonts/Kalam";
import { loadFont as loadCaveat } from "@remotion/google-fonts/Caveat";
import type { GuessBeat, QuizGuessProps } from "../debate/QuizGuessReel";
import { HOOK_F, BEAT_F, END_F, beatAt, beatCues, endAt, flat, scoreUpTo, SoundTrack, useProg } from "./common";

const { fontFamily: HAND } = loadKalam("normal", { weights: ["400", "700"] });
const { fontFamily: SCRIBBLE } = loadCaveat("normal", { weights: ["600", "700"] });
const INK = "#1d2433";
const PINK = "#e5337f";
const BLUE = "#1f5fd1";
const RED = "#d62828";
const LINE = 70;

const GUESS_AT = 30;
const HIM_AT = 60;
const VERDICT_AT = 86;
const ROW0 = 640;
const ROW = 140;

const Paper: React.FC = () => (
  <AbsoluteFill style={{ background: "#fdfaf0" }}>
    <AbsoluteFill style={{ backgroundImage: `repeating-linear-gradient(180deg, transparent 0, transparent ${LINE - 3}px, #b9cbe6 ${LINE - 3}px, #b9cbe6 ${LINE}px)`, backgroundPosition: "0 20px" }} />
    <div style={{ position: "absolute", top: 0, bottom: 0, left: 130, width: 4, background: "#f0a3a3" }} />
    {[420, 960, 1500].map((y) => <div key={y} style={{ position: "absolute", left: 40, top: y, width: 50, height: 50, borderRadius: 25, background: "#e7e2d3", boxShadow: "inset 0 3px 6px rgba(0,0,0,.18)" }} />)}
  </AbsoluteFill>
);

/** Text that writes on left→right over `dur` frames from `at`. */
const Write: React.FC<{ at: number; dur: number; style: React.CSSProperties; children: React.ReactNode }> = ({ at, dur, style, children }) => {
  const p = useProg(at, dur);
  if (p <= 0) return null;
  return <div style={{ ...style, clipPath: `inset(-20px ${((1 - p) * 100).toFixed(1)}% -20px -20px)` }}>{children}</div>;
};

/** Pen-drawn ellipse (stroke draws on). */
const Loop: React.FC<{ cx: number; cy: number; rx: number; ry: number; color: string; at: number; tilt?: number }> = ({ cx, cy, rx, ry, color, at, tilt = -2 }) => {
  const p = useProg(at, 12);
  if (p <= 0) return null;
  const len = 2 * Math.PI * Math.sqrt((rx * rx + ry * ry) / 2) * 1.08;
  return (
    <svg style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }} width={1080} height={1920}>
      <ellipse cx={cx} cy={cy} rx={rx} ry={ry} fill="none" stroke={color} strokeWidth={7} strokeLinecap="round"
        strokeDasharray={len} strokeDashoffset={len * (1 - p)} transform={`rotate(${tilt} ${cx} ${cy})`} />
    </svg>
  );
};

const Mark: React.FC<{ ok: boolean; at: number; x: number; y: number }> = ({ ok, at, x, y }) => {
  const p = useProg(at, 10);
  if (p <= 0) return null;
  const d = ok ? `M ${x} ${y + 60} L ${x + 60} ${y + 130} L ${x + 190} ${y - 20}` : `M ${x} ${y} L ${x + 160} ${y + 150} M ${x + 160} ${y} L ${x} ${y + 150}`;
  const len = 700;
  return (
    <svg style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }} width={1080} height={1920}>
      <path d={d} fill="none" stroke={RED} strokeWidth={14} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={len} strokeDashoffset={len * (1 - p)} />
    </svg>
  );
};

const Grade: React.FC<{ text: string }> = ({ text }) => (
  <div style={{ position: "absolute", top: 185, right: 40, width: 150, height: 112, border: `6px solid ${RED}`, borderRadius: "50%", transform: "rotate(-8deg)",
    display: "flex", alignItems: "center", justifyContent: "center", fontFamily: SCRIBBLE, fontWeight: 700, fontSize: 66, color: RED }}>{text}</div>
);

const textW = (s: string, size: number) => s.length * size * 0.45;
const TAG_W = 240;
/** Tag to the right of the loop if it fits, else above the loop's right end. */
const tagPos = (e: { cx: number; cy: number; rx: number; ry: number }, dy: number) => {
  const right = e.cx + e.rx + 18;
  return right + TAG_W < 1060 ? { left: right, top: e.cy - 40 + dy } : { left: Math.min(e.cx + e.rx - TAG_W, 1060 - TAG_W), top: e.cy - e.ry - 62 + dy };
};

const Beat: React.FC<{ b: GuessBeat; i: number; p: QuizGuessProps }> = ({ b, i, p }) => {
  const f = useCurrentFrame();
  const ok = b.her === b.him;
  const sc = scoreUpTo(p, i) + (ok && f >= VERDICT_AT ? 1 : 0);
  const rows = b.choices.map((c, ci) => `${"abcd"[ci]})  ${flat(c)}`);
  const ellipse = (ci: number, pad: number) => {
    const w = textW(rows[ci], 62);
    return { cx: 180 + w / 2, cy: ROW0 + ci * ROW + 46, rx: w / 2 + 52 + pad, ry: 58 + pad / 2 };
  };
  const her = ellipse(b.her, 16);
  const him = ellipse(b.him, 0);
  const herTag = tagPos(her, ok ? -36 : 0);
  const himTag = tagPos(him, ok ? 30 : 0);
  return (
    <AbsoluteFill>
      <Paper />
      <Grade text={`${sc}/${p.beats.length}`} />
      <Write at={0} dur={8} style={{ position: "absolute", top: 205, left: 170, fontFamily: SCRIBBLE, fontWeight: 600, fontSize: 60, color: "#7a7f8a" }}>{`${p.header} (${i + 1}/${p.beats.length})`}</Write>
      <Write at={2} dur={14} style={{ position: "absolute", top: 300, left: 170, right: 210, fontFamily: HAND, fontWeight: 700, fontSize: 64, lineHeight: `${LINE}px`, color: INK }}>{flat(b.q)}</Write>
      {rows.map((r, ci) => (
        <Write key={ci} at={10 + ci * 3} dur={8} style={{ position: "absolute", top: ROW0 + ci * ROW, left: 180, fontFamily: HAND, fontSize: 62, lineHeight: "92px", color: INK }}>{r}</Write>
      ))}
      <Loop {...her} color={PINK} at={GUESS_AT} tilt={-3} />
      <Write at={GUESS_AT + 6} dur={8} style={{ position: "absolute", ...herTag, fontFamily: SCRIBBLE, fontWeight: 700, fontSize: 56, color: PINK }}>her guess</Write>
      <Loop {...him} color={BLUE} at={HIM_AT} tilt={2} />
      <Write at={HIM_AT + 6} dur={8} style={{ position: "absolute", ...himTag, fontFamily: SCRIBBLE, fontWeight: 700, fontSize: 56, color: BLUE }}>his answer</Write>
      <Mark ok={ok} at={VERDICT_AT} x={300} y={1230} />
      <Write at={VERDICT_AT + 8} dur={10} style={{ position: "absolute", top: 1240, left: 560, fontFamily: SCRIBBLE, fontWeight: 700, fontSize: 96, color: RED, transform: "rotate(-6deg)" }}>{ok ? "nailed it!" : "nope."}</Write>
    </AbsoluteFill>
  );
};

const Hook: React.FC<{ p: QuizGuessProps }> = ({ p }) => (
  <AbsoluteFill>
    <Paper />
    <Write at={2} dur={16} style={{ position: "absolute", top: 420, left: 170, right: 40, fontFamily: HAND, fontWeight: 700, fontSize: 120, color: INK }}>{p.hook}</Write>
    <Write at={22} dur={14} style={{ position: "absolute", top: 640, left: 170, fontFamily: SCRIBBLE, fontWeight: 700, fontSize: 84, color: PINK }}>i guessed his answers in pink.</Write>
    <Write at={40} dur={14} style={{ position: "absolute", top: 780, left: 170, fontFamily: SCRIBBLE, fontWeight: 700, fontSize: 84, color: BLUE }}>he answered in blue.</Write>
    <Write at={56} dur={10} style={{ position: "absolute", top: 940, left: 170, fontFamily: SCRIBBLE, fontWeight: 700, fontSize: 84, color: RED }}>it did not go well.</Write>
  </AbsoluteFill>
);

const End: React.FC<{ p: QuizGuessProps }> = ({ p }) => {
  const sc = scoreUpTo(p, p.beats.length);
  return (
    <AbsoluteFill>
      <Paper />
      <Loop cx={540} cy={420} rx={230} ry={150} color={RED} at={2} tilt={-6} />
      <Write at={0} dur={10} style={{ position: "absolute", top: 320, left: 0, right: 0, textAlign: "center", fontFamily: SCRIBBLE, fontWeight: 700, fontSize: 190, lineHeight: "190px", color: RED }}>{`${sc}/${p.beats.length}`}</Write>
      <Write at={12} dur={8} style={{ position: "absolute", top: 590, left: 640, fontFamily: SCRIBBLE, fontWeight: 700, fontSize: 80, color: RED, transform: "rotate(-6deg)" }}>see me.</Write>
      <Write at={24} dur={14} style={{ position: "absolute", top: 790, left: 170, right: 40, fontFamily: HAND, fontWeight: 700, fontSize: 72, lineHeight: "84px", color: INK }}>what would YOUR guy pick?</Write>
      <Write at={40} dur={12} style={{ position: "absolute", top: 1000, left: 170, fontFamily: SCRIBBLE, fontWeight: 700, fontSize: 88, color: PINK }}>comment your 4 letters</Write>
      <Write at={56} dur={12} style={{ position: "absolute", top: 1180, left: 170, fontFamily: SCRIBBLE, fontWeight: 700, fontSize: 88, color: BLUE }}>{p.endSend}</Write>
    </AbsoluteFill>
  );
};

export const NoteGuessReel: React.FC<QuizGuessProps> = (p) => (
  <AbsoluteFill style={{ background: "#fdfaf0" }}>
    <Sequence durationInFrames={HOOK_F}><Hook p={p} /></Sequence>
    {p.beats.map((b, i) => (
      <Sequence key={i} from={beatAt(i)} durationInFrames={BEAT_F}><Beat b={b} i={i} p={p} /></Sequence>
    ))}
    <Sequence from={endAt(p)} durationInFrames={END_F}><End p={p} /></Sequence>
    <SoundTrack p={p} cues={beatCues(p, [0, GUESS_AT, HIM_AT, VERDICT_AT])} />
  </AbsoluteFill>
);
