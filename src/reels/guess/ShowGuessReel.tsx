/**
 * ShowGuessReel: "she guesses his answer" as a retro TV game show (ORG-226 sample, design B).
 * Marquee-bulb question board, 4 answer bars, HER / HIM podiums with letter screens, score lights,
 * CORRECT / WRONG banner. Generic show look (no real show's branding). No images: drawn in code.
 */
import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame } from "remotion";
import { loadFont as loadBungee } from "@remotion/google-fonts/Bungee";
import { loadFont as loadMont } from "@remotion/google-fonts/Montserrat";
import type { GuessBeat, QuizGuessProps } from "../debate/QuizGuessReel";
import { HOOK_F, BEAT_F, END_F, LETTERS, beatAt, beatCues, endAt, flat, scoreUpTo, SoundTrack, usePop } from "./common";

const { fontFamily: SHOW } = loadBungee();
const { fontFamily: SANS } = loadMont("normal", { weights: ["700", "800", "900"] });
const GOLD = "#ffd23f";
const PINK = "#ff4fa3";
const BLUEP = "#3b82f6";
const GREEN = "#22c55e";
const RED = "#ef4444";

const GUESS_AT = 34;
const HIM_AT = 66;
const VERDICT_AT = 88;

const Stage: React.FC = () => {
  const f = useCurrentFrame();
  const sway = Math.sin(f / 18) * 4;
  const cone = (left: boolean): React.CSSProperties => ({
    position: "absolute", top: -200, [left ? "left" : "right"]: -120, width: 700, height: 2300,
    background: "linear-gradient(180deg, rgba(255,240,200,0.30), rgba(255,240,200,0) 80%)",
    clipPath: "polygon(45% 0, 55% 0, 100% 100%, 0 100%)", transform: `rotate(${(left ? -18 : 18) + (left ? sway : -sway)}deg)`, transformOrigin: "50% 0", filter: "blur(6px)",
  });
  return (
    <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 40%, #6b1745 0%, #3a0b2a 55%, #1c0516 100%)" }}>
      <div style={cone(true)} />
      <div style={cone(false)} />
      <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: 380, background: "linear-gradient(180deg, #2a0a20, #12030d)", borderTop: `6px solid ${GOLD}` }} />
    </AbsoluteFill>
  );
};

/** Rounded panel with a ring of blinking marquee bulbs. */
const Marquee: React.FC<{ x: number; y: number; w: number; h: number; children: React.ReactNode }> = ({ x, y, w, h, children }) => {
  const f = useCurrentFrame();
  const step = 46;
  const pts: [number, number][] = [];
  for (let px = 22; px <= w - 22; px += step) { pts.push([px, 0]); pts.push([px, h]); }
  for (let py = 22 + step; py <= h - 22 - step / 2; py += step) { pts.push([0, py]); pts.push([w, py]); }
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h }}>
      <div style={{ position: "absolute", inset: 0, background: "#1a0a26", border: `8px solid ${GOLD}`, borderRadius: 34, boxShadow: "0 0 40px rgba(255,210,63,.35)" }} />
      {pts.map(([px, py], i) => {
        const on = (i + Math.floor(f / 6)) % 2 === 0;
        return <div key={i} style={{ position: "absolute", left: px - 11, top: py - 11, width: 22, height: 22, borderRadius: 11,
          background: on ? "#fff6c9" : "#8a6d1c", boxShadow: on ? "0 0 14px 4px rgba(255,230,140,.8)" : "none" }} />;
      })}
      <div style={{ position: "absolute", inset: 0, display: "flex", alignItems: "center", justifyContent: "center", padding: "30px 50px" }}>{children}</div>
    </div>
  );
};

const ScoreLights: React.FC<{ p: QuizGuessProps; i: number; showCur: boolean }> = ({ p, i, showCur }) => (
  <div style={{ position: "absolute", top: 205, left: 0, right: 0, display: "flex", justifyContent: "center", alignItems: "center", gap: 18 }}>
    <div style={{ fontFamily: SHOW, fontSize: 40, color: PINK, marginRight: 10 }}>HER SCORE</div>
    {p.beats.map((b, j) => {
      const done = j < i || (j === i && showCur);
      const c = !done ? "#3d2a3a" : b.her === b.him ? GREEN : RED;
      return <div key={j} style={{ width: 54, height: 54, borderRadius: 10, background: c, border: "4px solid #fff3", boxShadow: done ? `0 0 16px ${c}` : "none" }} />;
    })}
  </div>
);

const Bar: React.FC<{ i: number; text: string; isHer: boolean; isHim: boolean; ok: boolean }> = ({ i, text, isHer, isHim, ok }) => {
  const f = useCurrentFrame();
  const her = isHer && f >= GUESS_AT;
  const him = isHim && f >= HIM_AT;
  const blink = him && f < HIM_AT + 18 && Math.floor((f - HIM_AT) / 3) % 2 === 1;
  const wrongHer = her && !ok && f >= VERDICT_AT;
  let bg = "#123a4a";
  if (her) bg = "#ff8a00";
  if (wrongHer) bg = RED;
  if (him && !blink) bg = GREEN;
  return (
    <div style={{ position: "relative", height: 104, borderRadius: 52, background: bg, border: `5px solid ${GOLD}`, display: "flex", alignItems: "center", padding: "0 24px", gap: 22 }}>
      <div style={{ width: 70, height: 70, borderRadius: 35, background: GOLD, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: SHOW, fontSize: 42, color: "#2a0a20" }}>{LETTERS[i]}</div>
      <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 50, color: "#fff", textTransform: "uppercase", letterSpacing: 1 }}>{flat(text)}</div>
      <div style={{ marginLeft: "auto", display: "flex", gap: 10 }}>
        {her ? <div style={{ fontFamily: SHOW, fontSize: 28, background: PINK, color: "#fff", borderRadius: 16, padding: "6px 14px" }}>HER</div> : null}
        {him ? <div style={{ fontFamily: SHOW, fontSize: 28, background: BLUEP, color: "#fff", borderRadius: 16, padding: "6px 14px" }}>HIM</div> : null}
      </div>
    </div>
  );
};

const Podium: React.FC<{ who: "HER" | "HIM"; letter: string | null; left: boolean }> = ({ who, letter, left }) => {
  const c = who === "HER" ? PINK : BLUEP;
  return (
    <div style={{ position: "absolute", top: 1215, [left ? "left" : "right"]: 30, width: 250, display: "flex", flexDirection: "column", alignItems: "center" } as React.CSSProperties}>
      <div style={{ width: 180, height: 130, background: "#0b0b12", border: `6px solid ${c}`, borderRadius: 18, display: "flex", alignItems: "center", justifyContent: "center",
        fontFamily: SHOW, fontSize: 100, color: letter ? "#fff" : "#333", textShadow: letter ? `0 0 20px ${c}` : "none" }}>{letter ?? "?"}</div>
      <div style={{ marginTop: 12, width: 250, height: 110, background: c, clipPath: "polygon(8% 0, 92% 0, 100% 100%, 0 100%)", display: "flex", alignItems: "center", justifyContent: "center",
        fontFamily: SHOW, fontSize: 64, color: "#fff" }}>{who}</div>
    </div>
  );
};

const Banner: React.FC<{ ok: boolean }> = ({ ok }) => {
  const k = usePop(VERDICT_AT, 9);
  const f = useCurrentFrame();
  if (k <= 0) return null;
  const c = ok ? GREEN : RED;
  return (
    <div style={{ position: "absolute", top: 1250, left: 0, right: 0, display: "flex", justifyContent: "center", zIndex: 5 }}>
      <div style={{ position: "absolute", top: -170, width: 520, height: 520, borderRadius: 260, opacity: 0.35 * k,
        background: `repeating-conic-gradient(${c} 0deg 10deg, transparent 10deg 20deg)`, transform: `rotate(${f * 1.5}deg)` }} />
      <div style={{ transform: `rotate(-5deg) scale(${1.5 - 0.5 * k})`, background: c, border: "8px solid #fff", borderRadius: 24, padding: "4px 24px",
        fontFamily: SHOW, fontSize: 66, color: "#fff", textShadow: "0 4px 0 rgba(0,0,0,.25)" }}>{ok ? "CORRECT!" : "WRONG!"}</div>
    </div>
  );
};

const Beat: React.FC<{ b: GuessBeat; i: number; p: QuizGuessProps }> = ({ b, i, p }) => {
  const f = useCurrentFrame();
  const ok = b.her === b.him;
  return (
    <AbsoluteFill>
      <Stage />
      <ScoreLights p={p} i={i} showCur={f >= VERDICT_AT} />
      <div style={{ position: "absolute", top: 300, left: 0, right: 0, textAlign: "center", fontFamily: SHOW, fontSize: 40, color: GOLD }}>{`QUESTION ${i + 1} OF ${p.beats.length}`}</div>
      <Marquee x={50} y={370} w={980} h={290}>
        <div style={{ fontFamily: SANS, fontWeight: 800, fontSize: 58, lineHeight: 1.15, color: "#fff", textAlign: "center" }}>{flat(b.q)}</div>
      </Marquee>
      <div style={{ position: "absolute", top: 710, left: 60, right: 60, display: "flex", flexDirection: "column", gap: 20 }}>
        {b.choices.map((c, ci) => <Bar key={ci} i={ci} text={c} isHer={ci === b.her} isHim={ci === b.him} ok={ok} />)}
      </div>
      <Podium who="HER" left letter={f >= GUESS_AT ? LETTERS[b.her] : null} />
      <Podium who="HIM" left={false} letter={f >= HIM_AT ? LETTERS[b.him] : null} />
      <Banner ok={ok} />
    </AbsoluteFill>
  );
};

const Hook: React.FC<{ p: QuizGuessProps }> = ({ p }) => {
  const k = usePop(3, 10);
  return (
    <AbsoluteFill>
      <Stage />
      <Marquee x={70} y={330} w={940} h={480}>
        <div style={{ textAlign: "center", transform: `scale(${0.7 + 0.3 * k})` }}>
          <div style={{ fontFamily: SHOW, fontSize: 118, lineHeight: 1, color: GOLD, textShadow: "0 8px 0 #8a3b00" }}>THE<br />BOYFRIEND<br />TEST</div>
        </div>
      </Marquee>
      <div style={{ position: "absolute", top: 880, left: 60, right: 60, textAlign: "center", fontFamily: SANS, fontWeight: 800, fontSize: 64, lineHeight: 1.2, color: "#fff" }}>
        {`can she guess what he'd do`}<br />{`"${p.hook}"`}
      </div>
      <div style={{ position: "absolute", top: 1140, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <div style={{ fontFamily: SHOW, fontSize: 52, color: "#2a0a20", background: GOLD, borderRadius: 40, padding: "10px 40px" }}>{`${p.beats.length} QUESTIONS`}</div>
      </div>
    </AbsoluteFill>
  );
};

const End: React.FC<{ p: QuizGuessProps }> = ({ p }) => {
  const sc = scoreUpTo(p, p.beats.length);
  const k = usePop(6, 9);
  return (
    <AbsoluteFill>
      <Stage />
      <ScoreLights p={p} i={p.beats.length} showCur={false} />
      <div style={{ position: "absolute", top: 330, left: 0, right: 0, textAlign: "center", fontFamily: SHOW, fontSize: 84, color: GOLD }}>FINAL SCORE</div>
      <Marquee x={240} y={460} w={600} h={330}>
        <div style={{ fontFamily: SHOW, fontSize: 210, color: "#fff", transform: `scale(${0.6 + 0.4 * k})`, textShadow: `0 0 30px ${RED}` }}>{`${sc}/${p.beats.length}`}</div>
      </Marquee>
      <div style={{ position: "absolute", top: 870, left: 50, right: 50, textAlign: "center", fontFamily: SANS, fontWeight: 900, fontSize: 76, lineHeight: 1.1, color: "#fff" }}>what would YOUR guy pick?</div>
      <div style={{ position: "absolute", top: 1060, left: 50, right: 50, textAlign: "center", fontFamily: SHOW, fontSize: 58, color: GOLD }}>COMMENT YOUR 4 LETTERS</div>
      <div style={{ position: "absolute", top: 1300, left: 50, right: 50, textAlign: "center", fontFamily: SANS, fontWeight: 800, fontSize: 56, color: "#fff" }}>{p.endSend}</div>
    </AbsoluteFill>
  );
};

export const ShowGuessReel: React.FC<QuizGuessProps> = (p) => (
  <AbsoluteFill style={{ background: "#1c0516" }}>
    <Sequence durationInFrames={HOOK_F}><Hook p={p} /></Sequence>
    {p.beats.map((b, i) => (
      <Sequence key={i} from={beatAt(i)} durationInFrames={BEAT_F}><Beat b={b} i={i} p={p} /></Sequence>
    ))}
    <Sequence from={endAt(p)} durationInFrames={END_F}><End p={p} /></Sequence>
    <SoundTrack p={p} cues={beatCues(p, [0, GUESS_AT, HIM_AT, VERDICT_AT])} />
  </AbsoluteFill>
);
