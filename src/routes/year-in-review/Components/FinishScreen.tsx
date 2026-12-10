import { fireworks, realistic, stars } from "@/lib/confetti";
import { pb } from "@/main";
import { HeartIcon, PartyPopperIcon } from "lucide-react";
import posthog from "posthog-js";
import { useEffect, useRef, useState } from "react";
import { Button, Text, VStack } from "rsuite";

export default function FinishScreen() {
  const lastConfettiFn = useRef(0);
  const [celebrations, setCelebrations] = useState(0);
  const [globalCelebrations, setGlobalCelebrations] = useState(0);
  const celebrationsToSubmit = useRef(0);

  useEffect(() => {
    posthog.capture("year-in-review-complete");
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      if (celebrationsToSubmit.current > 0) {
        pb.collection("celebrations").create({
          count: celebrationsToSubmit.current
        });
        celebrationsToSubmit.current = 0;
      }

      pb.collection("celebration_stats")
        .getOne("total")
        .then((record) => {
          if (record.value) {
            setGlobalCelebrations(record.value as number);
          }
        });
    }, 5_000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    pb.collection("celebration_stats")
      .getOne("total")
      .then((record) => {
        if (record.value) {
          setGlobalCelebrations(record.value as number);
        }
      });
  }, []);

  return (
    <VStack spacing={16} align={"center"}>
      <Text size={50} weight="bold" lineHeight={50}>
        2026
      </Text>
      <VStack spacing={4} align={"center"}>
        <Text size={"lg"}>That's a wrap!</Text>
        <Text size={"md"}>
          <HeartIcon /> Thanks for playing Glyph <HeartIcon />
        </Text>
        <Text size={"md"} align="center">
          You're in the top <strong>{`0.0${"0".repeat(celebrations / 100)}1%`}</strong> of cool people worldwide!
        </Text>
        {celebrations > 10 && (
          <Text size={"md"}>
            You've celebrated <strong>{celebrations.toLocaleString()}</strong> times! (
            <strong>{globalCelebrations.toLocaleString()}</strong> globally)
          </Text>
        )}
      </VStack>

      <Button
        startIcon={<PartyPopperIcon />}
        onClick={() => {
          const confettiFns = [
            () => {
              fireworks(2000);
            },
            realistic,
            stars
          ];
          const nextConfettiFn = confettiFns[lastConfettiFn.current % confettiFns.length];
          nextConfettiFn();
          lastConfettiFn.current++;
          setCelebrations((prev) => prev + 1);
          setGlobalCelebrations((prev) => prev + 1);
          celebrationsToSubmit.current++;
        }}
      >
        Celebrate
      </Button>
    </VStack>
  );
}
