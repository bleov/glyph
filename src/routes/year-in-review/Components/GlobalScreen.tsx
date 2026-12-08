import CountUp from "@/Components/React-Bits/CountUp";
import type { YearInReviewResponse } from "@/lib/types";
import { ArrowRightIcon } from "lucide-react";
import { Button, Text, VStack } from "rsuite";

export default function GlobalScreen({ data, onNext }: { data: YearInReviewResponse; onNext: () => void }) {
  const minutes = data.globalTotalCrosswordTime / 60;
  const hours = minutes / 60;
  const days = hours / 24;

  return (
    <VStack spacing={16} align={"center"}>
      <Text size={"lg"}>In total, Glyph users spent</Text>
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
      <VStack spacing={8} align={"center"}>
        <Text size={"md"}>Minutes solving crosswords</Text>
        <Text size={"md"}>
          That's {hours - Math.floor(hours) > 0.25 ? "over" : "about"}{" "}
          <strong>
            <CountUp from={0} to={Math.floor(hours)} duration={2.5} easing="easeOut" className="count-up-text" /> hour
            {Math.floor(hours) === 1 ? "" : "s"}
          </strong>{" "}
          or
          <strong>
            {" "}
            <CountUp from={0} to={Math.floor(days)} duration={2.5} easing="easeOut" className="count-up-text" /> day
            {Math.floor(days) === 1 ? "" : "s"}
          </strong>
          , and you make up <strong>{Math.floor((data.userTotalCrosswordTime / data.globalTotalCrosswordTime) * 100)}%</strong> of that
          total
        </Text>
        <Text size={"md"}>
          The most popular game was <strong>{data.globalMostPopularGame.name}</strong> with{" "}
          <strong>{data.globalMostPopularGame.completions.toLocaleString()}</strong> total solves
        </Text>
      </VStack>

      <Button appearance="primary" size="lg" endIcon={<ArrowRightIcon />} onClick={onNext}>
        Next
      </Button>
    </VStack>
  );
}
