import type { CrypticGame } from "@/lib/types";
import CrypticClue from "./CrypticClue";
import CrypticInput from "./CrypticInput";
import { Button, ButtonToolbar, Center, Loader, Modal, Text, VStack } from "rsuite";
import { useCallback, useEffect, useRef, useState } from "react";
import { Menu, MenuDivider, MenuItem } from "@szhsin/react-menu";
import CrytpicKeyboard from "./CrypticKeyboard";
import { LightbulbIcon } from "lucide-react";
import localforage from "localforage";
import posthog from "posthog-js";
import { pb } from "@/main";
import usePersistence from "@/lib/usePersistence";
import CrypticResults from "./CrypticResults";
import CrypticLeaderboard from "./CrypticLeaderboard";
import positiveWords from "../data/positive_words.json";

export default function Cryptic({ data }: { data: CrypticGame }) {
  const length = Object.keys(data.puzzlePieces).length;
  const positiveWord = positiveWords.find((w) => w.toLowerCase() === data.answer.toLowerCase());

  const [loading, setLoading] = useState(true);
  const [entry, setEntry] = useState(new Array(length).fill(""));
  const [revealed, setRevealed] = useState(new Array(length).fill(false));
  const [hints, setHints] = useState<string[]>([]);
  const [lastInput, setLastInput] = useState<KeyboardEvent | null>(null);
  const [hintDialogType, setHintDialogType] = useState<string | null>(null);
  const [hintDialogOpen, setHintDialogOpen] = useState(false);
  const [shaking, setShaking] = useState(false);
  const [modalState, setModalState] = useState<"results" | "leaderboard" | null>(null);
  const [resultText, setResultText] = useState<string>(positiveWord ? positiveWord + "!" : "Well done!");
  const [complete, setComplete] = useState(false);
  const saveReadyRef = useRef(false);
  const recordIdRef = useRef<string | null>(null);

  const save = {
    entry,
    revealed,
    hints,
    complete
  };
  const { cloudLoad, cloudSave, localSave } = usePersistence({
    stateCollection: "cryptic_state",
    gameId: "cryptic",
    puzzleId: data.puzzleId,
    puzzleDate: data.date,
    saveData: save,
    isComplete: complete,
    cloudSaveThrottleMs: 2000
  });

  const hintTexts: Record<string, string> = {};
  for (const hint of data.hints) {
    hintTexts[hint.type] = hint.text;
  }

  function showLetter() {
    const revealedCount = revealed.filter((x) => x).length;
    if (revealedCount >= data.letterRevealOrder.length) {
      return;
    }
    setRevealed((prev) => {
      const newRevealed = [...prev];
      newRevealed[data.letterRevealOrder[revealedCount]] = true;
      return newRevealed;
    });
    setEntry((prev) => {
      const newEntry = [...prev];
      newEntry[data.letterRevealOrder[revealedCount]] = data.puzzlePieces[data.letterRevealOrder[revealedCount]].answer;
      return newEntry;
    });
    setHints((prev) => [...prev, "letter"]);
  }

  function showHint(type: string) {
    if (!hints.includes(type)) setHints((prev) => [...prev, type]);
    setHintDialogType(type);
    setHintDialogOpen(true);
  }

  function check() {
    if (!entry.every((x) => x !== "")) return;
    if (shaking) return;
    if (entry.every((x, i) => x === data.puzzlePieces[i].answer)) {
      setComplete(true);
      if (hints.length === 0 && !positiveWord) {
        setResultText("No hints!");
      }
      setModalState("results");
    } else {
      setShaking(true);
      setTimeout(() => {
        setShaking(false);
      }, 500);
    }
  }

  const submitScore = useCallback(() => {
    if (!pb.authStore.isValid) return;
    const user = pb.authStore.record;
    if (!user) return;

    const leaderboard = pb.collection("cryptic_leaderboard");
    const record = {
      user: user.id,
      puzzle_id: data.puzzleId,
      puzzle_date: data.date,
      hint_count: hints.length,
      hint_order: hints
    };
    void leaderboard.create(record).catch(() => {});
    posthog.capture("cryptic_leaderboard_submit");
  }, [data.puzzleId, data.date, hints]);

  useEffect(() => {
    if (!saveReadyRef.current) return;
    localSave(save).catch(console.error);
  }, [entry, revealed, hints, complete, data.puzzleId, loading, localSave]);

  useEffect(() => {
    cloudLoad()
      .then((recordId) => {
        recordIdRef.current = recordId || null;
        localforage
          .getItem(`cryptic-${data.puzzleId}`)
          .then((saved: any) => {
            if (saved) {
              setEntry(saved.entry);
              setHints(saved.hints);
              setRevealed(saved.revealed);
              setComplete(saved.complete);
            }
            setTimeout(() => {
              saveReadyRef.current = true;
              setLoading(false);
            }, 50);
          })
          .catch(() => {
            setLoading(false);
          });
      })
      .catch((err) => {
        console.error(err);
        setLoading(false);
      });
  }, [data.puzzleId]);

  useEffect(() => {
    if (!saveReadyRef.current) return;
    void cloudSave(recordIdRef.current).then((recordId) => {
      if (recordId) recordIdRef.current = recordId;
    });
  }, [entry, revealed, hints, complete, cloudSave]);

  useEffect(() => {
    if (complete) {
      submitScore();
      posthog.capture("cryptic_complete", { puzzleId: data.puzzleId });
    }
  }, [complete, submitScore, data.puzzleId]);

  if (loading) {
    return <Loader center />;
  }

  return (
    <>
      <VStack spacing={32} height={"100%"}>
        <CrypticClue clue={data.clue} config={data.config} hintsData={data.hints} hints={hints} />
        <CrypticInput
          entry={entry}
          setEntry={setEntry}
          revealed={revealed}
          puzzlePieces={data.puzzlePieces}
          lastInput={lastInput}
          setLastInput={setLastInput}
          shaking={shaking}
          check={check}
          config={data.config}
          complete={complete}
        />
        <ButtonToolbar alignSelf={"center"} spacing={16}>
          {complete ? (
            <Button
              onClick={() => {
                setModalState("results");
              }}
            >
              view results
            </Button>
          ) : (
            <>
              <Menu portal transition menuButton={<Button className="hints-btn">hints</Button>}>
                {data.hints.map((hint) => (
                  <MenuItem key={hint.type} onClick={() => showHint(hint.type)}>
                    show {hint.type}
                  </MenuItem>
                ))}
                <MenuDivider />
                <MenuItem onClick={showLetter}>show letter</MenuItem>
              </Menu>
              <Button disabled={!entry.every((x) => x !== "")} onClick={check}>
                check
              </Button>
            </>
          )}
        </ButtonToolbar>
        <Center width={"100%"} marginTop={"auto"}>
          <CrytpicKeyboard
            handleKeyDown={(e) => {
              setLastInput(e);
            }}
          />
        </Center>
      </VStack>
      <Modal open={hintDialogOpen} onClose={() => setHintDialogOpen(false)} size={"xs"} centered>
        <Modal.Header closeButton>
          <Modal.Title>
            <LightbulbIcon /> Hint
          </Modal.Title>
        </Modal.Header>
        <Modal.Body style={{ maxHeight: 400 }}>{hintDialogType && <Text>{hintTexts[hintDialogType]}</Text>}</Modal.Body>
      </Modal>
      <CrypticResults
        open={modalState === "results"}
        onClose={() => setModalState(null)}
        onOpenLeaderboard={() => setModalState("leaderboard")}
        data={data}
        resultText={resultText}
      />
      <CrypticLeaderboard open={modalState === "leaderboard"} onClose={() => setModalState("results")} puzzleData={data} />
    </>
  );
}
