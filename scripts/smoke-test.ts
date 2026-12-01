import assert from "node:assert/strict";
import { spawn } from "node:child_process";

const port = 3461;
const base = `http://127.0.0.1:${port}`;

const server = spawn("npx", ["next", "start", "-p", String(port)], {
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

    assert.ok(
      !/Failed to load external module|Module not found|TypeError|ReferenceError/.test(
        log,
      ),
      log,
    );
    console.log("smoke ok");
  } finally {
    server.kill("SIGTERM");
  }
}

run().catch((error) => {
  console.error(error);
  process.exit(1);
});
