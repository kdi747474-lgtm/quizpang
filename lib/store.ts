export interface Question {
  id: string;
  text: string;
  options: string[];
  correctIndex: number;
}

export interface Quiz {
  id: string;
  code: string;
  title: string;
  topic: string;
  questions: Question[];
  createdBy: string;
  createdAt: string;
  isActive: boolean;
}

export interface Submission {
  id: string;
  quizId: string;
  nickname: string;
  answers: number[];
  score: number;
  totalQuestions: number;
  submittedAt: string;
  timeTakenSeconds: number;
}

declare global {
  // eslint-disable-next-line no-var
  var __quizStore: Map<string, Quiz> | undefined;
  // eslint-disable-next-line no-var
  var __submissionStore: Map<string, Submission[]> | undefined;
}

export const quizStore: Map<string, Quiz> =
  global.__quizStore ?? (global.__quizStore = new Map());

export const submissionStore: Map<string, Submission[]> =
  global.__submissionStore ?? (global.__submissionStore = new Map());

export function generateCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

export function findQuizByCode(code: string): Quiz | undefined {
  for (const quiz of quizStore.values()) {
    if (quiz.code === code.toUpperCase()) return quiz;
  }
  return undefined;
}

export function getLeaderboard(quizId: string) {
  const submissions = submissionStore.get(quizId) ?? [];
  return submissions
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      return a.timeTakenSeconds - b.timeTakenSeconds;
    })
    .map((s, i) => ({ ...s, rank: i + 1 }));
}
