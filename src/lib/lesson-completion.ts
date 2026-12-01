import { prisma } from "@/lib/db";
import { trackEvent } from "@/lib/analytics";
import { withRetry } from "@/lib/db-retry";
import {
  TX_OPTIONS,
  awardXp,
  checkAchievements,
  unlockNextLesson,
} from "@/lib/mastery";

export type Finished =
  | {
      ok: true;
      error?: undefined;
      xp: number;
      accuracy: number;
      perfect: boolean;
      achievements: string[];
    }
  | {
      ok?: undefined;
      error: string;
      xp?: undefined;
      accuracy?: undefined;
      perfect?: undefined;
      achievements?: undefined;
    };

export async function finishLesson(
  userId: string,
  lessonId: string,
): Promise<Finished> {
  const lesson = await prisma.lesson.findUnique({
    where: { id: lessonId },
    include: { exercises: { select: { id: true, type: true } } },
  });
  if (!lesson || !lesson.published || lesson.exercises.length === 0) {
    return { error: "Lesson not found" };
  }

  const prior = await prisma.userLessonProgress.findUnique({
    where: { userId_lessonId: { userId, lessonId } },
  });
  if (!prior || prior.status === "locked") return { error: "Lesson is locked" };

  const attempts = await prisma.exerciseAttempt.findMany({
    where: {
      userId,
      exerciseId: { in: lesson.exercises.map((e) => e.id) },
      createdAt: { gte: prior.startedAt ?? new Date(0) },
    },
    orderBy: { createdAt: "asc" },
  });
  const latest = new Map(attempts.map((a) => [a.exerciseId, a.correct]));
  if (lesson.exercises.some((e) => !latest.has(e.id)))
    return { error: "Lesson not finished" };

  const scored = lesson.exercises.filter(
    (e) => e.type !== "intro" && e.type !== "pattern_intro",
  );
  const correctCount = scored.filter((e) => latest.get(e.id)).length;
  const accuracy = scored.length ? correctCount / scored.length : 1;
  const perfect = accuracy >= 0.999;
  const xp = Math.round(lesson.xpReward * (0.6 + 0.4 * accuracy));

  let firstCompletion = false;
  if (prior.status !== "completed") {
    firstCompletion = await withRetry(() =>
      prisma.$transaction(async (tx) => {
        const claim = await tx.userLessonProgress.updateMany({
          where: { id: prior.id, status: { not: "completed" } },
          data: {
            status: "completed",
            score: accuracy,
            accuracy,
            xpEarned: xp,
            completedAt: new Date(),
            perfect,
          },
        });
        if (claim.count !== 1) return false;
        await awardXp(userId, xp, tx);
        const vocabKeys = await tx.lessonConcept.count({
          where: { lessonId, concept: { kind: "vocabulary" } },
        });
        if (vocabKeys) {
          await tx.user.update({
            where: { id: userId },
            data: { wordsLearned: { increment: vocabKeys } },
          });
        }
        return true;
      }, TX_OPTIONS),
    );
  }

  if (!firstCompletion) {
    await withRetry(() =>
      prisma.userLessonProgress.update({
        where: { id: prior.id },
        data: {
          score: accuracy,
          accuracy,
          completedAt: new Date(),
          ...(perfect ? { perfect: true } : {}),
        },
      }),
    );
    await withRetry(() =>
      prisma.userLessonProgress.updateMany({
        where: { id: prior.id, xpEarned: { lt: xp } },
        data: { xpEarned: xp },
      }),
    );
  }

  const safely = async (step: () => Promise<unknown>) => {
    try {
      await step();
    } catch (e) {
      console.error("lesson completion follow-up failed", e);
    }
  };

  await safely(() => unlockNextLesson(userId, lessonId));

  let achievements: string[] = [];
  await safely(async () => {
    achievements = await checkAchievements(userId);
  });
  await safely(() =>
    trackEvent("lesson_completed", userId, {
      lessonId,
      accuracy,
      xp: firstCompletion ? xp : 0,
      redo: !firstCompletion,
    }),
  );

  return {
    ok: true,
    xp: firstCompletion ? xp : 0,
    accuracy,
    perfect,
    achievements,
  };
}
