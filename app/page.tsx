"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function Home() {
  const router = useRouter();
  const [mode, setMode] = useState<"choose" | "admin" | "student">("choose");
  const [nickname, setNickname] = useState("");
  const [department, setDepartment] = useState("");
  const [adminPw, setAdminPw] = useState("");
  const [error, setError] = useState("");

  function handleStudentEnter() {
    if (nickname.trim().length < 2) {
      setError("닉네임을 2자 이상 입력해주세요.");
      return;
    }
    sessionStorage.setItem("nickname", nickname.trim());
    sessionStorage.setItem("department", department.trim());
    router.push(`/student?nick=${encodeURIComponent(nickname.trim())}`);
  }

  function handleAdminLogin() {
    const pw = process.env.NEXT_PUBLIC_ADMIN_PASSWORD ?? "admin1234";
    if (adminPw === pw) {
      sessionStorage.setItem("isAdmin", "true");
      router.push("/admin");
    } else {
      setError("비밀번호가 올바르지 않습니다.");
    }
  }

  return (
    <main
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
      }}
    >
      {/* Logo */}
      <div className="fade-up" style={{ textAlign: "center", marginBottom: "48px" }}>
        <h1
          style={{
            fontSize: "60px",
            fontWeight: 900,
            background: "linear-gradient(135deg, #6c47ff 30%, #00d4ff)",
            WebkitBackgroundClip: "text",
            WebkitTextFillColor: "transparent",
            letterSpacing: "-2px",
            lineHeight: 1,
          }}
        >
          ⚡ 퀴즈팡
        </h1>
        <p style={{ color: "var(--text-muted)", fontSize: "16px", marginTop: "12px" }}>
          AI가 만드는 퀴즈 · 실시간 리더보드
        </p>
      </div>

      {/* ---- MODE: CHOOSE ---- */}
      {mode === "choose" && (
        <div
          className="fade-up"
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "16px",
            width: "100%",
            maxWidth: "440px",
          }}
        >
          <ModeCard
            icon="🎓"
            title="교육담당자"
            desc="퀴즈 생성 · 관리"
            color="var(--violet)"
            onClick={() => { setMode("admin"); setError(""); }}
          />
          <ModeCard
            icon="✏️"
            title="임직원"
            desc="퀴즈 응시"
            color="var(--cyan)"
            onClick={() => { setMode("student"); setError(""); }}
          />
        </div>
      )}

      {/* ---- MODE: ADMIN ---- */}
      {mode === "admin" && (
        <div
          className="card fade-up"
          style={{ width: "100%", maxWidth: "400px", padding: "32px" }}
        >
          <button
            onClick={() => { setMode("choose"); setError(""); }}
            style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", marginBottom: "20px", fontSize: "14px" }}
          >
            ← 돌아가기
          </button>
          <div style={{ marginBottom: "20px" }}>
            <div style={{ fontSize: "32px", marginBottom: "8px" }}>🔐</div>
            <h2 style={{ fontSize: "20px", fontWeight: 900 }}>관리자 로그인</h2>
            <p style={{ color: "var(--text-muted)", fontSize: "13px", marginTop: "4px" }}>
              관리자 비밀번호를 입력해주세요
            </p>
          </div>
          <input
            className="input-field"
            type="password"
            placeholder="비밀번호"
            value={adminPw}
            onChange={(e) => { setAdminPw(e.target.value); setError(""); }}
            onKeyDown={(e) => e.key === "Enter" && handleAdminLogin()}
            style={{ marginBottom: "16px" }}
            autoFocus
          />
          {error && (
            <p style={{ color: "var(--orange)", fontSize: "13px", marginBottom: "12px" }}>
              {error}
            </p>
          )}
          <button
            className="btn-primary"
            style={{ width: "100%", padding: "14px", fontSize: "15px" }}
            onClick={handleAdminLogin}
          >
            <span>입장하기 →</span>
          </button>
        </div>
      )}

      {/* ---- MODE: STUDENT ---- */}
      {mode === "student" && (
        <div
          className="card fade-up"
          style={{ width: "100%", maxWidth: "400px", padding: "32px" }}
        >
          <button
            onClick={() => { setMode("choose"); setError(""); }}
            style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", marginBottom: "20px", fontSize: "14px" }}
          >
            ← 돌아가기
          </button>
          <div style={{ marginBottom: "20px" }}>
            <div style={{ fontSize: "32px", marginBottom: "8px" }}>✏️</div>
            <h2 style={{ fontSize: "20px", fontWeight: 900 }}>퀴즈 참여</h2>
            <p style={{ color: "var(--text-muted)", fontSize: "13px", marginTop: "4px" }}>
              닉네임으로 입장합니다
            </p>
          </div>
          <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "var(--text-muted)", marginBottom: "6px", textTransform: "uppercase", letterSpacing: "0.05em" }}>
            닉네임 *
          </label>
          <input
            className="input-field"
            placeholder="2~10자 (예: 홍길동)"
            value={nickname}
            onChange={(e) => { setNickname(e.target.value.slice(0, 10)); setError(""); }}
            onKeyDown={(e) => e.key === "Enter" && handleStudentEnter()}
            style={{ marginBottom: "12px" }}
            autoFocus
            maxLength={10}
          />
          <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "var(--text-muted)", marginBottom: "6px", textTransform: "uppercase", letterSpacing: "0.05em" }}>
            부서/팀 (선택)
          </label>
          <input
            className="input-field"
            placeholder="예: 개발팀, 마케팅팀"
            value={department}
            onChange={(e) => setDepartment(e.target.value.slice(0, 20))}
            onKeyDown={(e) => e.key === "Enter" && handleStudentEnter()}
            style={{ marginBottom: "16px" }}
            maxLength={20}
          />
          {error && (
            <p style={{ color: "var(--orange)", fontSize: "13px", marginBottom: "12px" }}>
              {error}
            </p>
          )}
          <button
            className="btn-cyan"
            style={{ width: "100%", padding: "14px", fontSize: "15px" }}
            onClick={handleStudentEnter}
          >
            입장하기 →
          </button>
        </div>
      )}
    </main>
  );
}

function ModeCard({
  icon,
  title,
  desc,
  color,
  onClick,
}: {
  icon: string;
  title: string;
  desc: string;
  color: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      style={{
        background: "var(--bg-card)",
        border: `2px solid var(--border)`,
        borderRadius: "16px",
        padding: "28px 20px",
        cursor: "pointer",
        textAlign: "center",
        transition: "all 0.2s",
      }}
      onMouseEnter={(e) => {
        (e.currentTarget as HTMLButtonElement).style.borderColor = color;
        (e.currentTarget as HTMLButtonElement).style.background = `rgba(${color === "var(--violet)" ? "108,71,255" : "0,212,255"},0.08)`;
      }}
      onMouseLeave={(e) => {
        (e.currentTarget as HTMLButtonElement).style.borderColor = "var(--border)";
        (e.currentTarget as HTMLButtonElement).style.background = "var(--bg-card)";
      }}
    >
      <div style={{ fontSize: "36px", marginBottom: "12px" }}>{icon}</div>
      <div style={{ fontWeight: 800, fontSize: "16px", marginBottom: "6px" }}>{title}</div>
      <div style={{ fontSize: "13px", color: "var(--text-muted)" }}>{desc}</div>
    </button>
  );
}
