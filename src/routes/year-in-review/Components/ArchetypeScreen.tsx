import FlipCard from "@/Components/React-Bits/FlipCard";
import type { YearInReviewResponse } from "@/lib/types";
import { useMemo, useRef, useState } from "react";
import { HStack, Text, VStack } from "rsuite";
import { motion } from "motion/react";
import posthog from "posthog-js";

function ArchetypeCard({ backImg, onReveal }: { backImg: string; onReveal?: () => void }) {
  const revealedRef = useRef(false);

  return (
    <FlipCard
      front={<img src={"/images/archetypes/card-back.webp"} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
      back={<img src={backImg} alt="" style={{ width: "100%", height: "100%", objectFit: "cover" }} />}
      axis="y"
      flipOnClick
      draggable
      dragDistance={0}
      tilt
      tiltMax={12}
      glare
      glareOpacity={0.1}
      hoverScale={1.03}
      perspective={1100}
      stiffness={170}
      damping={20}
      width={300}
      height={400}
      radius={18}
      background="#27272a"
      color="#f5f5f5"
      shadow
      shadowColor="#000000"
      shadowOpacity={0.35}
      onFlipChange={() => {
        if (!revealedRef.current) {
          revealedRef.current = true;
          onReveal?.();
        }
      }}
    />
  );
}

type ActivityArchetype = "retriever" | "bloodhound";
type TimeArchetype = "dove" | "nightingale" | "sparrow";
type ExtraArchetype = "owl" | "beaver" | "cheetah" | "fox" | "dolphin";
type Archetype = ActivityArchetype | TimeArchetype | ExtraArchetype;

export default function ArchetypeScreen({ data }: { data: YearInReviewResponse }) {
  const [revealed, setRevealed] = useState(false);

  const archetypes: Archetype[] = useMemo(() => {
    const result: Archetype[] = [];

    // Activity Archetype
    const competitiveCompletions = data.userCompleteMinis + data.userCompleteMidis + data.userCompleteDailies;
    const casualCompletions =
      data.userCompleteConnections + data.userCompleteStrands + data.userCompleteBrackets + data.userCompleteWordles;

    console.log(competitiveCompletions, casualCompletions);

    if (competitiveCompletions > casualCompletions) {
      result.push("bloodhound");
    } else {
      result.push("retriever");
    }

    // Time Archetype
    if (data.userSolveTimes.midday >= data.userSolveTimes.after6PM + data.userSolveTimes.before10AM) {
      // sparrow removed
    } else if (data.userSolveTimes.before10AM > data.userSolveTimes.after6PM) {
      result.push("dove");
    } else {
      result.push("nightingale");
    }

    // Extra Archetype
    const extraPool: ExtraArchetype[] = [];

    // order matters
    if (data.userTriedAllGames) {
      extraPool.push("fox");
    }
    if (data.userCustomPuzzlesCreated >= 5) {
      extraPool.push("beaver");
    }
    if (data.userArchivePuzzlesSolved >= 35) {
      extraPool.push("owl");
    }
    if (data.userFastestCrosswordTime <= 20 && data.userFastestCrosswordTime !== -1 && data.userFastestCrosswordTime !== 0) {
      extraPool.push("cheetah");
    }
    if (data.userActiveDays.length >= 250) {
      extraPool.push("dolphin");
    }

    if (extraPool.length > 1 && !result.includes("dove") && !result.includes("nightingale")) {
      result.push(extraPool[extraPool.length - 2]);
    }
    if (extraPool.length > 0) {
      result.push(extraPool[extraPool.length - 1]);
    }

    return result;
  }, [data]);

  return (
    <VStack spacing={16} alignItems={"center"} className="archetype-screen">
      <Text size={"xl"}>Your spirit animal{archetypes.length > 1 ? "s" : ""}</Text>
      <HStack spacing={32} wrap justify={"center"}>
        {archetypes.map((archetype) => (
          <ArchetypeCard
            key={archetype}
            backImg={`/images/archetypes/card-${archetype}.webp`}
            onReveal={() => {
              posthog.capture("year-in-review-archetype-revealed", { archetype });
              setRevealed(true);
            }}
          />
        ))}
      </HStack>
      <motion.div initial={{ opacity: 1 }} animate={{ opacity: revealed ? 0 : 1 }} transition={{ duration: 0.5 }}>
        <Text muted size={"md"}>
          Click to reveal
        </Text>
      </motion.div>
    </VStack>
  );
}
