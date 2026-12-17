/**
 * AnimeListicle: "what would your boyfriend do if you left him?" in an anime-film look (ORG-226 sample).
 * Same idea as DoodleListicle (one question, each answer acted out, comment the number) but full-bleed
 * anime stills with a slow push-in, light rain overlay, dark top/bottom fades for text, and a 2x2
 * "which one is he?" end card. Images: scripts/doodle/gen_anime.py → public/reels/anime/<set>/.
 */
import React from "react";
import { AbsoluteFill, Audio, Img, Sequence, interpolate, random, staticFile, useCurrentFrame } from "remotion";
import { loadFont } from "@remotion/google-fonts/Montserrat";

const { fontFamily } = loadFont("normal", { weights: ["600", "800", "900"], subsets: ["latin"] });
const PINK = "#ffc2d4";

export type AnimeItem = { title: string; caption: string; img: string };
export type AnimeListicleProps = {
  hookSmall: string; // "what would your boyfriend do"
  hookBig: string; // "IF YOU\nLEFT HIM?"
  hookImg: string;
  items: AnimeItem[];
  endTitle: string;
  endLines: string[];
  rain?: boolean;
  music?: string;
  musicStart?: number;
};

const HOOK_F = 75;
const ITEM_F = 90;
const END_F = 120;
export const animeDuration = (p: AnimeListicleProps) => HOOK_F + p.items.length * ITEM_F + END_F;
const NUM = ["one", "two", "three", "four", "five", "six"];

const shadow = "0 4px 18px rgba(0,0,0,.75), 0 2px 4px rgba(0,0,0,.6)";

/** Full-bleed still with a slow push-in. */
const Still: React.FC<{ src: string; dur: number; from?: number; to?: number }> = ({ src, dur, from = 1.02, to = 1.1 }) => {
  const f = useCurrentFrame();
  const s = interpolate(f, [0, dur], [from, to], { extrapolateRight: "clamp" });
  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <Img src={staticFile(src)} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${s})` }} />
    </AbsoluteFill>
  );
};

/** Thin falling streaks, deterministic per index. */
const Rain: React.FC = () => {
  const f = useCurrentFrame();
  const drops = Array.from({ length: 70 }, (_, i) => {
    const x = random(`rx${i}`) * 1180 - 50;
    const speed = 38 + random(`rs${i}`) * 22;
    const len = 50 + random(`rl${i}`) * 70;
    const y = ((random(`ry${i}`) * 2100 + f * speed) % 2100) - 150;
    return { x, y, len, o: 0.18 + random(`ro${i}`) * 0.25 };
  });
  return (
    <svg width={1080} height={1920} style={{ position: "absolute", inset: 0 }}>
      {drops.map((d, i) => (
        <line key={i} x1={d.x} y1={d.y} x2={d.x - d.len * 0.18} y2={d.y + d.len} stroke="#dfe8ff" strokeOpacity={d.o} strokeWidth={2.2} strokeLinecap="round" />
      ))}
    </svg>
  );
};

const Fades: React.FC = () => (
  <>
    <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 720, background: "linear-gradient(180deg, rgba(5,8,20,.85) 0%, rgba(5,8,20,.55) 45%, rgba(5,8,20,0) 100%)" }} />
    <div style={{ position: "absolute", bottom: 0, left: 0, right: 0, height: 900, background: "linear-gradient(0deg, rgba(5,8,20,.92) 0%, rgba(5,8,20,.6) 45%, rgba(5,8,20,0) 100%)" }} />
  </>
);

/** Fade + small rise in from frame `at`. */
const In: React.FC<{ at: number; children: React.ReactNode; style: React.CSSProperties }> = ({ at, children, style }) => {
  const f = useCurrentFrame();
  const k = interpolate(f, [at, at + 8], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return <div style={{ ...style, opacity: k, transform: `translateY(${(1 - k) * 24}px)` }}>{children}</div>;
};

const Lines: React.FC<{ text: string }> = ({ text }) => <>{text.split("\n").map((l, i) => <div key={i}>{l}</div>)}</>;

const FadeIn: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const f = useCurrentFrame();
  return <AbsoluteFill style={{ opacity: interpolate(f, [0, 6], [0, 1], { extrapolateRight: "clamp" }) }}>{children}</AbsoluteFill>;
};

const Hook: React.FC<{ p: AnimeListicleProps }> = ({ p }) => (
  <AbsoluteFill style={{ background: "#05080f" }}>
    <Still src={p.hookImg} dur={HOOK_F} from={1.08} to={1.0} />
    {p.rain ? <Rain /> : null}
    <Fades />
    <In at={2} style={{ position: "absolute", top: 1110, left: 30, right: 30, textAlign: "center", fontFamily, fontWeight: 800, fontSize: 54, color: "#fff", textShadow: shadow }}>
      <Lines text={p.hookSmall} />
    </In>
    <In at={8} style={{ position: "absolute", top: 1185, left: 40, right: 40, textAlign: "center", fontFamily, fontWeight: 900, fontSize: 136, lineHeight: 1.0, color: PINK, textShadow: shadow }}>
      <Lines text={p.hookBig} />
    </In>
  </AbsoluteFill>
);

const Item: React.FC<{ it: AnimeItem; i: number; p: AnimeListicleProps }> = ({ it, i, p }) => (
  <FadeIn>
    <AbsoluteFill style={{ background: "#05080f" }}>
      <Still src={it.img} dur={ITEM_F} />
      {p.rain ? <Rain /> : null}
      <Fades />
      <In at={0} style={{ position: "absolute", top: 230, left: 40, right: 40, textAlign: "center", fontFamily, fontWeight: 800, fontSize: 48, letterSpacing: 6, color: PINK, textShadow: shadow }}>
        {`NUMBER ${NUM[i].toUpperCase()}`}
      </In>
      <In at={3} style={{ position: "absolute", top: 300, left: 40, right: 40, textAlign: "center", fontFamily, fontWeight: 900, fontSize: 118, lineHeight: 1.0, color: "#fff", textShadow: shadow }}>
        <Lines text={it.title} />
      </In>
      <In at={14} style={{ position: "absolute", top: 1230, left: 60, right: 60, textAlign: "center", fontFamily, fontWeight: 700, fontSize: 56, lineHeight: 1.22, color: "#fff", textShadow: shadow }}>
        <Lines text={it.caption} />
      </In>
      <In at={24} style={{ position: "absolute", top: 1410, left: 40, right: 40, textAlign: "center", fontFamily, fontWeight: 800, fontSize: 44, color: PINK, textShadow: shadow }}>
        {`comment ${i + 1} if this is him`}
      </In>
    </AbsoluteFill>
  </FadeIn>
);

const End: React.FC<{ p: AnimeListicleProps }> = ({ p }) => {
  const W = 470, H = 400;
  return (
    <FadeIn>
      <AbsoluteFill style={{ background: "radial-gradient(ellipse at 50% 30%, #1b2140 0%, #070a16 75%)" }}>
        {p.rain ? <Rain /> : null}
        <In at={0} style={{ position: "absolute", top: 220, left: 40, right: 40, textAlign: "center", fontFamily, fontWeight: 900, fontSize: 120, lineHeight: 1.0, color: "#fff", textShadow: shadow }}>
          <Lines text={p.endTitle} />
        </In>
        <div style={{ position: "absolute", top: 500, left: 0, right: 0, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 24, padding: "0 46px" }}>
          {p.items.map((it, i) => (
            <In key={i} at={6 + i * 5} style={{ position: "relative", width: W, height: H, borderRadius: 26, overflow: "hidden", border: "4px solid rgba(255,255,255,.85)", boxShadow: "0 10px 30px rgba(0,0,0,.5)" }}>
              <Img src={staticFile(it.img)} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
              <div style={{ position: "absolute", left: 16, bottom: 12, width: 78, height: 78, borderRadius: 39, background: PINK, display: "flex", alignItems: "center", justifyContent: "center",
                fontFamily, fontWeight: 900, fontSize: 50, color: "#1b1030" }}>{i + 1}</div>
            </In>
          ))}
        </div>
        <In at={30} style={{ position: "absolute", top: 1360, left: 40, right: 40, textAlign: "center", fontFamily, fontWeight: 800, fontSize: 56, lineHeight: 1.3, color: "#fff", textShadow: shadow }}>
          {p.endLines.map((l, i) => <div key={i} style={{ color: i === 0 ? PINK : "#fff" }}>{l}</div>)}
        </In>
      </AbsoluteFill>
    </FadeIn>
  );
};

export const AnimeListicle: React.FC<AnimeListicleProps> = (p) => {
  const total = animeDuration(p);
  return (
    <AbsoluteFill style={{ background: "#05080f" }}>
      <Sequence durationInFrames={HOOK_F}><Hook p={p} /></Sequence>
      {p.items.map((it, i) => (
        <Sequence key={i} from={HOOK_F + i * ITEM_F} durationInFrames={ITEM_F}><Item it={it} i={i} p={p} /></Sequence>
      ))}
      <Sequence from={HOOK_F + p.items.length * ITEM_F} durationInFrames={END_F}><End p={p} /></Sequence>
      {p.music ? (
        <Audio src={staticFile(p.music)} trimBefore={Math.round((p.musicStart ?? 0) * 30)} loop
          volume={(f) => interpolate(f, [0, 10, total - 25, total], [0, 0.6, 0.6, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" })} />
      ) : null}
    </AbsoluteFill>
  );
};

const A = "reels/anime/ifileft";
export const ANIME_IF_I_LEFT: AnimeListicleProps = {
  hookSmall: "what would your boyfriend do",
  hookBig: "IF YOU\nLEFT HIM?",
  hookImg: `${A}/hook.png`,
  rain: true,
  items: [
    { title: "WINS YOU\nBACK", caption: "flowers. rain.\nthe whole movie scene.", img: `${A}/1.png` },
    { title: "\"OKAY.\"", caption: "lets you go politely.\ncries in the car after.", img: `${A}/2.png` },
    { title: "MOVES ON\nBY 9PM", caption: "you left at 8.\nhe's already texting someone.", img: `${A}/3.png` },
    { title: "\"I'M FINE.\"", caption: "says he's totally fine.\nhasn't showered in 3 days.", img: `${A}/4.png` },
  ],
  endTitle: "WHICH ONE\nIS HE?",
  endLines: ["comment the number", "send this to him"],
  music: "reels/audio/i_cant_wait.mp3",
};

/** Same reel in the claymation look (LOOK=clay gen_anime.py → public/reels/clay/ifileft). */
const CL = "reels/clay/ifileft";
export const CLAY_IF_I_LEFT: AnimeListicleProps = {
  ...ANIME_IF_I_LEFT,
  hookImg: `${CL}/hook.png`,
  items: ANIME_IF_I_LEFT.items.map((it, i) => ({ ...it, img: `${CL}/${i + 1}.png` })),
};

/** Webtoon look (LOOK=webtoon gen_anime.py → public/reels/webtoon/ifileft). */
const WT = "reels/webtoon/ifileft";
export const WEBTOON_IF_I_LEFT: AnimeListicleProps = {
  ...ANIME_IF_I_LEFT,
  hookImg: `${WT}/hook.png`,
  items: ANIME_IF_I_LEFT.items.map((it, i) => ({ ...it, img: `${WT}/${i + 1}.png` })),
};
