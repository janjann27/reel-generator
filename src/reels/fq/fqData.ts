// Copy is taken verbatim from two live Studio reels (Dec 3 2026 run -s1796292030), so v1 vs v2 is design-only:
//  - flamingoappreels post_queue jXL4Mv9E8O2XYrSs5Gdr (copied from own winner DgbUiqPGDLQ, 45,974 views / 1,834 shares)
//  - flamingoconvos  post_queue tnugtSNX9aNJBCdzMVKT (copied from own post DgUXcZyFf4B)
// Cast art = the cached Studio sheets for those runs, split with live_agent.video_templates.art.split_sheet.
import type { QuizReelProps } from "./QuizReel";

const far = (n: string): [string, string] => [`reels/fq/far/${n}-left.png`, `reels/fq/far/${n}-right.png`];
const fc = (n: string): [string, string] => [`reels/fq/fc/${n}-left.png`, `reels/fq/fc/${n}-right.png`];

export const FQ_RATE_BF: QuizReelProps = {
  handle: "flamingoappreels",
  hookTop: "rate my boyfriend skills",
  hookBig: "/50",
  hookSub: "add up his score as you go",
  hookArt: far("title"),
  questions: [
    {
      text: "Do I make you feel like a priority or an option?",
      art: far("q1"),
      choices: [
        { score: "10", text: "You always make time" },
        { score: "7", text: "Usually, unless the boys are around" },
        { score: "4", text: "Leftover time" },
        { score: "0", text: "Phone comes first" },
      ],
    },
    {
      text: "How good am I at noticing when something's wrong?",
      art: far("q2"),
      choices: [
        { score: "10", text: "I just know" },
        { score: "7", text: "Notice when you're quiet" },
        { score: "4", text: "You have to tell me" },
        { score: "0", text: "Keep scrolling while you cry" },
      ],
    },
    {
      text: "Do I make you feel wanted without you having to ask?",
      art: far("q3"),
      choices: [
        { score: "10", text: "Random kisses and cuddles" },
        { score: "7", text: "Affectionate in private" },
        { score: "4", text: "I always initiate" },
        { score: "0", text: "Only when you need something" },
      ],
    },
    {
      text: "When I hurt your feelings, how well do I make it right?",
      art: far("q4"),
      choices: [
        { score: "10", text: "Own up and change" },
        { score: "7", text: "Apologize later" },
        { score: "4", text: "“Sorry you feel that way”" },
        { score: "0", text: "I end up apologizing" },
      ],
    },
    {
      text: "How much effort do I put in now that we're official?",
      art: far("q5"),
      choices: [
        { score: "10", text: "Still trying to impress me" },
        { score: "7", text: "Fewer planned dates" },
        { score: "4", text: "Only try when I pull away" },
        { score: "0", text: "Tried harder before dating" },
      ],
    },
  ],
  endTitle: "his score?",
  verdicts: [
    { range: "45-50", text: "marry him" },
    { range: "30-44", text: "keeper, needs reminders" },
    { range: "15-29", text: "thin ice" },
    { range: "0-14", text: "situationship" },
  ],
  endCta: "comment his score",
  endArt: far("q3"),
  theme: {
    bgTop: "#3e8496",
    bgBottom: "#1f4f5c",
    card: "#fdf5e7",
    ink: "#101d36",
    onBg: "#fdf5e7",
    accent: "#ff8fb1",
    pattern: "rgba(163,235,225,.18)",
  },
};

export const FQ_RISK_LOVE: QuizReelProps = {
  handle: "flamingoconvos",
  hookTop: "what would you risk for love?",
  hookBig: "yes or no",
  hookSub: "count your yeses",
  hookArt: fc("title"),
  questions: [
    { text: "Would you defend me even if your friends disagree?", art: fc("q1"), choices: [{ text: "yes" }, { text: "no" }] },
    { text: "Would you start over with me even if we lose everything?", art: fc("q2"), choices: [{ text: "yes" }, { text: "no" }] },
    { text: "Would you tell your family the truth about us even if they disapprove?", art: fc("q3"), choices: [{ text: "yes" }, { text: "no" }] },
    { text: "Would you risk embarrassment just to win me back?", art: fc("q4"), choices: [{ text: "yes" }, { text: "no" }] },
    { text: "Would you choose love over a comfortable life?", art: fc("q5"), choices: [{ text: "yes" }, { text: "no" }] },
  ],
  endTitle: "how many yeses?",
  verdicts: [
    { range: "5", text: "they'd risk it all" },
    { range: "3-4", text: "almost all in" },
    { range: "1-2", text: "playing it safe" },
    { range: "0", text: "comfort wins" },
  ],
  endCta: "send this to your person",
  endArt: fc("q5"),
  theme: {
    bgTop: "#fbe8e3",
    bgBottom: "#f3c9c2",
    card: "#fffaf6",
    ink: "#5b1a24",
    onBg: "#5b1a24",
    accent: "#d6404e",
    pattern: "rgba(214,64,78,.10)",
    textShadow: "0 4px 0 rgba(255,255,255,.7)",
  },
};
