import { GlobalState } from "@/lib/GlobalState";
import type { BracketCityGame, CustomPuzzle } from "@/lib/types";
import { pb } from "@/main";
import { PencilIcon, SaveIcon, SaveOffIcon } from "lucide-react";
import posthog from "posthog-js";
import { useContext, useEffect, useMemo, useState } from "react";
import { useBeforeUnload, useParams } from "react-router";
import { Box, Button, ButtonToolbar, Center, Heading, Input, Text, useDialog, VStack } from "rsuite";
import DetailsEditor from "../Components/DetailsEditor";
import PuzzleLoadError, { type PuzzleLoadErrorType } from "@/Components/PuzzleLoadError";
import { formatDate } from "date-fns";
import parse, { parseCustomPuzzle } from "@/routes/brackets/parsePuzzle";
import BracketsPreview from "./Components/BracketsPreview";

import "@/css/Brackets.css";
import BracketsInstructions from "./Components/BracketsInstructions";

export default function BracketsCreator() {
  const [record, setRecord] = useState<CustomPuzzle | null>(null);
  const [error, setError] = useState<PuzzleLoadErrorType | null>(null);

  const [editingDetails, setEditingDetails] = useState<boolean>(false);
  const [details, setDetails] = useState({ title: "Untitled Puzzle", options: [] as string[] });
  const [saveStatus, setSaveStatus] = useState<"idle" | "unsaved" | "saving" | "saved" | "error">("idle");
  const updateDetails: typeof setDetails = (nextDetails) => {
    setDetails(nextDetails);
    setSaveStatus("unsaved");
  };

  const params = useParams();
  const dialog = useDialog();
  const { user } = useContext(GlobalState);

  const examplePuzzle = `A cus[hol["____ ho!" ⚓|land] who played spider man|tom] B[mounting e[witty remark|quip]ment|rack]et City ["t[sombrero or fedora|hat] stinks!"|pu]zzle is created.`;

  const DefaultPuzzle: BracketCityGame = useMemo(() => {
    return {
      author: "You",
      completionText: "",
      completionURL: "",
      initialPuzzle: examplePuzzle,
      puzzleDate: formatDate(new Date(), "yyyy-MM-dd"),
      puzzleSolution: "",
      shortCode: "",
      solutions: {},
      status: "published"
    };
  }, []);

  const [puzzleText, setPuzzleText] = useState<string>(examplePuzzle);
  const parsedPuzzle = useMemo(() => {
    return parse(puzzleText);
  }, [puzzleText]);
  const parsedCustomPuzzle = useMemo(() => {
    return parseCustomPuzzle(puzzleText);
  }, [puzzleText]);

  useBeforeUnload((e) => {
    if (saveStatus === "unsaved" || saveStatus === "saving" || saveStatus === "error") {
      e.preventDefault();
      e.returnValue = "";
    }
  });

  useEffect(() => {
    document.title = "Create Custom Bracket City - Glyph";
    document.getElementById("favicon-svg")?.setAttribute("href", `/icons/custom_crossword/favicon.svg`);

    if (params.id) {
      // Existing puzzle
      pb.collection("custom_puzzles")
        .getOne(params.id)
        .then((record) => {
          if (record.puzzle == null) {
            setRecord(record as CustomPuzzle);
            setSaveStatus("unsaved");
          } else {
            setRecord(record as CustomPuzzle);
            setDetails({ title: record.title, options: record.public ? ["public"] : [] });
            const puzzle = record.puzzle as BracketCityGame;
            setPuzzleText(puzzle.editorText ?? (puzzle.puzzleSolution || puzzle.initialPuzzle));
            setSaveStatus("saved");
          }
        })
        .catch((err) => {
          console.error(err);
          setError(err?.toString().includes("404") ? "NOT_FOUND" : "NETWORK_ERROR");
        });
    } else {
      setError("NOT_FOUND");
    }
  }, []);

  async function save() {
    if (saveStatus === "saving") return;
    if (!record) return;
    if (!user || !pb.authStore.isValid) {
      return;
    }
    if (Object.keys(parsedCustomPuzzle.solutions).length === 0) {
      dialog.alert("Your puzzle must have at least one clue. Check the instructions for how to add one.");
      return;
    }
    const customPuzzles = pb.collection("custom_puzzles");
    const puzzle = {
      ...DefaultPuzzle,
      ...parsedCustomPuzzle,
      editorText: puzzleText
    };
    const newRecord = {
      author: user.id,
      title: details.title?.substring(0, 35) || "Untitled Bracket City",
      puzzle,
      public: details.options.includes("public"),
      shape: null
    };
    setSaveStatus("saving");
    posthog.capture("save_custom_puzzle", { puzzleId: record.id, public: newRecord.public, type: "brackets" });
    customPuzzles
      .update(record.id, newRecord)
      .then(() => {
        setSaveStatus("saved");
      })
      .catch(() => {
        setSaveStatus("error");
      });
  }

  if (error) {
    return <PuzzleLoadError errorType={error} />;
  }

  return (
    <Box width={"min(100%, 800px)"} margin={"0 auto"}>
      <VStack spacing={10}>
        <Center width={"100%"}>
          <VStack spacing={10} width={"100%"}>
            <BracketsInstructions />
            <Input
              value={puzzleText}
              onChange={(value) => {
                setPuzzleText(value);
                setSaveStatus("unsaved");
              }}
              width={"100%"}
              height={"150px"}
              resize={"none"}
              as="textarea"
              placeholder="Start with a sentence"
            />
            <Heading level={6}>Preview</Heading>
            <Box className="brackets" width={"100%"}>
              <BracketsPreview puzzle={parsedPuzzle} />
            </Box>
            <Box width={"100%"}>
              <Heading level={6}>Solution</Heading>
              <Text size="md">{parsedCustomPuzzle.puzzleSolution}</Text>
            </Box>
          </VStack>
        </Center>

        <ButtonToolbar width={"100%"} justifyContent={"center"}>
          <Button
            startIcon={<PencilIcon />}
            onClick={() => {
              setEditingDetails(true);
            }}
          >
            Details
          </Button>
          <Button
            startIcon={<SaveIcon />}
            appearance="primary"
            color={saveStatus === "unsaved" ? "blue" : undefined}
            onClick={save}
            loading={saveStatus === "saving"}
            disabled={saveStatus === "saved"}
          >
            Save
          </Button>
        </ButtonToolbar>
        <Text width={"100%"} align="center">
          {saveStatus === "error" && (
            <Text color={"red"}>
              <SaveOffIcon /> Failed to save changes
            </Text>
          )}
        </Text>
      </VStack>
      <DetailsEditor open={editingDetails} setOpen={setEditingDetails} details={details} setDetails={updateDetails} />
    </Box>
  );
}
