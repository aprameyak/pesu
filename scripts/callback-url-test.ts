import assert from "node:assert/strict";
import { isSafeCallback } from "../src/lib/callback-url";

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
];

for (const value of safe) assert.ok(isSafeCallback(value), `${JSON.stringify(value)} should be safe`);
for (const value of unsafe) assert.ok(!isSafeCallback(value), `${JSON.stringify(value)} should be rejected`);

console.log("callback ok");
