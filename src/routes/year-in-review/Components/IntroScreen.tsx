import type { YearInReviewResponse } from "@/lib/types";
import { ArrowRightIcon } from "lucide-react";
import { useMemo } from "react";
import { Button, Heading, Stat, Text, VStack } from "rsuite";

export default function IntroScreen({ data, onNext }: { data: YearInReviewResponse; onNext: () => void }) {
  const firstXwdDate = useMemo(() => {
    if (!data.userFirstCrossword) return null;
    const date = new Date(data.userFirstCrossword.created);
    return date.toLocaleDateString("en-us", { year: "numeric", month: "long", day: "numeric" });
  }, [data.userFirstCrossword]);
  const firstXwdTime = useMemo(() => {
    if (!data.userFirstCrossword) return null;
    const date = new Date(data.userFirstCrossword.created);
    return date.toLocaleTimeString("en-us", { hour: "numeric", minute: "2-digit" });
  }, [data.userFirstCrossword]);
  const firstXwdDuration = useMemo(() => {
    if (!data.userFirstCrossword) return null;
    const duration = data.userFirstCrossword.time;
    const minutes = Math.floor(duration / 60);
    const seconds = duration % 60;
    return `${minutes > 0 ? `${minutes}m ` : ""}${seconds}s`;
  }, [data.userFirstCrossword]);

  return (
    <VStack spacing={16} alignItems={"center"}>
      {firstXwdDate && firstXwdTime && firstXwdTime ? (
        <>
          <Heading level={2}>Your First Crossword</Heading>
          <VStack spacing={4} alignItems={"center"}>
            <Text size={"lg"}>
              {firstXwdDate}, {firstXwdTime}
            </Text>
            <Text size={"md"} muted>
              {firstXwdDuration}
            </Text>
          </VStack>
        </>
      ) : (
        <VStack spacing={4} alignItems={"center"}>
          <Heading level={2}>You didn't solve any crosswords this year</Heading>
          <Text size={"md"} muted>
            Isn't that sad?
          </Text>
        </VStack>
      )}
      <Button appearance="primary" endIcon={<ArrowRightIcon />} onClick={onNext}>
        Next
      </Button>
    </VStack>
  );
}
