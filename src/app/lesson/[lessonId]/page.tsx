import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { redirect, notFound } from "next/navigation";
import { LessonRunner } from "@/components/learning/LessonRunner";

export default async function LessonPage({
  params,
}: {
  params: Promise<{ lessonId: string }>;
}) {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const { lessonId } = await params;
  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    include: {
      unit: true,
      exercises: { orderBy: { order: "asc" } },
    },
  });
  const isAdmin = session.user.role === "admin";
  if (!lesson || (!lesson.published && !isAdmin)) notFound();

  const access = await prisma.userLessonProgress.findUnique({
    where: { userId_lessonId: { userId: session.user.id, lessonId } },
  });
  const playable =
    Boolean(access) && access?.status !== "locked" && lesson.published;
  if (!playable && !isAdmin) redirect("/learn");
  const preview = !playable;

  return (
    <>
      {preview && (
        <p className="bg-ink px-4 py-2 text-center text-xs font-semibold text-white">
          Admin preview. Answers and progress are not saved.
        </p>
      )}
      <LessonRunner
        preview={preview}
        lesson={{
          id: lesson.id,
          title: lesson.title,
          xpReward: lesson.xpReward,
          unit: { title: lesson.unit.title },
          exercises: lesson.exercises.map((e) => ({
            id: e.id,
            type: e.type,
            promptRomanized: e.promptRomanized,
            promptTamil: e.promptTamil,
            promptEnglish: e.promptEnglish,
            promptText: e.promptText,
            ttsText: e.ttsText,
            correctAnswers: e.correctAnswers,
            tokens: e.tokens,
            options: e.options,
            pairs: e.pairs,
            explanation: e.explanation,
            literalMeaning: e.literalMeaning,
            formalNote: e.formalNote,
            conceptKeys: e.conceptKeys,
            audioAssetId: e.audioAssetId,
            order: e.order,
          })),
        }}
      />
    </>
  );
}
