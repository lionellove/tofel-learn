import passagesData from "@/data/reading-passages.json";
import setsData from "@/data/reading-sets.json";
import tasksData from "@/data/writing-tasks.json";
import type { ReadingSet, WritingTask } from "./types";

export interface Passage {
  id: string;
  title: string;
  source: string;
  paragraphs: string[];
  wordCount: number;
}

export const passages = (passagesData as Passage[]).map((p) => ({
  ...p,
  paragraphs: p.paragraphs as string[],
}));

export const demoSets = setsData as ReadingSet[];

export function getPassage(id: string): Passage | undefined {
  return passages.find((p) => p.id === id);
}

export function resolveSetParagraphs(set: ReadingSet): string[] {
  if (set.paragraphs.length > 0) return set.paragraphs;
  const p = getPassage(set.id);
  return p ? p.paragraphs : [];
}

export function resolveSetWordCount(set: ReadingSet): number {
  if (set.wordCount > 0) return set.wordCount;
  return resolveSetParagraphs(set).join(" ").split(/\s+/).filter(Boolean).length;
}

export const writingTasks = tasksData as WritingTask[];

export function getWritingTask(id: string): WritingTask | undefined {
  return writingTasks.find((t) => t.id === id);
}
