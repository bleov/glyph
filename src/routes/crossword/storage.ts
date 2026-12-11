import localforage from "localforage";

export function puzzleTimestampKey(id: string | number): string {
  return `puzzle-timestamp-${id}`;
}

export async function saveLocalPuzzleData(id: string | number, key: string, value: unknown): Promise<void> {
  await localforage.setItem(`${key}-${id}`, value);
  await localforage.setItem(puzzleTimestampKey(id), Date.now());
}
