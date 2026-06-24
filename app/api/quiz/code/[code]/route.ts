import { NextRequest, NextResponse } from "next/server";
import { getQuizSetByCode } from "@/lib/firestore";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  const { code } = await params;
  try {
    const quiz = await getQuizSetByCode(code);
    if (!quiz) {
      return NextResponse.json({ error: "퀴즈 코드를 찾을 수 없습니다." }, { status: 404 });
    }
    return NextResponse.json({
      id: quiz.id,
      title: quiz.title,
      accessCode: quiz.accessCode,
      questionCount: quiz.questions?.length ?? quiz.settings.questionCount,
      settings: quiz.settings,
    });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "서버 오류" }, { status: 500 });
  }
}
