import type { YearInReviewResponse } from "@/lib/types";
import { ArrowRightIcon } from "lucide-react";
import { useMemo } from "react";
import { Button, Heading, Stat, Text, VStack } from "rsuite";

export default function CrosswordScreen({ data, onNext }: { data: YearInReviewResponse; onNext: () => void }) {
  return (
    <VStack spacing={16} alignItems={"center"}>
      <Heading level={2}>You've spent</Heading>
      <Text size={"xl"} fontWeight={"bold"}>
        {data.userTotalCrosswordTime.toLocaleString()}
      </Text>
      <Button appearance="primary" endIcon={<ArrowRightIcon />} onClick={onNext}>
        Next
      </Button>
    </VStack>
  );
}
