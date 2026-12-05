import { Content, Heading, Panel } from "rsuite";
import "@/css/YearInReview.css";
import { useState } from "react";
import GlobalScreen from "./Components/GlobalScreen";

type ReviewScreen = "start" | "global" | "bento";

function StartScreen() {
  return (
    <>
      <Heading level={2}>Year in Review</Heading>
      <Heading level={3}>2026</Heading>
    </>
  );
}

export default function YearInReview() {
  const [reviewScreen, setReviewScreen] = useState<ReviewScreen>("start");

  return (
    <Content className="year-in-review">
      <Panel bordered>
        {reviewScreen === "start" && <StartScreen />}
        {reviewScreen === "global" && <GlobalScreen />}
      </Panel>
    </Content>
  );
}
