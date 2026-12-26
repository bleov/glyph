export type BracketCityNode = { text: string; start: number } | BracketCityNode[];

export function buildActivePuzzle(initialPuzzle: string, solutions: Record<string, string>, bank: string[], lastCorrect: string | null) {
  let puzzle = initialPuzzle;
  let highlight: {
    start: number;
    end: number;
  } | null = null;

  for (const bankWord of bank) {
    const bankClue = Object.entries(solutions).find(([_, val]) => val.toLowerCase() === bankWord);

    if (bankClue) {
      const [clue, solution] = bankClue;
      const target = `[${clue}]`;
      const start = puzzle.indexOf(target);

      if (start !== -1) {
        puzzle = puzzle.slice(0, start) + solution + puzzle.slice(start + target.length);

        if (clue === lastCorrect) {
          highlight = { start, end: start + solution.length };
        }
      }
    }
  }

  return { puzzle, highlight };
}

export default function parse(puzzle: string) {
  let index = 0;

  function parseGroup(): BracketCityNode[] {
    const result: BracketCityNode[] = [];
    let text = "";
    let startPoint = 0;

    function flush() {
      if (text) {
        result.push({ text, start: startPoint });
        text = "";
      }
    }

    while (index < puzzle.length) {
      const char = puzzle[index];
      index++;

      if (char === "[") {
        flush();

        const group = parseGroup();

        result.push(group);
      } else if (char === "]") {
        flush();

        return result;
      } else {
        if (!text) startPoint = index - 1;
        text += char;
      }
    }

    flush();

    return result;
  }

  return parseGroup();
}

export function parseCustomPuzzle(puzzle: string) {
  const nodes = parse(puzzle);

  function parseGroup(group: BracketCityNode[]) {
    let initialContent = "";
    let clue = "";
    let answer: string | undefined;
    const solutions: Record<string, string> = {};

    for (const node of group) {
      if (Array.isArray(node)) {
        const nested = parseGroup(node);
        initialContent += nested.initial;
        clue += nested.answer ?? nested.clue;
        Object.assign(solutions, nested.solutions);
      } else {
        const separator = node.text.indexOf("|");
        const text = separator === -1 ? node.text : node.text.slice(0, separator);
        initialContent += text;
        clue += text;
        if (separator !== -1) answer = node.text.slice(separator + 1);
      }
    }

    if (answer !== undefined && answer.length > 0) {
      solutions[clue] = answer;
    }

    return { initial: `[${initialContent}]`, clue, answer, solutions };
  }

  let initialPuzzle = "";
  let puzzleSolution = "";
  const solutions: Record<string, string> = {};

  for (const node of nodes) {
    if (!Array.isArray(node)) {
      initialPuzzle += node.text;
      puzzleSolution += node.text;
      continue;
    }

    const group = parseGroup(node);
    initialPuzzle += group.initial;
    puzzleSolution += group.answer ?? group.initial;
    Object.assign(solutions, group.solutions);
  }

  return { initialPuzzle, puzzleSolution, solutions };
}
