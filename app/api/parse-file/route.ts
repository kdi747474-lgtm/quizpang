import { NextRequest, NextResponse } from "next/server";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get("file") as File | null;

    if (!file) {
      return NextResponse.json({ error: "파일이 없습니다." }, { status: 400 });
    }

    const fileName = file.name.toLowerCase();
    const maxSize = 10 * 1024 * 1024; // 10 MB

    if (file.size > maxSize) {
      return NextResponse.json({ error: "파일 크기는 10 MB 이하여야 합니다." }, { status: 400 });
    }

    let text = "";

    if (fileName.endsWith(".md") || fileName.endsWith(".txt")) {
      text = await file.text();
    } else if (fileName.endsWith(".pdf")) {
      const pdfParse = (await import("pdf-parse")).default;
      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      const parsed = await pdfParse(buffer);
      text = parsed.text;
    } else {
      return NextResponse.json(
        { error: "지원하지 않는 형식입니다. PDF(.pdf) 또는 마크다운(.md) 파일을 사용해주세요." },
        { status: 400 }
      );
    }

    text = text.trim();
    if (!text) {
      return NextResponse.json({ error: "파일에서 텍스트를 읽을 수 없습니다. 다른 파일을 시도해주세요." }, { status: 400 });
    }

    // 너무 긴 경우 앞 8000자만 사용 (OpenAI 토큰 제한)
    const truncated = text.length > 8000;
    const finalText = text.slice(0, 8000);

    return NextResponse.json({
      text: finalText,
      truncated,
      originalLength: text.length,
      fileName: file.name,
    });
  } catch (err) {
    console.error("[parse-file] error:", err);
    return NextResponse.json({ error: "파일 파싱 중 오류가 발생했습니다." }, { status: 500 });
  }
}
