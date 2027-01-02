import type { typedArchiveResponse, BracketCityGame } from "@/lib/types";
import { pb } from "@/main";
import posthog from "posthog-js";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router";
import { Container, Content, Loader } from "rsuite";
import BracketCity from "./components/BracketCity";
import "@/css/Brackets.css";
import ArchivePage from "@/Components/ArchivePage";
import PuzzleLoadError, { type PuzzleLoadErrorType } from "@/Components/PuzzleLoadError";
import type { CustomPuzzlesResponse } from "@/lib/pb-types";
import { formatDate } from "date-fns";
import events from "@/lib/events";

export default function App({ custom = false }: { custom?: boolean }) {
  const [data, setData] = useState<BracketCityGame | null>(null);
  const [error, setError] = useState<PuzzleLoadErrorType | null>(null);

  const params = useParams();
  const isArchive = params.date && params.date === "archive";

  useEffect(() => {
    document.title = "Bracket City – Glyph";
    document.getElementById("favicon-ico")?.setAttribute("href", `/icons/brackets/favicon.ico`);
    document.getElementById("favicon-svg")?.setAttribute("href", `/icons/brackets/favicon.svg`);
    document.getElementById("apple-touch-icon")?.setAttribute("href", `/icons/brackets/apple-touch-icon.png`);
    document.getElementById("site-manifest")?.setAttribute("href", `/pwa/brackets.webmanifest`);
  }, []);

  const fetchData = useCallback(async () => {
    if (custom) {
      if (params.id) {
        pb.collection("custom_puzzles")
          .getOne<CustomPuzzlesResponse<BracketCityGame>>(params.id)
          .then((record) => {
            const newData = record.puzzle;

            if (!newData) {
              setError("CORRUPTED");
              console.error("No puzzle data found for custom puzzle");
              return;
            }

            newData.shortCode = record.id.toString();
            newData.author = `"${record.title}"`;
            newData.completionURL = "";
            newData.puzzleDate = formatDate(record.updated, "yyyy-MM-dd");
            setData(newData);
            posthog.capture("load_custom_brackets");
          })
          .catch((err) => {
            console.error(err);
            setError(err?.toString().includes("404") ? "NOT_FOUND" : "NETWORK_ERROR");
          });
      }
    } else {
      try {
        if (params.date === "today") {
          const todayData = await pb.send("/api/today/brackets", {
            method: "GET"
          });
          setData(todayData);
          posthog.capture("load_brackets");
          events.capture("open_daily_puzzle", { puzzleId: todayData.shortCode, type: "brackets" });
        } else if (!isArchive) {
          const archiveData = await pb.collection("archive").getFirstListItem<typedArchiveResponse>(
            pb.filter("publication_date = {:date}", {
              date: params.date
            }),
            { fields: "brackets" }
          );
          if (archiveData.brackets !== null) {
            setData(archiveData.brackets as unknown as BracketCityGame);
            posthog.capture("load_archive_brackets");
            events.capture("open_archive_puzzle", { puzzleId: archiveData.brackets?.shortCode, type: "brackets" });
          } else {
            setError("NOT_ARCHIVED");
          }
        }
      } catch (err) {
        console.error(err);
        if (params.date === "today" && err?.toString().includes("404")) {
          setError("NOT_ARCHIVED");
        } else if (err?.toString().includes("404")) {
          setError("NOT_FOUND");
        } else {
          setError("NETWORK_ERROR");
        }
      }
    }
  }, [params.date, isArchive, params.today]);

  useEffect(() => {
    if (!data) {
      fetchData();
    }
  }, [data, fetchData]);

  if (error) {
    return <PuzzleLoadError errorType={error} />;
  }

  if (isArchive) {
    return <Content className="archive-container">{<ArchivePage type="brackets" />}</Content>;
  }

  return (
    <Container className="brackets" fontFamily={"monospace"}>
      {data ? (
        <BracketCity data={data} puzzleType={custom ? "custom" : params.date === "today" ? "daily" : "archive"} />
      ) : (
        <Loader center />
      )}
    </Container>
  );
}
