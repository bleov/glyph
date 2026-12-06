import type { YearInReviewResponse } from "@/lib/types";
import { Button, Heading, HStack, Text, VStack } from "rsuite";
import { motion } from "motion/react";
import { ArrowRightIcon } from "lucide-react";

export default function BreakdownScreen({ data, onNext }: { data: YearInReviewResponse; onNext: () => void }) {
  const distribution = {
    "The Mini": data.userCompleteMinis,
    "The Midi": data.userCompleteMidis,
    "The Daily": data.userCompleteDailies,
    Connections: data.userCompleteConnections,
    Wordle: data.userCompleteWordles,
    "Minute Cryptic": data.userCompleteCryptics,
    "Bracket City": data.userCompleteBrackets
  };

  return (
    <VStack spacing={16} align={"center"}>
      <Heading level={2}>Your Favorite Games</Heading>
      <VStack style={{ width: "100%", fontSize: "0.925rem" }}>
        {Object.entries(distribution ?? {}).map(([game, count]) => (
          <HStack style={{ width: "95%" }} key={game}>
            <span style={{ width: 105, flexShrink: 0, textAlign: "right" }}>{game}</span>
            <motion.div
              className="bar"
              initial={{ width: 0 }}
              transition={{ duration: 1.5, ease: "easeOut" }}
              animate={{
                width: (count / Math.max(...Object.values(distribution))) * 100 + "%"
              }}
            >
              {count}
            </motion.div>
          </HStack>
        ))}
      </VStack>
      <Text size={"md"}>
        You completed <strong>{data.userCompleteCrosswords}</strong> crossword{data.userCompleteCrosswords === 1 ? "" : "s"} this year, more
        than <strong>{Math.floor(data.userCrosswordCompletionPercentile)}%</strong> of other players.
      </Text>
      <Button appearance="primary" size="lg" endIcon={<ArrowRightIcon />} onClick={onNext}>
        Next
      </Button>
    </VStack>
  );
}
