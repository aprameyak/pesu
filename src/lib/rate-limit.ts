import { headers } from "next/headers";
import { SESSION_COOKIE } from "@/lib/session-cookie";

type Bucket = { hits: number[]; windowMs: number; limit: number };

const store = globalThis as typeof globalThis & {
  pesuBuckets?: Map<string, Bucket>;
  pesuWarned?: boolean;
};
const buckets = (store.pesuBuckets ??= new Map<string, Bucket>());

const SWEEP_MS = 60_000;
const MAX_KEYS = 50_000;
const EVICT_BATCH = 1_000;
const MAX_KEY_LENGTH = 200;
const NO_LIMIT = Number.MAX_SAFE_INTEGER;
const PLATFORM_ENV = [
  "VERCEL",
  "RENDER",
  "FLY_APP_NAME",
  "RAILWAY_ENVIRONMENT",
  "NETLIFY",
  "KOYEB_APP_NAME",
];
let lastSweep = 0;

function sweep(now: number) {
  if (now - lastSweep < SWEEP_MS && buckets.size < MAX_KEYS) return;
  lastSweep = now;
  for (const [key, bucket] of buckets) {
    const newest = bucket.hits[bucket.hits.length - 1] ?? 0;
    if (now - newest >= bucket.windowMs) buckets.delete(key);
  }
}

function makeRoom() {
  if (buckets.size < MAX_KEYS) return true;
  let freed = 0;
  for (const [key, bucket] of buckets) {
    if (bucket.hits.length >= bucket.limit) continue;
    buckets.delete(key);
    if (++freed >= EVICT_BATCH) break;
  }
  return freed > 0;
}

export function allow(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  sweep(now);
  const id = key.slice(0, MAX_KEY_LENGTH);
  let bucket = buckets.get(id);
  if (bucket) {
    buckets.delete(id);
  } else {
    if (!makeRoom()) return false;
    bucket = { hits: [], windowMs, limit };
  }
  buckets.set(id, bucket);
  bucket.windowMs = windowMs;
  bucket.limit = limit;
  bucket.hits = bucket.hits.filter((t) => now - t < windowMs);
  if (bucket.hits.length >= limit) return false;
  bucket.hits.push(now);
  return true;
}

export function record(key: string, windowMs: number) {
  allow(key, NO_LIMIT, windowMs);
}

export function count(key: string, windowMs: number) {
  const bucket = buckets.get(key.slice(0, MAX_KEY_LENGTH));
  if (!bucket) return 0;
  const now = Date.now();
  return bucket.hits.filter((t) => now - t < windowMs).length;
}

function unhit(key: string) {
  const bucket = buckets.get(key.slice(0, MAX_KEY_LENGTH));
  bucket?.hits.pop();
}

type Rule = { key: string; limit: number };

export function reserve(rules: Rule[], windowMs: number) {
  const taken: string[] = [];
  for (const rule of rules) {
    if (!allow(rule.key, rule.limit, windowMs)) {
      taken.forEach(unhit);
      return null;
    }
    taken.push(rule.key);
  }
  return () => taken.forEach(unhit);
}

function trustedHops() {
  const raw = process.env.TRUSTED_PROXY_HOPS;
  if (raw !== undefined && raw !== "") {
    const hops = Number(raw);
    return Number.isInteger(hops) && hops > 0 ? hops : 0;
  }
  return PLATFORM_ENV.some((name) => process.env[name]) ? 1 : 0;
}

export function ipFromHeaders(h: { get(name: string): string | null }) {
  if (process.env.TRUST_CLOUDFLARE === "1") {
    const cf = h.get("cf-connecting-ip")?.trim();
    if (cf) return cf;
  }
  const hops = trustedHops();
  if (hops > 0) {
    const parts = (h.get("x-forwarded-for") || "")
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean);
    const entry = parts[parts.length - hops];
    if (entry) return entry;
  }
  return null;
}

const SESSION_PATTERN = /^[0-9a-f-]{36}$/i;

function sessionFromHeaders(h: { get(name: string): string | null }) {
  const cookie = h.get("cookie") || "";
  for (const part of cookie.split(";")) {
    const [name, ...rest] = part.trim().split("=");
    if (name === SESSION_COOKIE) {
      const value = rest.join("=");
      return SESSION_PATTERN.test(value) ? value : null;
    }
  }
  return null;
}

function warnUnconfigured() {
  if (store.pesuWarned || process.env.NODE_ENV !== "production") return;
  store.pesuWarned = true;
  console.warn(
    "No client address available for rate limits. Set TRUST_CLOUDFLARE=1 or TRUSTED_PROXY_HOPS."
  );
}

export function identityFromHeaders(h: { get(name: string): string | null }) {
  const ip = ipFromHeaders(h);
  if (ip) return `ip:${ip}`;
  warnUnconfigured();
  const sid = sessionFromHeaders(h);
  return sid ? `sid:${sid}` : "none";
}

export async function clientIdentity() {
  return identityFromHeaders(await headers());
}

export function whoRules(scope: string, who: string, perWho: number, noneCap: number): Rule[] {
  return who === "none"
    ? [{ key: `${scope}:none`, limit: noneCap }]
    : [{ key: `${scope}:${who}`, limit: perWho }];
}
