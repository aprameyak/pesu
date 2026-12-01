import assert from "node:assert/strict";
import { isSafeCallback, safeCallback } from "../src/lib/callback-url";

const safe = ["/", "/dashboard", "/lesson/abc?x=1", "/practice#top"];
const unsafe = [
  "",
  "ab",
  "//evil.com",
  "/\\evil.com",
  "/\t/evil.com",
  "/\n/evil.com",
  "/\r/evil.com",
  "\t//evil.com",
  "https://evil.com",
  "http://localhost:3000/x",
  "javascript:alert(1)",
  "/\u0000x",
  "/a\\b",
  "/.//evil.com",
  "/..//evil.com",
  "/%2e//evil.com",
  "/a/..//evil.com",
  "/.\\evil.com",
  "/\\.//evil.com",
  "/%2e%2e/%2e%2e//evil.com",
  "/././/evil.com",
  "/x/../..//evil.com",
  "/%5c/evil.com",
  "/%5C/evil.com",
  "/%09/evil.com",
];

for (const value of safe) assert.ok(isSafeCallback(value), `${JSON.stringify(value)} should be safe`);
for (const value of unsafe) assert.ok(!isSafeCallback(value), `${JSON.stringify(value)} should be rejected`);

const origin = "https://pesu.example";
for (const value of [...safe, "/a/./b", "/a/../b?q=1#h"]) {
  const result = safeCallback(value);
  assert.ok(result, `${JSON.stringify(value)} should be safe`);
  assert.ok(!/^\/[\/\\]/.test(result), `${value} resolved to ${result}`);
  assert.equal(new URL(result, origin).origin, origin, `${value} left the origin`);
}
for (const value of unsafe) assert.equal(safeCallback(value), null, `${JSON.stringify(value)} should give null`);

console.log("callback ok");
