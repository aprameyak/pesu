"use server";

import { hash } from "bcryptjs";
import { AuthError } from "next-auth";
import { prisma } from "@/lib/db";
import { auth, signIn, signOut } from "@/lib/auth";
import { trackEvent } from "@/lib/analytics";
import { recordConceptAttempt, type MasteryDimension } from "@/lib/mastery";
import { dimensionFor, gradeExercise, isDimension } from "@/lib/grading";
import { finishLesson, type Finished } from "@/lib/lesson-completion";
import { allow, clientIdentity, reserve, whoRules } from "@/lib/rate-limit";
import { parseJsonArray } from "@/lib/utils";

const TAMIL_LEVELS = ["none", "few_words", "understand_some", "understand_conversations"];
const SESSION_WINDOW_MS = 2 * 60 * 60_000;
const AUTH_WINDOW_MS = 10 * 60_000;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_TTS_LENGTH = 400;
const CONTENT_STATUSES = ["draft", "review", "needs_review", "approved", "published", "archived"];
const RESET_SWEEP_MS = 60 * 60_000;
const ANSWER_LIMIT = 150;
const ANSWER_WINDOW_MS = 60_000;

export async function registerUser(formData: FormData) {
  const email = String(formData.get("email") || "")
    .toLowerCase()
    .trim();
  const password = String(formData.get("password") || "");
  const name = String(formData.get("name") || "").trim().slice(0, 60);

  if (!reserve(whoRules("register", await clientIdentity(), 10, 3000), AUTH_WINDOW_MS)) {
    return { error: "Too many attempts. Try again later." };
  }
  if (!EMAIL_PATTERN.test(email) || email.length > 254 || password.length < 6 || password.length > 200) {
    return { error: "A valid email and a password of 6+ characters are required" };
  }

  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) return { error: "Email already registered" };

  const passwordHash = await hash(password, 10);

  let user;
  try {
    user = await prisma.user.create({
      data: { email, passwordHash, name: name || email.split("@")[0], role: "learner" },
    });
  } catch (e) {
    if ((e as { code?: string }).code === "P2002") return { error: "Email already registered" };
    throw e;
  }

  const firstLesson = await prisma.lesson.findFirst({
    where: { published: true, unit: { published: true } },
    orderBy: [{ unit: { order: "asc" } }, { order: "asc" }],
  });
  if (firstLesson) {
    await prisma.userLessonProgress.create({
      data: { userId: user.id, lessonId: firstLesson.id, status: "available" },
    });
  }

  try {
    await signIn("credentials", { email, password, redirect: false });
  } catch (e) {
    if (e instanceof AuthError) return { error: "Account created. Log in to continue." };
    throw e;
  }
  return { ok: true };
}

export async function loginUser(formData: FormData) {
  const email = String(formData.get("email") || "")
    .toLowerCase()
    .trim();
  const password = String(formData.get("password") || "");
  try {
    await signIn("credentials", { email, password, redirect: false });
    return { ok: true };
  } catch (e) {
    if (e instanceof AuthError) {
      if ((e as { code?: string }).code === "rate_limited") {
        return { error: "Too many attempts. Try again later." };
      }
      return { error: "Invalid email or password" };
    }
    throw e;
  }
}

export async function loginAsGuest() {
  try {
    await signIn("guest", { redirect: false });
    return { ok: true };
  } catch (e) {
    if (e instanceof AuthError) return { error: "Too many attempts. Try again later." };
    throw e;
  }
}

export async function logoutUser() {
  await signOut({ redirect: false });
  return { ok: true };
}

export async function completeOnboarding(data: {
  tamilLevel: string;
  name?: string;
  dailyGoalXp?: number;
}) {
  const session = await auth();
  if (!session?.user?.id) return { error: "Not signed in" };

  const tamilLevel = TAMIL_LEVELS.includes(data?.tamilLevel) ? data.tamilLevel : null;
  if (!tamilLevel) return { error: "Invalid level" };
  const name = typeof data.name === "string" ? data.name.trim().slice(0, 60) : "";
  const goal = Number.isInteger(data.dailyGoalXp) ? Number(data.dailyGoalXp) : 50;
  const dailyGoalXp = Math.min(500, Math.max(10, goal));

  const userId = session.user.id;
  const applied = await prisma.$transaction(async (tx) => {
    const claim = await tx.user.updateMany({
      where: { id: userId, onboardingDone: false },
      data: {
        onboardingDone: true,
        tamilLevel,
        ...(name ? { name } : {}),
        dailyGoalXp,
      },
    });
    if (claim.count === 0) return false;

    if (tamilLevel === "understand_conversations" || tamilLevel === "understand_some") {
      const lessons = await tx.lesson.findMany({
        where: { published: true, unit: { slug: "survival", published: true } },
        orderBy: { order: "asc" },
      });

      const skip = tamilLevel === "understand_conversations" ? 2 : 1;
      for (let i = 0; i < lessons.length; i++) {
        const where = { userId_lessonId: { userId, lessonId: lessons[i].id } };
        const existing = await tx.userLessonProgress.findUnique({ where });
        if (i < skip) {
          if (existing?.status === "completed") continue;
          await tx.userLessonProgress.upsert({
            where,
            create: {
              userId,
              lessonId: lessons[i].id,
              status: "completed",
              completedAt: new Date(),
              score: 1,
              accuracy: 1,
              xpEarned: 0,
            },
            update: { status: "completed", completedAt: new Date(), score: 1, accuracy: 1 },
          });
        } else if (i === skip) {
          await tx.userLessonProgress.upsert({
            where,
            create: { userId, lessonId: lessons[i].id, status: "available" },
            update: {},
          });
          await tx.userLessonProgress.updateMany({
            where: { userId, lessonId: lessons[i].id, status: "locked" },
            data: { status: "available" },
          });
        }
      }
    }
    return true;
  });
  if (!applied) return { ok: true };

  await trackEvent("onboarding_completed", session.user.id, { tamilLevel });

  return { ok: true };
}

export async function startLesson(lessonId: string) {
  const session = await auth();
  if (!session?.user?.id) return { error: "Not signed in" };

  if (typeof lessonId !== "string") return { error: "Invalid request" };
  const lesson = await prisma.lesson.findUnique({ where: { id: lessonId } });
  if (!lesson || !lesson.published) return { error: "Lesson not found" };

  const existing = await prisma.userLessonProgress.findUnique({
    where: { userId_lessonId: { userId: session.user.id, lessonId } },
  });
  if (!existing || existing.status === "locked") return { error: "Lesson is locked" };

  const resumable =
    existing.status === "in_progress" &&
    existing.startedAt !== null &&
    Date.now() - existing.startedAt.getTime() < SESSION_WINDOW_MS;
  if (existing.status === "completed") {
    await prisma.userLessonProgress.update({
      where: { id: existing.id },
      data: { startedAt: new Date(), attempts: { increment: 1 } },
    });
  } else {
    await prisma.userLessonProgress.updateMany({
      where: { id: existing.id, status: { in: ["available", "in_progress"] } },
      data: {
        status: "in_progress",
        ...(resumable ? {} : { startedAt: new Date(), attempts: { increment: 1 } }),
      },
    });
  }

  await trackEvent("lesson_started", session.user.id, { lessonId });
  return { ok: true };
}

export async function submitExerciseAnswer(data: {
  exerciseId: string;
  lessonId: string;
  correct: boolean;
  answer: string;
  dimension: MasteryDimension;
  timeMs?: number;
}) {
  const session = await auth();
  if (!session?.user?.id) return { error: "Not signed in" };

  if (typeof data?.exerciseId !== "string" || typeof data.lessonId !== "string") {
    return { error: "Invalid request" };
  }
  if (!allow(`answer:${session.user.id}`, ANSWER_LIMIT, ANSWER_WINDOW_MS)) {
    return { error: "Too many answers. Slow down." };
  }
  if (!isDimension(data.dimension)) return { error: "Invalid request" };
  const answer = typeof data.answer === "string" ? data.answer.slice(0, 500) : "";
  const timeMs =
    typeof data.timeMs === "number" && Number.isFinite(data.timeMs)
      ? Math.min(3_600_000, Math.max(0, Math.round(data.timeMs)))
      : undefined;

  const exercise = await prisma.exercise.findUnique({
    where: { id: data.exerciseId },
    include: { lesson: { select: { published: true } } },
  });
  if (!exercise || exercise.lessonId !== data.lessonId || !exercise.lesson.published) {
    return { error: "Exercise not found" };
  }

  const access = await prisma.userLessonProgress.findUnique({
    where: { userId_lessonId: { userId: session.user.id, lessonId: data.lessonId } },
  });
  if (!access || access.status === "locked") return { error: "Lesson is locked" };

  const correct = gradeExercise(exercise, answer) ?? data.correct === true;
  const dimension = dimensionFor(exercise.type) ?? data.dimension;

  const listeningBefore =
    dimension === "listening"
      ? await prisma.exerciseAttempt.count({
          where: { userId: session.user.id, exerciseId: data.exerciseId },
        })
      : 0;

  await prisma.exerciseAttempt.create({
    data: {
      userId: session.user.id,
      exerciseId: data.exerciseId,
      correct,
      userAnswer: answer,
      expectedAnswer: exercise.correctAnswers,
      dimension,
      timeMs,
    },
  });

  const isIntro = exercise.type === "intro" || exercise.type === "pattern_intro";
  const keys = isIntro ? [] : parseJsonArray(exercise.conceptKeys);
  for (const key of keys) {
    await recordConceptAttempt({
      userId: session.user.id,
      conceptKey: key,
      correct,
      dimension,
    });
  }

  if (dimension === "listening" && listeningBefore === 0) {
    await prisma.user.update({
      where: { id: session.user.id },
      data: { listeningDone: { increment: 1 } },
    });
  }

  if (!isIntro) {
    await trackEvent(correct ? "exercise_answered" : "exercise_incorrect", session.user.id, {
      exerciseId: data.exerciseId,
      type: exercise.type,
    });
  }

  return { ok: true };
}

export async function completeLesson(data: { lessonId: string }): Promise<Finished> {
  const session = await auth();
  if (!session?.user?.id) return { error: "Not signed in" };
  if (typeof data?.lessonId !== "string") return { error: "Invalid request" };
  return finishLesson(session.user.id, data.lessonId);
}

export async function submitReviewAnswer(data: {
  conceptKey: string;
  remembered: boolean;
}) {
  const session = await auth();
  if (!session?.user?.id) return { error: "Not signed in" };
  if (typeof data?.conceptKey !== "string" || !data.conceptKey || data.conceptKey.length > 120) {
    return { error: "Missing concept" };
  }
  if (typeof data.remembered !== "boolean") return { error: "Invalid request" };
  if (!allow(`answer:${session.user.id}`, ANSWER_LIMIT, ANSWER_WINDOW_MS)) {
    return { error: "Too many answers. Slow down." };
  }

  await recordConceptAttempt({
    userId: session.user.id,
    conceptKey: data.conceptKey,
    correct: data.remembered,
    dimension: "meaning",
  });

  await trackEvent("review_completed", session.user.id, {
    conceptKey: data.conceptKey,
    remembered: data.remembered,
  });

  return { ok: true };
}

let lastResetSweep = 0;

async function sweepResetTokens() {
  const now = Date.now();
  if (now - lastResetSweep < RESET_SWEEP_MS) return;
  lastResetSweep = now;
  await prisma.passwordResetToken.deleteMany({
    where: {
      OR: [{ expires: { lt: new Date(now) } }, { used: true, createdAt: { lt: new Date(now - RESET_SWEEP_MS) } }],
    },
  });
}

export async function requestPasswordReset(email: string) {
  const address = String(email || "").toLowerCase().trim().slice(0, 254);
  const rules = [
    ...whoRules("reset", await clientIdentity(), 5, 1000),
    { key: `reset:email:${address}`, limit: 5 },
  ];
  if (!reserve(rules, AUTH_WINDOW_MS)) return { ok: true };
  await sweepResetTokens();
  const user = await prisma.user.findUnique({ where: { email: address } });
  if (!user) return { ok: true };
  const token = crypto.randomUUID();
  await prisma.passwordResetToken.create({
    data: {
      userId: user.id,
      token,
      expires: new Date(Date.now() + 1000 * 60 * 60),
    },
  });

  if (process.env.NODE_ENV === "development") {
    console.log(`[password-reset] ${email}: /forgot-password?token=${token}`);
  }
  return { ok: true, devToken: process.env.NODE_ENV === "development" ? token : undefined };
}

export async function resetPassword(token: string, password: string) {
  if (typeof token !== "string" || token.length === 0 || token.length > 100) {
    return { error: "Invalid or expired token" };
  }
  if (typeof password !== "string" || password.length < 6 || password.length > 200) {
    return { error: "Password must be 6 to 200 characters" };
  }
  const row = await prisma.passwordResetToken.findUnique({ where: { token } });
  if (!row || row.used || row.expires < new Date()) return { error: "Invalid or expired token" };
  const claim = await prisma.passwordResetToken.updateMany({
    where: { id: row.id, used: false },
    data: { used: true },
  });
  if (claim.count === 0) return { error: "Invalid or expired token" };
  const passwordHash = await hash(password, 10);
  await prisma.user.update({ where: { id: row.userId }, data: { passwordHash } });
  return { ok: true };
}

export async function regenerateAudio(audioAssetId: string) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "admin") {
    return { error: "Unauthorized" };
  }
  if (typeof audioAssetId !== "string" || audioAssetId.length === 0 || audioAssetId.length > 100) {
    return { error: "Invalid audio asset" };
  }
  const { tamilSpeech } = await import("@/lib/speech/tamil-speech-service");
  return tamilSpeech.getAudio(audioAssetId, true);
}

export async function generateAudioForText(text: string) {
  const session = await auth();
  if (!session?.user?.id || session.user.role !== "admin") {
    return { error: "Unauthorized" };
  }
  if (typeof text !== "string" || text.trim().length === 0 || text.length > MAX_TTS_LENGTH) {
    return { error: "Text must be 1 to 400 characters" };
  }
  const { tamilSpeech } = await import("@/lib/speech/tamil-speech-service");
  return tamilSpeech.getAudioForText({ text, forceRegenerate: false });
}

export async function updateContentStatus(params: {
  entityType: "lesson" | "unit";
  entityId: string;
  status: string;
  published?: boolean;
}) {
  const session = await auth();
  if (!session?.user?.id || !["admin", "reviewer"].includes(session.user.role)) {
    return { error: "Unauthorized" };
  }
  if (
    (params?.entityType !== "lesson" && params?.entityType !== "unit") ||
    !CONTENT_STATUSES.includes(params.status) ||
    typeof params.entityId !== "string" ||
    params.entityId.length === 0 ||
    params.entityId.length > 100
  ) {
    return { error: "Invalid content update" };
  }
  const published = params.status === "published";
  if (params.published !== undefined && params.published !== published) {
    return { error: "Status and published flag disagree" };
  }
  const data = { status: params.status, published };
  const updated =
    params.entityType === "lesson"
      ? await prisma.lesson.updateMany({ where: { id: params.entityId }, data })
      : await prisma.unit.updateMany({ where: { id: params.entityId }, data });
  if (updated.count === 0) return { error: "Not found" };
  await prisma.contentReview.create({
    data: {
      entityType: params.entityType,
      entityId: params.entityId,
      lessonId: params.entityType === "lesson" ? params.entityId : null,
      status: params.status === "published" ? "approved" : "needs_review",
      reviewerId: session.user.id,
    },
  });
  return { ok: true };
}
