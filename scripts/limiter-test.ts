import assert from "node:assert/strict";
import { allow, count, identityFromHeaders, record, reserve, whoRules } from "../src/lib/rate-limit";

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
assert.equal(identityFromHeaders(headersOf({ "x-forwarded-for": "9.9.9.9" })), "none");
assert.equal(identityFromHeaders(headersOf({ cookie: `a=b; pesu_sid=${sid}` })), `sid:${sid}`);
assert.equal(identityFromHeaders(headersOf({ cookie: "pesu_sid=not-a-uuid" })), "none");
assert.equal(identityFromHeaders(headersOf({ "cf-connecting-ip": "8.8.8.8" })), "none");

setEnv({ TRUST_CLOUDFLARE: "1" });
assert.equal(identityFromHeaders(headersOf({ "cf-connecting-ip": "8.8.8.8" })), "ip:8.8.8.8");

setEnv({ TRUSTED_PROXY_HOPS: "1" });
assert.equal(
  identityFromHeaders(headersOf({ "x-forwarded-for": "6.6.6.6, 7.7.7.7" })),
  "ip:7.7.7.7"
);
setEnv({ TRUSTED_PROXY_HOPS: "0", VERCEL: "1" });
assert.equal(identityFromHeaders(headersOf({ "x-forwarded-for": "6.6.6.6, 7.7.7.7" })), "none");
setEnv({ VERCEL: "1" });
assert.equal(
  identityFromHeaders(headersOf({ "x-forwarded-for": "6.6.6.6, 7.7.7.7" })),
  "ip:7.7.7.7"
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
assert.ok(reserve(whoRules("guest", browser, 20, 6000), WINDOW), "a browser with a cookie is not blocked by a cookieless script");

const slots = reserve(
  [
    { key: "t:a", limit: 2 },
    { key: "t:b", limit: 1 },
  ],
  WINDOW
);
assert.ok(slots);
assert.equal(
  reserve(
    [
      { key: "t:a", limit: 2 },
      { key: "t:b", limit: 1 },
    ],
    WINDOW
  ),
  null
);
assert.equal(count("t:a", WINDOW), 1, "a rejected reservation gives its slots back");
slots();
assert.equal(count("t:a", WINDOW), 0);

record("fail:x", WINDOW);
record("fail:x", WINDOW);
assert.equal(count("fail:x", WINDOW), 2);

for (let i = 0; i < 5; i++) assert.ok(allow("victim", 5, WINDOW));
assert.equal(allow("victim", 5, WINDOW), false);
for (let i = 0; i < 60_000; i++) allow(`flood:${i}`, 5, WINDOW);
assert.equal(allow("victim", 5, WINDOW), false, "flooding with new keys does not reset an exhausted bucket");
assert.ok(allow("flood:new-key", 5, WINDOW), "a full table still takes new keys by evicting unlocked ones");

for (let i = 0; i < 60_000; i++) {
  for (let hit = 0; hit < 2; hit++) allow(`locked:${i}`, 2, WINDOW);
}
assert.equal(allow("victim", 5, WINDOW), false, "locked buckets survive a flood of locked buckets");

console.log("limiter ok");
