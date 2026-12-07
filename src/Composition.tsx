import { Composition } from "remotion";
import { StoryReel, storyDuration, FPS } from "./reels/story/StoryReel";
import { XMAS_SHOTS, XMAS_MUSIC } from "./reels/story/xmasData";
import { QuizReel, quizDuration } from "./reels/fq/QuizReel";
import { FQ_RATE_BF, FQ_RISK_LOVE } from "./reels/fq/fqData";
import { QuizQuiet, quietDuration } from "./reels/fq/QuizQuiet";
import { DoodleListicle, JEALOUS_BF, WEIRD_BF, CRY_BF, HUNGRY_BF, CRASHOUT_GF, INBED_GF, CRASHOUT_BESTIE, JOJO_GIRL, TRANSFORMER_GUY, doodleDuration } from "./reels/doodle/DoodleListicle";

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
