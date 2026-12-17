/**
 * ChatGuessReel: "she guesses his answer" as a phone text thread (ORG-226 sample, design A).
 * Per beat: her question bubble (with A-D) → her "bet you say X" → typing dots → his reply → ✓/✗ tapback
 * on her guess + verdict pill. No images: drawn in code.
 */
import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame } from "remotion";
import { loadFont } from "@remotion/google-fonts/Inter";
import type { GuessBeat, QuizGuessProps } from "../debate/QuizGuessReel";
import { HOOK_F, BEAT_F, END_F, LETTERS, beatAt, beatCues, endAt, flat, scoreUpTo, SoundTrack, usePop } from "./common";

const { fontFamily } = loadFont("normal", { weights: ["400", "600", "700", "800"], subsets: ["latin"] });
const BLUE = "#0a84ff";
const GREY = "#e9e9eb";
const GREEN = "#30b94d";
const RED = "#ff3b30";

const GUESS_AT = 30;
const TYPE_AT = 50;
const HIM_AT = 78;
const VERDICT_AT = 92;

const Header: React.FC<{ score?: string }> = ({ score }) => (
  <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 360, background: "#f7f7f8", borderBottom: "2px solid #dcdcde" }}>
    <div style={{ position: "absolute", top: 228, left: 40, fontFamily, fontSize: 64, color: BLUE, fontWeight: 400 }}>‹</div>
    <div style={{ position: "absolute", top: 196, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div style={{ width: 112, height: 112, borderRadius: 56, background: "linear-gradient(#a5abb6,#858b96)", display: "flex", alignItems: "center", justifyContent: "center",
        fontFamily, fontWeight: 600, fontSize: 50, color: "#fff" }}>H</div>
      <div style={{ marginTop: 8, fontFamily, fontSize: 40, color: "#111", fontWeight: 600 }}>him ♡ ›</div>
    </div>
    {score ? (
      <div style={{ position: "absolute", top: 236, right: 36, fontFamily, fontWeight: 700, fontSize: 34, color: "#555", background: "#e4e4e7", borderRadius: 30, padding: "8px 20px" }}>{score}</div>
    ) : null}
  </div>
);

const Bubble: React.FC<{ me: boolean; at: number; children: React.ReactNode; badge?: React.ReactNode; size?: number }> = ({ me, at, children, badge, size = 58 }) => {
  const k = usePop(at, 14);
  if (k <= 0) return null;
  return (
    <div style={{ display: "flex", justifyContent: me ? "flex-end" : "flex-start", padding: "0 34px", marginTop: 18 }}>
      <div style={{ position: "relative", maxWidth: 900, background: me ? BLUE : GREY, color: me ? "#fff" : "#111", borderRadius: 50, padding: "26px 38px",
        fontFamily, fontSize: size, lineHeight: 1.25, fontWeight: 400, whiteSpace: "pre-wrap",
        transform: `scale(${0.7 + 0.3 * k}) translateY(${(1 - k) * 30}px)`, transformOrigin: me ? "100% 100%" : "0% 100%", opacity: Math.min(1, k * 1.5) }}>
        {children}
        {badge}
      </div>
    </div>
  );
};

const Tapback: React.FC<{ ok: boolean; at: number }> = ({ ok, at }) => {
  const k = usePop(at, 9);
  if (k <= 0) return null;
  return (
    <div style={{ position: "absolute", top: -44, left: -40, width: 84, height: 84, borderRadius: 42, background: ok ? GREEN : RED, border: "6px solid #fff",
      display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${k})`, boxShadow: "0 4px 10px rgba(0,0,0,.18)" }}>
      <svg width="44" height="44" viewBox="0 0 44 44">
        {ok ? <path d="M9 23 L19 32 L36 12" stroke="#fff" strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round" />
          : <path d="M11 11 L33 33 M33 11 L11 33" stroke="#fff" strokeWidth="7" fill="none" strokeLinecap="round" />}
      </svg>
    </div>
  );
};

const Typing: React.FC<{ from: number; to: number }> = ({ from, to }) => {
  const f = useCurrentFrame();
  if (f < from || f >= to) return null;
  return (
    <div style={{ display: "flex", padding: "0 34px", marginTop: 18 }}>
      <div style={{ background: GREY, borderRadius: 44, padding: "34px 40px", display: "flex", gap: 16 }}>
        {[0, 1, 2].map((d) => {
          const on = Math.floor((f - from) / 5) % 3 === d;
          return <div key={d} style={{ width: 22, height: 22, borderRadius: 11, background: on ? "#7d7d82" : "#b4b4b9", transform: `translateY(${on ? -5 : 0}px)` }} />;
        })}
      </div>
    </div>
  );
};

const Small: React.FC<{ text: string; align?: "center" | "right"; at?: number }> = ({ text, align = "center", at = 0 }) => {
  const f = useCurrentFrame();
  if (f < at) return null;
  return <div style={{ textAlign: align, padding: "0 44px", marginTop: 12, fontFamily, fontSize: 32, color: "#8e8e93", fontWeight: 600 }}>{text}</div>;
};

const Verdict: React.FC<{ ok: boolean }> = ({ ok }) => {
  const k = usePop(VERDICT_AT, 10);
  if (k <= 0) return null;
  return (
    <div style={{ position: "absolute", top: 1390, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
      <div style={{ transform: `scale(${k})`, background: ok ? GREEN : RED, color: "#fff", fontFamily, fontWeight: 800, fontSize: 68, borderRadius: 60, padding: "14px 50px" }}>
        {ok ? "she guessed right" : "she guessed wrong"}
      </div>
    </div>
  );
};

const Beat: React.FC<{ b: GuessBeat; i: number; p: QuizGuessProps }> = ({ b, i, p }) => {
  const ok = b.her === b.him;
  const f = useCurrentFrame();
  const sc = scoreUpTo(p, i) + (ok && f >= VERDICT_AT ? 1 : 0);
  const qText = `${flat(b.q)}\n\n${b.choices.map((c, ci) => `${LETTERS[ci]}) ${flat(c)}`).join("\n")}`;
  return (
    <AbsoluteFill style={{ background: "#fff" }}>
      <Header score={`${sc}/${p.beats.length}`} />
      <div style={{ position: "absolute", top: 380, left: 0, right: 0 }}>
        <Small text={`Today 11:${String(40 + i * 2).padStart(2, "0")} PM`} />
        <Bubble me at={0}>{qText}</Bubble>
        <Bubble me at={GUESS_AT} badge={<Tapback ok={ok} at={VERDICT_AT} />}>{`bet you say ${LETTERS[b.her]}`}</Bubble>
        <Small text={`Read 11:${41 + i * 2} PM`} align="right" at={TYPE_AT} />
        <Typing from={TYPE_AT} to={HIM_AT} />
        <Bubble me={false} at={HIM_AT}>{`${LETTERS[b.him]}. ${flat(b.choices[b.him])}`}</Bubble>
      </div>
      <Verdict ok={ok} />
    </AbsoluteFill>
  );
};

const Hook: React.FC<{ p: QuizGuessProps }> = ({ p }) => {
  const k = usePop(4, 12);
  return (
    <AbsoluteFill style={{ background: "#fff" }}>
      <Header />
      <div style={{ position: "absolute", top: 560, left: 60, right: 60, textAlign: "center", transform: `scale(${0.8 + 0.2 * k})`, opacity: k }}>
        <div style={{ fontFamily, fontWeight: 800, fontSize: 104, lineHeight: 1.05, color: "#111" }}>{`i texted him\n"${p.hook}"`.split("\n").map((l, j) => <div key={j}>{l}</div>)}</div>
        <div style={{ marginTop: 40, fontFamily, fontWeight: 700, fontSize: 56, lineHeight: 1.2, color: BLUE }}>but i guessed his answers first</div>
      </div>
    </AbsoluteFill>
  );
};

const End: React.FC<{ p: QuizGuessProps }> = ({ p }) => {
  const sc = scoreUpTo(p, p.beats.length);
  const k = usePop(40, 12);
  return (
    <AbsoluteFill style={{ background: "#fff" }}>
      <Header score={`${sc}/${p.beats.length}`} />
      <div style={{ position: "absolute", top: 380, left: 0, right: 0 }}>
        <Bubble me at={0}>{`i got ${sc}/${p.beats.length}...`}</Bubble>
        <Bubble me={false} at={16}>{"in my defense these were hard"}</Bubble>
      </div>
      <div style={{ position: "absolute", top: 860, left: 60, right: 60, textAlign: "center", opacity: k, transform: `scale(${0.85 + 0.15 * k})` }}>
        <div style={{ fontFamily, fontWeight: 800, fontSize: 82, lineHeight: 1.1, color: "#111" }}>what would YOUR guy pick?</div>
        <div style={{ marginTop: 24, fontFamily, fontWeight: 700, fontSize: 60, color: BLUE }}>comment your 4 letters</div>
        <div style={{ marginTop: 90, fontFamily, fontWeight: 700, fontSize: 56, color: "#555" }}>{p.endSend}</div>
      </div>
    </AbsoluteFill>
  );
};

export const ChatGuessReel: React.FC<QuizGuessProps> = (p) => (
  <AbsoluteFill style={{ background: "#fff" }}>
    <Sequence durationInFrames={HOOK_F}><Hook p={p} /></Sequence>
    {p.beats.map((b, i) => (
      <Sequence key={i} from={beatAt(i)} durationInFrames={BEAT_F}><Beat b={b} i={i} p={p} /></Sequence>
    ))}
    <Sequence from={endAt(p)} durationInFrames={END_F}><End p={p} /></Sequence>
    <SoundTrack p={p} cues={beatCues(p, [0, GUESS_AT, HIM_AT, VERDICT_AT])} />
  </AbsoluteFill>
);
