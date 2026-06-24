"use client";

import { useState, useEffect, useRef, useCallback, Suspense } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
import CountdownTimer from "@/components/CountdownTimer";

interface Question {
  id: string;
  order: number;
  type: string;
  question: string;
  options: string[];
  answer: string;
  explanation: string;
}

interface QuizData {
  id: string;
  title: string;
  topic: string;
  settings: {
    timerSeconds: number;
    questionCount: number;
    difficulty: string;
  };
  questions: Question[];
}

interface QuestionResult {
  questionId: string;
  question: string;
  selectedAnswer: string;
  isCorrect: boolean;
  correctAnswer: string;
  explanation: string;
}

interface SubmitResult {
  submissionId: string;
  score: number;
  totalQuestions: number;
  totalTimeMs: number;
  rank: number;
  results: QuestionResult[];
}

type Phase = "loading" | "intro" | "quiz" | "timeout" | "submitting" | "result";

function StudentQuizInner() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const params = useSearchParams();
  const nickname = params.get("nick") ?? sessionStorage.getItem("nickname") ?? "학습자";
  const department = params.get("dept") ?? sessionStorage.getItem("department") ?? null;

  const [phase, setPhase] = useState<Phase>("loading");
  const [quiz, setQuiz] = useState<QuizData | null>(null);
  const [currentQ, setCurrentQ] = useState(0);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerKey, setTimerKey] = useState(0);
  const [submitResult, setSubmitResult] = useState<SubmitResult | null>(null);
  const [error, setError] = useState("");

  const answersRef = useRef<{ questionId: string; selectedAnswer: string; timeSpentMs: number }[]>([]);
  const qStartTime = useRef<number>(0);
  const globalStartTime = useRef<number>(0);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/quiz/${id}`);
        if (!res.ok) throw new Error();
        const data: QuizData = await res.json();
        setQuiz(data);
        setPhase("intro");
      } catch {
        router.push("/student");
      }
    }
    load();
  }, [id, router]);

  function startQuiz() {
    answersRef.current = [];
    globalStartTime.current = Date.now();
    qStartTime.current = Date.now();
    setCurrentQ(0);
    setTimerKey((k) => k + 1);
    setPhase("quiz");
    setTimerRunning(true);
  }

  const recordAnswer = useCallback(
    (selectedAnswer: string) => {
      if (!quiz) return;
      const timeSpentMs = Date.now() - qStartTime.current;
      answersRef.current.push({
        questionId: quiz.questions[currentQ].id,
        selectedAnswer,
        timeSpentMs,
      });
      setTimerRunning(false);
      goNext();
    },
    [quiz, currentQ]
  );

  function handleTimeout() {
    if (!quiz) return;
    const timeSpentMs = Date.now() - qStartTime.current;
    answersRef.current.push({
      questionId: quiz.questions[currentQ].id,
      selectedAnswer: "__TIMEOUT__",
      timeSpentMs,
    });
    setPhase("timeout");
    setTimeout(() => {
      goNext();
    }, 600);
  }

  function goNext() {
    if (!quiz) return;
    const nextIdx = currentQ + 1;
    if (nextIdx < quiz.questions.length) {
      setCurrentQ(nextIdx);
      qStartTime.current = Date.now();
      setTimerKey((k) => k + 1);
      setPhase("quiz");
      setTimerRunning(true);
    } else {
      finishQuiz();
    }
  }

  async function finishQuiz() {
    if (!quiz) return;
    setPhase("submitting");
    try {
      const res = await fetch("/api/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          setId: id,
          nickname,
          department: department || null,
          answers: answersRef.current,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setSubmitResult(data);
      setPhase("result");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "제출 실패");
      setPhase("quiz");
    }
  }

  if (phase === "loading") return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div className="spinner" style={{ width: "40px", height: "40px", borderWidth: "3px" }} />
    </div>
  );

  if (phase === "submitting") return (
    <div style={{ minHeight: "100vh", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: "20px" }}>
      <div className="spinner" style={{ width: "48px", height: "48px", borderWidth: "4px" }} />
      <p style={{ color: "var(--text-muted)", fontSize: "16px" }}>결과를 집계 중입니다...</p>
    </div>
  );

  return (
    <main style={{ minHeight: "100vh", padding: "24px", display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div style={{ width: "100%", maxWidth: "600px" }}>

        {/* ── INTRO ── */}
        {phase === "intro" && quiz && (
          <div className="fade-up" style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", minHeight: "80vh", textAlign: "center" }}>
            <div style={{ fontSize: "60px", marginBottom: "20px" }}>🎯</div>
            <h1 style={{ fontSize: "26px", fontWeight: 900, marginBottom: "12px" }}>{quiz.title}</h1>
            <div style={{ display: "flex", gap: "8px", justifyContent: "center", marginBottom: "28px", flexWrap: "wrap" }}>
              <span className="badge badge-cyan">📝 {quiz.questions.length}문제</span>
              <span className="badge badge-orange">⏱ 문제당 {quiz.settings.timerSeconds}초</span>
              <span className="badge badge-violet">
                {quiz.settings.difficulty === "easy" ? "🟢 쉬움" : quiz.settings.difficulty === "hard" ? "🔴 어려움" : "🟡 보통"}
              </span>
            </div>
            <div className="card" style={{ width: "100%", padding: "20px", marginBottom: "28px", textAlign: "left" }}>
              <div style={{ display: "flex", gap: "12px", alignItems: "center", color: "var(--text-muted)", fontSize: "14px" }}>
                <span style={{ fontSize: "20px" }}>✏️</span>
                <span><strong style={{ color: "var(--text)" }}>{nickname}</strong>{department ? ` (${department})` : ""} 님으로 응시합니다</span>
              </div>
              <div style={{ marginTop: "12px", fontSize: "13px", color: "var(--text-muted)", lineHeight: 1.6 }}>
                • 문제당 타이머가 있습니다. 시간이 지나면 자동으로 오답 처리됩니다.<br />
                • 정답 및 해설은 퀴즈 완료 후 확인할 수 있습니다.
              </div>
            </div>
            <button className="btn-cyan" style={{ fontSize: "18px", padding: "16px 48px" }} onClick={startQuiz}>
              🚀 퀴즈 시작
            </button>
            <button className="btn-ghost" style={{ marginTop: "12px" }} onClick={() => router.push(`/student?nick=${encodeURIComponent(nickname)}`)}>
              돌아가기
            </button>
          </div>
        )}

        {/* ── QUIZ ── */}
        {(phase === "quiz" || phase === "timeout") && quiz && (
          <div className="fade-up">
            {/* Top bar */}
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px" }}>
              <div style={{ flex: 1 }}>
                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: "6px", fontSize: "13px", color: "var(--text-muted)" }}>
                  <span>문제 {currentQ + 1} / {quiz.questions.length}</span>
                  <span>{nickname}</span>
                </div>
                <div className="progress-bar">
                  <div className="progress-fill" style={{ width: `${((currentQ + 1) / quiz.questions.length) * 100}%` }} />
                </div>
              </div>
              <div style={{ marginLeft: "20px", flexShrink: 0 }}>
                <CountdownTimer
                  key={timerKey}
                  totalSeconds={quiz.settings.timerSeconds}
                  onTimeout={handleTimeout}
                  running={timerRunning && phase === "quiz"}
                />
              </div>
            </div>

            {/* Timeout overlay */}
            {phase === "timeout" && (
              <div className="fade-up" style={{ textAlign: "center", padding: "16px", background: "rgba(239,68,68,0.1)", border: "1px solid rgba(239,68,68,0.4)", borderRadius: "12px", marginBottom: "16px", color: "#EF4444", fontWeight: 700 }}>
                ⏰ 시간 초과! 다음 문제로 이동합니다...
              </div>
            )}

            {/* Question */}
            <div className="card" style={{ padding: "24px 28px", marginBottom: "16px" }}>
              <div style={{ display: "flex", gap: "12px", alignItems: "flex-start" }}>
                <span style={{ background: "linear-gradient(135deg,var(--violet),#4f35cc)", color: "white", fontWeight: 900, width: "34px", height: "34px", borderRadius: "9px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "13px", flexShrink: 0 }}>
                  Q{currentQ + 1}
                </span>
                <h2 style={{ fontSize: "16px", fontWeight: 700, lineHeight: 1.6, paddingTop: "4px" }}>
                  {quiz.questions[currentQ].question}
                </h2>
              </div>
            </div>

            {/* Options */}
            <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
              {quiz.questions[currentQ].options.map((opt, i) => (
                <button
                  key={i}
                  className="option-btn"
                  onClick={() => recordAnswer(opt)}
                  disabled={phase === "timeout"}
                  style={{ opacity: phase === "timeout" ? 0.5 : 1 }}
                >
                  <span className="option-label">{String.fromCharCode(65 + i)}</span>
                  <span style={{ flex: 1 }}>{opt}</span>
                </button>
              ))}
            </div>

            {error && <p style={{ color: "var(--orange)", fontSize: "13px", marginTop: "12px" }}>{error}</p>}
          </div>
        )}

        {/* ── RESULT ── */}
        {phase === "result" && submitResult && quiz && (
          <ResultScreen result={submitResult} quiz={quiz} nickname={nickname} onRetry={() => router.push(`/student?nick=${encodeURIComponent(nickname)}`)} />
        )}
      </div>
    </main>
  );
}

function ResultScreen({
  result,
  quiz,
  nickname,
  onRetry,
}: {
  result: SubmitResult;
  quiz: QuizData;
  nickname: string;
  onRetry: () => void;
}) {
  const { score, totalQuestions, totalTimeMs, rank, results } = result;
  const pct = Math.round((score / totalQuestions) * 100);
  const color = pct >= 80 ? "var(--green)" : pct >= 60 ? "var(--cyan)" : pct >= 40 ? "var(--orange)" : "#EF4444";
  const emoji = pct >= 80 ? "🎉" : pct >= 60 ? "😊" : pct >= 40 ? "😅" : "😢";

  return (
    <div className="fade-up" style={{ textAlign: "center" }}>
      <div style={{ fontSize: "56px", marginBottom: "12px" }}>{emoji}</div>
      <h2 style={{ fontSize: "22px", fontWeight: 900, marginBottom: "6px" }}>
        {pct === 100 ? "완벽합니다!" : "퀴즈 완료!"}
      </h2>
      <p style={{ color: "var(--text-muted)", fontSize: "14px", marginBottom: "28px" }}>{quiz.title}</p>

      {/* Score ring */}
      <div className="score-animate" style={{ width: "160px", height: "160px", borderRadius: "50%", background: `conic-gradient(${color} ${pct * 3.6}deg, var(--bg-card2) 0deg)`, display: "flex", alignItems: "center", justifyContent: "center", margin: "0 auto 28px" }}>
        <div style={{ width: "128px", height: "128px", borderRadius: "50%", background: "var(--bg)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
          <span style={{ fontSize: "36px", fontWeight: 900, color }}>{score}</span>
          <span style={{ fontSize: "13px", color: "var(--text-muted)" }}>/ {totalQuestions}</span>
        </div>
      </div>

      {/* Stats */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: "10px", marginBottom: "28px" }}>
        <StatCard label="정답률" value={`${pct}%`} color={color} />
        <StatCard label="소요 시간" value={`${(totalTimeMs / 1000).toFixed(1)}초`} color="var(--violet-light)" />
        <StatCard label="순위" value={`${rank}위`} color="var(--orange)" />
      </div>

      {/* Review — with explanations */}
      <div style={{ textAlign: "left", marginBottom: "24px" }}>
        <h3 style={{ fontSize: "13px", fontWeight: 700, color: "var(--text-muted)", marginBottom: "12px", textTransform: "uppercase", letterSpacing: "0.05em" }}>문제 해설</h3>
        <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
          {results.map((r, i) => (
            <div key={i} className="card" style={{ padding: "14px 16px", borderColor: r.isCorrect ? "rgba(0,229,153,0.2)" : "rgba(255,107,53,0.3)", background: r.isCorrect ? "rgba(0,229,153,0.04)" : "rgba(255,107,53,0.05)" }}>
              <div style={{ display: "flex", gap: "10px", alignItems: "flex-start", marginBottom: r.isCorrect ? 0 : "8px" }}>
                <span style={{ fontSize: "16px", flexShrink: 0 }}>{r.isCorrect ? "✅" : "❌"}</span>
                <div style={{ flex: 1 }}>
                  <p style={{ fontSize: "13px", fontWeight: 600, marginBottom: "4px" }}>{r.question}</p>
                  {!r.isCorrect && (
                    <div style={{ fontSize: "12px" }}>
                      <span style={{ color: "var(--orange)" }}>
                        내 답: {r.selectedAnswer === "__TIMEOUT__" ? "⏰ 시간 초과" : r.selectedAnswer}
                      </span>
                      {" · "}
                      <span style={{ color: "var(--green)" }}>정답: {r.correctAnswer}</span>
                    </div>
                  )}
                </div>
              </div>
              {r.explanation && (
                <div style={{ marginTop: "8px", paddingLeft: "26px" }}>
                  <div style={{ background: "rgba(108,71,255,0.06)", border: "1px solid rgba(108,71,255,0.15)", borderRadius: "7px", padding: "8px 10px", fontSize: "12px", color: "var(--text-muted)", lineHeight: 1.6 }}>
                    💡 {r.explanation}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: "flex", gap: "10px" }}>
        <button className="btn-ghost" style={{ flex: 1 }} onClick={onRetry}>다른 퀴즈</button>
        <button className="btn-primary" style={{ flex: 1 }} onClick={() => window.location.href = `/student/quiz/${quiz.id}/leaderboard?nick=${encodeURIComponent(nickname)}`}>
          <span>🏆 리더보드</span>
        </button>
      </div>
    </div>
  );
}

function StatCard({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <div className="card" style={{ padding: "14px 10px", textAlign: "center" }}>
      <div style={{ fontSize: "20px", fontWeight: 900, color, marginBottom: "4px" }}>{value}</div>
      <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>{label}</div>
    </div>
  );
}

export default function StudentQuizPage() {
  return <Suspense><StudentQuizInner /></Suspense>;
}
