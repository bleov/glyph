import CountUp from "@/Components/React-Bits/CountUp";
import type { YearInReviewResponse } from "@/lib/types";
import { ArrowRightIcon } from "lucide-react";
import { Button, Text, VStack } from "rsuite";

export default function TimeScreen({ data, onNext }: { data: YearInReviewResponse; onNext: () => void }) {
  const minutes = data.userTotalCrosswordTime / 60;
  const hours = minutes / 60;

  return (
    <VStack spacing={16} alignItems={"center"}>
      <Text size={"lg"}>You've spent</Text>
      <CountUp
        from={0}
        to={Math.floor(minutes)}
        mode="count"
        easing="easeOut"
        format="standard"
        separator=","
        prefix=""
        suffix=""
        direction="up"
        duration={2.5}
        delay={0}
        trigger="view"
        className="count-up-text"
        style={{ fontSize: "4rem", fontWeight: 700, lineHeight: "4rem" }}
      />
      <VStack spacing={4} align={"center"}>
        <Text size={"md"}>Minutes solving crosswords this year</Text>
        <Text size={"md"}>
          {/* yes, it's technically always "over" */}
          That's {hours - Math.floor(hours) > 0.25 ? "over" : "about"}{" "}
          <strong>
            <CountUp from={0} to={Math.floor(hours)} duration={2.5} easing="easeOut" className="count-up-text" /> hour
            {Math.floor(hours) === 1 ? "" : "s"}
          </strong>
        </Text>
      </VStack>
      <Button appearance="primary" size="lg" endIcon={<ArrowRightIcon />} onClick={onNext}>
        Next
      </Button>
    </VStack>
  );
}
