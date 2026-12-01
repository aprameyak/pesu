import { NextResponse } from "next/server";
import { tamilSpeech } from "@/lib/speech/tamil-speech-service";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { allow } from "@/lib/rate-limit";

const MAX_TEXT = 400;

async function isKnownText(text: string) {
  const [exercise, word, sentence, line, asset] = await Promise.all([
    prisma.exercise.findFirst({
      where: { OR: [{ ttsText: text }, { promptTamil: text }] },
      select: { id: true },
    }),
    prisma.vocabularyItem.findFirst({
      where: { OR: [{ ttsText: text }, { tamilScript: text }] },
      select: { id: true },
    }),
    prisma.sentence.findFirst({
      where: { OR: [{ ttsText: text }, { tamilScript: text }] },
      select: { id: true },
    }),
    prisma.dialogueLine.findFirst({
      where: { OR: [{ ttsText: text }, { tamilScript: text }] },
      select: { id: true },
    }),
    prisma.audioAsset.findFirst({ where: { sourceText: text }, select: { id: true } }),
  ]);
  return Boolean(exercise || word || sentence || line || asset);
}

export async function POST(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  if (!allow(`audio:${session.user.id}`, 40, 60_000)) {
    return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  }

  let body: { ttsText?: unknown; audioAssetId?: unknown; forceRegenerate?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const ttsText = typeof body.ttsText === "string" ? body.ttsText.trim() : "";
  const audioAssetId = typeof body.audioAssetId === "string" ? body.audioAssetId : "";
  const forceRegenerate = body.forceRegenerate === true && session.user.role === "admin";

  const isAdmin = session.user.role === "admin";
  const present = (result: Awaited<ReturnType<typeof tamilSpeech.getAudioForText>>) =>
    NextResponse.json(
      isAdmin || !result.errorMessage ? result : { ...result, errorMessage: "Audio unavailable" }
    );

  try {
    if (audioAssetId) {
      const result = await tamilSpeech.getAudio(audioAssetId, forceRegenerate);
      if (!result) return NextResponse.json({ error: "Audio asset not found" }, { status: 404 });
      return present(result);
    }
    if (ttsText) {
      if (ttsText.length > MAX_TEXT || !(await isKnownText(ttsText))) {
        return NextResponse.json({ error: "Unknown text" }, { status: 400 });
      }
      return present(await tamilSpeech.getAudioForText({ text: ttsText, forceRegenerate }));
    }
    return NextResponse.json({ error: "ttsText or audioAssetId required" }, { status: 400 });
  } catch {
    return NextResponse.json(
      { error: "Audio unavailable", status: "failed", publicUrl: "" },
      { status: 500 }
    );
  }
}
