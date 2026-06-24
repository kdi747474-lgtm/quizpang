# ⚡ 퀴즈팡 — AI 퀴즈 플랫폼

> 교육담당자가 AI로 퀴즈를 생성하고, 임직원이 응시한 뒤 실시간 리더보드로 결과를 확인하는 기업 교육용 플랫폼

---

## 📸 화면 미리보기

### 홈 — 역할 선택
![홈 화면](./public/screenshots/01-home.png)

### 교육담당자 로그인
![관리자 로그인](./public/screenshots/02-admin-login.png)

### 관리자 대시보드 — 퀴즈 세트 목록
![관리자 대시보드](./public/screenshots/03-admin-dashboard.png)

### AI 퀴즈 생성 — 파일 업로드 포함
![퀴즈 생성 폼](./public/screenshots/04-admin-create.png)

### 임직원 — 전체 퀴즈 목록
![학습자 퀴즈 목록](./public/screenshots/05-student-list.png)

### 임직원 — 코드로 참여
![코드 입력](./public/screenshots/06-student-code.png)

### 퀴즈 시작 화면
![퀴즈 시작](./public/screenshots/07-quiz-start.png)

### 퀴즈 응시 — 타이머 & 보기 선택
![퀴즈 응시](./public/screenshots/08-quiz-playing.png)

### 실시간 리더보드
![리더보드](./public/screenshots/09-leaderboard.png)

---

## ✨ 주요 기능

| 기능 | 설명 |
|------|------|
| 🤖 AI 퀴즈 자동 생성 | 주제 키워드 · 본문 붙여넣기 · **PDF/MD 파일 업로드** 3가지 방식으로 퀴즈 즉시 생성 |
| 🎯 문제 설정 | 문제 수(5 · 10 · 20개), 난이도(쉬움/보통/어려움), 문제당 타이머(15/30/60/90초) |
| 🔑 코드 참여 & 목록 선택 | 6자리 입장코드 또는 **전체 퀴즈 목록**에서 자유 선택 |
| ⏱ 카운트다운 타이머 | 원형 타이머 — 시간 부족 시 색상 변화(초록→노랑→빨강) + 흔들림 애니메이션 |
| 📊 실시간 리더보드 | Firebase `onSnapshot` 기반 — 다른 참여자가 제출하는 순간 자동 갱신 |
| 💡 해설 표시 | 퀴즈 완료 후 정답·오답 여부와 함께 AI가 생성한 해설 확인 |
| 🔒 관리자 인증 | 비밀번호 기반 간편 인증 (환경 변수 설정) |

---

## 🛠 기술 스택

| 구분 | 기술 |
|------|------|
| 프레임워크 | Next.js 14 (App Router) |
| 언어 | TypeScript |
| 스타일 | Tailwind CSS v4 + 커스텀 CSS 변수 |
| 데이터베이스 | Firebase Firestore (실시간 리스너) |
| AI 엔진 | OpenAI GPT-4o |
| PDF 파싱 | pdf-parse |
| 배포 | Vercel / 로컬 개발 서버 |

---

## 📁 프로젝트 구조

```
quizpang/
├── app/
│   ├── page.tsx                  # 홈 (역할 선택)
│   ├── admin/
│   │   ├── page.tsx              # 관리자 대시보드 · 퀴즈 생성
│   │   └── quiz/[id]/page.tsx   # 퀴즈 상세 · 리더보드 (관리자)
│   ├── student/
│   │   ├── page.tsx              # 학습자 — 목록 / 코드 입력
│   │   └── quiz/[id]/
│   │       ├── page.tsx          # 퀴즈 응시 · 결과
│   │       └── leaderboard/page.tsx  # 실시간 리더보드
│   └── api/
│       ├── generate/route.ts     # AI 퀴즈 생성 (OpenAI)
│       ├── parse-file/route.ts   # 파일 파싱 (PDF · MD · TXT)
│       ├── quiz/route.ts         # 퀴즈 목록 · 생성
│       ├── quiz/[id]/route.ts    # 퀴즈 상세 조회
│       ├── quiz/code/[code]/route.ts  # 코드로 퀴즈 조회
│       └── submit/route.ts       # 답안 제출 · 채점
├── components/
│   └── CountdownTimer.tsx        # 원형 카운트다운 타이머
├── lib/
│   ├── firebase.ts               # Firebase 초기화
│   └── firestore.ts              # Firestore CRUD 서비스
└── public/
    └── screenshots/              # README용 스크린샷
```

---

## 🚀 빠른 시작

### 1. 의존성 설치

```bash
npm install
```

### 2. 환경 변수 설정

`.env.local` 파일을 생성하고 아래 값을 채우세요:

```env
# Firebase
NEXT_PUBLIC_FIREBASE_API_KEY=
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=
NEXT_PUBLIC_FIREBASE_PROJECT_ID=
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=
NEXT_PUBLIC_FIREBASE_APP_ID=

# OpenAI
OPENAI_API_KEY=

# 관리자 비밀번호
NEXT_PUBLIC_ADMIN_PASSWORD=admin1234
```

> `.env.example` 파일을 복사해서 시작하세요.

### 3. 개발 서버 실행

```bash
npm run dev
```

브라우저에서 [http://localhost:3000](http://localhost:3000) 접속

---

## 👤 사용자 플로우

### 교육담당자 (관리자)

```
홈 → 교육담당자 선택 → 비밀번호 입력
  → 대시보드에서 "AI 퀴즈 세트 만들기" 클릭
  → 제목 입력 + 입력 방식 선택 (주제 / 본문 / 파일)
  → AI 문제 생성 → 미리보기 확인 → 공개
  → 6자리 입장코드를 임직원에게 공유
```

### 임직원 (학습자)

```
홈 → 임직원 선택 → 닉네임 · 부서 입력
  → [전체 목록]에서 퀴즈 선택  or  [코드로 참여]에서 6자리 코드 입력
  → 퀴즈 시작 → 타이머 내에 보기 선택
  → 결과 확인 (점수 + 해설) → 실시간 리더보드
```

---

## 📌 주요 설정값

| 항목 | 기본값 | 범위 |
|------|--------|------|
| 문제 수 | 5개 | 5 · 10 · 20 |
| 타이머 | 30초 | 15 · 30 · 60 · 90초 |
| 난이도 | 보통 | 쉬움 / 보통 / 어려움 |
| 재도전 | 무제한 | 무제한 · 1회 · 3회 |
| 파일 업로드 최대 크기 | 10 MB | — |
| AI 입력 텍스트 최대 길이 | 8,000자 | — |

---

## 🔒 환경 변수 보안

- `OPENAI_API_KEY` — 서버 측 API 라우트에서만 사용. 클라이언트에 노출되지 않음
- `NEXT_PUBLIC_ADMIN_PASSWORD` — MVP용 단순 인증. 실제 배포 시 서버 측 인증으로 교체 권장
- Firebase 설정(`NEXT_PUBLIC_*`) — 클라이언트에서 사용하며 Firestore 보안 규칙으로 접근 제어

---

## 📄 라이선스

MIT
