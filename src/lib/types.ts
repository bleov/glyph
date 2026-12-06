import type { ArchiveRecord, ArchiveResponse, CustomPuzzleDataResponse, CustomPuzzlesResponse, ShapesResponse } from "./pb-types";

export interface Crossword {
  assets?: CrosswordAsset[];
  body: CrosswordBody[];
  constructors: string[];
  copyright: string;
  id: number;
  lastUpdated: string;
  publicationDate: string;
  subcategory: number;
  freePuzzle: boolean;
  title?: string;
  editor?: string;
}

export interface CrosswordBody {
  board: string;
  cells: CrosswordCell[];
  clueLists: CrosswordClueList[];
  clues: CrosswordClue[];
  dimensions: CrosswordDimensions;
  SVG?: {};
}

export interface CrosswordCell {
  answer?: string;
  clues?: number[];
  label?: string;
  type?: number;
  moreAnswers?: { valid: string[] };
}

export interface CrosswordClueList {
  clues: number[];
  name: string;
}

export interface CrosswordClue {
  cells: number[];
  direction: string;
  label: string;
  list?: number;
  text: CrosswordClueText[];
  relatives?: number[];
}

export interface CrosswordClueText {
  formatted?: string;
  plain: string;
}

export interface CrosswordDimensions {
  height: number;
  width: number;
}

export interface CrosswordAsset {
  uri: string;
}

export interface ConnectionsCard {
  content: string;
  position: number;
  image_url?: string;
  image_alt_text?: string;
}

export interface ConnectionsCategory {
  title: string;
  cards: ConnectionsCard[];
}

export interface ConnectionsGame {
  status: string;
  id: number;
  print_date: string;
  editor: string;
  categories: ConnectionsCategory[];
}

export interface WordleGame {
  id: number;
  solution: string;
  print_date: string;
  days_since_launch: number;
  editor: string;
  guesses?: number;
}

export interface WordleState {
  complete: boolean;
  completeRows: number[];
  letters: string[][];
}

export type MiniCrossword = Crossword;
export type CrosswordShape = ShapesResponse<MiniCrossword>;
export type CustomPuzzle = CustomPuzzlesResponse<unknown>;
export type CustomPuzzleData = CustomPuzzleDataResponse<string, number, number, unknown>;

export interface StrandsGame {
  status: string;
  id: number;
  printDate: string;
  themeWords: string[];
  editor: string;
  constructors: string;
  spangram: string;
  clue: string;
  startingBoard: string[];
  solutions: string[];
  themeCoords: Record<string, number[][]>;
  spangramCoords: number[][];
}

export interface StrandsState {
  foundHints: string[];
  gameHistory: string;
  hintProgress: number;
  hintsUsed: number;
  revealedCells: number[][][];
  revealedHintCells: number[][];
  selectedCells: number[][];
  spangramRevealedCells: number[][];
}

export type typedArchiveResponse<Texpand = unknown> = ArchiveResponse<
  BracketCityGame,
  ConnectionsGame,
  CrypticGame,
  Crossword,
  Crossword,
  Crossword,
  StrandsGame,
  WordleGame,
  Texpand
>;

export type typedArchiveRecord = ArchiveRecord<
  BracketCityGame,
  ConnectionsGame,
  CrypticGame,
  Crossword,
  Crossword,
  Crossword,
  StrandsGame,
  WordleGame
>;

export interface CrypticClue {
  text: string;
  type: string | null;
}

export interface CrypticHint {
  text: string;
  type: string;
  colour: string;
  highlighting: [number, number][];
}

export interface CrypticPuzzlePiece {
  answer: string;
  isRevealed: boolean;
  input: string;
}

export interface CrypticGame {
  puzzleId: string;
  letterRevealOrder: number[];
  hint: any;
  clue: CrypticClue[];
  answer: string;
  puzzlePieces: Record<number, CrypticPuzzlePiece>;
  config: number[];
  par: number;
  explainerVideo: string;
  extraExplainerVideos: {
    videoUrl: string;
    thumbnail: string;
  }[];
  date: string;
  thumbnail: string;
  setterName: string;
  hints: CrypticHint[];
  parDetails: {
    averagePar: number;
    solveCount: number;
    anonSolverCount: number;
  };
}

export interface BracketCityGame {
  completionText: string;
  puzzleDate: string;
  completionURL: string;
  puzzleSolution: string;
  author: string;
  status: string;
  shortCode: string;
  review: {
    log: {
      author: string;
      ts: string;
      id: string;
      role: string;
      text: string;
    }[];
    reviewer: string;
    notes: string;
  };
  initialPuzzle: string;
  solutions: Record<string, string>;
}

export type KrillionTier = "plankton" | "schooler" | "rare" | "deepcut" | "krillion";

export interface KrillionAnswer {
  answer: string;
  tier: KrillionTier;
  score: number;
  quip?: string;
}

export interface KrillionPrompt {
  id: string;
  text: string;
  answers: KrillionAnswer[];
}

export interface KrillionGame {
  date: string;
  prompts: KrillionPrompt[];
}

export interface YearInReviewResponse {
  userCompleteMidis: number;
  userCompleteConnections: number;
  userCompleteCryptics: number;
  userActiveDays: string[];
  globalCompleteMinis: number;
  globalCompleteBrackets: number;
  userLongestActivityStreak: number;
  userTotalCrosswordTime: number;
  globalCompleteStrands: number;
  userCompleteDailies: number;
  userIncompleteCrosswords: number;
  userCompleteCrosswords: number;
  globalCompleteMidis: number;
  globalCompleteConnections: number;
  userCompleteMinis: number;
  userCompleteWordles: number;
  userCompleteBrackets: number;
  userCompleteStrands: number;
  userCrosswordCompletionPercentile: number;
  userFirstCrossword?: {
    created: string;
    puzzle_id: string;
    time: number;
  };
  globalCompleteDailies: number;
  globalCompleteWordles: number;
  globalCompleteCryptics: number;
  globalTotalCrosswordTime: number;
}
