import type { BracketCityNode } from "@/routes/brackets/parsePuzzle";
import { Text } from "rsuite";

export default function BracketsPreview({ puzzle }: { puzzle: BracketCityNode[] }) {
  return puzzle.map((node, index) => {
    if (!Array.isArray(node)) {
      const text = node.text;
      const clue = text.split("|")[0];
      const answer = text.split("|")[1] ?? null;

      return (
        <Text className="puzzle-node" key={index}>
          {clue}
          {answer ? ` (${answer})` : ""}
        </Text>
      );
    }

    const clue = node.length === 1 && !Array.isArray(node[0]) ? node[0].text : null;

    return (
      <Text key={index} className={`puzzle-node ${clue !== null ? "active-node" : ""}`}>
        [<BracketsPreview key={index} puzzle={node} />]
      </Text>
    );
  });
}
