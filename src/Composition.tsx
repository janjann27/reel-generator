import { Composition } from "remotion";
import { DebateReel, DEBATE_CHEATING, debateDuration } from "./reels/debate/DebateReel";
import { QuizGuessReel, QUIZGUESS_IF_I_LEFT, quizGuessDuration } from "./reels/debate/QuizGuessReel";
import { ChatGuessReel } from "./reels/guess/ChatGuessReel";
import { ShowGuessReel } from "./reels/guess/ShowGuessReel";
import { NoteGuessReel } from "./reels/guess/NoteGuessReel";
import { guessDuration } from "./reels/guess/common";
import { AnimeListicle, ANIME_IF_I_LEFT, CLAY_IF_I_LEFT, WEBTOON_IF_I_LEFT, animeDuration } from "./reels/anime/AnimeListicle";
import { ClayCutReel, CLAYCUT_IF_I_LEFT, CLAYCUT2_IF_I_LEFT, clayCutDuration } from "./reels/anime/ClayCutReel";
import { StoryReel, storyDuration, FPS } from "./reels/story/StoryReel";
import { XMAS_SHOTS, XMAS_MUSIC } from "./reels/story/xmasData";
import { QuizReel, quizDuration } from "./reels/fq/QuizReel";
import { FQ_RATE_BF, FQ_RISK_LOVE } from "./reels/fq/fqData";
import { QuizQuiet, quietDuration } from "./reels/fq/QuizQuiet";
import { DoodleListicle, JEALOUS_BF, WEIRD_BF, CRY_BF, HUNGRY_BF, CRASHOUT_GF, INBED_GF, CRASHOUT_BESTIE, JOJO_GIRL, TRANSFORMER_GUY, IF_I_LEFT_BF, doodleDuration } from "./reels/doodle/DoodleListicle";

const DOODLES = [
  { id: "DoodleJealousBf", props: JEALOUS_BF },
  { id: "DoodleWeirdBf", props: WEIRD_BF },
  { id: "DoodleCryBf", props: CRY_BF },
  { id: "DoodleHungryBf", props: HUNGRY_BF },
  { id: "DoodleCrashoutGf", props: CRASHOUT_GF },
  { id: "DoodleInBedGf", props: INBED_GF },
  { id: "DoodleCrashoutBestie", props: CRASHOUT_BESTIE },
  { id: "DoodleJojoGirl", props: JOJO_GIRL },
  { id: "DoodleTransformerGuy", props: TRANSFORMER_GUY },
  { id: "DoodleIfILeftBf", props: IF_I_LEFT_BF },
];

export const MyComposition = () => {
  return (
    <>
      {DOODLES.map(({ id, props }) => (
        <Composition
          key={id}
          id={id}
          component={DoodleListicle}
          durationInFrames={doodleDuration(props)}
          fps={30}
          width={1080}
          height={1920}
          defaultProps={props}
        />
      ))}
      {[
        { id: "FqRateBoyfriend", props: FQ_RATE_BF },
        { id: "FqRiskForLove", props: FQ_RISK_LOVE },
      ].map(({ id, props }) => (
        <Composition
          key={id}
          id={id}
          component={QuizReel}
          durationInFrames={quizDuration(props)}
          fps={30}
          width={1080}
          height={1920}
          defaultProps={props}
        />
      ))}
      {[
        { id: "FqQuietRateBoyfriend", props: { ...FQ_RATE_BF, hookSub: "(out of 50)" } },
        { id: "FqQuietRiskForLove", props: { ...FQ_RISK_LOVE, hookSub: "be honest" } },
      ].map(({ id, props }) => (
        <Composition
          key={id}
          id={id}
          component={QuizQuiet}
          durationInFrames={quietDuration(props)}
          fps={30}
          width={1080}
          height={1920}
          defaultProps={props}
        />
      ))}
      <Composition
        id="DebateCheating"
        component={DebateReel}
        durationInFrames={debateDuration(DEBATE_CHEATING)}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={DEBATE_CHEATING}
      />
      <Composition
        id="QuizGuessIfILeft"
        component={QuizGuessReel}
        durationInFrames={quizGuessDuration(QUIZGUESS_IF_I_LEFT)}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={QUIZGUESS_IF_I_LEFT}
      />
      <Composition
        id="AnimeIfILeft"
        component={AnimeListicle}
        durationInFrames={animeDuration(ANIME_IF_I_LEFT)}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={ANIME_IF_I_LEFT}
      />
      <Composition
        id="ClayIfILeft"
        component={AnimeListicle}
        durationInFrames={animeDuration(CLAY_IF_I_LEFT)}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={CLAY_IF_I_LEFT}
      />
      <Composition
        id="ClayCutIfILeft"
        component={ClayCutReel}
        durationInFrames={clayCutDuration(CLAYCUT_IF_I_LEFT)}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={CLAYCUT_IF_I_LEFT}
      />
      <Composition
        id="ClayCut2IfILeft"
        component={ClayCutReel}
        durationInFrames={clayCutDuration(CLAYCUT2_IF_I_LEFT)}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={CLAYCUT2_IF_I_LEFT}
      />
      <Composition
        id="WebtoonIfILeft"
        component={AnimeListicle}
        durationInFrames={animeDuration(WEBTOON_IF_I_LEFT)}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={WEBTOON_IF_I_LEFT}
      />
      <Composition
        id="ChatGuessIfILeft"
        component={ChatGuessReel}
        durationInFrames={guessDuration(QUIZGUESS_IF_I_LEFT)}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={QUIZGUESS_IF_I_LEFT}
      />
      <Composition
        id="ShowGuessIfILeft"
        component={ShowGuessReel}
        durationInFrames={guessDuration(QUIZGUESS_IF_I_LEFT)}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={QUIZGUESS_IF_I_LEFT}
      />
      <Composition
        id="NoteGuessIfILeft"
        component={NoteGuessReel}
        durationInFrames={guessDuration(QUIZGUESS_IF_I_LEFT)}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={QUIZGUESS_IF_I_LEFT}
      />
      <Composition
        id="StoryXmas"
        component={StoryReel}
        durationInFrames={storyDuration({ shots: XMAS_SHOTS })}
        fps={FPS}
        width={1080}
        height={1920}
        defaultProps={{ shots: XMAS_SHOTS, music: XMAS_MUSIC }}
      />
    </>
  );
};
