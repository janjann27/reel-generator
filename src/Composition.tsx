import { Composition } from "remotion";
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
    </>
  );
};
