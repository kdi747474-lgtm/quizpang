"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter } from "next/navigation";

interface QuizSet {
  id: string;
  title: string;
  topic: string;
  accessCode: string;
  settings: { questionCount: number; timerSeconds: number; difficulty: string };
  createdAt: string;
  status: string;
}

type Step = "list" | "create" | "preview";

interface GenQuestion {
  order: number;
  type: string;
  question: string;
  options: string[];
  answer: string;
  explanation: string;
}

const ADMIN_NAME = "관리자";

function AdminPageInner() {
  const router = useRouter();

  useEffect(() => {
    if (sessionStorage.getItem("isAdmin") !== "true") {
      router.replace("/");
    }
  }, [router]);

  const [step, setStep] = useState<Step>("list");
  const [quizzes, setQuizzes] = useState<QuizSet[]>([]);

  // Create form state
  const [title, setTitle] = useState("");
  const [topic, setTopic] = useState("");
  const [inputType, setInputType] = useState<"topic" | "text" | "file">("topic");
  const [textContent, setTextContent] = useState("");
  const [questionCount, setQuestionCount] = useState(5);
  const [difficulty, setDifficulty] = useState<"easy" | "medium" | "hard">("medium");
  const [timerSeconds, setTimerSeconds] = useState(30);
  const [retryLimit, setRetryLimit] = useState<number | null>(null);

  // File upload state
  const [fileInfo, setFileInfo] = useState<{ name: string; truncated: boolean } | null>(null);
  const [fileLoading, setFileLoading] = useState(false);
  const [dragOver, setDragOver] = useState(false);

  async function handleFileUpload(file: File) {
    const allowed = [".pdf", ".md", ".txt"];
    const ext = "." + file.name.split(".").pop()?.toLowerCase();
    if (!allowed.includes(ext)) {
      setError("PDF(.pdf), 마크다운(.md), 텍스트(.txt) 파일만 지원합니다.");
      return;
    }
    setFileLoading(true);
    setError("");
    setFileInfo(null);
    setTextContent("");
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/parse-file", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setTextContent(data.text);
      setFileInfo({ name: data.fileName, truncated: data.truncated });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "파일 읽기 실패");
    } finally {
      setFileLoading(false);
    }
  }

  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [genQuestions, setGenQuestions] = useState<GenQuestion[]>([]);
  const [error, setError] = useState("");

  async function loadQuizzes() {
    try {
      const res = await fetch("/api/quiz");
      if (res.ok) setQuizzes(await res.json());
    } catch {}
  }

  useEffect(() => { loadQuizzes(); }, []);

  async function handleGenerate() {
    if (!title.trim()) { setError("먼저 퀴즈 세트 제목을 입력해주세요."); return; }
    if (inputType === "topic" && !topic.trim()) { setError("주제를 입력해주세요. (예: 생활상식, 개인정보 보호)"); return; }
    if ((inputType === "text" || inputType === "file") && !textContent.trim()) {
      setError(inputType === "file" ? "파일을 먼저 업로드해주세요." : "학습 내용을 붙여넣어 주세요.");
      return;
    }
    setGenerating(true);
    setError("");
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          topic: inputType === "topic" ? topic.trim() : topic.trim() || "일반 상식",
          content: inputType !== "topic" ? textContent.trim() : undefined,
          inputType,
          settings: { questionCount, difficulty, questionType: "multiple" },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "생성 실패");
      if (!data.questions?.length) throw new Error("문제가 생성되지 않았습니다. 다시 시도해주세요.");
      setGenQuestions(data.questions);
      setStep("preview");
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "생성 실패";
      setError(`❌ ${msg}`);
    } finally {
      setGenerating(false);
    }
  }

  async function handleSave() {
    if (!title.trim()) { setError("퀴즈 제목을 입력해주세요."); return; }
    setSaving(true);
    try {
      const res = await fetch("/api/quiz", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          topic: topic.trim() || "직접 입력",
          createdBy: ADMIN_NAME,
          settings: { questionCount, difficulty, questionType: "multiple", timerSeconds, retryLimit },
          questions: genQuestions,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      await loadQuizzes();
      setStep("list");
      resetForm();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "저장 실패");
    } finally {
      setSaving(false);
    }
  }

  function resetForm() {
    setTitle(""); setTopic(""); setTextContent("");
    setQuestionCount(5); setDifficulty("medium"); setTimerSeconds(30);
    setGenQuestions([]); setError(""); setFileInfo(null);
  }

  const timerOptions = [15, 30, 60, 90];

  return (
    <main style={{ minHeight: "100vh", padding: "24px" }}>
      <div style={{ maxWidth: "820px", margin: "0 auto" }}>
        {/* Header */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "28px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <button onClick={() => { sessionStorage.removeItem("isAdmin"); router.push("/"); }}
              style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer", fontSize: "20px" }}>←</button>
            <div>
              <h1 style={{ fontSize: "22px", fontWeight: 900, background: "linear-gradient(135deg,#6c47ff,#00d4ff)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                퀴즈팡
              </h1>
              <p style={{ fontSize: "12px", color: "var(--text-muted)", marginTop: "2px" }}>관리자 대시보드</p>
            </div>
          </div>
          <div className="badge badge-violet">🎓 {ADMIN_NAME}</div>
        </div>

        {/* ─── LIST ─── */}
        {step === "list" && (
          <div className="fade-up">
            <button className="btn-primary glow-violet" style={{ marginBottom: "24px", fontSize: "16px", padding: "14px 28px" }}
              onClick={() => { setStep("create"); setError(""); }}>
              <span>✨ AI 퀴즈 세트 만들기</span>
            </button>

            <h2 style={{ fontSize: "13px", fontWeight: 700, color: "var(--text-muted)", marginBottom: "14px", textTransform: "uppercase", letterSpacing: "0.05em" }}>
              퀴즈 세트 목록 {quizzes.length > 0 && `(${quizzes.length})`}
            </h2>

            {quizzes.length === 0 ? (
              <div className="card" style={{ padding: "48px", textAlign: "center", color: "var(--text-muted)" }}>
                <div style={{ fontSize: "40px", marginBottom: "16px" }}>📝</div>
                <p>아직 생성된 퀴즈 세트가 없습니다.</p>
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                {quizzes.map((q) => (
                  <div key={q.id} className="card card-hover" style={{ padding: "18px 22px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "space-between" }}
                    onClick={() => router.push(`/admin/quiz/${q.id}`)}>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: "15px", marginBottom: "6px" }}>{q.title}</div>
                      <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                        <span className="badge badge-violet">📌 {q.topic}</span>
                        <span className="badge badge-cyan">📝 {q.settings?.questionCount}문제</span>
                        <span className="badge badge-orange">⏱ {q.settings?.timerSeconds}초</span>
                        <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                          {new Date(q.createdAt).toLocaleDateString("ko-KR")}
                        </span>
                      </div>
                    </div>
                    <div style={{ textAlign: "center", background: "rgba(108,71,255,0.12)", border: "1px solid rgba(108,71,255,0.3)", borderRadius: "10px", padding: "8px 14px" }}>
                      <div style={{ fontSize: "19px", fontWeight: 900, color: "var(--cyan)", letterSpacing: "3px" }}>{q.accessCode}</div>
                      <div style={{ fontSize: "9px", color: "var(--text-muted)" }}>입장코드</div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* ─── CREATE ─── */}
        {step === "create" && (
          <div className="fade-up">
            <button className="btn-ghost" style={{ marginBottom: "20px" }} onClick={() => { setStep("list"); resetForm(); }}>← 돌아가기</button>
            <div className="card" style={{ padding: "32px" }}>
              <h2 style={{ fontSize: "20px", fontWeight: 900, marginBottom: "6px" }}>✨ 퀴즈 세트 생성</h2>
              <p style={{ color: "var(--text-muted)", fontSize: "13px", marginBottom: "24px" }}>
                아래 3단계를 채우고 AI 생성 버튼을 누르세요
              </p>

              {/* STEP 1: 세트 제목 */}
              <FormGroup label="① 세트 제목 *">
                <input className="input-field" placeholder="예: IQ 테스트, 개인정보 보호법 기초 퀴즈" value={title}
                  onChange={(e) => { setTitle(e.target.value); setError(""); }}
                  style={{ borderColor: title.trim() ? "rgba(0,229,153,0.5)" : undefined }} />
              </FormGroup>

              {/* STEP 2: 입력 방식 */}
              <FormGroup label="② 입력 방식 *">
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  {([
                    { key: "topic", icon: "📌", label: "주제 입력" },
                    { key: "text",  icon: "📄", label: "본문 붙여넣기" },
                    { key: "file",  icon: "📁", label: "파일 업로드" },
                  ] as const).map(({ key, icon, label }) => (
                    <button key={key} onClick={() => { setInputType(key); setError(""); }}
                      style={{ padding: "8px 18px", borderRadius: "10px", border: `2px solid ${inputType === key ? "var(--violet)" : "var(--border)"}`, background: inputType === key ? "rgba(108,71,255,0.15)" : "var(--bg-card2)", color: inputType === key ? "var(--violet-light)" : "var(--text-muted)", cursor: "pointer", fontWeight: 700, fontSize: "14px" }}>
                      {icon} {label}
                    </button>
                  ))}
                </div>
              </FormGroup>

              {inputType === "topic" && (
                <FormGroup label="퀴즈 주제 *">
                  <input
                    className="input-field"
                    placeholder="예: 생활상식, 개인정보 보호, 화재 안전, 파이썬 기초"
                    value={topic}
                    onChange={(e) => { setTopic(e.target.value); setError(""); }}
                    autoFocus
                  />
                  <p style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "6px" }}>
                    💡 키워드 하나만 입력해도 AI가 자동으로 문제를 만들어줍니다
                  </p>
                </FormGroup>
              )}

              {inputType === "text" && (
                <FormGroup label="학습 내용 붙여넣기 *">
                  <textarea
                    className="input-field"
                    placeholder="학습 자료나 교안 텍스트를 여기에 붙여넣으세요...&#10;(예: 일반 생활 상식에 관한 내용)"
                    value={textContent}
                    onChange={(e) => { setTextContent(e.target.value); setError(""); }}
                    style={{ minHeight: "140px", resize: "vertical" }}
                  />
                  <p style={{ fontSize: "11px", color: "var(--text-muted)", marginTop: "6px" }}>
                    💡 텍스트가 많을수록 더 정확한 문제가 생성됩니다
                  </p>
                </FormGroup>
              )}

              {inputType === "file" && (
                <FormGroup label="파일 업로드 * (PDF · MD · TXT)">
                  {/* Drop zone */}
                  <div
                    onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                    onDragLeave={() => setDragOver(false)}
                    onDrop={(e) => {
                      e.preventDefault(); setDragOver(false);
                      const f = e.dataTransfer.files[0];
                      if (f) handleFileUpload(f);
                    }}
                    onClick={() => document.getElementById("file-input")?.click()}
                    style={{
                      border: `2px dashed ${dragOver ? "var(--violet)" : fileInfo ? "var(--green)" : "var(--border)"}`,
                      borderRadius: "14px",
                      padding: "32px 20px",
                      textAlign: "center",
                      cursor: "pointer",
                      background: dragOver ? "rgba(108,71,255,0.07)" : fileInfo ? "rgba(0,229,153,0.05)" : "var(--bg-card2)",
                      transition: "all 0.15s",
                    }}
                  >
                    <input
                      id="file-input"
                      type="file"
                      accept=".pdf,.md,.txt"
                      style={{ display: "none" }}
                      onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFileUpload(f); e.target.value = ""; }}
                    />
                    {fileLoading ? (
                      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "10px" }}>
                        <span className="spinner" style={{ width: "28px", height: "28px" }} />
                        <span style={{ color: "var(--text-muted)", fontSize: "13px" }}>파일 읽는 중...</span>
                      </div>
                    ) : fileInfo ? (
                      <div>
                        <div style={{ fontSize: "32px", marginBottom: "8px" }}>✅</div>
                        <div style={{ fontWeight: 700, color: "var(--green)", marginBottom: "4px" }}>{fileInfo.name}</div>
                        <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                          {fileInfo.truncated ? "⚠️ 내용이 너무 길어 앞 8,000자만 사용됩니다" : "파일 읽기 완료 — 다른 파일로 교체하려면 클릭"}
                        </div>
                      </div>
                    ) : (
                      <div>
                        <div style={{ fontSize: "36px", marginBottom: "8px" }}>📁</div>
                        <div style={{ fontWeight: 700, marginBottom: "6px" }}>파일을 여기에 드래그하거나 클릭해서 선택</div>
                        <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>PDF · MD · TXT / 최대 10 MB</div>
                      </div>
                    )}
                  </div>

                  {/* Extracted text preview */}
                  {textContent && !fileLoading && (
                    <div style={{ marginTop: "12px", background: "var(--bg-card2)", border: "1px solid var(--border)", borderRadius: "10px", padding: "12px", maxHeight: "120px", overflowY: "auto" }}>
                      <div style={{ fontSize: "11px", color: "var(--text-muted)", marginBottom: "6px", fontWeight: 700 }}>추출된 텍스트 미리보기</div>
                      <pre style={{ fontSize: "11px", color: "var(--text-secondary)", whiteSpace: "pre-wrap", wordBreak: "break-word", margin: 0 }}>
                        {textContent.slice(0, 400)}{textContent.length > 400 ? "…" : ""}
                      </pre>
                    </div>
                  )}
                </FormGroup>
              )}

              {/* STEP 3: 설정 */}
              {/* 문제 수 */}
              <FormGroup label="③ 문제 수">
                <div style={{ display: "flex", gap: "8px" }}>
                  {[5, 10, 20].map((n) => (
                    <OptionBtn key={n} active={questionCount === n} onClick={() => setQuestionCount(n)} label={`${n}개`} />
                  ))}
                </div>
              </FormGroup>

              {/* 난이도 */}
              <FormGroup label="난이도 (선택)">
                <div style={{ display: "flex", gap: "8px" }}>
                  <OptionBtn active={difficulty === "easy"} onClick={() => setDifficulty("easy")} label="🟢 쉬움" />
                  <OptionBtn active={difficulty === "medium"} onClick={() => setDifficulty("medium")} label="🟡 보통" />
                  <OptionBtn active={difficulty === "hard"} onClick={() => setDifficulty("hard")} label="🔴 어려움" />
                </div>
              </FormGroup>

              {/* 타이머 */}
              <FormGroup label="문제당 타이머 (선택)">
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                  {timerOptions.map((t) => (
                    <OptionBtn key={t} active={timerSeconds === t} onClick={() => setTimerSeconds(t)} label={`${t}초`} />
                  ))}
                </div>
              </FormGroup>

              {/* 재도전 */}
              <FormGroup label="재도전 허용">
                <div style={{ display: "flex", gap: "8px" }}>
                  <OptionBtn active={retryLimit === null} onClick={() => setRetryLimit(null)} label="무제한" />
                  <OptionBtn active={retryLimit === 1} onClick={() => setRetryLimit(1)} label="1회" />
                  <OptionBtn active={retryLimit === 3} onClick={() => setRetryLimit(3)} label="3회" />
                </div>
              </FormGroup>

              {error && <p style={{ color: "var(--orange)", fontSize: "13px", marginBottom: "12px" }}>{error}</p>}

              {/* Generate button */}
              <div style={{ marginTop: "8px" }}>
                {!title.trim() && (
                  <p style={{ fontSize: "12px", color: "var(--orange)", marginBottom: "8px" }}>
                    ⚠️ 세트 제목을 먼저 입력해주세요
                  </p>
                )}
                <button
                  className="btn-primary"
                  style={{
                    width: "100%", padding: "14px", fontSize: "16px",
                    display: "flex", alignItems: "center", justifyContent: "center", gap: "10px",
                    opacity: !title.trim() ? 0.6 : 1,
                  }}
                  onClick={handleGenerate}
                  disabled={generating}
                >
                  {generating
                    ? <><span className="spinner" /><span>AI가 문제 생성 중... (최대 30초)</span></>
                    : <span>🤖 AI 문제 생성하기</span>}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ─── PREVIEW ─── */}
        {step === "preview" && (
          <div className="fade-up">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", marginBottom: "20px", flexWrap: "wrap", gap: "12px" }}>
              <div>
                <h2 style={{ fontSize: "18px", fontWeight: 900 }}>{title || "퀴즈 미리보기"}</h2>
                <p style={{ color: "var(--text-muted)", fontSize: "13px", marginTop: "4px" }}>
                  {genQuestions.length}문제 생성 완료 — 내용을 확인하고 공개하세요
                </p>
              </div>
              <div style={{ display: "flex", gap: "10px" }}>
                <button className="btn-ghost" onClick={() => setStep("create")}>다시 생성</button>
                <button className="btn-cyan" style={{ display: "flex", alignItems: "center", gap: "8px" }} onClick={handleSave} disabled={saving}>
                  {saving ? <><span className="spinner" style={{ borderTopColor: "#0a0718" }} />저장 중...</> : "🚀 공개하기"}
                </button>
              </div>
            </div>

            {error && <p style={{ color: "var(--orange)", fontSize: "13px", marginBottom: "12px" }}>{error}</p>}

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {genQuestions.map((q, i) => (
                <div key={i} className="card" style={{ padding: "20px 24px" }}>
                  <div style={{ display: "flex", gap: "12px", marginBottom: "12px" }}>
                    <span style={{ background: "rgba(108,71,255,0.2)", color: "var(--violet-light)", fontWeight: 900, width: "30px", height: "30px", borderRadius: "8px", display: "flex", alignItems: "center", justifyContent: "center", fontSize: "13px", flexShrink: 0 }}>
                      Q{i + 1}
                    </span>
                    <p style={{ fontWeight: 600, fontSize: "14px", paddingTop: "4px" }}>{q.question}</p>
                  </div>
                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "6px", marginBottom: "10px" }}>
                    {q.options.map((opt, j) => (
                      <div key={j} style={{ padding: "8px 12px", borderRadius: "8px", background: opt === q.answer ? "rgba(0,229,153,0.1)" : "var(--bg-card2)", border: `1px solid ${opt === q.answer ? "var(--green)" : "var(--border)"}`, fontSize: "13px", color: opt === q.answer ? "var(--green)" : "var(--text-muted)", display: "flex", gap: "6px" }}>
                        <span style={{ fontWeight: 700 }}>{String.fromCharCode(65 + j)}</span>{opt}
                        {opt === q.answer && <span style={{ marginLeft: "auto" }}>✓</span>}
                      </div>
                    ))}
                  </div>
                  {q.explanation && (
                    <div style={{ background: "rgba(108,71,255,0.08)", border: "1px solid rgba(108,71,255,0.2)", borderRadius: "8px", padding: "10px 12px", fontSize: "12px", color: "var(--text-muted)" }}>
                      💡 {q.explanation}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </main>
  );
}

function FormGroup({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: "20px" }}>
      <label style={{ display: "block", fontSize: "12px", fontWeight: 700, color: "var(--text-muted)", marginBottom: "8px", textTransform: "uppercase", letterSpacing: "0.05em" }}>
        {label}
      </label>
      {children}
    </div>
  );
}

function OptionBtn({ active, onClick, label }: { active: boolean; onClick: () => void; label: string }) {
  return (
    <button onClick={onClick} style={{ padding: "8px 16px", borderRadius: "10px", border: `2px solid ${active ? "var(--violet)" : "var(--border)"}`, background: active ? "rgba(108,71,255,0.15)" : "var(--bg-card2)", color: active ? "var(--violet-light)" : "var(--text-muted)", cursor: "pointer", fontWeight: 700, fontSize: "14px", transition: "all 0.15s" }}>
      {label}
    </button>
  );
}

export default function AdminPage() {
  return <Suspense><AdminPageInner /></Suspense>;
}
