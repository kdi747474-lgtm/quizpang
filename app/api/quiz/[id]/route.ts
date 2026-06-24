import { NextRequest, NextResponse } from "next/server";
import { getQuizSet, getLeaderboard } from "@/lib/firestore";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const { id } = await params;
  try {
    const quiz = await getQuizSet(id);
    if (!quiz) return NextResponse.json({ error: "퀴즈를 찾을 수 없습니다." }, { status: 404 });
    const leaderboard = await getLeaderboard(id);
    return NextResponse.json({ ...quiz, leaderboard });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "서버 오류" }, { status: 500 });
  }
}
