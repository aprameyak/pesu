import assert from "node:assert/strict";
import {
  allow,
  beginAttempt,
  clear,
  endAttempt,
  count,
  failureDelayMs,
  identityFromHeaders,
  record,
  reserve,
  whoRules,
} from "../src/lib/rate-limit";

const WINDOW = 60_000;
const sid = "11111111-2222-3333-4444-555555555555";

function headersOf(values: Record<string, string>) {
  return { get: (name: string) => values[name.toLowerCase()] ?? null };
}

function setEnv(values: Record<string, string | undefined>) {
  for (const key of [
    "TRUST_CLOUDFLARE",
    "TRUSTED_PROXY_HOPS",
    "VERCEL",
    "RENDER",
    "FLY_APP_NAME",
    "RAILWAY_ENVIRONMENT",
    "NETLIFY",
    "KOYEB_APP_NAME",
  ]) {
    delete process.env[key];
  }
  for (const [key, value] of Object.entries(values)) {
    if (value !== undefined) process.env[key] = value;
  }
}

setEnv({});
assert.equal(
  identityFromHeaders(headersOf({ "x-forwarded-for": "9.9.9.9" })),
  "none",
);
assert.equal(
  identityFromHeaders(headersOf({ cookie: `a=b; pesu_sid=${sid}` })),
  `sid:${sid}`,
);
assert.equal(
  identityFromHeaders(headersOf({ cookie: "pesu_sid=not-a-uuid" })),
  "none",
);
const agentOnly = identityFromHeaders(
  headersOf({ "user-agent": "Mozilla/5.0 test", "accept-language": "en-US" }),
);
assert.match(agentOnly, /^fp:[0-9a-f]{32}$/);
assert.equal(
  identityFromHeaders(
    headersOf({ "user-agent": "Mozilla/5.0 test", "accept-language": "en-US" }),
  ),
  agentOnly,
);
assert.notEqual(
  identityFromHeaders(
    headersOf({ "user-agent": "Other agent", "accept-language": "en-US" }),
  ),
  agentOnly,
);
assert.equal(
  identityFromHeaders(
    headersOf({ "user-agent": "Mozilla/5.0 test", cookie: `pesu_sid=${sid}` }),
  ),
  `sid:${sid}`,
);
assert.equal(
  identityFromHeaders(headersOf({ "cf-connecting-ip": "8.8.8.8" })),
  "none",
);

setEnv({ TRUST_CLOUDFLARE: "1" });
assert.equal(
  identityFromHeaders(headersOf({ "cf-connecting-ip": "8.8.8.8" })),
  "ip:8.8.8.8",
);

setEnv({ TRUSTED_PROXY_HOPS: "1" });
assert.equal(
  identityFromHeaders(headersOf({ "x-forwarded-for": "6.6.6.6, 7.7.7.7" })),
  "ip:7.7.7.7",
);
setEnv({ TRUSTED_PROXY_HOPS: "0", VERCEL: "1" });
assert.equal(
  identityFromHeaders(headersOf({ "x-forwarded-for": "6.6.6.6, 7.7.7.7" })),
  "none",
);
setEnv({ VERCEL: "1" });
assert.equal(
  identityFromHeaders(headersOf({ "x-forwarded-for": "6.6.6.6, 7.7.7.7" })),
  "ip:7.7.7.7",
);

setEnv({});
const script = identityFromHeaders(headersOf({}));
assert.equal(script, "none");
let blocked = 0;
for (let i = 0; i < 7000; i++) {
  if (!reserve(whoRules("guest", script, 20, 6000), WINDOW)) blocked++;
}
assert.equal(blocked, 1000);
const browser = identityFromHeaders(headersOf({ cookie: `pesu_sid=${sid}` }));
assert.ok(
  reserve(whoRules("guest", browser, 20, 6000), WINDOW),
  "a browser with a cookie is not blocked by a cookieless script",
);

const slots = reserve(
  [
    { key: "t:a", limit: 2 },
    { key: "t:b", limit: 1 },
  ],
  WINDOW,
);
assert.ok(slots);
assert.equal(
  reserve(
    [
      { key: "t:a", limit: 2 },
      { key: "t:b", limit: 1 },
    ],
    WINDOW,
  ),
  null,
);
assert.equal(
  count("t:a", WINDOW),
  1,
  "a rejected reservation gives its slots back",
);
slots();
assert.equal(count("t:a", WINDOW), 0);

record("fail:x", WINDOW);
record("fail:x", WINDOW);
assert.equal(count("fail:x", WINDOW), 2);

for (let i = 0; i < 5; i++) assert.ok(allow("victim", 5, WINDOW));
assert.equal(allow("victim", 5, WINDOW), false);
for (let i = 0; i < 60_000; i++) allow(`flood:${i}`, 5, WINDOW);
assert.equal(
  allow("victim", 5, WINDOW),
  false,
  "flooding with new keys does not reset an exhausted bucket",
);
assert.ok(
  allow("flood:new-key", 5, WINDOW),
  "a full table still takes new keys by evicting unlocked ones",
);

assert.equal(failureDelayMs(0), 0);
assert.equal(failureDelayMs(5), 0);
assert.equal(failureDelayMs(6), 250);
assert.equal(failureDelayMs(100), 3000);

for (let i = 0; i < 1000; i++) {
  allow(`login:attacker:junk${i}@example.com`, 8, WINDOW, "attacker");
}
let attackerKeys = 0;
for (let i = 0; i < 1000; i++) {
  if (count(`login:attacker:junk${i}@example.com`, WINDOW) > 0) attackerKeys++;
}
assert.ok(attackerKeys <= 200, "one source cannot hold more than 200 keys");

for (let i = 0; i < 8; i++)
  assert.ok(
    allow("login:victim-source:v@example.com", 8, WINDOW, "victim-source"),
  );
assert.equal(
  allow("login:victim-source:v@example.com", 8, WINDOW, "victim-source"),
  false,
);
for (let i = 0; i < 60_000; i++)
  allow(`login:attacker2:e${i}`, 8, WINDOW, `attacker2`);
assert.equal(
  allow("login:victim-source:v@example.com", 8, WINDOW, "victim-source"),
  false,
  "another source flooding keys does not release a locked bucket",
);

for (let i = 0; i < 3; i++)
  record("login:failures:someone@example.com", WINDOW);
assert.equal(count("login:failures:someone@example.com", WINDOW), 3);
clear("login:failures:someone@example.com");
assert.equal(count("login:failures:someone@example.com", WINDOW), 0);

for (let i = 0; i < 60_000; i++) {
  for (let hit = 0; hit < 2; hit++) allow(`fill:${i}`, 2, WINDOW);
}
assert.ok(
  allow("fresh-after-full", 5, WINDOW),
  "a table full of locked buckets still takes a new key",
);

async function attemptTests() {
  const key = "login:fail:a@b.c";
  assert.equal(await beginAttempt(key, 2), 0);
  assert.equal(await beginAttempt(key, 2), 1);

  let queued: number | null | undefined;
  const waiter = beginAttempt(key, 2, 20, 2000).then((v) => (queued = v));
  await new Promise((r) => setTimeout(r, 30));
  assert.equal(queued, undefined, "third attempt waits for a slot");
  endAttempt(key);
  await waiter;
  assert.equal(queued, 1, "a freed slot goes to the queued attempt");
  endAttempt(key);
  endAttempt(key);

  assert.equal(await beginAttempt(key, 1), 0);
  const started = Date.now();
  assert.equal(
    await beginAttempt(key, 1, 20, 150),
    null,
    "gives up after the wait",
  );
  assert.ok(Date.now() - started >= 140 && Date.now() - started < 1000);
  endAttempt(key);

  assert.equal(await beginAttempt(key, 1), 0);
  const queue = Array.from({ length: 3 }, () => beginAttempt(key, 1, 3, 2000));
  assert.equal(
    await beginAttempt(key, 1, 3, 2000),
    null,
    "a full queue refuses immediately",
  );
  for (let i = 0; i < 4; i++) {
    endAttempt(key);
    await new Promise((r) => setTimeout(r, 5));
  }
  const settled = await Promise.all(queue);
  assert.ok(settled.every((v) => v !== null));
  for (let i = 0; i < 4; i++) endAttempt(key);
  assert.equal(await beginAttempt(key, 1), 0);
  endAttempt(key);
}

for (let i = 0; i < 80; i++) record("login:fail:long@b.c", WINDOW);
assert.ok(count("login:fail:long@b.c", WINDOW) <= 50);

attemptTests().then(() => console.log("limiter ok"));
