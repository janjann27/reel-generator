// Flamingo Questions reel v2: a redesign of the Video Studio "flamingo_questions" template.
// Same copy + same cast art as the live Studio reels, rebuilt to fix what made them weak:
// static 2.6s title card, tiny answer text, carousel swipe, random bg hue per card, app-store end card.
import React from "react";
import {
  AbsoluteFill,
  Img,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { loadFont } from "@remotion/google-fonts/Nunito";

const { fontFamily } = loadFont("normal", { weights: ["800", "900"] });

export const FPS = 30;
export const HOOK_FRAMES = 48;
export const Q_FRAMES = 108;
export const END_FRAMES = 96;

type Choice = { score?: string; text: string };
type Question = { text: string; choices: Choice[]; art: [string, string] };
type Verdict = { range: string; text: string };

export type QuizTheme = {
  bgTop: string;
  bgBottom: string;
  card: string;
  ink: string;
  onBg: string;
  accent: string;
  pattern: string;
  textShadow?: string;
};

export type QuizReelProps = {
  handle: string;
  hookTop: string;
  hookBig: string;
  hookSub: string;
  hookArt: [string, string];
  questions: Question[];
  endTitle: string;
  verdicts: Verdict[];
  endCta: string;
  endArt: [string, string];
  theme: QuizTheme;
};

export const quizDuration = (p: { questions: Question[] }) =>
  HOOK_FRAMES + p.questions.length * Q_FRAMES + END_FRAMES;

// IG overlays: top ~200px (Reels header), bottom ~420px (caption, audio), right ~130px (buttons).
const SAFE_TOP = 200;
const SAFE_BOTTOM = 1480;

const SCORE_COLORS: Record<string, string> = {
  "10": "#2fbf71",
  "7": "#9ccf3a",
  "4": "#f2a83b",
  "0": "#ef5b5b",
  YES: "#2fbf71",
  NO: "#ef5b5b",
};

const Background: React.FC<{ theme: QuizTheme }> = ({ theme }) => {
  const frame = useCurrentFrame();
  const drift = (frame * 0.6) % 120;
  return (
    <AbsoluteFill
      style={{ background: `linear-gradient(180deg, ${theme.bgTop} 0%, ${theme.bgBottom} 100%)` }}
    >
      <AbsoluteFill
        style={{
          backgroundImage: `radial-gradient(${theme.pattern} 5px, transparent 6px)`,
          backgroundSize: "120px 120px",
          backgroundPosition: `${drift}px ${drift}px`,
          opacity: 0.5,
        }}
      />
    </AbsoluteFill>
  );
};

const Heart: React.FC<{ size: number; color: string }> = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 24 24">
    <path
      d="M12 21s-7.5-4.6-10-9.3C.4 8.4 2.3 4.5 6 4.5c2.2 0 3.6 1.3 4.5 2.6h3c.9-1.3 2.3-2.6 4.5-2.6 3.7 0 5.6 3.9 4 7.2C19.5 16.4 12 21 12 21z"
      fill={color}
    />
  </svg>
);

// Two characters that pop in with squash-and-stretch, then sway in opposite phase.
const Cast: React.FC<{ art: [string, string]; height: number; accent: string; enter?: number }> = ({
  art,
  height,
  accent,
  enter = 0,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const sprite = (i: 0 | 1) => {
    const t = frame - enter - i * 3;
    const pop = spring({ frame: t, fps, config: { damping: 9, stiffness: 180, mass: 0.6 } });
    const sx = interpolate(pop, [0, 1], [1.25, 1]);
    const sy = interpolate(pop, [0, 1], [0.6, 1]);
    const sway = Math.sin((frame + i * 20) / 11) * 2.5 * (i ? -1 : 1);
    const bob = Math.sin((frame + i * 15) / 8) * 6;
    return (
      <div
        style={{
          height,
          transformOrigin: "50% 100%",
          transform: `translateY(${bob}px) rotate(${sway}deg) scale(${sx * pop}, ${sy})`,
          filter: "drop-shadow(0 14px 0 rgba(0,0,0,.12))",
        }}
      >
        <Img src={staticFile(art[i])} style={{ height: "100%", objectFit: "contain" }} />
      </div>
    );
  };
  const heartY = (n: number) => ((frame * 1.4 + n * 70) % 210);
  return (
    <div style={{ position: "relative", display: "flex", justifyContent: "center", gap: 10, alignItems: "flex-end" }}>
      {[0, 1, 2].map((n) => (
        <div
          key={n}
          style={{
            position: "absolute",
            left: `${46 + n * 3}%`,
            top: height * 0.55 - heartY(n) * 0.9,
            opacity: 0.85 * interpolate(heartY(n), [0, 40, 150, 190], [0, 1, 1, 0], { extrapolateRight: "clamp" }),
            zIndex: 2,
          }}
        >
          <Heart size={26 + n * 6} color={accent} />
        </div>
      ))}
      {sprite(0)}
      {sprite(1)}
    </div>
  );
};

const Progress: React.FC<{ index: number; total: number; theme: QuizTheme }> = ({ index, total, theme }) => {
  const frame = useCurrentFrame();
  const fill = interpolate(frame, [0, Q_FRAMES], [0, 1], { extrapolateRight: "clamp" });
  return (
    <div style={{ display: "flex", gap: 12, width: 820 }}>
      {Array.from({ length: total }, (_, i) => (
        <div key={i} style={{ flex: 1, height: 14, borderRadius: 7, background: `${theme.onBg}40`, overflow: "hidden" }}>
          <div
            style={{
              height: "100%",
              width: `${(i < index ? 1 : i === index ? fill : 0) * 100}%`,
              background: theme.onBg,
              borderRadius: 7,
            }}
          />
        </div>
      ))}
    </div>
  );
};

const AnswerRow: React.FC<{ choice: Choice; delay: number; theme: QuizTheme }> = ({ choice, delay, theme }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - delay, fps, config: { damping: 13, stiffness: 200 } });
  const color = SCORE_COLORS[choice.score ?? ""] ?? theme.accent;
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: 26,
        width: 840,
        minHeight: 118,
        padding: "14px 30px 14px 18px",
        borderRadius: 34,
        background: theme.card,
        boxShadow: "0 8px 0 rgba(0,0,0,.16)",
        transform: `translateX(${interpolate(s, [0, 1], [140, 0])}px) scale(${interpolate(s, [0, 1], [0.9, 1])})`,
        opacity: interpolate(s, [0, 0.4], [0, 1], { extrapolateRight: "clamp" }),
      }}
    >
      <div
        style={{
          flex: "0 0 auto",
          width: 112,
          height: 88,
          borderRadius: 26,
          background: color,
          color: "#fff",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 50,
          fontWeight: 900,
        }}
      >
        {choice.score}
      </div>
      <div style={{ fontSize: 48, fontWeight: 800, color: theme.ink, lineHeight: 1.1, textAlign: "left" }}>
        {choice.text}
      </div>
    </div>
  );
};

const YesNo: React.FC<{ choices: Choice[]; theme: QuizTheme }> = ({ choices, theme }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  // A slow "which one?" pulse alternates between the two buttons after they land.
  const pulse = frame > 36 ? Math.floor((frame - 36) / 14) % 2 : -1;
  return (
    <div style={{ display: "flex", gap: 36 }}>
      {choices.map((c, i) => {
        const s = spring({ frame: frame - 10 - i * 5, fps, config: { damping: 10, stiffness: 190 } });
        const color = SCORE_COLORS[c.text.toUpperCase()] ?? theme.accent;
        const lit = pulse === i;
        return (
          <div
            key={i}
            style={{
              width: 400,
              height: 190,
              borderRadius: 44,
              background: lit ? color : theme.card,
              color: lit ? "#fff" : color,
              border: `8px solid ${color}`,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 96,
              fontWeight: 900,
              boxShadow: "0 10px 0 rgba(0,0,0,.14)",
              transform: `scale(${s * (lit ? 1.05 : 1)})`,
            }}
          >
            {c.text.toUpperCase()}
          </div>
        );
      })}
    </div>
  );
};

const QuestionScene: React.FC<{ q: Question; index: number; total: number; theme: QuizTheme }> = ({
  q,
  index,
  total,
  theme,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const qs = spring({ frame, fps, config: { damping: 12, stiffness: 220 } });
  const yesNo = q.choices.length === 2;
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingRight: 60, paddingTop: SAFE_TOP + 20, height: SAFE_BOTTOM }}>
      <Progress index={index} total={total} theme={theme} />
      <div style={{ marginTop: 18, color: theme.onBg, fontSize: 40, fontWeight: 900, opacity: 0.85, letterSpacing: 2 }}>
        {index + 1} / {total}
      </div>
      <div style={{ marginTop: 6 }}>
        <Cast art={q.art} height={yesNo ? 560 : 380} accent={theme.accent} />
      </div>
      <div
        style={{
          marginTop: 22,
          width: 900,
          textAlign: "center",
          color: theme.onBg,
          fontSize: q.text.length > 48 ? 68 : 78,
          fontWeight: 900,
          lineHeight: 1.08,
          textShadow: theme.textShadow ?? "0 5px 0 rgba(0,0,0,.18)",
          transform: `translateY(${interpolate(qs, [0, 1], [60, 0])}px) scale(${interpolate(qs, [0, 1], [0.85, 1])})`,
          opacity: interpolate(qs, [0, 0.3], [0, 1], { extrapolateRight: "clamp" }),
        }}
      >
        {q.text}
      </div>
      <div style={{ marginTop: 34, display: "flex", flexDirection: "column", gap: 18, alignItems: "center" }}>
        {yesNo ? (
          <YesNo choices={q.choices} theme={theme} />
        ) : (
          q.choices.map((c, i) => <AnswerRow key={i} choice={c} delay={8 + i * 5} theme={theme} />)
        )}
      </div>
    </AbsoluteFill>
  );
};

const HookScene: React.FC<QuizReelProps> = (p) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  // Text is on screen from frame 0: no blank or fade-in on the hook.
  const stamp = spring({ frame: frame + 3, fps, config: { damping: 8, stiffness: 260, mass: 0.7 } });
  const shake = frame < 8 ? Math.sin(frame * 3) * 7 * (1 - frame / 8) : 0;
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingRight: 60, paddingTop: SAFE_TOP + 60, transform: `translateX(${shake}px)` }}>
      <div style={{ width: 920, textAlign: "center", color: p.theme.onBg, fontSize: 88, fontWeight: 900, lineHeight: 1.05, textShadow: p.theme.textShadow ?? "0 6px 0 rgba(0,0,0,.18)" }}>
        {p.hookTop}
      </div>
      <div
        style={{
          marginTop: 28,
          padding: "10px 54px 18px",
          borderRadius: 40,
          background: p.theme.card,
          color: p.theme.ink,
          fontSize: 150,
          fontWeight: 900,
          lineHeight: 1,
          transform: `rotate(-4deg) scale(${interpolate(stamp, [0, 1], [2.2, 1])})`,
          boxShadow: "0 12px 0 rgba(0,0,0,.18)",
        }}
      >
        {p.hookBig}
      </div>
      <div style={{ marginTop: 40, color: p.theme.onBg, fontSize: 48, fontWeight: 800, opacity: 0.92 }}>{p.hookSub}</div>
      <div style={{ marginTop: 40 }}>
        <Cast art={p.hookArt} height={500} accent={p.theme.accent} enter={-6} />
      </div>
    </AbsoluteFill>
  );
};

const EndScene: React.FC<QuizReelProps> = (p) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ alignItems: "center", paddingRight: 60, paddingTop: SAFE_TOP + 40 }}>
      <div style={{ color: p.theme.onBg, fontSize: 96, fontWeight: 900, textShadow: p.theme.textShadow ?? "0 6px 0 rgba(0,0,0,.18)" }}>{p.endTitle}</div>
      <div style={{ marginTop: 30, display: "flex", flexDirection: "column", gap: 16 }}>
        {p.verdicts.map((v, i) => {
          const s = spring({ frame: frame - 6 - i * 6, fps, config: { damping: 13, stiffness: 200 } });
          return (
            <div
              key={i}
              style={{
                display: "flex",
                alignItems: "center",
                gap: 26,
                width: 840,
                padding: "18px 30px",
                borderRadius: 30,
                background: p.theme.card,
                boxShadow: "0 8px 0 rgba(0,0,0,.16)",
                transform: `scale(${s})`,
              }}
            >
              <div style={{ width: 170, fontSize: 50, fontWeight: 900, color: SCORE_COLORS[["10", "7", "4", "0"][i]] ?? p.theme.ink }}>
                {v.range}
              </div>
              <div style={{ fontSize: 48, fontWeight: 800, color: p.theme.ink }}>{v.text}</div>
            </div>
          );
        })}
      </div>
      <div style={{ marginTop: 34 }}>
        <Cast art={p.endArt} height={340} accent={p.theme.accent} enter={14} />
      </div>
      <div style={{ marginTop: 26, color: p.theme.onBg, fontSize: 56, fontWeight: 900 }}>{p.endCta}</div>
      <div style={{ marginTop: 10, color: p.theme.onBg, fontSize: 34, fontWeight: 800, opacity: 0.7 }}>@{p.handle}</div>
    </AbsoluteFill>
  );
};

export const QuizReel: React.FC<QuizReelProps> = (p) => {
  return (
    <AbsoluteFill style={{ fontFamily }}>
      {/* content column is centred at x=510, clear of the IG button rail */}
      <Background theme={p.theme} />
      <Sequence durationInFrames={HOOK_FRAMES}>
        <HookScene {...p} />
      </Sequence>
      {p.questions.map((q, i) => (
        <Sequence key={i} from={HOOK_FRAMES + i * Q_FRAMES} durationInFrames={Q_FRAMES}>
          <QuestionScene q={q} index={i} total={p.questions.length} theme={p.theme} />
        </Sequence>
      ))}
      <Sequence from={HOOK_FRAMES + p.questions.length * Q_FRAMES} durationInFrames={END_FRAMES}>
        <EndScene {...p} />
      </Sequence>
    </AbsoluteFill>
  );
};
