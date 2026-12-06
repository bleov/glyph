import { Button, Center, Content, Heading, Panel, Text, VStack } from "rsuite";
import "@/css/YearInReview.css";
import { useContext, useState } from "react";
import GlobalScreen from "./Components/GlobalScreen";
import { ArrowLeftIcon, ArrowRightIcon } from "lucide-react";
import { pb } from "@/main";
import type { YearInReviewResponse } from "@/lib/types";
import CrosswordScreen from "./Components/CrosswordScreen";
import IntroScreen from "./Components/IntroScreen";
import { GlobalState } from "@/lib/GlobalState";
import { Link } from "react-router";

type ReviewScreen = "start" | "intro" | "crossword" | "global" | "bento";

function StartScreen({ loading, onStart }: { loading: boolean; onStart: () => void }) {
  return (
    <VStack spacing={16}>
      <Heading level={1}>Year in Review</Heading>
      <Text align="center" width="100%">
        Explore your stats from the past year.
      </Text>
      <Center width="100%">
        <Button endIcon={<ArrowRightIcon />} appearance="primary" onClick={() => onStart()} loading={loading}>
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

  async function handleStart() {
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

    setReviewScreen("intro");
  }

  return (
    <Content className="year-in-review">
      <Panel bordered>
        {!user && <SignedOutScreen />}
        {reviewScreen === "start" && user && <StartScreen loading={loading} onStart={handleStart} />}
        {reviewScreen === "intro" && data && (
          <IntroScreen
            data={data}
            onNext={() => {
              setReviewScreen("crossword");
            }}
          />
        )}
        {reviewScreen === "crossword" && data && (
          <CrosswordScreen
            data={data}
            onNext={() => {
              setReviewScreen("global");
            }}
          />
        )}
        {reviewScreen === "global" && data && <GlobalScreen />}
      </Panel>
    </Content>
  );
}
