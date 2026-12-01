import { headers } from "next/headers";

type Bucket = { hits: number[]; windowMs: number };

const buckets = new Map<string, Bucket>();
const SWEEP_MS = 60_000;
const MAX_KEYS = 10_000;
const MAX_KEY_LENGTH = 200;
let lastSweep = 0;

function sweep(now: number) {
  if (now - lastSweep < SWEEP_MS && buckets.size < MAX_KEYS) return;
  lastSweep = now;
  for (const [key, bucket] of buckets) {
    const newest = bucket.hits[bucket.hits.length - 1] ?? 0;
    if (now - newest >= bucket.windowMs) buckets.delete(key);
  }
  if (buckets.size >= MAX_KEYS) {
    const drop = buckets.size - MAX_KEYS + 1000;
    let i = 0;
    for (const key of buckets.keys()) {
      if (i++ >= drop) break;
      buckets.delete(key);
    }
  }
}

export function allow(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  sweep(now);
  const id = key.slice(0, MAX_KEY_LENGTH);
  const bucket = buckets.get(id) ?? { hits: [], windowMs };
  bucket.windowMs = windowMs;
  bucket.hits = bucket.hits.filter((t) => now - t < windowMs);
  if (bucket.hits.length >= limit) {
    buckets.set(id, bucket);
    return false;
  }
  bucket.hits.push(now);
  buckets.set(id, bucket);
  return true;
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

export function ipFromHeaders(h: { get(name: string): string | null }) {
  if (process.env.TRUST_CLOUDFLARE === "1") {
    const cf = h.get("cf-connecting-ip")?.trim();
    if (cf) return cf;
  }
  const hops = Number(process.env.TRUSTED_PROXY_HOPS || 0);
  if (Number.isInteger(hops) && hops > 0) {
    const parts = (h.get("x-forwarded-for") || "")
      .split(",")
      .map((p) => p.trim())
      .filter(Boolean);
    const entry = parts[parts.length - hops];
    if (entry) return entry;
  }
  return null;
}

export async function clientIp() {
  return ipFromHeaders(await headers());
}

export function ipRules(
  scope: string,
  ip: string | null,
  perIp: number,
  unknownIpCap: number
): Rule[] {
  return ip
    ? [{ key: `${scope}:ip:${ip}`, limit: perIp }]
    : [{ key: `${scope}:unknown`, limit: unknownIpCap }];
}
