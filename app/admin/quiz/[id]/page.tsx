"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useRouter, useParams } from "next/navigation";
import { db } from "@/lib/firebase";
import { onSnapshot, doc } from "firebase/firestore";

interface RankEntry {
  rank: number;
  nickname: string;
  department: string | null;
  score: number;
  totalQuestions: number;
  totalTimeMs: number;
  submittedAt: string;
}

interface QuizDetail {
  id: string;
  title: string;
  topic: string;
  accessCode: string;
  settings: { questionCount: number; timerSeconds: number; difficulty: string };
  questions: Array<{ id: string; question: string; options: string[]; answer: string; explanation: string }>;
  leaderboard: RankEntry[];
}

function AdminQuizDetailInner() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();

  useEffect(() => {
    if (sessionStorage.getItem("isAdmin") !== "true") router.replace("/");
  }, [router]);

  const [quiz, setQuiz] = useState<QuizDetail | null>(null);
  const [leaderboard, setLeaderboard] = useState<RankEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<"leaderboard" | "questions">("leaderboard");
  const [copied, setCopied] = useState(false);

  const loadQuiz = useCallback(async () => {
    try {
      const res = await fetch(`/api/quiz/${id}`);
      if (!res.ok) throw new Error();
      const data = await res.json();
      setQuiz(data);
      setLeaderboard(data.leaderboard ?? []);
    } catch {
      router.push("/admin");
    } finally {
      setLoading(false);
    }
  }, [id, router]);

  useEffect(() => { loadQuiz(); }, [loadQuiz]);

  // Real-time leaderboard via Firebase onSnapshot
  useEffect(() => {
    const unsub = onSnapshot(doc(db, "leaderboards", id), (snap) => {
      if (snap.exists()) {
        const rankings = snap.data().rankings ?? [];
        setLeaderboard(rankings.map((r: Omit<RankEntry, "rank">, i: number) => ({ ...r, rank: i + 1 })));
      }
    });
    return () => unsub();
  }, [id]);

  function copyCode() {
    if (!quiz) return;
    navigator.clipboard.writeText(quiz.accessCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (loading) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div className="spinner" style={{ width: "40px", height: "40px", borderWidth: "3px" }} />
    </div>
  );
  if (!quiz) return null;

  const top3 = leaderboard.slice(0, 3);

  return (
    <main style={{ minHeight: "100vh", padding: "24px" }}>
      <div style={{ maxWidth: "800px", margin: "0 auto" }}>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "24px" }}>
          <button onClick={() => router.push("/admin")} style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: "20px" }}>←</button>
          <div style={{ flex: 1 }}>
            <h1 style={{ fontSize: "20px", fontWeight: 900 }}>{quiz.title}</h1>
            <div style={{ display: "flex", gap: "8px", marginTop: "6px", flexWrap: "wrap" }}>
              <span className="badge badge-violet">📌 {quiz.topic}</span>
              <span className="badge badge-cyan">📝 {quiz.questions?.length}문제</span>
              <span className="badge badge-orange">⏱ {quiz.settings?.timerSeconds}초</span>
              <span className="badge badge-green">👥 {leaderboard.length}명 참여</span>
            </div>
          </div>
        </div>

        {/* Code panel */}
        <div className="card" style={{ padding: "20px 24px", marginBottom: "20px", background: "linear-gradient(135deg,rgba(108,71,255,0.12),rgba(0,212,255,0.06))", borderColor: "rgba(108,71,255,0.4)" }}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: "12px" }}>
            <div>
              <p style={{ fontSize: "11px", fontWeight: 700, color: "var(--text-muted)", marginBottom: "6px", textTransform: "uppercase", letterSpacing: "0.05em" }}>학습자 입장 코드</p>
              <div style={{ fontSize: "38px", fontWeight: 900, letterSpacing: "8px", color: "var(--cyan)", fontVariantNumeric: "tabular-nums" }}>
                {quiz.accessCode}
              </div>
            </div>
            <div style={{ display: "flex", gap: "10px" }}>
              <button className="btn-primary" onClick={copyCode} style={{ minWidth: "110px" }}>
                <span>{copied ? "✓ 복사됨" : "코드 복사"}</span>
              </button>
            </div>
          </div>
          <p style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "10px" }}>
            임직원이 이 코드를 입력해 퀴즈에 참여합니다. 리더보드는 실시간으로 갱신됩니다.
          </p>
        </div>

        {/* Tabs */}
        <div style={{ display: "flex", gap: "4px", background: "var(--bg-card)", borderRadius: "12px", padding: "4px", marginBottom: "16px", border: "1px solid var(--border)" }}>
          {(["leaderboard", "questions"] as const).map((t) => (
            <button key={t} onClick={() => setTab(t)} style={{ flex: 1, padding: "10px", borderRadius: "10px", border: "none", background: tab === t ? "rgba(108,71,255,0.25)" : "transparent", color: tab === t ? "var(--violet-light)" : "var(--text-muted)", cursor: "pointer", fontWeight: 700, fontSize: "14px", transition: "all 0.15s" }}>
              {t === "leaderboard" ? "🏆 실시간 리더보드" : "📋 문제 목록"}
            </button>
          ))}
        </div>

        {/* Leaderboard */}
        {tab === "leaderboard" && (
          <div className="fade-up">
            {leaderboard.length === 0 ? (
              <div className="card" style={{ padding: "48px", textAlign: "center", color: "var(--text-muted)" }}>
                <div style={{ fontSize: "40px", marginBottom: "16px" }}>⏳</div>
                <p>아직 참여자가 없습니다.</p>
                <p style={{ fontSize: "12px", marginTop: "8px" }}>코드를 공유해 참여를 유도하세요.</p>
              </div>
            ) : (
              <>
                {/* Podium */}
                {top3.length >= 2 && (
                  <div style={{ display: "flex", justifyContent: "center", alignItems: "flex-end", gap: "10px", marginBottom: "24px", paddingTop: "16px" }}>
                    {[top3[1], top3[0], top3[2]].filter(Boolean).map((entry, pi) => {
                      const medals = ["🥇", "🥈", "🥉"];
                      const hs = [90, 120, 70];
                      const origIdx = [1, 0, 2][pi];
                      return (
                        <div key={entry.rank} style={{ textAlign: "center", flex: 1, maxWidth: "160px" }}>
                          <div style={{ fontSize: "22px", marginBottom: "6px" }}>{medals[entry.rank - 1]}</div>
                          <div style={{ fontWeight: 700, fontSize: "13px", marginBottom: "2px", color: entry.rank === 1 ? "var(--cyan)" : "var(--text)" }}>{entry.nickname}</div>
                          {entry.department && <div style={{ fontSize: "11px", color: "var(--text-muted)", marginBottom: "4px" }}>{entry.department}</div>}
                          <div style={{ fontSize: "12px", color: "var(--text-muted)", marginBottom: "8px" }}>{entry.score}/{entry.totalQuestions}점</div>
                          <div style={{ height: `${hs[origIdx]}px`, background: entry.rank === 1 ? "linear-gradient(to top,rgba(108,71,255,0.5),rgba(0,212,255,0.2))" : "rgba(108,71,255,0.15)", borderRadius: "8px 8px 0 0", border: `1px solid ${entry.rank === 1 ? "rgba(108,71,255,0.5)" : "var(--border)"}` }} />
                        </div>
                      );
                    })}
                  </div>
                )}
                <div style={{ display: "flex", flexDirection: "column", gap: "8px" }}>
                  {leaderboard.map((entry) => (
                    <div key={`${entry.nickname}-${entry.submittedAt}`} className="card" style={{ padding: "12px 18px", display: "flex", alignItems: "center", gap: "14px", background: entry.rank === 1 ? "rgba(108,71,255,0.08)" : "var(--bg-card)", borderColor: entry.rank === 1 ? "rgba(108,71,255,0.4)" : "var(--border)" }}>
                      <span style={{ fontWeight: 900, fontSize: "16px", width: "32px", textAlign: "center" }} className={entry.rank <= 3 ? `rank-${entry.rank}` : ""}>
                        {entry.rank <= 3 ? ["🥇", "🥈", "🥉"][entry.rank - 1] : entry.rank}
                      </span>
                      <div style={{ flex: 1 }}>
                        <span style={{ fontWeight: 700, fontSize: "14px" }}>{entry.nickname}</span>
                        {entry.department && <span style={{ fontSize: "12px", color: "var(--text-muted)", marginLeft: "8px" }}>{entry.department}</span>}
                      </div>
                      <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                        ⏱ {(entry.totalTimeMs / 1000).toFixed(1)}초
                      </span>
                      <span style={{ fontWeight: 900, fontSize: "16px", color: entry.score / entry.totalQuestions >= 0.8 ? "var(--green)" : entry.score / entry.totalQuestions >= 0.5 ? "var(--cyan)" : "var(--orange)", minWidth: "52px", textAlign: "right" }}>
                        {entry.score}/{entry.totalQuestions}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* Questions */}
        {tab === "questions" && (
          <div className="fade-up" style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
            {quiz.questions?.map((q, i) => (
              <div key={q.id} className="card" style={{ padding: "18px 22px" }}>
                <div style={{ display: "flex", gap: "10px", marginBottom: "10px" }}>
                  <span style={{ background: "rgba(108,71,255,0.2)", color: "var(--violet-light)", fontWeight: 900, width: "28px", height: "28px", borderRadius: "7px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "12px", flexShrink: 0 }}>{i + 1}</span>
                  <p style={{ fontWeight: 600, fontSize: "14px", paddingTop: "2px" }}>{q.question}</p>
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px", marginBottom: "8px" }}>
                  {q.options.map((opt, j) => (
                    <div key={j} style={{ padding: "7px 10px", borderRadius: "7px", background: opt === q.answer ? "rgba(0,229,153,0.1)" : "var(--bg-card2)", border: `1px solid ${opt === q.answer ? "var(--green)" : "var(--border)"}`, fontSize: "12px", color: opt === q.answer ? "var(--green)" : "var(--text-muted)", display: "flex", gap: "6px" }}>
                      <span style={{ fontWeight: 700 }}>{String.fromCharCode(65 + j)}</span>{opt}
                    </div>
                  ))}
                </div>
                {q.explanation && <div style={{ background: "rgba(108,71,255,0.06)", border: "1px solid rgba(108,71,255,0.15)", borderRadius: "7px", padding: "8px 10px", fontSize: "12px", color: "var(--text-muted)" }}>💡 {q.explanation}</div>}
              </div>
            ))}
          </div>
        )}
      </div>
    </main>
  );
}

export default function AdminQuizDetail() {
  return <Suspense><AdminQuizDetailInner /></Suspense>;
}
