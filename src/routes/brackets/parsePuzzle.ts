export type BracketCityNode = { text: string; start: number } | BracketCityNode[];

export type BracketCityBankEntry = { clue: string; solution: string };

export function findActiveAnswerClue(variants: string[], solutions: Record<string, string>, activePuzzle: string) {
  for (const variant of variants) {
    const answerClue = Object.entries(solutions).find(
      ([clue, solution]) => solution.toLowerCase() === variant && activePuzzle.includes(`[${clue}]`)
    );
    if (answerClue) return answerClue;
  }

  return undefined;
}

export function normalizeBank(bank: unknown, initialPuzzle: string, solutions: Record<string, string>): BracketCityBankEntry[] {
  if (!Array.isArray(bank)) return [];

  let puzzle = initialPuzzle;
  const normalized: BracketCityBankEntry[] = [];

  for (const item of bank) {
    const entry =
      typeof item === "string"
        ? Object.entries(solutions)
            .filter(([, solution]) => solution.toLowerCase() === item.toLowerCase())
            .map(([clue, solution]) => ({ clue, solution }))
            .find(({ clue }) => puzzle.includes(`[${clue}]`))
        : item && typeof item.clue === "string" && typeof item.solution === "string"
          ? { clue: item.clue, solution: solutions[item.clue] }
          : undefined;

    if (!entry || !entry.solution) continue;

    const target = `[${entry.clue}]`;
    const start = puzzle.indexOf(target);
    if (start === -1) continue;

    puzzle = puzzle.slice(0, start) + entry.solution + puzzle.slice(start + target.length);
    normalized.push(entry);
  }

  return normalized;
}

export function buildActivePuzzle(initialPuzzle: string, bank: BracketCityBankEntry[], lastCorrect: string | null) {
  let puzzle = initialPuzzle;
  let highlight: {
    start: number;
    end: number;
  } | null = null;

  for (const { clue, solution } of bank) {
    const target = `[${clue}]`;
    const start = puzzle.indexOf(target);

    if (start !== -1) {
      puzzle = puzzle.slice(0, start) + solution + puzzle.slice(start + target.length);

      if (clue === lastCorrect) {
        highlight = { start, end: start + solution.length };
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
