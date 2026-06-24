import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { topic, content, inputType = "topic", settings } = body;
  const {
    questionCount = 5,
    difficulty = "medium",
  } = settings ?? {};

  const difficultyLabel =
    difficulty === "easy" ? "쉬움" : difficulty === "hard" ? "어려움" : "보통";

  // Determine input content
  const inputContent =
    (inputType === "text" || inputType === "file") && content?.trim()
      ? content.trim()
      : topic?.trim()
      ? `주제: ${topic.trim()}`
      : null;

  if (!inputContent) {
    return NextResponse.json({ error: "주제 또는 내용을 입력해주세요." }, { status: 400 });
  }

  // No API key → demo mode
  if (!process.env.OPENAI_API_KEY) {
    return NextResponse.json({ questions: generateDemo(topic ?? "일반 상식", questionCount) });
  }

  const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

  const prompt = `[입력 내용]
${inputContent}

[요구사항]
- 문제 수: ${questionCount}개
- 난이도: ${difficultyLabel}
- 유형: 객관식 4지선다
- 언어: 한국어

[출력 형식] 아래 JSON 배열만 출력하세요. 코드블록(json)이나 설명 없이 순수 JSON만.
[
  {
    "order": 1,
    "type": "multiple",
    "question": "문제 내용",
    "options": ["보기1", "보기2", "보기3", "보기4"],
    "answer": "정답 (options 중 하나와 정확히 일치)",
    "explanation": "해설 2-3문장"
  }
]

[주의]
- answer 필드는 반드시 options 배열 안의 값과 정확히 일치
- 오답 보기도 그럴듯하게 작성
- 정답이 항상 첫 번째에 오지 않도록 무작위 배치`;

  try {
    const completion = await client.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content:
            "기업 교육용 퀴즈 전문가입니다. 요청받은 JSON 배열만 출력하세요. 다른 텍스트는 절대 포함하지 마세요.",
        },
        { role: "user", content: prompt },
      ],
      max_tokens: 4000,
      temperature: 0.7,
    });

    const raw = completion.choices[0].message.content ?? "[]";

    // Strip any markdown fences if present
    let jsonStr = raw.trim();
    jsonStr = jsonStr.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();

    let questions;
    try {
      questions = JSON.parse(jsonStr);
    } catch {
      // Try to extract JSON array from the response
      const match = jsonStr.match(/\[[\s\S]*\]/);
      if (match) {
        questions = JSON.parse(match[0]);
      } else {
        throw new Error("AI 응답을 파싱할 수 없습니다.");
      }
    }

    if (!Array.isArray(questions) || questions.length === 0) {
      throw new Error("생성된 문제가 없습니다.");
    }

    return NextResponse.json({ questions });
  } catch (err: unknown) {
    console.error("[generate]", err);
    const msg = err instanceof Error ? err.message : "알 수 없는 오류";
    // API key invalid → provide demo
    if (msg.includes("invalid_api_key") || msg.includes("Incorrect API key")) {
      return NextResponse.json(
        { questions: generateDemo(topic ?? "일반 상식", questionCount), _demo: true },
        { status: 200 }
      );
    }
    return NextResponse.json(
      { error: `퀴즈 생성 실패: ${msg}` },
      { status: 500 }
    );
  }
}

function generateDemo(topic: string, count: number) {
  const base = [
    {
      order: 1, type: "multiple",
      question: `${topic}에서 가장 기본적인 개념은 무엇인가요?`,
      options: ["개념 A — 핵심 원리", "개념 B — 부수 원리", "개념 C — 무관 항목", "개념 D — 반대 개념"],
      answer: "개념 A — 핵심 원리",
      explanation: "개념 A는 해당 분야의 핵심 원리입니다. 나머지는 부수적이거나 관련 없습니다.",
    },
    {
      order: 2, type: "multiple",
      question: `${topic}에서 가장 중요한 원칙은?`,
      options: ["원칙 1", "원칙 2 — 핵심", "원칙 3", "원칙 4"],
      answer: "원칙 2 — 핵심",
      explanation: "원칙 2는 가장 많이 활용되는 핵심 원칙입니다.",
    },
    {
      order: 3, type: "multiple",
      question: `다음 중 ${topic}의 특징이 아닌 것은?`,
      options: ["특징 A", "특징 B", "특징 C", "관련 없는 항목"],
      answer: "관련 없는 항목",
      explanation: "관련 없는 항목은 해당 분야와 직접 관련이 없습니다.",
    },
    {
      order: 4, type: "multiple",
      question: `${topic}의 활용 사례로 올바른 것은?`,
      options: ["사례 A — 올바른 활용", "사례 B", "사례 C", "사례 D"],
      answer: "사례 A — 올바른 활용",
      explanation: "사례 A는 실제 현장에서 가장 많이 쓰이는 활용 방식입니다.",
    },
    {
      order: 5, type: "multiple",
      question: `${topic} 학습 시 주의해야 할 점은?`,
      options: ["주의점 1", "주의점 2", "주의점 3 — 핵심", "주의점 4"],
      answer: "주의점 3 — 핵심",
      explanation: "주의점 3은 가장 많이 간과되는 부분입니다.",
    },
    {
      order: 6, type: "multiple",
      question: `${topic}과 가장 밀접한 관련이 있는 것은?`,
      options: ["항목 A", "항목 B — 관련", "항목 C", "항목 D"],
      answer: "항목 B — 관련",
      explanation: "항목 B는 해당 분야와 깊은 연관이 있습니다.",
    },
    {
      order: 7, type: "multiple",
      question: `${topic}의 올바른 발전 단계 순서는?`,
      options: ["A→B→C→D", "B→A→D→C — 정순", "C→D→A→B", "D→C→B→A"],
      answer: "B→A→D→C — 정순",
      explanation: "올바른 순서는 B→A→D→C입니다.",
    },
    {
      order: 8, type: "multiple",
      question: `${topic}의 단점으로 올바른 것은?`,
      options: ["단점 A — 실제 단점", "장점 B", "장점 C", "장점 D"],
      answer: "단점 A — 실제 단점",
      explanation: "단점 A는 실무에서 자주 언급되는 한계입니다.",
    },
    {
      order: 9, type: "multiple",
      question: `${topic} 전문가가 갖춰야 할 핵심 역량은?`,
      options: ["역량 A", "역량 B", "역량 C", "역량 D — 핵심"],
      answer: "역량 D — 핵심",
      explanation: "역량 D는 반드시 요구되는 핵심 역량입니다.",
    },
    {
      order: 10, type: "multiple",
      question: `${topic}의 미래 발전 방향으로 가장 적절한 것은?`,
      options: ["방향 A — 미래 전망", "방향 B", "방향 C", "방향 D"],
      answer: "방향 A — 미래 전망",
      explanation: "방향 A는 현재 트렌드를 반영한 가장 유력한 방향입니다.",
    },
    {
      order: 11, type: "multiple",
      question: `${topic} 관련 국내 법규/규정으로 올바른 것은?`,
      options: ["법규 A", "법규 B — 적용 규정", "법규 C", "법규 D"],
      answer: "법규 B — 적용 규정",
      explanation: "법규 B가 현재 해당 분야에 적용되는 주요 규정입니다.",
    },
    {
      order: 12, type: "multiple",
      question: `${topic}의 핵심 성과 지표(KPI)로 적합한 것은?`,
      options: ["지표 A", "지표 B", "지표 C — 핵심 KPI", "지표 D"],
      answer: "지표 C — 핵심 KPI",
      explanation: "지표 C가 성과를 측정하는 데 가장 적합한 KPI입니다.",
    },
    {
      order: 13, type: "multiple",
      question: `${topic}에서 '모범 사례(Best Practice)'로 인정받는 것은?`,
      options: ["사례 1 — 모범 사례", "사례 2", "사례 3", "사례 4"],
      answer: "사례 1 — 모범 사례",
      explanation: "사례 1은 업계에서 널리 인정받는 모범 사례입니다.",
    },
    {
      order: 14, type: "multiple",
      question: `${topic} 도입 시 가장 먼저 해야 할 것은?`,
      options: ["단계 1 — 현황 분석", "단계 2", "단계 3", "단계 4"],
      answer: "단계 1 — 현황 분석",
      explanation: "현황 분석이 모든 도입 과정의 첫걸음입니다.",
    },
    {
      order: 15, type: "multiple",
      question: `${topic}을(를) 올바르게 설명한 것은?`,
      options: ["설명 A", "설명 B — 올바른 정의", "설명 C", "설명 D"],
      answer: "설명 B — 올바른 정의",
      explanation: "설명 B가 가장 정확하고 공식적인 정의입니다.",
    },
    {
      order: 16, type: "multiple",
      question: `${topic}에서 자주 발생하는 실수는?`,
      options: ["실수 A — 빈번한 실수", "모범 행동 B", "모범 행동 C", "모범 행동 D"],
      answer: "실수 A — 빈번한 실수",
      explanation: "실수 A는 입문자에게 가장 흔하게 발생하는 오류입니다.",
    },
    {
      order: 17, type: "multiple",
      question: `${topic}의 주요 구성 요소가 아닌 것은?`,
      options: ["요소 A", "요소 B", "요소 C", "외부 요소 D — 비해당"],
      answer: "외부 요소 D — 비해당",
      explanation: "외부 요소 D는 해당 분야의 구성 요소에 포함되지 않습니다.",
    },
    {
      order: 18, type: "multiple",
      question: `${topic} 관련 국제 표준(Standard)은?`,
      options: ["표준 A — ISO/IEC", "표준 B", "표준 C", "표준 D"],
      answer: "표준 A — ISO/IEC",
      explanation: "표준 A는 국제적으로 통용되는 주요 표준입니다.",
    },
    {
      order: 19, type: "multiple",
      question: `${topic}의 효과를 높이기 위한 최선의 방법은?`,
      options: ["방법 A", "방법 B — 최선책", "방법 C", "방법 D"],
      answer: "방법 B — 최선책",
      explanation: "방법 B는 효과를 극대화하는 가장 검증된 접근법입니다.",
    },
    {
      order: 20, type: "multiple",
      question: `${topic}과 관련된 윤리적 고려사항으로 적절한 것은?`,
      options: ["윤리 A — 핵심 고려사항", "윤리 B", "윤리 C", "윤리 D"],
      answer: "윤리 A — 핵심 고려사항",
      explanation: "윤리 A는 실무에서 반드시 고려해야 할 핵심 윤리 사항입니다.",
    },
  ];
  return base.slice(0, Math.min(count, base.length));
}
