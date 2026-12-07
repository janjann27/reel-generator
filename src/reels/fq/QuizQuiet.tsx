// Flamingo Questions reel v3 "quiet": the calm take after v2 (QuizReel) read as too much.
// One flat colour, plain text, no boxes/badges/counters, hard cuts. The only change between
// questions is the text and the cast pose. Same copy + art as QuizReel (fqData.ts).
import React from "react";
import { AbsoluteFill, Img, Sequence, interpolate, staticFile, useCurrentFrame } from "remotion";
import { loadFont } from "@remotion/google-fonts/Nunito";
import type { QuizReelProps } from "./QuizReel";

const { fontFamily } = loadFont("normal", { weights: ["700", "800"] });

const HOOK = 60;
const Q = 105;
const END = 75;

export const quietDuration = (p: { questions: unknown[] }) => HOOK + p.questions.length * Q + END;

// Answers fade in shortly after the question so the question is read first. Nothing else moves.
const fadeIn = (frame: number, at: number) =>
  interpolate(frame, [at, at + 8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

const Pair: React.FC<{ art: [string, string]; height: number }> = ({ art, height }) => (
  <div style={{ display: "flex", justifyContent: "center", alignItems: "flex-end", gap: 24, height }}>
    {art.map((src) => (
      <Img key={src} src={staticFile(src)} style={{ height: "100%", objectFit: "contain" }} />
    ))}
  </div>
);

// Content column centred at x=510 and kept inside y 260..1480 (clear of IG header, caption and button rail).
const Column: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <AbsoluteFill style={{ alignItems: "center", paddingTop: 280, paddingRight: 60 }}>
    <div style={{ width: 860, display: "flex", flexDirection: "column", alignItems: "center" }}>{children}</div>
  </AbsoluteFill>
);

export const QuizQuiet: React.FC<QuizReelProps> = (p) => {
  const frame = useCurrentFrame();
  const t = p.theme;
  const ink = t.onBg;
  const title: React.CSSProperties = { color: ink, fontSize: 76, fontWeight: 800, lineHeight: 1.12, textAlign: "center", textWrap: "balance" };
  const body: React.CSSProperties = { color: ink, fontSize: 46, fontWeight: 700, lineHeight: 1.25 };
  return (
    <AbsoluteFill style={{ fontFamily, background: t.bgTop }}>
      <Sequence durationInFrames={HOOK}>
        <Column>
          <div style={title}>{p.hookTop}</div>
          <div style={{ ...body, marginTop: 24, opacity: 0.75 }}>{p.hookSub}</div>
          <div style={{ marginTop: 90 }}>
            <Pair art={p.hookArt} height={560} />
          </div>
        </Column>
      </Sequence>

      {p.questions.map((q, i) => {
        const yesNo = q.choices.length === 2;
        return (
          <Sequence key={i} from={HOOK + i * Q} durationInFrames={Q}>
            <Column>
              <div style={title}>{q.text}</div>
              {yesNo ? (
                <div style={{ ...body, marginTop: 28, opacity: 0.75 * fadeIn(frame - HOOK - i * Q, 12) }}>yes or no?</div>
              ) : (
                <div style={{ marginTop: 40, alignSelf: "stretch", paddingLeft: 40 }}>
                  {q.choices.map((c, k) => (
                    <div key={k} style={{ ...body, display: "flex", gap: 22, marginTop: k ? 10 : 0, opacity: fadeIn(frame - HOOK - i * Q, 12) }}>
                      <span style={{ width: 64, textAlign: "right", opacity: 0.6 }}>{c.score}</span>
                      <span>{c.text}</span>
                    </div>
                  ))}
                </div>
              )}
              <div style={{ marginTop: yesNo ? 90 : 60 }}>
                <Pair art={q.art} height={yesNo ? 560 : 420} />
              </div>
            </Column>
          </Sequence>
        );
      })}

      <Sequence from={HOOK + p.questions.length * Q} durationInFrames={END}>
        <Column>
          <div style={title}>{p.endCta}</div>
          <div style={{ marginTop: 90 }}>
            <Pair art={p.endArt} height={560} />
          </div>
        </Column>
      </Sequence>
    </AbsoluteFill>
  );
};
