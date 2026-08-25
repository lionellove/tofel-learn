import Dexie, { type Table } from "dexie";
import type { Attempt, Essay, ReadingSet } from "./types";

export class TofelDB extends Dexie {
  sets!: Table<ReadingSet, string>;
  attempts!: Table<Attempt, number>;
  essays!: Table<Essay, number>;

  constructor() {
    super("tofel-train");
    this.version(1).stores({
      sets: "id, title",
      attempts: "++id, kind, refId, createdAt",
      essays: "++id, taskId, taskType, createdAt",
    });
  }
}

export const db = new TofelDB();
