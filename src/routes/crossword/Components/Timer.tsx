import posthog from "posthog-js";
import { useContext, useEffect, useState, type Dispatch, type SetStateAction } from "react";
import { useStopwatch } from "react-timer-hook";
import { HStack, Text } from "rsuite";
import { PauseIcon } from "lucide-react";

import type { Crossword } from "@/lib/types";
import { CrosswordAppState } from "../state";
import { saveLocalPuzzleData } from "../storage";

interface TimerProps {
  onPause: () => void;
  running: boolean;
  setTime: (time: [number, number]) => void;
  puzzle: Crossword;
  restoredTime?: number;
  isPaused: boolean;
  setPaused: Dispatch<SetStateAction<boolean>>;
}

export default function Timer({ onPause, running, setTime, puzzle, restoredTime, isPaused, setPaused }: TimerProps) {
  const [restoredTimeDate] = useState(() => {
    const date = new Date();
    date.setSeconds(date.getSeconds() + (restoredTime || 0));
    return date;
  });
  const { seconds, minutes, start, pause, totalSeconds, totalMilliseconds } = useStopwatch({
    autoStart: false,
    interval: 100,
    offsetTimestamp: restoredTimeDate
  });

  useEffect(() => {
    if ("timerEvent" in window) {
      // @ts-ignore
      window.timerEvent(totalMilliseconds);
    }
  }, [totalMilliseconds]);

  const { type, options } = useContext(CrosswordAppState);

  useEffect(() => {
    if (running) {
      start();
    } else {
      pause();
    }
  }, [running]);

  useEffect(() => {
    setTime([minutes, seconds]);
    void saveLocalPuzzleData(puzzle.id, "time", totalSeconds).catch(console.error);
  }, [minutes, seconds]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (type === "daily") return; // overlaps with rebus shortcut
        if (e.repeat) return;
        e.preventDefault();
        if (isPaused) {
          setPaused(false);
          return;
        }
        onPause();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onPause, isPaused, setPaused, type]);

  return (
    <HStack className="timer" justifyContent={"center"} spacing={0}>
      <Text className="timer-text">
        {minutes}:{seconds.toString().padStart(2, "0")}
      </Text>
      {!options.includes("hardcore") && (
        <PauseIcon
          className="timer-icon"
          onClick={() => {
            posthog.capture("manual_pause", {
              time: `${minutes}:${seconds.toString().padStart(2, "0")}`,
              puzzle: puzzle.id,
              keyboardActivated: false
            });
            onPause();
          }}
        />
      )}
    </HStack>
  );
}
