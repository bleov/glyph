import { Button, Center, Content, Heading, HStack, Panel, Text, useDialog, VStack } from "rsuite";
import "@/css/YearInReview.css";
import { useContext, useState } from "react";
import GlobalScreen from "./Components/GlobalScreen";
import { ArrowLeftIcon, ArrowRightIcon, MonitorIcon } from "lucide-react";
import { pb } from "@/main";
import type { YearInReviewResponse } from "@/lib/types";
import CrosswordScreen from "./Components/TimeScreen";
import { GlobalState } from "@/lib/GlobalState";
import { Link } from "react-router";
import CurvedLoop from "@/Components/React-Bits/CurvedLoop";
import BreakdownScreen from "./Components/BreakdownScreen";
import CalendarScreen from "./Components/CalendarScreen";
import ArchetypeScreen from "./Components/ArchetypeScreen";

type ReviewScreen = "start" | "crossword" | "breakdown" | "calendar" | "global" | "archetype";

function StartScreen({ loading, onStart }: { loading: boolean; onStart: () => void }) {
  return (
    <VStack spacing={16}>
      <CurvedLoop
        marqueeText="Year in Review"
        shape="wave"
        speed={1.35}
        curveAmount={150}
        direction="left"
        fontSize={84}
        fontWeight={500}
        separator="✦"
        edgeFade={0}
        interactive={false}
        pauseOnHover={false}
      />

      <Center width="100%">
        <Button endIcon={<ArrowRightIcon />} appearance="primary" size="lg" onClick={() => onStart()} loading={loading}>
          Begin
        </Button>
      </Center>
    </VStack>
  );
}

function SignedOutScreen() {
  return (
    <VStack spacing={16} alignItems={"center"}>
      <Heading level={2}>Year in Review Unavailable</Heading>
      <Text>Year in Review is only available for signed-in users.</Text>
      <Link to={"/"}>
        <Button startIcon={<ArrowLeftIcon />}> Back</Button>
      </Link>
    </VStack>
  );
}

export default function YearInReview() {
  const [reviewScreen, setReviewScreen] = useState<ReviewScreen>("start");
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<YearInReviewResponse | null>(null);
  const { user } = useContext(GlobalState);
  const dialog = useDialog();

  async function handleStart() {
    if (window.innerWidth < 500) {
      if (
        !(await dialog.confirm("Year in Review works best on a larger screen.", {
          title: "Small Screen Warning",
          okText: "Continue"
        }))
      ) {
        return;
      }
    }
    setLoading(true);
    try {
      const loadedData = await pb.send("/api/year-in-review", { method: "GET" });
      setData(loadedData);
    } catch (err) {
      console.error(err);
      return;
    } finally {
      setLoading(false);
    }

    setReviewScreen("crossword");
  }

  return (
    <Content className="year-in-review">
      <Panel bordered>
        {!user && <SignedOutScreen />}
        {reviewScreen === "start" && user && <StartScreen loading={loading} onStart={handleStart} />}
        {reviewScreen === "crossword" && data && (
          <CrosswordScreen
            data={data}
            onNext={() => {
              setReviewScreen("breakdown");
            }}
          />
        )}
        {reviewScreen === "breakdown" && data && (
          <BreakdownScreen
            data={data}
            onNext={() => {
              setReviewScreen("calendar");
            }}
          />
        )}
        {reviewScreen === "calendar" && data && (
          <CalendarScreen
            data={data}
            onNext={() => {
              setReviewScreen("global");
            }}
          />
        )}
        {reviewScreen === "global" && data && (
          <GlobalScreen
            data={data}
            onNext={() => {
              setReviewScreen("archetype");
            }}
          />
        )}
        {reviewScreen === "archetype" && data && <ArchetypeScreen data={data} onNext={() => {}} />}
      </Panel>
    </Content>
  );
}
