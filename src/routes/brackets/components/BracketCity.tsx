import type { BracketCityGame } from "@/lib/types";
import { Box, Button, Content, Footer, Header, HStack, Input, Loader, Text, useDialog, VStack } from "rsuite";
import parse, { buildActivePuzzle, type BracketCityNode } from "../parsePuzzle";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type Dispatch, type RefObject, type SetStateAction } from "react";
import localforage from "localforage";
import posthog from "posthog-js";
import { pb } from "@/main";
import usePersistence from "@/lib/usePersistence";
import { getVariants } from "../data/variants";
import BracketsResults from "./BracketCityResults";
import BracketCityLeaderboard from "./BracketCityLeaderboard";
import events from "@/lib/events";

export interface PuzzleContextType {
  activePeeks: string[];
  setActivePeeks: Dispatch<SetStateAction<string[]>>;
  bank: string[];
  setBank: Dispatch<SetStateAction<string[]>>;
  hintsUsedRef: RefObject<number>;
  puzzleData: BracketCityGame;
  incorrectAnswers: number;
  lastCorrect: string | null;
  setLastCorrect: Dispatch<SetStateAction<string | null>>;
  highlight: { start: number; end: number } | null;
}

const PuzzleContext = createContext<PuzzleContextType | null>(null);

export default function BracketCity({ data, puzzleType }: { data: BracketCityGame; puzzleType: "daily" | "archive" | "custom" }) {
  const [answer, setAnswer] = useState("");
  const [bank, setBank] = useState<string[]>([]);
  const [lastCorrect, setLastCorrect] = useState<string | null>(null);
  const [activePeeks, setActivePeeks] = useState<string[]>([]);
  const [incorrectAnswers, setIncorrectAnswers] = useState<number>(0);
  const [incorrectBannerShown, setIncorrectBannerShown] = useState(false);
  const [loading, setLoading] = useState(true);
  const hintsUsedRef = useRef<number>(0);
  const [today] = useState(() => new Date());
  const [modalState, setModalState] = useState<"leaderboard" | "results" | null>(null);
  const saveReadyRef = useRef(false);
  const recordIdRef = useRef<string | null>(null);

  const { puzzle: activePuzzleString, highlight } = buildActivePuzzle(data.initialPuzzle, data.solutions, bank, lastCorrect);
  const activePuzzle = parse(activePuzzleString);

  const complete = activePuzzle.length === 1;

  function checkAnswer(answer: string) {
    const variants = getVariants(answer);

    let isCorrect = false;
    let correctAnswerClue: [string, string] | undefined;
    for (const variant of variants) {
      const answerClue = Object.entries(data.solutions).find(([, val]) => val.toLowerCase() === variant);
      if (answerClue && activePuzzleString.includes(`[${answerClue[0]}]`)) {
        correctAnswerClue = answerClue;
        isCorrect = true;
        break;
      }
    }
    events.capture(isCorrect ? "brackets_guess_correct" : "brackets_guess_incorrect", {
      puzzleId: data.shortCode
    });

    const incorrect = () => {
      setIncorrectAnswers((prev) => prev + 1);
      setIncorrectBannerShown(true);
      setAnswer("");
    };

    if (isCorrect) {
      setIncorrectBannerShown(false);
      setBank((prev) => [...prev, correctAnswerClue![1].toLowerCase()]);
      setLastCorrect(correctAnswerClue![0]);
      setAnswer("");
    } else {
      incorrect();
    }
  }

  const puzzleContextValue: PuzzleContextType = {
    activePeeks,
    setActivePeeks,
    puzzleData: data,
    bank,
    setBank,
    hintsUsedRef,
    incorrectAnswers,
    lastCorrect,
    setLastCorrect,
    highlight
  };
  const save = useMemo(
    () => ({
      activePeeks,
      hintsUsed: hintsUsedRef.current,
      bank,
      incorrectAnswers,
      lastCorrect
    }),
    [activePeeks, bank, incorrectAnswers, lastCorrect]
  );
  const { cloudLoad, cloudSave, localSave } = usePersistence({
    stateCollection: "brackets_state",
    gameId: "brackets",
    puzzleId: data.shortCode,
    puzzleDate: data.puzzleDate,
    saveData: save,
    isComplete: complete
  });

  const submitScore = useCallback(() => {
    if (!pb.authStore.isValid) return;
    const user = pb.authStore.record;
    if (!user) return;

    const leaderboard = pb.collection("brackets_leaderboard");
    const record = {
      user: user.id,
      puzzle_id: data.shortCode,
      puzzle_date: data.puzzleDate,
      peek_count: save.activePeeks.length,
      hint_count: save.hintsUsed,
      incorrect_count: save.incorrectAnswers
    };
    void leaderboard
      .create(record)
      .then(() => {
        events.capture("brackets_submitted", { puzzleId: data.shortCode, puzzleType });
      })
      .catch(() => {});
    posthog.capture("brackets_leaderboard_submit");
  }, [data.shortCode, data.puzzleDate, puzzleType, save]);

  useEffect(() => {
    cloudLoad()
      .then((recordId) => {
        recordIdRef.current = recordId || null;
        localforage
          .getItem(`brackets-${data.shortCode}`)
          .then((saved: any) => {
            if (saved) {
              setActivePeeks(saved.activePeeks);
              hintsUsedRef.current = saved.hintsUsed;
              setBank(saved.bank);
              setIncorrectAnswers(saved.incorrectAnswers);
              setLastCorrect(saved.lastCorrect ?? null);
            }
            setTimeout(() => {
              saveReadyRef.current = true;
              setLoading(false);
            }, 50);
          })
          .catch(() => {
            setTimeout(() => {
              saveReadyRef.current = true;
              setLoading(false);
            }, 50);
          });
      })
      .catch((err) => {
        console.error(err);
        setTimeout(() => {
          saveReadyRef.current = true;
          setLoading(false);
        }, 50);
      });
  }, [data.shortCode]);

  useEffect(() => {
    if (!saveReadyRef.current || loading) return;
    localSave(save).catch(console.error);
  }, [save, loading, localSave]);

  useEffect(() => {
    if (!saveReadyRef.current) return;
    void cloudSave(recordIdRef.current).then((recordId) => {
      if (recordId) recordIdRef.current = recordId;
    });
  }, [save, cloudSave]);

  useEffect(() => {
    if (complete) {
      submitScore();
      posthog.capture("brackets_complete", { puzzleId: data.shortCode });
    }
  }, [complete, submitScore, data.shortCode]);

  useEffect(() => {
    if (complete && saveReadyRef.current) {
      events.capture("brackets_completed", { puzzleId: data.shortCode, puzzleType });
    }
  }, [complete, data.shortCode, puzzleType]);

  if (loading) {
    return <Loader center />;
  }

  return (
    <>
      <Header>
        <HStack justify={"space-between"}>
          <HStack spacing={5}>
            <Text weight="bold" size={"md"} display={"inline-block"}>
              {today.toLocaleDateString()}
            </Text>
          </HStack>
          <Text size={"md"}>{data.author}</Text>
        </HStack>
      </Header>
      <Content className="puzzle">
        <PuzzleContext.Provider value={puzzleContextValue}>
          {complete && (
            <Text display={"inline"} fontWeight={"bold"} className="puzzle-node">
              {data.completionText + " "}
            </Text>
          )}
          <Puzzle puzzle={activePuzzle} />
        </PuzzleContext.Provider>
        <Box className="input-form">
          {complete ? (
            <>
              <Text className="input-label">Congratulations!</Text>
              <Button
                className="input-submission"
                onClick={() => {
                  setModalState("results");
                }}
              >
                View Results
              </Button>
            </>
          ) : (
            <>
              <Text className="input-label">Answer</Text>
              <HStack>
                <form
                  style={{ display: "contents" }}
                  onSubmit={(e) => {
                    e.preventDefault();
                    checkAnswer(answer.toLowerCase().trim());
                  }}
                >
                  <Input
                    placeholder="type any answer..."
                    className="input-element"
                    value={answer}
                    autoComplete="off"
                    onChange={(value) => {
                      setAnswer(value);
                      if (incorrectBannerShown) setIncorrectBannerShown(false);
                    }}
                  ></Input>
                  <Button type="submit" className="input-submission">
                    [enter]
                  </Button>
                </form>
              </HStack>
            </>
          )}
        </Box>
      </Content>
      <Footer>
        {incorrectBannerShown && <Box className="incorrect-modal">Incorrect!</Box>}
        {bank.length > 0 && <Text className="bank-label">Answer Bank: </Text>}
        <VStack className="bank">
          {bank.toReversed().map((item) => {
            const clueObject = Object.entries(data.solutions).find(([, val]) => val.toLowerCase() === item);

            if (!clueObject) return null;
            const [clue, solution] = clueObject;

            return (
              <Box className="bank-item" key={clue + solution}>
                <HStack>
                  <Text>[{clue}] = </Text>
                  <Text className="highlighted-bank-item">{solution}</Text>
                </HStack>
              </Box>
            );
          })}
        </VStack>
      </Footer>
      <BracketsResults
        open={modalState === "results"}
        onClose={() => setModalState(null)}
        onOpenLeaderboard={() => setModalState("leaderboard")}
        data={data}
      />
      <BracketCityLeaderboard
        open={modalState === "leaderboard"}
        setOpen={(open) => setModalState(open ? "leaderboard" : "results")}
        puzzleData={data}
      />
    </>
  );
}

function Puzzle({ puzzle }: { puzzle: BracketCityNode[] }) {
  const context = useContext(PuzzleContext);
  const dialog = useDialog();

  if (!context) throw new Error("No context provider");

  const { activePeeks, setActivePeeks, puzzleData, bank, setBank, hintsUsedRef, highlight, setLastCorrect } = context;

  return puzzle.map((node, index) => {
    if (!Array.isArray(node)) {
      const startIndex = highlight ? Math.max(0, highlight.start - node.start) : 0;
      const endIndex = highlight ? Math.min(node.text.length, highlight.end - node.start) : 0;

      const text = node.text;

      return (
        <Text className="puzzle-node" key={index}>
          {endIndex > startIndex ? (
            <>
              {text.slice(0, startIndex)}
              <span className="last-correct">{text.slice(startIndex, endIndex)}</span>
              {text.slice(endIndex)}
            </>
          ) : (
            text
          )}
          {activePeeks.includes(text) && <span> ({puzzleData.solutions[text][0].toUpperCase()})</span>}
        </Text>
      );
    }

    const clue = node.length === 1 && !Array.isArray(node[0]) ? node[0].text : null;

    return (
      <Text
        key={index}
        className={`puzzle-node ${clue !== null ? "active-node" : ""}`}
        onClick={async () => {
          if (clue === null) return;
          const value = clue;
          const solution = puzzleData.solutions[value];

          if (!activePeeks.includes(value)) {
            if (!(await dialog.confirm("You sure you want to peek at the first letter of this answer?", { title: "Peek?" }))) return;

            events.capture("brackets_peek", { puzzleId: puzzleData.shortCode, clue: value });
            setActivePeeks([...activePeeks, value]);
            return;
          }

          if (!(await dialog.confirm("You sure you want to reveal this answer?", { title: "Reveal Word?" }))) return;
          events.capture("brackets_reveal", { puzzleId: puzzleData.shortCode, clue: value });
          setBank([...bank, solution.toLowerCase()]);

          setLastCorrect(clue);

          hintsUsedRef.current++;
        }}
      >
        [<Puzzle key={index} puzzle={node} />]
      </Text>
    );
  });
}
