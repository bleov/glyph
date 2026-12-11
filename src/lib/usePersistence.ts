import { useCallback, useEffect, useMemo, useRef } from "react";
import { pb } from "@/main";
import localforage from "localforage";
import throttle from "throttleit";

type CloudSave = (recordId: string | null) => Promise<string | null>;

function invokeLatestCloudSave(cloudSaveRef: { current: CloudSave | null }, recordId: string | null): Promise<string | null> {
  return cloudSaveRef.current!(recordId);
}

interface UsePersistenceProps {
  stateCollection: string;
  gameId: string;
  puzzleId: string | number;
  puzzleDate: string;
  saveData: any;
  isComplete: boolean;
  cloudSaveThrottleMs?: number;
}

export default function usePersistence({
  stateCollection,
  gameId,
  puzzleId,
  puzzleDate,
  saveData,
  isComplete,
  cloudSaveThrottleMs
}: UsePersistenceProps) {
  const cloudSaveRef = useRef<CloudSave | null>(null);
  const storageKey = `${gameId}-${puzzleId}`;
  const storageTimestampKey = `${storageKey}-timestamp`;

  const localSave = useCallback(
    async (data: unknown): Promise<void> => {
      await localforage.setItem(storageKey, data);
      await localforage.setItem(storageTimestampKey, Date.now());
    },
    [storageKey, storageTimestampKey]
  );

  async function cloudLoad(): Promise<string> {
    if (!pb.authStore.isValid) return "";
    const states = pb.collection(stateCollection);
    try {
      const record = (await states.getFirstListItem(pb.filter(`puzzle_id={:id}`, { id: puzzleId }))) as Record<string, any>;
      const [localState, localTimestamp] = await Promise.all([
        localforage.getItem(storageKey),
        localforage.getItem<number>(storageTimestampKey)
      ]);
      const cloudTimestamp = Date.parse(record.updated);
      if (!record.complete && localState !== null && localTimestamp !== null && localTimestamp > cloudTimestamp) {
        console.log("persistence: using local state");
        return record.id;
      }

      const storageRecord: any = {};
      Object.keys(saveData).forEach((key) => {
        storageRecord[key] = record.state[key];
      });
      await localforage.setItem(storageKey, storageRecord);
      await localforage.setItem(storageTimestampKey, cloudTimestamp);
      return record.id;
    } catch (err) {
      console.error(err);
      return "";
    }
  }

  const cloudSave = useCallback(
    async (recordId: string | null): Promise<string | null> => {
      if (!pb.authStore.isValid) return null;
      const user = pb.authStore.record;
      if (!user) return null;
      const states = pb.collection(stateCollection);

      const record = {
        user: user.id,
        puzzle_id: puzzleId,
        puzzle_date: puzzleDate,
        state: saveData,
        complete: isComplete
      };
      if (recordId) {
        try {
          await states.update(recordId, record);
          return recordId;
        } catch (err) {
          console.error(err);
          return recordId;
        }
      }
      try {
        const created = await states.create(record);
        return created.id;
      } catch (err) {
        console.error(err);
        return null;
      }
    },
    [stateCollection, puzzleId, puzzleDate, saveData, isComplete]
  );

  useEffect(() => {
    cloudSaveRef.current = cloudSave;
  });

  const throttledCloudSave = useMemo(() => {
    if (cloudSaveThrottleMs === undefined) return null;
    return throttle((recordId: string | null) => invokeLatestCloudSave(cloudSaveRef, recordId), cloudSaveThrottleMs);
  }, [cloudSaveThrottleMs]);

  return {
    cloudLoad,
    cloudSave: throttledCloudSave ?? cloudSave,
    localSave
  };
}
