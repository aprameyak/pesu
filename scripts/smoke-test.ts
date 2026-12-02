import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { hash } from "bcryptjs";
import { prisma } from "../src/lib/db";

const port = 3461;
const base = `http://127.0.0.1:${port}`;

const server = spawn(process.execPath, ["node_modules/next/dist/bin/next", "start", "-p", String(port)], {
  detached: true,
  env: {
    ...process.env,
    AUTH_SECRET:
      process.env.AUTH_SECRET || "smoke-test-secret-not-for-production",
    NODE_ENV: "production",
  },
  stdio: ["ignore", "pipe", "pipe"],
});

let log = "";
server.stdout.on("data", (chunk) => (log += chunk));
server.stderr.on("data", (chunk) => (log += chunk));

async function ready() {
  for (let i = 0; i < 60; i++) {
    try {
      const res = await fetch(`${base}/login`);
      if (res.status === 200) return;
    } catch {
      await new Promise((r) => setTimeout(r, 500));
      continue;
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`server did not start\n${log}`);
}

async function finalLocation(path: string) {
  let url = `${base}${path}`;
  for (let hop = 0; hop < 4; hop++) {
    const res = await fetch(url, { redirect: "manual" });
    assert.ok(res.status < 500, `${path} returned ${res.status}`);
    const location = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && location) {
      url = new URL(location, url).toString();
      continue;
    }
    return { status: res.status, url: new URL(url).pathname };
  }
  throw new Error(`${path} redirected too many times`);
}

type Jar = Record<string, string>;

function absorb(jar: Jar, res: Response) {
  for (const line of res.headers.getSetCookie()) {
    const [pair] = line.split(";");
    const eq = pair.indexOf("=");
    const name = pair.slice(0, eq);
    const value = pair.slice(eq + 1);
    if (/Max-Age=0|expires=Thu, 01 Jan 1970/i.test(line) || value === "") delete jar[name];
    else jar[name] = value;
  }
}

const header = (jar: Jar) =>
  Object.entries(jar)
    .map(([name, value]) => `${name}=${value}`)
    .join("; ");

async function signIn(email: string, password: string, sid = crypto.randomUUID()) {
  const jar: Jar = { pesu_sid: sid };
  const csrfRes = await fetch(`${base}/api/auth/csrf`, { headers: { cookie: header(jar) } });
  absorb(jar, csrfRes);
  const { csrfToken } = (await csrfRes.json()) as { csrfToken: string };
  const res = await fetch(`${base}/api/auth/callback/credentials`, {
    method: "POST",
    redirect: "manual",
    headers: { "content-type": "application/x-www-form-urlencoded", cookie: header(jar) },
    body: new URLSearchParams({ csrfToken, email, password, callbackUrl: `${base}/dashboard` }),
  });
  assert.ok(res.status < 500, `sign in returned ${res.status}`);
  absorb(jar, res);
  const location = res.headers.get("location") || "";
  const signedIn = Object.keys(jar).some((name) => name.endsWith("session-token"));
  return { jar, signedIn, limited: /rate_limited/.test(location) };
}

async function visit(jar: Jar, path: string) {
  let url = `${base}${path}`;
  for (let hop = 0; hop < 5; hop++) {
    const res = await fetch(url, { redirect: "manual", headers: { cookie: header(jar) } });
    absorb(jar, res);
    assert.ok(res.status < 500, `${path} returned ${res.status}`);
    const location = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && location) {
      url = new URL(location, url).toString();
      continue;
    }
    return { status: res.status, path: new URL(url).pathname };
  }
  throw new Error(`${path} redirected too many times`);
}

async function makeUser(tag: string, extra: { role?: string; onboardingDone?: boolean } = {}) {
  const email = `smoke-${tag}-${Date.now()}@test.local`;
  const password = "smoke-pass-1234";
  const user = await prisma.user.create({
    data: {
      email,
      name: tag,
      passwordHash: await hash(password, 10),
      role: extra.role ?? "learner",
      onboardingDone: extra.onboardingDone ?? true,
    },
  });
  return { user, email, password };
}

async function authenticated() {
  const learnerPages = ["/dashboard", "/learn", "/practice", "/review", "/progress", "/vocabulary"];
  const adminPages = ["/admin", "/admin/vocabulary", "/admin/sentences", "/admin/dialogues"];

  const demo = await signIn("demo@pesu.app", "demo1234");
  assert.ok(demo.signedIn, "demo account could not sign in; run npm run db:seed first");
  for (const path of learnerPages) {
    const end = await visit(demo.jar, path);
    assert.equal(end.status, 200, `${path} gave ${end.status} for the demo account`);
    assert.notEqual(end.path, "/login", `${path} sent the demo account to /login`);
    const expected = path === "/dashboard" ? "/onboarding" : path;
    assert.equal(end.path, expected, `${path} ended at ${end.path} for the demo account`);
  }
  const blocked = await visit(demo.jar, "/admin");
  assert.notEqual(blocked.path, "/admin", "a learner reached /admin");
  console.log(`demo account: ${learnerPages.length} pages 200, /admin refused`);

  const learner = await makeUser("learner");
  const lessons = await prisma.lesson.findMany({
    where: { published: true },
    orderBy: [{ unit: { order: "asc" } }, { order: "asc" }],
    take: 3,
    include: { exercises: { select: { id: true } } },
  });
  for (const [i, lesson] of lessons.entries()) {
    await prisma.userLessonProgress.create({
      data: {
        userId: learner.user.id,
        lessonId: lesson.id,
        status: i < 2 ? "completed" : "in_progress",
        startedAt: new Date(Date.now() - 60_000),
        completedAt: i < 2 ? new Date() : null,
        score: 1,
        accuracy: 1,
        xpEarned: i < 2 ? 20 : 0,
      },
    });
    await prisma.exerciseAttempt.createMany({
      data: lesson.exercises.map((e, n) => ({
        userId: learner.user.id,
        exerciseId: e.id,
        correct: n % 5 !== 0,
        userAnswer: "x",
      })),
    });
  }
  const learned = await signIn(learner.email, learner.password);
  assert.ok(learned.signedIn, "learner account could not sign in");
  for (const path of learnerPages) {
    const end = await visit(learned.jar, path);
    assert.equal(end.status, 200, `${path} gave ${end.status} for a learner with progress`);
    assert.equal(end.path, path, `${path} ended at ${end.path} for a learner with progress`);
  }
  const lessonPage = await visit(learned.jar, `/lesson/${lessons[2].id}`);
  assert.equal(lessonPage.status, 200);
  assert.equal(lessonPage.path, `/lesson/${lessons[2].id}`, "an in-progress lesson did not open");
  console.log(`learner with progress: ${learnerPages.length} pages and an open lesson, all 200 without redirects`);

  const admin = await signIn("admin@pesu.app", "pesu-admin-123");
  assert.ok(admin.signedIn, "admin account could not sign in; run npm run db:seed first");
  for (const path of [...learnerPages, ...adminPages]) {
    const end = await visit(admin.jar, path);
    assert.equal(end.status, 200, `${path} gave ${end.status} for the admin account`);
    assert.notEqual(end.path, "/login", `${path} sent the admin account to /login`);
  }
  console.log(`admin account: ${learnerPages.length + adminPages.length} pages 200`);

  const gone = await makeUser("deleted");
  const session = await signIn(gone.email, gone.password);
  assert.ok(session.signedIn, "throwaway account could not sign in");
  const before = await visit(session.jar, "/progress");
  assert.equal(before.status, 200);
  assert.equal(before.path, "/progress");
  await prisma.user.delete({ where: { id: gone.user.id } });
  for (const path of ["/progress", "/dashboard", "/learn", "/practice", "/review", "/vocabulary", "/onboarding"]) {
    const end = await visit(session.jar, path);
    assert.equal(end.path, "/login", `${path} ended at ${end.path} after the user was deleted`);
  }
  console.log("deleted user: every protected page ends at /login with no 500s");
}

async function parallelFailures() {
  const target = await makeUser("parallel");
  const started = Date.now();
  const wrong = await Promise.all(
    Array.from({ length: 30 }, () => signIn(target.email, "not-the-password"))
  );
  const elapsed = Date.now() - started;
  const limited = wrong.filter((r) => r.limited).length;
  assert.ok(wrong.every((r) => !r.signedIn), "a wrong password signed in");
  assert.ok(limited >= 10, `only ${limited} of 30 parallel wrong passwords were limited`);
  const ok = await signIn(target.email, target.password);
  assert.ok(ok.signedIn, "the correct password was rejected after the burst");
  console.log(`30 parallel wrong passwords: ${limited} limited, ${30 - limited} evaluated in ${elapsed} ms; correct password still works`);
  await prisma.user.deleteMany({ where: { email: target.email } });
}

async function heldSlots() {
  const target = await makeUser("held");
  for (let i = 0; i < 7; i++) {
    const miss = await signIn(target.email, "not-the-password");
    assert.ok(!miss.signedIn, "a wrong password signed in");
  }
  const held = Array.from({ length: 5 }, () => signIn(target.email, "still-not-the-password"));
  await new Promise((resolve) => setTimeout(resolve, 150));
  const started = Date.now();
  const owner = await signIn(target.email, target.password);
  const waited = Date.now() - started;
  assert.ok(owner.signedIn, `the owner was refused while 5 wrong attempts were held (limited: ${owner.limited})`);
  assert.ok(waited < 9000, `the owner waited ${waited} ms`);
  const settled = await Promise.all(held);
  assert.ok(settled.every((r) => !r.signedIn), "a held wrong attempt signed in");
  console.log(`owner signed in after ${waited} ms while 5 wrong attempts were held open`);
  await prisma.user.deleteMany({ where: { email: target.email } });
}

async function guestCleanup() {
  const lesson = await prisma.lesson.findFirstOrThrow();
  const day = 24 * 60 * 60_000;
  const make = async (label: string, ageDays: number, status: string) => {
    const user = await prisma.user.create({
      data: {
        name: label,
        isGuest: true,
        email: `smoke-${label}-${Date.now()}@test.local`,
        lessonProgress: { create: { lessonId: lesson.id, status } },
      },
    });
    await prisma.user.update({
      where: { id: user.id },
      data: { updatedAt: new Date(Date.now() - ageDays * day) },
    });
    return user.id;
  };
  const idleNew = await make("guest-idle-2d", 2, "available");
  const playedMid = await make("guest-played-3d", 3, "completed");
  const playedOld = await make("guest-played-40d", 40, "completed");
  const jar: Jar = { pesu_sid: crypto.randomUUID() };
  const csrfRes = await fetch(`${base}/api/auth/csrf`, { headers: { cookie: header(jar) } });
  absorb(jar, csrfRes);
  const { csrfToken } = (await csrfRes.json()) as { csrfToken: string };
  const res = await fetch(`${base}/api/auth/callback/guest`, {
    method: "POST",
    redirect: "manual",
    headers: { "content-type": "application/x-www-form-urlencoded", cookie: header(jar) },
    body: new URLSearchParams({ csrfToken }),
  });
  absorb(jar, res);
  assert.ok(Object.keys(jar).some((name) => name.endsWith("session-token")), "guest sign in failed");
  const left = await prisma.user.findMany({
    where: { id: { in: [idleNew, playedMid, playedOld] } },
    select: { id: true },
  });
  assert.deepEqual(left.map((u) => u.id), [playedMid], "guest cleanup kept the wrong accounts");
  console.log("guest cleanup: idle and long-stale guests removed, a recent guest with progress kept");
}

async function badCallbackCookies() {
  for (const name of ["authjs.callback-url", "__Secure-authjs.callback-url"]) {
    for (const value of ["ab", "%2F%2F", "javascript%3Aalert(1)", "%09%2F%2Fevil.com"]) {
      const res = await fetch(`${base}/api/auth/session`, {
        headers: { cookie: `${name}=${value}` },
      });
      assert.ok(res.status < 500, `${name}=${value} returned ${res.status}`);
    }
  }
  console.log("malformed callback-url cookies do not 500");
}

async function run() {
  try {
    await ready();

    for (const path of [
      "/dashboard",
      "/learn",
      "/practice",
      "/admin",
      "/review",
      "/progress",
      "/vocabulary",
      "/onboarding",
      "/lesson/none",
    ]) {
      const end = await finalLocation(path);
      assert.equal(end.url, "/login", `${path} ends at ${end.url}`);
      assert.equal(end.status, 200, `${path} login page status ${end.status}`);
      console.log(`${path} -> /login`);
    }

    for (const path of ["/", "/login", "/signup", "/forgot-password"]) {
      const res = await fetch(`${base}${path}`, { redirect: "manual" });
      assert.equal(res.status, 200, `${path} returned ${res.status}`);
      assert.ok(
        res.headers.getSetCookie().some((c) => c.startsWith("pesu_sid=")),
        `${path} did not set the session cookie`,
      );
      const cache = res.headers.get("cache-control") || "";
      assert.ok(
        /no-store|private/.test(cache) && !/s-maxage/.test(cache),
        `${path} sets a cookie but is cacheable: ${cache}`,
      );
      console.log(`${path} 200 with session cookie, ${cache}`);
    }

    for (const value of ["ab", "%09//evil.com", "%2F%2Fevil.com", "https://evil.com", "%5Cevil.com"]) {
      const res = await fetch(`${base}/api/auth/signin?callbackUrl=${value}`, {
        redirect: "manual",
      });
      assert.ok(res.status < 500, `callbackUrl=${value} returned ${res.status}`);
      const location = res.headers.get("location") || "";
      assert.ok(
        !/evil\.com/.test(location),
        `callbackUrl=${value} redirected to ${location}`,
      );
    }
    console.log("bad callbackUrl values do not 500 or redirect off site");

    const audio = await fetch(`${base}/api/audio`, {
      method: "POST",
      body: "{}",
    });
    assert.equal(audio.status, 401);
    const file = await fetch(`${base}/api/audio/file/none.wav`);
    assert.equal(file.status, 401);
    const analytics = await fetch(`${base}/api/analytics`, {
      method: "POST",
      body: "{}",
    });
    assert.equal(analytics.status, 401);
    console.log("api routes reject anonymous requests");

    await badCallbackCookies();
    await authenticated();
    await guestCleanup();
    await parallelFailures();
    await heldSlots();

    assert.ok(
      !/Failed to load external module|Module not found|TypeError|ReferenceError/.test(
        log,
      ),
      log,
    );
    console.log("smoke ok");
  } finally {
    try {
      process.kill(-server.pid!, "SIGTERM");
    } catch {
      server.kill("SIGTERM");
    }
    await prisma.user.deleteMany({ where: { email: { startsWith: "smoke-", endsWith: "@test.local" } } });
    await prisma.$disconnect();
  }
}

run()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
