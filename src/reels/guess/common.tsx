/**
 * Shared timing + audio for the "she guesses his answer" reels (ORG-226 samples).
 * Same beat clock as QuizGuessReel (doodle): hook → beats (her guess, his answer, verdict) → end.
 * Data type + sample data come from ../debate/QuizGuessReel (QuizGuessProps / QUIZGUESS_IF_I_LEFT).
 */
import React from "react";
import { Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import type { QuizGuessProps } from "../debate/QuizGuessReel";

export const HOOK_F = 75;
export const BEAT_F = 120;
export const END_F = 120;
export const LETTERS = ["A", "B", "C", "D"];
export const guessDuration = (p: QuizGuessProps) => HOOK_F + p.beats.length * BEAT_F + END_F;
export const beatAt = (i: number) => HOOK_F + i * BEAT_F;
export const endAt = (p: QuizGuessProps) => HOOK_F + p.beats.length * BEAT_F;
export const flat = (s: string) => s.replace(/\s*\n\s*/g, " ");
export const scoreUpTo = (p: QuizGuessProps, i: number) => p.beats.slice(0, i).filter((b) => b.her === b.him).length;

/** 0 before `at`, spring to 1 after. */
export const usePop = (at: number, damping = 12) => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return f < at ? 0 : spring({ frame: f - at, fps, config: { damping, stiffness: 180 } });
};

/** Linear 0→1 over [at, at+dur]. */
export const useProg = (at: number, dur: number) => {
  const f = useCurrentFrame();
  return interpolate(f, [at, at + dur], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
};

/** Music bed + a pop at every given frame. */
export const SoundTrack: React.FC<{ p: QuizGuessProps; cues: number[] }> = ({ p, cues }) => {
  const total = guessDuration(p);
  return (
    <>
      {p.music ? (
        <Audio src={staticFile(p.music)} trimBefore={Math.round((p.musicStart ?? 0) * 30)} loop
          volume={(f) => interpolate(f, [0, 8, total - 20, total], [0, 0.5, 0.5, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      ) : null}
      {cues.map((c) => (
        <Sequence key={c} from={c} durationInFrames={20}><Audio src={staticFile("reels/audio/pop.wav")} volume={0.45} /></Sequence>
      ))}
    </>
  );
};

/** One pop per beat at each of the beat-local frames, plus the end card. */
export const beatCues = (p: QuizGuessProps, local: number[]) =>
  p.beats.flatMap((_, i) => local.map((l) => beatAt(i) + l)).concat([endAt(p)]);
