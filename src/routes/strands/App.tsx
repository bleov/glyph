import type { StrandsGame } from "@/lib/types";
import { pb } from "@/main";
import posthog from "posthog-js";
import { useEffect, useState } from "react";
import { Content, Loader } from "rsuite";
import Strands from "./Components/Strands";
import { useParams } from "react-router";
import ArchivePage from "@/Components/ArchivePage";
import PuzzleLoadError, { type PuzzleLoadErrorType } from "@/Components/PuzzleLoadError";
import events from "@/lib/events";

export default function App() {
  const [data, setData] = useState<StrandsGame | null>(null);
  const [error, setError] = useState<PuzzleLoadErrorType | null>(null);

  const params = useParams();
  const isArchive = params.date && params.date === "archive";

  useEffect(() => {
    document.title = "Strands – Glyph";
    document.getElementById("favicon-ico")?.setAttribute("href", `/icons/strands/favicon.ico`);
    document.getElementById("favicon-svg")?.setAttribute("href", `/icons/strands/favicon.svg`);
    document.getElementById("apple-touch-icon")?.setAttribute("href", `/icons/strands/apple-touch-icon.png`);
    document.getElementById("site-manifest")?.setAttribute("href", `/pwa/strands.webmanifest`);
  }, []);

  async function fetchData() {
    try {
      if (params.date === "today") {
        const todayData = await pb.send("/api/today/strands", {
          method: "GET"
        });
        setData(todayData);
        posthog.capture("load_strands");
        events.capture("open_daily_puzzle", { puzzleId: todayData.id, type: "strands" });
      } else if (!isArchive) {
        const archiveData = await pb.collection("archive").getFirstListItem(`publication_date="${params.date}"`, { fields: "strands" });
        if (archiveData.strands !== null) {
          setData(archiveData.strands as StrandsGame);
          posthog.capture("load_archive_strands");
          events.capture("open_archive_puzzle", { puzzleId: (archiveData.strands as StrandsGame).id, type: "strands" });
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

  useEffect(() => {
    if (!data) {
      fetchData();
    }
  }, [data, fetchData]);

  if (error) {
    return <PuzzleLoadError errorType={error} />;
  }

  if (isArchive) {
    return (
      <Content className="archive-container">
        <ArchivePage type="strands" />
      </Content>
    );
  }

  return (
    <Content className="strands">
      {data ? <Strands data={data} puzzleType={params.date === "today" ? "daily" : "archive"} /> : <Loader center />}
    </Content>
  );
}
