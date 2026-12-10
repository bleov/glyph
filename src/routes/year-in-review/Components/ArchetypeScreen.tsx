import FlipCard from "@/Components/React-Bits/FlipCard";
import type { YearInReviewResponse } from "@/lib/types";
import { useMemo, useState } from "react";
import { HStack, Text, VStack } from "rsuite";
import { motion } from "motion/react";
import posthog from "posthog-js";
import { formatDuration } from "@/lib/formatting";

function ArchetypeCard({ backImg, onFlipChange }: { backImg: string; onFlipChange?: (revealed: boolean) => void }) {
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
      onFlipChange={onFlipChange}
    />
  );
}

type ActivityArchetype = "retriever" | "bloodhound";
type TimeArchetype = "dove" | "nightingale";
type ExtraArchetype = "owl" | "beaver" | "cheetah" | "fox" | "dolphin";
type Archetype = ActivityArchetype | TimeArchetype | ExtraArchetype;

function getArchetypeStatistic(archetype: Archetype, data: YearInReviewResponse) {
  const competitiveCompletions = data.userCompleteMinis + data.userCompleteMidis + data.userCompleteDailies;
  const casualCompletions = data.userCompleteConnections + data.userCompleteStrands + data.userCompleteBrackets + data.userCompleteWordles;
  const totalCompletions = competitiveCompletions + casualCompletions;

  switch (archetype) {
    case "retriever":
      return `${totalCompletions === 0 ? 0 : Math.round((casualCompletions / totalCompletions) * 100)}% casual`;
    case "bloodhound":
      return `${totalCompletions === 0 ? 0 : Math.round((competitiveCompletions / totalCompletions) * 100)}% competitive`;
    case "dove":
      return `${data.userSolveTimes.before10AM} puzzles before 10 AM`;
    case "nightingale":
      return `${data.userSolveTimes.after6PM} puzzles after 6 PM`;
    case "owl":
      return `${data.userArchivePuzzlesSolved} archive puzzles solved`;
    case "beaver":
      return `${data.userCustomPuzzlesCreated} custom puzzles created`;
    case "cheetah":
      return `${formatDuration(data.userFastestCrosswordTime)} fastest solve`;
    case "fox":
      return "All games played";
    case "dolphin":
      return `${data.userActiveDays.length} active days`;
  }
}

export default function ArchetypeScreen({ data }: { data: YearInReviewResponse }) {
  const [revealed, setRevealed] = useState(false);
  const [revealedArchetypes, setRevealedArchetypes] = useState<Set<Archetype>>(() => new Set());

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
          <VStack key={archetype} spacing={8} alignItems={"center"}>
            <ArchetypeCard
              backImg={`/images/archetypes/card-${archetype}.webp`}
              onFlipChange={(isRevealed) => {
                if (isRevealed) {
                  posthog.capture("year-in-review-archetype-revealed", { archetype });
                  setRevealed(true);
                }
                setRevealedArchetypes((previous) => {
                  const next = new Set(previous);
                  if (isRevealed) next.add(archetype);
                  else next.delete(archetype);
                  return next;
                });
              }}
            />
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: revealedArchetypes.has(archetype) ? 1 : 0 }}
              transition={{ duration: 0.5, delay: revealedArchetypes.has(archetype) ? 0.5 : 0 }}
              aria-hidden={!revealedArchetypes.has(archetype)}
            >
              <Text muted size={"md"}>
                {getArchetypeStatistic(archetype, data)}
              </Text>
            </motion.div>
          </VStack>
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
