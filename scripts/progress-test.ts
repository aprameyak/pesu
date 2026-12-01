import assert from "node:assert/strict";
import "../prisma/seed-guard";
import { prisma } from "../src/lib/db";
import { finishLesson } from "../src/lib/lesson-completion";
import { checkAchievements, ensureLessonAvailable } from "../src/lib/mastery";

const created: string[] = [];

async function newUser(tag: string) {
  const user = await prisma.user.create({
    data: { email: `${tag}-${Date.now()}@test.local`, name: tag, role: "learner" },
  });
  created.push(user.id);
  return user;
}

async function answerAll(userId: string, lessonId: string) {
  const exercises = await prisma.exercise.findMany({ where: { lessonId }, select: { id: true } });
  await prisma.exerciseAttempt.createMany({
    data: exercises.map((e) => ({ userId, exerciseId: e.id, correct: true, userAnswer: "x" })),
  });
}

async function statusOf(userId: string, lessonId: string) {
  const row = await prisma.userLessonProgress.findUnique({
    where: { userId_lessonId: { userId, lessonId } },
  });
  return row?.status;
}

async function main() {
  const unit = await prisma.unit.findFirstOrThrow({
    where: { published: true },
    orderBy: { order: "asc" },
    include: { lessons: { where: { published: true }, orderBy: { order: "asc" } } },
  });
  const [l0, l1, l2] = unit.lessons;

  const a = await newUser("order");
  for (const l of [l0, l1, l2]) {
    await prisma.userLessonProgress.create({
      data: { userId: a.id, lessonId: l.id, status: "available" },
    });
    await answerAll(a.id, l.id);
  }
  const first = await finishLesson(a.id, l1.id);
  assert.equal(first.ok, true);
  assert.equal(await statusOf(a.id, l1.id), "completed");
  const second = await finishLesson(a.id, l0.id);
  assert.equal(second.ok, true);
  assert.equal(await statusOf(a.id, l0.id), "completed");
  assert.equal(await statusOf(a.id, l1.id), "completed");
  assert.equal(await statusOf(a.id, l2.id), "available");

  await prisma.userLessonProgress.update({
    where: { userId_lessonId: { userId: a.id, lessonId: l2.id } },
    data: { status: "in_progress" },
  });
  await Promise.all(Array.from({ length: 8 }, () => ensureLessonAvailable(a.id, l2.id)));
  assert.equal(await statusOf(a.id, l2.id), "in_progress");
  await Promise.all(Array.from({ length: 8 }, () => ensureLessonAvailable(a.id, l0.id)));
  assert.equal(await statusOf(a.id, l0.id), "completed");

  const b = await newUser("race");
  await prisma.userLessonProgress.create({
    data: { userId: b.id, lessonId: l0.id, status: "available" },
  });
  await answerAll(b.id, l0.id);
  const runs = await Promise.allSettled(Array.from({ length: 8 }, () => finishLesson(b.id, l0.id)));
  const failures = runs.filter((r): r is PromiseRejectedResult => r.status === "rejected");
  assert.equal(failures.length, 0, failures.map((r) => String(r.reason)).join("\n"));
  const results = runs.map((r) => (r as PromiseFulfilledResult<Awaited<ReturnType<typeof finishLesson>>>).value);
  assert.ok(results.every((r) => r.ok));
  const paid = results.filter((r) => (r.xp ?? 0) > 0);
  assert.equal(paid.length, 1);

  const earned = await prisma.userAchievement.findMany({
    where: { userId: b.id },
    include: { achievement: true },
  });
  const bonus = earned.reduce((sum, e) => sum + e.achievement.xpReward, 0);
  const after = await prisma.user.findUniqueOrThrow({ where: { id: b.id } });
  assert.equal(after.xp, (paid[0].xp ?? 0) + bonus);
  assert.equal(await prisma.userLessonProgress.count({ where: { userId: b.id, lessonId: l0.id } }), 1);

  const c = await newUser("create");
  await Promise.all(Array.from({ length: 8 }, () => ensureLessonAvailable(c.id, l1.id)));
  assert.equal(await prisma.userLessonProgress.count({ where: { userId: c.id, lessonId: l1.id } }), 1);
  assert.equal(await statusOf(c.id, l1.id), "available");

  const d = await newUser("skip");
  for (const l of [l0, l1]) {
    await prisma.userLessonProgress.create({
      data: {
        userId: d.id,
        lessonId: l.id,
        status: "completed",
        completedAt: new Date(),
        score: 1,
        accuracy: 1,
        xpEarned: 0,
      },
    });
  }
  assert.deepEqual(await checkAchievements(d.id), []);

  console.log(`ok: xp paid once (${paid[0].xp}), bonus ${bonus}, ${results.length} parallel calls`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.user.deleteMany({ where: { id: { in: created } } });
    await prisma.$disconnect();
  });
