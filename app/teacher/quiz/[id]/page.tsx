"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";

interface Question {
  id: string;
  text: string;
  options: string[];
  correctIndex: number;
}

interface LeaderboardEntry {
  id: string;
  nickname: string;
  score: number;
  totalQuestions: number;
  timeTakenSeconds: number;
  rank: number;
  submittedAt: string;
}

interface QuizDetail {
  id: string;
  code: string;
  title: string;
  topic: string;
  questions: Question[];
  createdBy: string;
  leaderboard: LeaderboardEntry[];
}

function TeacherQuizDetailInner() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const params = useSearchParams();
  const nickname = params.get("nick") ?? sessionStorage.getItem("nickname") ?? "교수자";

  const [quiz, setQuiz] = useState<QuizDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"leaderboard" | "questions">("leaderboard");
  const [copied, setCopied] = useState(false);

  const fetchQuiz = useCallback(async () => {
    try {
      const res = await fetch(`/api/quiz/${id}`);
      if (!res.ok) throw new Error("Not found");
      setQuiz(await res.json());
    } catch {
      router.push(`/teacher?nick=${encodeURIComponent(nickname)}`);
    } finally {
      setLoading(false);
    }
  }, [id, nickname, router]);

  useEffect(() => {
    fetchQuiz();
    const interval = setInterval(fetchQuiz, 5000);
    return () => clearInterval(interval);
  }, [fetchQuiz]);

  function copyCode() {
    if (!quiz) return;
    navigator.clipboard.writeText(quiz.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (loading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <div className="spinner" style={{ width: "40px", height: "40px", borderWidth: "3px" }} />
      </div>
    );
  }

  if (!quiz) return null;

  const top3 = quiz.leaderboard.slice(0, 3);
  const rest = quiz.leaderboard.slice(3);

  return (
    <main style={{ minHeight: "100vh", padding: "24px" }}>
      <div style={{ maxWidth: "800px", margin: "0 auto" }}>
        {/* Header */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: "12px",
            marginBottom: "28px",
          }}
        >
          <button
            onClick={() => router.push(`/teacher?nick=${encodeURIComponent(nickname)}`)}
            style={{
              background: "transparent",
              border: "none",
              color: "var(--text-muted)",
              cursor: "pointer",
              fontSize: "20px",
            }}
          >
            ←
          </button>
          <div style={{ flex: 1 }}>
            <h1 style={{ fontSize: "22px", fontWeight: 900 }}>{quiz.title}</h1>
            <div
              style={{ display: "flex", gap: "8px", marginTop: "6px", flexWrap: "wrap" }}
            >
              <span className="badge badge-violet">📌 {quiz.topic}</span>
              <span className="badge badge-cyan">📝 {quiz.questions.length}문제</span>
              <span className="badge badge-orange">
                👥 {quiz.leaderboard.length}명 참여
              </span>
            </div>
          </div>
        </div>

        {/* Code share panel */}
        <div
          className="card"
          style={{
            padding: "24px",
            marginBottom: "24px",
            background: "linear-gradient(135deg, rgba(108,71,255,0.15), rgba(0,212,255,0.08))",
            border: "1px solid rgba(108,71,255,0.4)",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              flexWrap: "wrap",
              gap: "16px",
            }}
          >
            <div>
              <p
                style={{
                  fontSize: "13px",
                  color: "var(--text-muted)",
                  marginBottom: "8px",
                  fontWeight: 700,
                  textTransform: "uppercase",
                  letterSpacing: "0.05em",
                }}
              >
                학습자 입장 코드
              </p>
              <div
                style={{
                  fontSize: "40px",
                  fontWeight: 900,
                  letterSpacing: "8px",
                  color: "var(--cyan)",
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {quiz.code}
              </div>
            </div>
            <div style={{ display: "flex", gap: "10px", alignItems: "center" }}>
              <button
                className="btn-primary"
                onClick={copyCode}
                style={{ minWidth: "120px" }}
              >
                <span>{copied ? "✓ 복사됨!" : "코드 복사"}</span>
              </button>
              <button
                className="btn-ghost"
                onClick={fetchQuiz}
                style={{ padding: "12px 16px" }}
              >
                🔄
              </button>
            </div>
          </div>
          <p
            style={{
              marginTop: "12px",
              fontSize: "13px",
              color: "var(--text-muted)",
            }}
          >
            학습자가 이 코드를 입력해 퀴즈에 참여할 수 있습니다. 5초마다 자동 갱신됩니다.
          </p>
        </div>

        {/* Tabs */}
        <div
          style={{
            display: "flex",
            gap: "4px",
            background: "var(--bg-card)",
            borderRadius: "12px",
            padding: "4px",
            marginBottom: "20px",
            border: "1px solid var(--border)",
          }}
        >
          {(["leaderboard", "questions"] as const).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              style={{
                flex: 1,
                padding: "10px",
                borderRadius: "10px",
                border: "none",
                background: tab === t ? "rgba(108,71,255,0.25)" : "transparent",
                color: tab === t ? "var(--violet-light)" : "var(--text-muted)",
                cursor: "pointer",
                fontWeight: 700,
                fontSize: "14px",
                transition: "all 0.2s",
              }}
            >
              {t === "leaderboard" ? "🏆 리더보드" : "📋 문제 목록"}
            </button>
          ))}
        </div>

        {/* Tab content */}
        {tab === "leaderboard" && (
          <div className="fade-up">
            {quiz.leaderboard.length === 0 ? (
              <div
                className="card"
                style={{
                  padding: "48px",
                  textAlign: "center",
                  color: "var(--text-muted)",
                }}
              >
                <div style={{ fontSize: "40px", marginBottom: "16px" }}>⏳</div>
                <p>아직 참여자가 없습니다.</p>
                <p style={{ fontSize: "13px", marginTop: "8px" }}>
                  학습자가 코드를 입력하면 여기에 표시됩니다.
                </p>
              </div>
            ) : (
              <>
                {/* Top 3 podium */}
                {top3.length > 0 && (
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "center",
                      alignItems: "flex-end",
                      gap: "12px",
                      marginBottom: "24px",
                      padding: "24px 0 0",
                    }}
                  >
                    {[top3[1], top3[0], top3[2]]
                      .filter(Boolean)
                      .map((entry, podiumIdx) => {
                        const isFirst = entry.rank === 1;
                        const medals = ["🥇", "🥈", "🥉"];
                        const heights = [90, 120, 70];
                        const originalIdx = [1, 0, 2][podiumIdx];
                        return (
                          <div
                            key={entry.id}
                            style={{
                              textAlign: "center",
                              flex: "1",
                              maxWidth: "180px",
                            }}
                          >
                            <div style={{ fontSize: "24px", marginBottom: "8px" }}>
                              {medals[entry.rank - 1]}
                            </div>
                            <div
                              style={{
                                fontWeight: 700,
                                fontSize: "14px",
                                marginBottom: "4px",
                                color: isFirst ? "var(--cyan)" : "var(--text)",
                              }}
                            >
                              {entry.nickname}
                            </div>
                            <div
                              style={{
                                fontSize: "13px",
                                color: "var(--text-muted)",
                                marginBottom: "8px",
                              }}
                            >
                              {entry.score}/{entry.totalQuestions}점
                            </div>
                            <div
                              style={{
                                height: `${heights[originalIdx]}px`,
                                background: isFirst
                                  ? "linear-gradient(to top, rgba(108,71,255,0.6), rgba(0,212,255,0.3))"
                                  : "rgba(108,71,255,0.2)",
                                borderRadius: "10px 10px 0 0",
                                border: `1px solid ${isFirst ? "rgba(108,71,255,0.6)" : "var(--border)"}`,
                              }}
                            />
                          </div>
                        );
                      })}
                  </div>
                )}

                {/* Full list */}
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {quiz.leaderboard.map((entry) => (
                    <div
                      key={entry.id}
                      className="card"
                      style={{
                        padding: "14px 20px",
                        display: "flex",
                        alignItems: "center",
                        gap: "16px",
                        background:
                          entry.rank === 1
                            ? "rgba(108,71,255,0.1)"
                            : "var(--bg-card)",
                        borderColor:
                          entry.rank === 1
                            ? "rgba(108,71,255,0.4)"
                            : "var(--border)",
                      }}
                    >
                      <span
                        style={{
                          fontWeight: 900,
                          fontSize: "18px",
                          width: "36px",
                          textAlign: "center",
                        }}
                        className={`rank-${entry.rank}`}
                      >
                        {entry.rank <= 3 ? ["🥇", "🥈", "🥉"][entry.rank - 1] : `${entry.rank}`}
                      </span>
                      <span style={{ fontWeight: 700, flex: 1, fontSize: "15px" }}>
                        {entry.nickname}
                      </span>
                      <span
                        style={{
                          fontSize: "13px",
                          color: "var(--text-muted)",
                        }}
                      >
                        ⏱ {entry.timeTakenSeconds}초
                      </span>
                      <span
                        style={{
                          fontWeight: 900,
                          fontSize: "18px",
                          color:
                            entry.score / entry.totalQuestions >= 0.8
                              ? "var(--green)"
                              : entry.score / entry.totalQuestions >= 0.5
                              ? "var(--cyan)"
                              : "var(--orange)",
                          minWidth: "64px",
                          textAlign: "right",
                        }}
                      >
                        {entry.score}/{entry.totalQuestions}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {tab === "questions" && (
          <div className="fade-up" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {quiz.questions.map((q, i) => (
              <div key={q.id} className="card" style={{ padding: "20px 24px" }}>
                <div
                  style={{
                    display: "flex",
                    gap: "12px",
                    alignItems: "flex-start",
                    marginBottom: "12px",
                  }}
                >
                  <span
                    style={{
                      background: "rgba(108,71,255,0.2)",
                      color: "var(--violet-light)",
                      fontWeight: 900,
                      width: "30px",
                      height: "30px",
                      borderRadius: "8px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: "13px",
                      flexShrink: 0,
                    }}
                  >
                    {i + 1}
                  </span>
                  <p style={{ fontWeight: 600, fontSize: "15px", paddingTop: "4px" }}>
                    {q.text}
                  </p>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "8px" }}>
                  {q.options.map((opt, j) => (
                    <div
                      key={j}
                      style={{
                        padding: "8px 12px",
                        borderRadius: "8px",
                        background:
                          j === q.correctIndex
                            ? "rgba(0,229,153,0.1)"
                            : "var(--bg-card2)",
                        border: `1px solid ${j === q.correctIndex ? "var(--green)" : "var(--border)"}`,
                        fontSize: "13px",
                        color:
                          j === q.correctIndex ? "var(--green)" : "var(--text-muted)",
                        display: "flex",
                        gap: "8px",
                      }}
                    >
                      <span style={{ fontWeight: 700 }}>
                        {String.fromCharCode(65 + j)}
                      </span>
                      {opt}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

export default function TeacherQuizDetail() {
  return (
    <Suspense>
      <TeacherQuizDetailInner />
    </Suspense>
  );
}
