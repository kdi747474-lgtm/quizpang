import { NextRequest, NextResponse } from "next/server";
import { createQuizSet, getAllQuizSets } from "@/lib/firestore";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const createdBy = searchParams.get("createdBy") ?? undefined;
  try {
    const quizzes = await getAllQuizSets(createdBy);
    return NextResponse.json(quizzes);
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "Failed to fetch" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const { title, topic, createdBy, settings, questions } = body;

  if (!title || !createdBy || !questions?.length) {
    return NextResponse.json({ error: "필수 항목이 누락되었습니다." }, { status: 400 });
  }

  try {
    const quiz = await createQuizSet({ title, topic, createdBy, settings, questions });
    return NextResponse.json(quiz, { status: 201 });
  } catch (err) {
    console.error(err);
    return NextResponse.json({ error: "저장 실패" }, { status: 500 });
  }
}
