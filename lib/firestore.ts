import {
  collection,
  doc,
  addDoc,
  getDoc,
  getDocs,
  setDoc,
  query,
  where,
  orderBy,
  limit,
  serverTimestamp,
  Timestamp,
} from "firebase/firestore";
import { db } from "./firebase";

export interface QuizSettings {
  questionCount: number;
  difficulty: "easy" | "medium" | "hard";
  questionType: "multiple";
  timerSeconds: number;
  retryLimit: number | null;
}

export interface Question {
  id: string;
  order: number;
  type: "multiple";
  question: string;
  options: string[];
  answer: string;
  explanation: string;
}

export interface QuizSet {
  id: string;
  title: string;
  topic: string;
  createdBy: string;
  createdAt: string;
  status: "draft" | "active" | "closed";
  settings: QuizSettings;
  accessCode: string;
  questions?: Question[];
}

export interface RankEntry {
  rank: number;
  nickname: string;
  department: string | null;
  score: number;
  totalQuestions: number;
  totalTimeMs: number;
  submittedAt: string;
  submissionId: string;
}

function uid(): string {
  return Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function generateCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "";
  for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
  return code;
}

// ── Quiz Sets ─────────────────────────────────────────────

export async function createQuizSet(data: {
  title: string;
  topic: string;
  createdBy: string;
  settings: QuizSettings;
  questions: Omit<Question, "id">[];
}): Promise<QuizSet> {
  const code = generateCode();
  const setRef = await addDoc(collection(db, "quizSets"), {
    title: data.title,
    topic: data.topic,
    createdBy: data.createdBy,
    createdAt: serverTimestamp(),
    status: "active",
    settings: data.settings,
    accessCode: code,
  });

  // Subcollection: questions
  for (let i = 0; i < data.questions.length; i++) {
    await addDoc(collection(db, "quizSets", setRef.id, "questions"), {
      ...data.questions[i],
      order: i + 1,
    });
  }

  return {
    id: setRef.id,
    title: data.title,
    topic: data.topic,
    createdBy: data.createdBy,
    createdAt: new Date().toISOString(),
    status: "active",
    settings: data.settings,
    accessCode: code,
  };
}

export async function getQuizSet(id: string): Promise<QuizSet | null> {
  try {
    const snap = await getDoc(doc(db, "quizSets", id));
    if (!snap.exists()) return null;
    const d = snap.data();

    // Fetch questions subcollection — single field orderBy (no composite index needed)
    const qSnap = await getDocs(
      query(collection(db, "quizSets", id, "questions"), orderBy("order", "asc"))
    );
    const questions: Question[] = qSnap.docs.map((q) => ({
      id: q.id,
      ...(q.data() as Omit<Question, "id">),
    }));

    return {
      id: snap.id,
      title: d.title,
      topic: d.topic,
      createdBy: d.createdBy,
      createdAt:
        d.createdAt instanceof Timestamp
          ? d.createdAt.toDate().toISOString()
          : new Date().toISOString(),
      status: d.status,
      settings: d.settings,
      accessCode: d.accessCode,
      questions,
    };
  } catch (err) {
    console.error("[getQuizSet]", err);
    throw err;
  }
}

export async function getQuizSetByCode(code: string): Promise<QuizSet | null> {
  try {
    // Single where clause — no composite index needed
    const q = query(
      collection(db, "quizSets"),
      where("accessCode", "==", code.toUpperCase()),
      limit(1)
    );
    const snap = await getDocs(q);
    if (snap.empty) return null;
    const d = snap.docs[0].data();
    // Check status in code, not in query
    if (d.status !== "active") return null;
    return getQuizSet(snap.docs[0].id);
  } catch (err) {
    console.error("[getQuizSetByCode]", err);
    throw err;
  }
}

export async function getAllQuizSets(_createdBy?: string): Promise<QuizSet[]> {
  try {
    // Simple query: all active quizSets, no compound index needed
    const snap = await getDocs(
      query(collection(db, "quizSets"), where("status", "==", "active"))
    );
    const results = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: data.title,
        topic: data.topic,
        createdBy: data.createdBy,
        createdAt:
          data.createdAt instanceof Timestamp
            ? data.createdAt.toDate().toISOString()
            : new Date().toISOString(),
        status: data.status as QuizSet["status"],
        settings: data.settings,
        accessCode: data.accessCode,
      };
    });
    // Sort by createdAt desc in memory
    return results.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  } catch (err) {
    console.error("[getAllQuizSets]", err);
    throw err;
  }
}

// ── Submissions & Leaderboard ─────────────────────────────

export interface SubmitData {
  setId: string;
  nickname: string;
  department: string | null;
  answers: Array<{
    questionId: string;
    selectedAnswer: string;
    timeSpentMs: number;
  }>;
  questions: Question[];
}

export interface SubmitResult {
  submissionId: string;
  score: number;
  totalQuestions: number;
  totalTimeMs: number;
  rank: number;
  results: Array<{
    questionId: string;
    question: string;
    selectedAnswer: string;
    isCorrect: boolean;
    correctAnswer: string;
    explanation: string;
  }>;
}

export async function submitQuiz(data: SubmitData): Promise<SubmitResult> {
  let score = 0;
  let totalTimeMs = 0;

  const results = data.questions.map((q) => {
    const ans = data.answers.find((a) => a.questionId === q.id);
    const selected = ans?.selectedAnswer ?? "";
    const isCorrect = selected !== "__TIMEOUT__" && selected === q.answer;
    if (isCorrect) score++;
    totalTimeMs += ans?.timeSpentMs ?? 0;
    return {
      questionId: q.id,
      question: q.question,
      selectedAnswer: selected,
      isCorrect,
      correctAnswer: q.answer,
      explanation: q.explanation ?? "",
    };
  });

  const subRef = await addDoc(
    collection(db, "quizSets", data.setId, "submissions"),
    {
      nickname: data.nickname,
      department: data.department,
      score,
      totalQuestions: data.questions.length,
      totalTimeMs,
      submittedAt: serverTimestamp(),
      answers: data.answers,
    }
  );

  const rank = await updateLeaderboard(data.setId, {
    submissionId: subRef.id,
    nickname: data.nickname,
    department: data.department,
    score,
    totalQuestions: data.questions.length,
    totalTimeMs,
    submittedAt: new Date().toISOString(),
  });

  return {
    submissionId: subRef.id,
    score,
    totalQuestions: data.questions.length,
    totalTimeMs,
    rank,
    results,
  };
}

async function updateLeaderboard(
  setId: string,
  newEntry: Omit<RankEntry, "rank">
): Promise<number> {
  const lbRef = doc(db, "leaderboards", setId);
  const snap = await getDoc(lbRef);
  let rankings: Omit<RankEntry, "rank">[] = snap.exists()
    ? (snap.data().rankings as Omit<RankEntry, "rank">[]) ?? []
    : [];

  // Overwrite same nickname
  rankings = rankings.filter((r) => r.nickname !== newEntry.nickname);
  rankings.push(newEntry);

  // Sort: score desc, totalTimeMs asc
  rankings.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.totalTimeMs - b.totalTimeMs;
  });

  rankings = rankings.slice(0, 50);

  await setDoc(lbRef, { updatedAt: serverTimestamp(), rankings });

  return rankings.findIndex((r) => r.nickname === newEntry.nickname) + 1;
}

export async function getLeaderboard(setId: string): Promise<RankEntry[]> {
  try {
    const snap = await getDoc(doc(db, "leaderboards", setId));
    if (!snap.exists()) return [];
    const rankings = (snap.data().rankings as Omit<RankEntry, "rank">[]) ?? [];
    return rankings.map((r, i) => ({ ...r, rank: i + 1 }));
  } catch {
    return [];
  }
}
