"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useParams, useSearchParams } from "next/navigation";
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

function LeaderboardInner() {
  const router = useRouter();
  const { id } = useParams<{ id: string }>();
  const params = useSearchParams();
  const nickname = params.get("nick") ?? sessionStorage.getItem("nickname") ?? "학습자";

  const [title, setTitle] = useState("");
  const [leaderboard, setLeaderboard] = useState<RankEntry[]>([]);
  const [loading, setLoading] = useState(true);

  // Load quiz title
  useEffect(() => {
    fetch(`/api/quiz/${id}`)
      .then((r) => r.json())
      .then((d) => { setTitle(d.title ?? ""); })
      .catch(() => {});
  }, [id]);

  // Real-time leaderboard
  useEffect(() => {
    const unsub = onSnapshot(doc(db, "leaderboards", id), (snap) => {
      if (snap.exists()) {
        const rankings = snap.data().rankings ?? [];
        setLeaderboard(rankings.map((r: Omit<RankEntry, "rank">, i: number) => ({ ...r, rank: i + 1 })));
      }
      setLoading(false);
    });
    return () => unsub();
  }, [id]);

  const myEntry = leaderboard.find((e) => e.nickname === nickname);

  if (loading) return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center" }}>
      <div className="spinner" style={{ width: "40px", height: "40px", borderWidth: "3px" }} />
    </div>
  );

  return (
    <main style={{ minHeight: "100vh", padding: "24px" }}>
      <div style={{ maxWidth: "580px", margin: "0 auto" }}>
        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "24px" }}>
          <button onClick={() => router.push(`/student?nick=${encodeURIComponent(nickname)}`)} style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: "20px" }}>←</button>
          <div>
            <h1 style={{ fontSize: "20px", fontWeight: 900 }}>🏆 실시간 리더보드</h1>
            {title && <p style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "2px" }}>{title}</p>}
          </div>
          <div style={{ marginLeft: "auto" }}>
            <div style={{ width: "8px", height: "8px", borderRadius: "50%", background: "var(--green)", boxShadow: "0 0 6px var(--green)", display: "inline-block" }} />
            <span style={{ fontSize: "11px", color: "var(--text-muted)", marginLeft: "6px" }}>실시간</span>
          </div>
        </div>

        {/* My rank */}
        {myEntry && (
          <div className="card fade-up" style={{ padding: "18px 20px", marginBottom: "18px", background: "linear-gradient(135deg,rgba(108,71,255,0.18),rgba(0,212,255,0.08))", borderColor: "rgba(108,71,255,0.5)" }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div>
                <p style={{ fontSize: "11px", color: "var(--text-muted)", marginBottom: "4px" }}>내 순위</p>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <span style={{ fontSize: "30px", fontWeight: 900, color: "var(--cyan)" }}>{myEntry.rank}위</span>
                  <span style={{ fontSize: "14px", fontWeight: 700 }}>{myEntry.nickname}</span>
                  {myEntry.department && <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>{myEntry.department}</span>}
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: "26px", fontWeight: 900, color: myEntry.score / myEntry.totalQuestions >= 0.8 ? "var(--green)" : "var(--orange)" }}>
                  {myEntry.score}/{myEntry.totalQuestions}
                </div>
                <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>{(myEntry.totalTimeMs / 1000).toFixed(1)}초</div>
              </div>
            </div>
          </div>
        )}

        {leaderboard.length === 0 ? (
          <div className="card" style={{ padding: "48px", textAlign: "center", color: "var(--text-muted)" }}>
            아직 참여자가 없습니다.
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "7px" }}>
            {leaderboard.map((entry) => {
              const isMe = entry.nickname === nickname;
              return (
                <div key={`${entry.nickname}-${entry.rank}`} className="card" style={{ padding: "12px 18px", display: "flex", alignItems: "center", gap: "12px", borderColor: isMe ? "rgba(108,71,255,0.5)" : "var(--border)", background: isMe ? "rgba(108,71,255,0.06)" : "var(--bg-card)" }}>
                  <span style={{ fontWeight: 900, fontSize: "15px", width: "32px", textAlign: "center" }} className={entry.rank <= 3 ? `rank-${entry.rank}` : ""}>
                    {entry.rank <= 3 ? ["🥇", "🥈", "🥉"][entry.rank - 1] : entry.rank}
                  </span>
                  <div style={{ flex: 1 }}>
                    <span style={{ fontWeight: 700, fontSize: "14px", color: isMe ? "var(--cyan)" : "var(--text)" }}>
                      {entry.nickname}
                      {isMe && <span style={{ fontSize: "11px", color: "var(--text-muted)", fontWeight: 400, marginLeft: "6px" }}>(나)</span>}
                    </span>
                    {entry.department && <span style={{ fontSize: "12px", color: "var(--text-muted)", marginLeft: "8px" }}>{entry.department}</span>}
                  </div>
                  <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>⏱ {(entry.totalTimeMs / 1000).toFixed(1)}초</span>
                  <span style={{ fontWeight: 900, fontSize: "15px", color: entry.score / entry.totalQuestions >= 0.8 ? "var(--green)" : entry.score / entry.totalQuestions >= 0.5 ? "var(--cyan)" : "var(--orange)", minWidth: "48px", textAlign: "right" }}>
                    {entry.score}/{entry.totalQuestions}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </main>
  );
}

export default function LeaderboardPage() {
  return <Suspense><LeaderboardInner /></Suspense>;
}
