import { useCallback, useEffect, useRef, useState } from "react";
import { Badge, Button, Calendar, Center, Heading, HStack, IconButton, Loader, VStack } from "rsuite";
import type { typedArchiveRecord } from "@/lib/types";
import { pb } from "@/main";
import { getButtonText, getMonthFilter } from "@/lib/formatting";
import { ArrowLeftIcon, CircleCheckIcon, CircleIcon, HourglassIcon } from "lucide-react";
import { Link, useNavigate } from "react-router";
import type { ArchiveRecord, PuzzleStateRecord } from "@/lib/pb-types";

import "@/css/Archive.css";

type ArchiveType = "connections" | "wordle" | "strands" | "cryptic" | "brackets" | "mini" | "daily" | "midi";

export default function ArchivePage({
  type
}: {
  type: ArchiveType;
}) {
  return <ArchivePageContent key={type} type={type} />;
}

function ArchivePageContent({ type }: { type: ArchiveType }) {
  const [data, setData] = useState<ArchiveRecord[] | null>(null);
  const [puzzleStates, setPuzzleStates] = useState<PuzzleStateRecord[] | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>(() => {
    const savedDate = sessionStorage.getItem(`archive-date-${type}`);
    if (savedDate && /^\d{4}-\d{2}-\d{2}$/.test(savedDate)) {
      const parsedDate = new Date(`${savedDate}T00:00:00Z`);
      if (!Number.isNaN(parsedDate.getTime()) && parsedDate.toISOString().slice(0, 10) === savedDate) {
        return savedDate;
      }
    }

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    return today.toISOString().split("T")[0];
  });
  const [selectedPuzzleState, setSelectedPuzzleState] = useState<string>("unset");
  const navigate = useNavigate();
  const dataCache = useRef<{ [month: string]: typedArchiveRecord[] }>({});
  const puzzleStateCache = useRef<{ [month: string]: PuzzleStateRecord[] }>({});

  const archive = pb.collection("archive");
  const isCrossword = type === "mini" || type === "daily" || type === "midi";
  const states = pb.collection(isCrossword ? "puzzle_state" : `${type}_state`);

  useEffect(() => {
    if (!data) {
      async function fetchData() {
        const selectedDateObj = new Date(`${selectedDate}T00:00:00`);
        const monthFilter = getMonthFilter(selectedDateObj);
        if (dataCache.current[monthFilter]) {
          setData(dataCache.current[monthFilter]);
          setPuzzleStates(puzzleStateCache.current[monthFilter]);
          return;
        }
        const list = (await archive.getFullList({
          fields: `${type}_id,publication_date,id`,
          filter: `${type}_id!=0 && ${type}_id!="" && ${monthFilter}`
        })) as typedArchiveRecord[];

        let stateFilter = `user="${pb.authStore?.record?.id}"`;

        let completed: typedArchiveRecord[] = [];

        if (list.length > 0) {
          if (isCrossword) {
            stateFilter += ` && (${list.map((x) => `puzzle_id = "${x[`${type}_id`]}"`).join(" || ")})`;
          } else {
            stateFilter += ` && ${monthFilter.replaceAll("publication_date", "puzzle_date")}`;
          }
          completed = (await states.getFullList({
            fields: "puzzle_id,complete",
            filter: stateFilter
          })) as typedArchiveRecord[];
        }

        setData(list);
        setPuzzleStates(completed ?? []);
        dataCache.current[getMonthFilter(selectedDateObj)] = list;
        puzzleStateCache.current[getMonthFilter(selectedDateObj)] = completed ?? [];
      }
      fetchData();
    }
  }, [data]);

  function onSelectionChange() {
    if (selectedDate && data) {
      const puzzle = data.find((r) => r.publication_date === selectedDate);
      if (!puzzle) {
        setSelectedPuzzleState("not-found");
        return;
      }
      const puzzleState = puzzleStates?.find((ps) => ps.puzzle_id === puzzle[`${type}_id`]);
      if (puzzleState) {
        if (puzzleState.complete) {
          setSelectedPuzzleState("completed");
        } else {
          setSelectedPuzzleState("incomplete");
        }
      } else {
        setSelectedPuzzleState("not-started");
      }
    }
  }

  useEffect(onSelectionChange, [selectedDate]);
  useEffect(onSelectionChange, [data, puzzleStates]);

  function onMonthChange(newMonth: Date) {
    if (dataCache.current[getMonthFilter(newMonth)] === undefined) {
      setData(null);
      setPuzzleStates(null);
    } else {
      const monthKey = getMonthFilter(newMonth);
      setData(dataCache.current[monthKey] || null);
      setPuzzleStates(puzzleStateCache.current[monthKey] || null);
    }
  }

  const getTitle = useCallback(() => {
    if (type === "brackets") {
      return "Bracket City Archive";
    }
    return type.substring(0, 1).toUpperCase() + type.substring(1) + " Archive";
  }, [type]);

  return (
    <VStack>
      <HStack paddingLeft={10}>
        <Link to="/">
          <IconButton icon={<ArrowLeftIcon />} appearance="subtle" />
        </Link>
        <Heading level={3} textAlign={"left"} fontWeight={"normal"}>
          {getTitle()}
        </Heading>
      </HStack>
      <Calendar
        bordered
        compact
        maxWidth={520}
        width={"95vw"}
        onChange={(date) => {
          const adjustedDate = new Date(date);
          adjustedDate.setHours(0, 0, 0, 0);
          const day = adjustedDate.toISOString().split("T")[0];
          setSelectedDate(day);
          sessionStorage.setItem(`archive-date-${type}`, day);
        }}
        renderCell={(date) => {
          const day = date.toISOString().split("T")[0];
          const puzzle = data?.find((r) => r.publication_date === day);
          if (!puzzle) {
            return <CircleIcon visibility={"hidden"} className="archive-badge-icon" />;
          }
          const puzzleState = puzzleStates?.find((ps) => ps.puzzle_id === puzzle[`${type}_id`]);
          if (puzzleState?.complete) {
            return <CircleCheckIcon className="archive-badge-icon archive-badge-icon-completed" />;
          }
          if (puzzleState) {
            return <HourglassIcon className="archive-badge-icon archive-badge-icon-incomplete" />;
          }
          return <Badge className="archive-badge" />;
        }}
        defaultValue={
          selectedDate ? new Date(new Date(selectedDate).getTime() + new Date(selectedDate).getTimezoneOffset() * 60000) : undefined
        }
        weekStart={0}
        onMonthChange={onMonthChange}
      />
      <Center width={"100%"}>
        <Button
          className="archive-action-button"
          disabled={selectedPuzzleState === "not-found"}
          appearance="primary"
          onClick={() => {
            if (!data || !selectedDate) return;
            if (isCrossword) {
              navigate(`/${type}/${selectedDate}`, { state: { fromArchive: true } });
            } else {
              window.location.href = `/${type}/${selectedDate}`;
            }
          }}
        >
          {getButtonText(selectedPuzzleState)}
        </Button>
      </Center>
      {(!data || !puzzleStates) && <Loader center backdrop />}
    </VStack>
  );
}
