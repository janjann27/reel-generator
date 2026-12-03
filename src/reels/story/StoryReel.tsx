/**
 * StoryReel: narrated second-person story reel. One shot per voiceover line:
 * image-to-video clip (muted, hard cuts) + TTS line + word-by-word caption with the
 * spoken word highlighted. Shot data comes from scripts/story/gen_*.py `data`.
 */
import React from "react";
import {
  AbsoluteFill,
  Audio,
  OffthreadVideo,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { loadFont } from "@remotion/google-fonts/Baloo2";

const { fontFamily } = loadFont("normal", { weights: ["800"] });

export type StoryWord = { w: string; s: number; e: number };
export type StoryShot = { k: string; clip: string; still: string; vo: string; voFrom?: number; dur: number; words: StoryWord[] };
export type StoryReelProps = { shots: StoryShot[]; accent?: string; music?: string; musicVolume?: number };

export const FPS = 30;
const PAGE_CHARS = 22; // ~2 caption lines at this size
const ACCENT = "#FF4F8B"; // flamingo pink

export const storyDuration = (p: StoryReelProps) =>
  p.shots.reduce((a, s) => a + Math.round(s.dur * FPS), 0);

/** Split words into caption pages of up to ~PAGE_CHARS characters; a sentence end closes a page. */
const paginate = (words: StoryWord[]) => {
  const pages: StoryWord[][] = [];
  let cur: StoryWord[] = [];
  let len = 0;
  for (const w of words) {
    if (cur.length && len + w.w.length + 1 > PAGE_CHARS) {
      pages.push(cur);
      cur = [];
      len = 0;
    }
    cur.push(w);
    len += w.w.length + 1;
    if (/[.?!]$/.test(w.w) && len > 10) {
      pages.push(cur);
      cur = [];
      len = 0;
    }
  }
  if (cur.length) pages.push(cur);
  return pages;
};

const Caption: React.FC<{ words: StoryWord[]; accent: string }> = ({ words, accent }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const pages = paginate(words);
  let pi = pages.findIndex((pg, i) => t >= pg[0].s && (i === pages.length - 1 || t < pages[i + 1][0].s));
  if (pi < 0) pi = t < pages[0][0].s ? 0 : pages.length - 1;
  const page = pages[pi];
  const pop = spring({ frame: frame - Math.round(page[0].s * fps), fps, config: { damping: 14, stiffness: 220 } });
  const scale = interpolate(pop, [0, 1], [0.85, 1]);
  return (
    <div
      style={{
        position: "absolute",
        left: 90,
        right: 90,
        top: 1290,
        display: "flex",
        flexWrap: "wrap",
        justifyContent: "center",
        gap: "6px 18px",
        transform: `scale(${scale})`,
        fontFamily,
        fontWeight: 800,
        fontSize: 76,
        lineHeight: 1.12,
        textTransform: "uppercase",
        color: "white",
      }}
    >
      {page.map((w, i) => {
        const active = t >= w.s && t < (page[i + 1]?.s ?? w.e + 0.25);
        return (
          <span
            key={i}
            style={{
              padding: "0 12px",
              borderRadius: 14,
              background: active ? accent : "transparent",
              WebkitTextStroke: active ? "0px" : "3px #2a1418",
              paintOrder: "stroke fill",
              textShadow: "0 5px 14px rgba(0,0,0,0.45)",
            }}
          >
            {w.w}
          </span>
        );
      })}
    </div>
  );
};

export const StoryReel: React.FC<StoryReelProps> = ({ shots, accent = ACCENT, music, musicVolume = 0.2 }) => {
  let from = 0;
  const total = storyDuration({ shots });
  const finaleAt = total - Math.round(shots[shots.length - 1].dur * FPS);
  return (
    <AbsoluteFill style={{ backgroundColor: "black" }}>
      {shots.map((s) => {
        const d = Math.round(s.dur * FPS);
        const seq = (
          // premount: load the next clip 1 s early so the preview player never shows black at a cut
          <Sequence key={s.k} from={from} durationInFrames={d} premountFor={FPS}>
            <AbsoluteFill>
              <OffthreadVideo src={staticFile(s.clip)} muted style={{ width: "100%", height: "100%", objectFit: "cover" }} />
            </AbsoluteFill>
            <Audio src={staticFile(s.vo)} trimBefore={Math.round((s.voFrom ?? 0) * FPS)} />
            <Caption words={s.words} accent={accent} />
          </Sequence>
        );
        from += d;
        return seq;
      })}
      {music ? (
        <Audio
          src={staticFile(music)}
          // under the voice for the story, louder for the finale sting on the last shot
          volume={(f) => (f < finaleAt ? musicVolume : interpolate(f, [finaleAt, finaleAt + 6], [musicVolume, musicVolume * 2.2], { extrapolateRight: "clamp" }))}
        />
      ) : null}
    </AbsoluteFill>
  );
};
