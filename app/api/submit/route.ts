import { NextRequest, NextResponse } from "next/server";
import { getQuizSet, submitQuiz } from "@/lib/firestore";

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { setId, nickname, department, answers } = body;

  if (!setId || !nickname || !Array.isArray(answers)) {
    return NextResponse.json({ error: "필수 항목이 누락되었습니다." }, { status: 400 });
  }

  try {
    const quiz = await getQuizSet(setId);
    if (!quiz || !quiz.questions) {
      return NextResponse.json({ error: "퀴즈를 찾을 수 없습니다." }, { status: 404 });
    }

    const result = await submitQuiz({
      setId,
      nickname,
      department: department ?? null,
      answers,
      questions: quiz.questions,
    });

    return NextResponse.json(result);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "제출 실패" }, { status: 500 });
  }
}
