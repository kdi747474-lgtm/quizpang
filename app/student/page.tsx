"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";

interface QuizItem {
  id: string;
  title: string;
  topic: string;
  accessCode: string;
  settings: { timerSeconds: number; difficulty: string; questionCount: number };
  createdAt: string;
}

interface QuizPreview {
  id: string;
  title: string;
  accessCode: string;
  questionCount: number;
  settings: { timerSeconds: number; difficulty: string };
}

const DIFF_LABEL: Record<string, string> = {
  easy: "🟢 쉬움",
  medium: "🟡 보통",
  hard: "🔴 어려움",
};

function StudentPageInner() {
  const router = useRouter();
  const params = useSearchParams();
  const nickname = params.get("nick") ?? sessionStorage.getItem("nickname") ?? "학습자";
  const department = sessionStorage.getItem("department") ?? "";

  const [tab, setTab] = useState<"list" | "code">("list");

  // ── 퀴즈 목록 상태 ─────────────────
  const [quizList, setQuizList] = useState<QuizItem[]>([]);
  const [listLoading, setListLoading] = useState(true);

  // ── 코드 입력 상태 ─────────────────
  const [code, setCode] = useState("");
  const [codeLoading, setCodeLoading] = useState(false);
  const [codeError, setCodeError] = useState("");
  const [found, setFound] = useState<QuizPreview | null>(null);

  useEffect(() => {
    async function loadList() {
      setListLoading(true);
      try {
        const res = await fetch("/api/quiz");
        if (res.ok) setQuizList(await res.json());
      } catch {}
      finally { setListLoading(false); }
    }
    loadList();
  }, []);

  async function handleSearch() {
    if (code.trim().length < 4) { setCodeError("코드를 입력해주세요."); return; }
    setCodeLoading(true);
    setCodeError("");
    setFound(null);
    try {
      const res = await fetch(`/api/quiz/code/${code.trim().toUpperCase()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "찾을 수 없습니다.");
      setFound(data);
    } catch (e: unknown) {
      setCodeError(e instanceof Error ? e.message : "코드를 찾을 수 없습니다.");
    } finally {
      setCodeLoading(false);
    }
  }

  function enterQuiz(quizId: string) {
    router.push(`/student/quiz/${quizId}?nick=${encodeURIComponent(nickname)}&dept=${encodeURIComponent(department)}`);
  }

  return (
    <main style={{ minHeight: "100vh", padding: "24px" }}>
      {/* Header */}
      <div style={{ maxWidth: "580px", margin: "0 auto", display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "28px" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
          <button onClick={() => router.push("/")} style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: "20px" }}>←</button>
          <h1 style={{ fontSize: "22px", fontWeight: 900, background: "linear-gradient(135deg,#6c47ff,#00d4ff)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
            퀴즈팡
          </h1>
        </div>
        <div style={{ textAlign: "right" }}>
          <div className="badge badge-cyan">✏️ {nickname}</div>
          {department && <div style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "3px" }}>{department}</div>}
        </div>
      </div>

      <div style={{ maxWidth: "580px", margin: "0 auto" }}>
        {/* Tabs */}
        <div style={{ display: "flex", gap: "4px", background: "var(--bg-card)", borderRadius: "14px", padding: "4px", marginBottom: "20px", border: "1px solid var(--border)" }}>
          <TabBtn active={tab === "list"} onClick={() => setTab("list")} icon="📋" label="전체 퀴즈 목록" />
          <TabBtn active={tab === "code"} onClick={() => setTab("code")} icon="🔑" label="코드로 참여" />
        </div>

        {/* ── LIST TAB ── */}
        {tab === "list" && (
          <div className="fade-up">
            <p style={{ fontSize: "13px", color: "var(--text-muted)", marginBottom: "16px" }}>
              공개된 퀴즈 세트를 선택해 바로 시작할 수 있습니다.
            </p>

            {listLoading ? (
              <div style={{ textAlign: "center", padding: "48px", color: "var(--text-muted)" }}>
                <div className="spinner" style={{ width: "32px", height: "32px", margin: "0 auto 16px" }} />
                <p>퀴즈 목록 불러오는 중...</p>
              </div>
            ) : quizList.length === 0 ? (
              <div className="card" style={{ padding: "48px", textAlign: "center", color: "var(--text-muted)" }}>
                <div style={{ fontSize: "40px", marginBottom: "16px" }}>📭</div>
                <p style={{ fontWeight: 600, marginBottom: "8px" }}>아직 공개된 퀴즈가 없습니다</p>
                <p style={{ fontSize: "13px" }}>교육담당자가 퀴즈를 생성하면 여기에 표시됩니다.</p>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
                {quizList.map((quiz) => (
                  <div
                    key={quiz.id}
                    className="card card-hover"
                    style={{ padding: "18px 22px", cursor: "pointer" }}
                    onClick={() => enterQuiz(quiz.id)}
                  >
                    <div style={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: "12px" }}>
                      <div style={{ flex: 1 }}>
                        <h3 style={{ fontWeight: 700, fontSize: "16px", marginBottom: "8px" }}>
                          {quiz.title}
                        </h3>
                        <div style={{ display: "flex", gap: "6px", flexWrap: "wrap", marginBottom: "8px" }}>
                          <span className="badge badge-violet">📌 {quiz.topic}</span>
                          <span className="badge badge-cyan">📝 {quiz.settings?.questionCount}문제</span>
                          <span className="badge badge-orange">⏱ {quiz.settings?.timerSeconds}초</span>
                          <span className="badge" style={{
                            background: quiz.settings?.difficulty === "easy" ? "rgba(0,229,153,0.15)" : quiz.settings?.difficulty === "hard" ? "rgba(239,68,68,0.15)" : "rgba(234,179,8,0.15)",
                            color: quiz.settings?.difficulty === "easy" ? "var(--green)" : quiz.settings?.difficulty === "hard" ? "#EF4444" : "#EAB308",
                            border: `1px solid ${quiz.settings?.difficulty === "easy" ? "rgba(0,229,153,0.3)" : quiz.settings?.difficulty === "hard" ? "rgba(239,68,68,0.3)" : "rgba(234,179,8,0.3)"}`,
                          }}>
                            {DIFF_LABEL[quiz.settings?.difficulty] ?? "🟡 보통"}
                          </span>
                        </div>
                        <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                          {new Date(quiz.createdAt).toLocaleDateString("ko-KR")} 등록
                        </div>
                      </div>
                      <button
                        style={{
                          background: "linear-gradient(135deg,var(--violet),#4f35cc)",
                          color: "white",
                          border: "none",
                          borderRadius: "10px",
                          padding: "10px 18px",
                          fontWeight: 700,
                          fontSize: "13px",
                          cursor: "pointer",
                          whiteSpace: "nowrap",
                          flexShrink: 0,
                        }}
                        onClick={(e) => { e.stopPropagation(); enterQuiz(quiz.id); }}
                      >
                        시작 →
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ── CODE TAB ── */}
        {tab === "code" && (
          <div className="fade-up">
            <p style={{ fontSize: "13px", color: "var(--text-muted)", marginBottom: "16px" }}>
              교육담당자에게 받은 6자리 코드를 입력해 참여할 수 있습니다.
            </p>

            <div className="card" style={{ padding: "28px" }}>
              <input
                className="input-field"
                placeholder="코드 입력 (예: AB3F7K)"
                value={code}
                onChange={(e) => { setCode(e.target.value.toUpperCase().slice(0, 6)); setCodeError(""); setFound(null); }}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
                style={{ textAlign: "center", fontSize: "26px", fontWeight: 900, letterSpacing: "8px", marginBottom: "14px" }}
                maxLength={6}
                autoFocus={tab === "code"}
              />

              {codeError && (
                <p style={{ color: "var(--orange)", fontSize: "13px", textAlign: "center", marginBottom: "12px" }}>
                  {codeError}
                </p>
              )}

              {found && (
                <div style={{ background: "rgba(0,229,153,0.08)", border: "1px solid rgba(0,229,153,0.3)", borderRadius: "12px", padding: "16px", marginBottom: "14px" }}>
                  <div style={{ fontSize: "12px", color: "var(--green)", fontWeight: 700, marginBottom: "8px" }}>✓ 퀴즈를 찾았습니다!</div>
                  <div style={{ fontWeight: 700, fontSize: "16px", marginBottom: "8px" }}>{found.title}</div>
                  <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    <span className="badge badge-cyan">📝 {found.questionCount}문제</span>
                    <span className="badge badge-orange">⏱ 문제당 {found.settings.timerSeconds}초</span>
                    <span className="badge badge-violet">{DIFF_LABEL[found.settings.difficulty] ?? "🟡 보통"}</span>
                  </div>
                </div>
              )}

              {!found ? (
                <button
                  className="btn-primary"
                  style={{ width: "100%", fontSize: "15px", padding: "13px", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}
                  onClick={handleSearch}
                  disabled={codeLoading}
                >
                  {codeLoading ? <><span className="spinner" /><span>검색 중...</span></> : <span>🔍 퀴즈 찾기</span>}
                </button>
              ) : (
                <button
                  className="btn-cyan"
                  style={{ width: "100%", fontSize: "15px", padding: "13px" }}
                  onClick={() => enterQuiz(found!.id)}
                >
                  🚀 퀴즈 시작하기
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

function TabBtn({
  active, onClick, icon, label,
}: {
  active: boolean; onClick: () => void; icon: string; label: string;
}) {
  return (
    <button
      onClick={onClick}
      style={{
        flex: 1,
        padding: "11px 8px",
        borderRadius: "10px",
        border: "none",
        background: active ? "rgba(108,71,255,0.25)" : "transparent",
        color: active ? "var(--violet-light)" : "var(--text-muted)",
        cursor: "pointer",
        fontWeight: 700,
        fontSize: "14px",
        transition: "all 0.15s",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: "6px",
      }}
    >
      {icon} {label}
    </button>
  );
}

export default function StudentPage() {
  return <Suspense><StudentPageInner /></Suspense>;
}
