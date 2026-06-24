"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";

interface GeneratedQuestion {
  text: string;
  options: string[];
  correctIndex: number;
}

interface Quiz {
  id: string;
  code: string;
  title: string;
  topic: string;
  questionCount: number;
  createdBy: string;
  createdAt: string;
}

function TeacherPageInner() {
  const router = useRouter();
  const params = useSearchParams();
  const nickname = params.get("nick") ?? sessionStorage.getItem("nickname") ?? "교수자";

  const [step, setStep] = useState<"list" | "generate" | "preview">("list");
  const [topic, setTopic] = useState("");
  const [count, setCount] = useState(5);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [generatedTitle, setGeneratedTitle] = useState("");
  const [questions, setQuestions] = useState<GeneratedQuestion[]>([]);
  const [myQuizzes, setMyQuizzes] = useState<Quiz[]>([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchMyQuizzes();
  }, []);

  async function fetchMyQuizzes() {
    try {
      const res = await fetch("/api/quiz");
      const data: Quiz[] = await res.json();
      setMyQuizzes(data.filter((q) => q.createdBy === nickname));
    } catch {}
  }

  async function handleGenerate() {
    if (!topic.trim()) {
      setError("주제를 입력해주세요.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ topic: topic.trim(), count }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setGeneratedTitle(data.title ?? `${topic} 퀴즈`);
      setQuestions(data.questions);
      setStep("preview");
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "생성 실패");
    } finally {
      setLoading(false);
    }
  }

  async function handleSave() {
    setSaving(true);
    try {
      const res = await fetch("/api/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: generatedTitle,
          topic,
          questions,
          createdBy: nickname,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      await fetchMyQuizzes();
      setStep("list");
      setTopic("");
      setQuestions([]);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "저장 실패");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main style={{ minHeight: "100vh", padding: "24px" }}>
      {/* Header */}
      <div
        style={{
          maxWidth: "800px",
          margin: "0 auto",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: "32px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
          <button
            onClick={() => router.push("/")}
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
          <div>
            <h1
              style={{
                fontSize: "22px",
                fontWeight: 900,
                background: "linear-gradient(135deg, #6c47ff, #00d4ff)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              퀴즈팡
            </h1>
            <p style={{ fontSize: "13px", color: "var(--text-muted)", marginTop: "2px" }}>
              교수자 대시보드
            </p>
          </div>
        </div>
        <div className="badge badge-violet">🎓 {nickname}</div>
      </div>

      <div style={{ maxWidth: "800px", margin: "0 auto" }}>
        {/* ---- STEP: LIST ---- */}
        {step === "list" && (
          <div className="fade-up">
            {/* Create new quiz button */}
            <button
              className="btn-primary glow-violet"
              style={{ marginBottom: "24px", fontSize: "16px", padding: "14px 28px" }}
              onClick={() => setStep("generate")}
            >
              <span>✨ AI로 새 퀴즈 만들기</span>
            </button>

            {/* My quizzes */}
            <h2
              style={{
                fontSize: "16px",
                fontWeight: 700,
                color: "var(--text-muted)",
                marginBottom: "16px",
                letterSpacing: "0.05em",
                textTransform: "uppercase",
              }}
            >
              내가 만든 퀴즈 {myQuizzes.length > 0 && `(${myQuizzes.length})`}
            </h2>

            {myQuizzes.length === 0 ? (
              <div
                className="card"
                style={{ padding: "48px", textAlign: "center", color: "var(--text-muted)" }}
              >
                <div style={{ fontSize: "40px", marginBottom: "16px" }}>📝</div>
                <p style={{ fontSize: "15px" }}>아직 만든 퀴즈가 없습니다.</p>
                <p style={{ fontSize: "13px", marginTop: "8px" }}>
                  AI로 첫 퀴즈를 생성해보세요!
                </p>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                {myQuizzes.map((quiz) => (
                  <div
                    key={quiz.id}
                    className="card card-hover"
                    style={{
                      padding: "20px 24px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      cursor: "pointer",
                    }}
                    onClick={() => router.push(`/teacher/quiz/${quiz.id}?nick=${encodeURIComponent(nickname)}`)}
                  >
                    <div>
                      <h3
                        style={{ fontWeight: 700, fontSize: "16px", marginBottom: "6px" }}
                      >
                        {quiz.title}
                      </h3>
                      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                        <span className="badge badge-violet">📌 {quiz.topic}</span>
                        <span className="badge badge-cyan">
                          📝 {quiz.questionCount}문제
                        </span>
                        <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                          {new Date(quiz.createdAt).toLocaleDateString("ko-KR")}
                        </span>
                      </div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
                      <div
                        style={{
                          background: "rgba(108,71,255,0.15)",
                          border: "1px solid rgba(108,71,255,0.4)",
                          borderRadius: "10px",
                          padding: "8px 14px",
                          textAlign: "center",
                        }}
                      >
                        <div
                          style={{
                            fontSize: "20px",
                            fontWeight: 900,
                            color: "var(--cyan)",
                            letterSpacing: "2px",
                          }}
                        >
                          {quiz.code}
                        </div>
                        <div style={{ fontSize: "10px", color: "var(--text-muted)" }}>
                          입장 코드
                        </div>
                      </div>
                      <span style={{ color: "var(--text-muted)", fontSize: "20px" }}>→</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ---- STEP: GENERATE ---- */}
        {step === "generate" && (
          <div className="fade-up">
            <button
              className="btn-ghost"
              style={{ marginBottom: "24px" }}
              onClick={() => {
                setStep("list");
                setError("");
                setTopic("");
              }}
            >
              ← 돌아가기
            </button>

            <div className="card" style={{ padding: "32px" }}>
              <h2
                style={{ fontSize: "20px", fontWeight: 900, marginBottom: "8px" }}
              >
                ✨ AI 퀴즈 생성
              </h2>
              <p style={{ color: "var(--text-muted)", fontSize: "14px", marginBottom: "28px" }}>
                주제를 입력하면 AI가 자동으로 퀴즈를 만들어드립니다.
              </p>

              <div style={{ marginBottom: "20px" }}>
                <label
                  style={{
                    display: "block",
                    fontSize: "13px",
                    fontWeight: 700,
                    color: "var(--text-muted)",
                    marginBottom: "8px",
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                  }}
                >
                  퀴즈 주제
                </label>
                <input
                  className="input-field"
                  placeholder="예: 한국 역사, 파이썬 기초, 세계 지리..."
                  value={topic}
                  onChange={(e) => {
                    setTopic(e.target.value);
                    setError("");
                  }}
                  onKeyDown={(e) => e.key === "Enter" && handleGenerate()}
                  autoFocus
                />
              </div>

              <div style={{ marginBottom: "28px" }}>
                <label
                  style={{
                    display: "block",
                    fontSize: "13px",
                    fontWeight: 700,
                    color: "var(--text-muted)",
                    marginBottom: "8px",
                    textTransform: "uppercase",
                    letterSpacing: "0.05em",
                  }}
                >
                  문제 수
                </label>
                <div style={{ display: "flex", gap: "8px" }}>
                  {[3, 5, 7, 10].map((n) => (
                    <button
                      key={n}
                      onClick={() => setCount(n)}
                      style={{
                        padding: "8px 20px",
                        borderRadius: "10px",
                        border: `2px solid ${count === n ? "var(--violet)" : "var(--border)"}`,
                        background:
                          count === n ? "rgba(108,71,255,0.15)" : "var(--bg-card2)",
                        color: count === n ? "var(--violet-light)" : "var(--text-muted)",
                        cursor: "pointer",
                        fontWeight: 700,
                        fontSize: "15px",
                        transition: "all 0.15s",
                      }}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <p
                  style={{
                    color: "var(--orange)",
                    fontSize: "13px",
                    marginBottom: "16px",
                  }}
                >
                  {error}
                </p>
              )}

              <button
                className="btn-primary"
                style={{
                  width: "100%",
                  fontSize: "16px",
                  padding: "14px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: "10px",
                }}
                onClick={handleGenerate}
                disabled={loading}
              >
                {loading ? (
                  <>
                    <span className="spinner" />
                    <span>AI가 퀴즈를 생성 중...</span>
                  </>
                ) : (
                  <span>🤖 AI 퀴즈 생성하기</span>
                )}
              </button>
            </div>
          </div>
        )}

        {/* ---- STEP: PREVIEW ---- */}
        {step === "preview" && (
          <div className="fade-up">
            <div
              style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginBottom: "24px",
                flexWrap: "wrap",
                gap: "12px",
              }}
            >
              <div>
                <h2 style={{ fontSize: "20px", fontWeight: 900 }}>{generatedTitle}</h2>
                <p style={{ color: "var(--text-muted)", fontSize: "13px", marginTop: "4px" }}>
                  {questions.length}개의 문제가 생성되었습니다. 검토 후 공개하세요.
                </p>
              </div>
              <div style={{ display: "flex", gap: "10px" }}>
                <button
                  className="btn-ghost"
                  onClick={() => setStep("generate")}
                >
                  다시 생성
                </button>
                <button
                  className="btn-cyan"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "8px",
                  }}
                  onClick={handleSave}
                  disabled={saving}
                >
                  {saving ? <><span className="spinner" style={{ borderTopColor: "#0a0718" }} /> 저장 중...</> : "🚀 공개하기"}
                </button>
              </div>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {questions.map((q, i) => (
                <div key={i} className="card" style={{ padding: "20px 24px" }}>
                  <div
                    style={{
                      display: "flex",
                      alignItems: "flex-start",
                      gap: "14px",
                      marginBottom: "14px",
                    }}
                  >
                    <span
                      style={{
                        background: "rgba(108,71,255,0.2)",
                        color: "var(--violet-light)",
                        fontWeight: 900,
                        width: "32px",
                        height: "32px",
                        borderRadius: "8px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                        fontSize: "14px",
                      }}
                    >
                      Q{i + 1}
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
                          padding: "10px 14px",
                          borderRadius: "10px",
                          background:
                            j === q.correctIndex
                              ? "rgba(0,229,153,0.1)"
                              : "var(--bg-card2)",
                          border: `1px solid ${j === q.correctIndex ? "var(--green)" : "var(--border)"}`,
                          fontSize: "13px",
                          display: "flex",
                          gap: "8px",
                          alignItems: "center",
                          color: j === q.correctIndex ? "var(--green)" : "var(--text-muted)",
                        }}
                      >
                        <span style={{ fontWeight: 700 }}>
                          {String.fromCharCode(65 + j)}
                        </span>
                        {opt}
                        {j === q.correctIndex && <span style={{ marginLeft: "auto" }}>✓</span>}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>

            {error && (
              <p style={{ color: "var(--orange)", fontSize: "13px", marginTop: "16px" }}>
                {error}
              </p>
            )}
          </div>
        )}
      </div>
    </main>
  );
}

export default function TeacherPage() {
  return (
    <Suspense>
      <TeacherPageInner />
    </Suspense>
  );
}
