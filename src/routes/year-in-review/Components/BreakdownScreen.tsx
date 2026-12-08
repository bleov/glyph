import type { YearInReviewResponse } from "@/lib/types";
import { Button, Heading, HStack, Text, VStack } from "rsuite";
import { motion } from "motion/react";
import { ArrowRightIcon } from "lucide-react";

export default function BreakdownScreen({ data, onNext }: { data: YearInReviewResponse; onNext: () => void }) {
  const distribution: Record<string, number> = {
    "The Mini": data.userCompleteMinis,
    "The Midi": data.userCompleteMidis,
    "The Daily": data.userCompleteDailies,
    Connections: data.userCompleteConnections,
    Wordle: data.userCompleteWordles,
    Strands: data.userCompleteStrands,
    "Minute Cryptic": data.userCompleteCryptics,
    "Bracket City": data.userCompleteBrackets
  };

  let sortable: [string, number][] = [];
  for (var game in distribution) {
    sortable.push([game, distribution[game]]);
  }

  sortable.sort(function (a, b) {
    return b[1] - a[1];
  });

  let sortedDistribution: Record<string, number> = {};
  sortable.forEach(function (item) {
    sortedDistribution[item[0]] = item[1];
  });

  return (
    <VStack spacing={16} align={"center"}>
      <VStack spacing={0} align={"center"}>
        <Heading level={2}>Your Favorite Games</Heading>
        <Text muted>(number of solves)</Text>
      </VStack>

      <VStack style={{ width: "100%", fontSize: "0.925rem" }}>
        {Object.entries(sortedDistribution ?? {}).map(([game, count]) => (
          <HStack style={{ width: "85%" }} key={game}>
            <span style={{ width: 105, flexShrink: 0, textAlign: "right" }}>{game}</span>
            <motion.div
              className="bar"
              initial={{ width: 0 }}
              animate={{
                width: Math.min((count / Math.max(...Object.values(sortedDistribution))) * 100, 73) + "%"
              }}
              transition={{ duration: 2, ease: "backOut", delay: 0.1 * Object.keys(sortedDistribution).findIndex((x) => x == game) }}
            >
              {count}
            </motion.div>
          </HStack>
        ))}
      </VStack>
      <Text size={"md"}>
        You completed <strong>{data.userCompleteCrosswords.toLocaleString()}</strong> crossword
        {data.userCompleteCrosswords === 1 ? "" : "s"} this year, more than{" "}
        <strong>{Math.floor(data.userCrosswordCompletionPercentile)}%</strong> of other players.
      </Text>
      <Button appearance="primary" size="lg" endIcon={<ArrowRightIcon />} onClick={onNext}>
        Next
      </Button>
    </VStack>
  );
}
