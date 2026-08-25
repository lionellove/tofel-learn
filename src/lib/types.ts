export type QuestionType = "single" | "multi";

export interface Question {
  id: string;
  stem: string;
  options: string[];
  answer: number[];
  explanation?: string;
}

export interface ReadingSet {
  id: string;
  title: string;
  source: "demo" | "custom";
  paragraphs: string[];
  wordCount: number;
  questions: Question[];
  minutes?: number;
}

export type WritingType = "independent" | "academic" | "integrated";

export interface WritingTask {
  id: string;
  type: WritingType;
  title: string;
  prompt: string;
  reading?: string[];
  transcript?: string[];
  minutes: number;
}

export interface Attempt {
  id?: number;
  kind: "reading" | "writing";
  refId: string;
  title: string;
  total: number;
  correct: number;
  durationSec: number;
  createdAt: number;
  wrongIds: string[];
}

export interface RubricScore {
  dimension: string;
  score: number;
  max: number;
  comment: string;
}

export interface GradeResult {
  overall: number;
  max: number;
  summary: string;
  rubric: RubricScore[];
  suggestions: string[];
}

export interface Essay {
  id?: number;
  taskId: string;
  taskType: WritingType;
  title: string;
  essay: string;
  words: number;
  durationSec: number;
  grade: GradeResult | null;
  createdAt: number;
}
