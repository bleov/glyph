import { fireworks, realistic, stars } from "@/lib/confetti";
import { HeartIcon, PartyPopperIcon } from "lucide-react";
import posthog from "posthog-js";
import { useEffect, useRef, useState } from "react";
import { Button, Text, VStack } from "rsuite";

export default function FinishScreen() {
  const lastConfettiFn = useRef(0);
  const [celebrations, setCelebrations] = useState(0);

  useEffect(() => {
    posthog.capture("year-in-review-complete");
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
            You've celebrated <strong>{celebrations.toLocaleString()}</strong> times!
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
        }}
      >
        Celebrate
      </Button>
    </VStack>
  );
}
