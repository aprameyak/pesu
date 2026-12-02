import { headers } from "next/headers";
import { SESSION_COOKIE } from "@/lib/session-cookie";

type Bucket = {
  hits: number[];
  windowMs: number;
  limit: number;
  owner?: string;
};

const store = globalThis as typeof globalThis & {
  pesuBuckets?: Map<string, Bucket>;
  pesuOwners?: Map<string, Set<string>>;
  pesuDelayed?: { count: number };
  pesuInflight?: Map<string, number>;
  pesuWaiting?: Map<
    string,
    {
      resolve: (others: number | null) => void;
      timer: ReturnType<typeof setTimeout>;
    }[]
  >;
  pesuWarned?: boolean;
};
const buckets = (store.pesuBuckets ??= new Map<string, Bucket>());
const owners = (store.pesuOwners ??= new Map<string, Set<string>>());
const delayed = (store.pesuDelayed ??= { count: 0 });
const inflight = (store.pesuInflight ??= new Map<string, number>());

const SWEEP_MS = 60_000;
const FULL_SWEEP_MS = 5_000;
const MAX_KEYS = 50_000;
const MAX_KEYS_PER_OWNER = 200;
const EVICT_BATCH = 1_000;
const MAX_KEY_LENGTH = 320;
const MAX_DELAYED = 25;
const MAX_FAILURES_KEPT = 50;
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

function locked(bucket: Bucket, now: number) {
  let hits = 0;
  for (const t of bucket.hits) {
    if (now - t < bucket.windowMs) hits++;
  }
  return hits >= bucket.limit;
}

function drop(key: string) {
  const bucket = buckets.get(key);
  if (!bucket) return;
  if (bucket.owner) {
    const keys = owners.get(bucket.owner);
    keys?.delete(key);
    if (keys && keys.size === 0) owners.delete(bucket.owner);
  }
  buckets.delete(key);
}

function sweep(now: number) {
  const interval = buckets.size >= MAX_KEYS ? FULL_SWEEP_MS : SWEEP_MS;
  if (now - lastSweep < interval) return;
  lastSweep = now;
  for (const [key, bucket] of buckets) {
    const newest = bucket.hits[bucket.hits.length - 1] ?? 0;
    if (now - newest >= bucket.windowMs) drop(key);
  }
}

function makeRoom(now: number) {
  if (buckets.size < MAX_KEYS) return;
  let freed = 0;
  for (const [key, bucket] of buckets) {
    if (locked(bucket, now)) continue;
    drop(key);
    if (++freed >= EVICT_BATCH) return;
  }
  if (freed > 0) return;
  for (const key of buckets.keys()) {
    drop(key);
    if (++freed >= EVICT_BATCH) return;
  }
}

function claimOwnerSlot(owner: string, key: string) {
  const keys = owners.get(owner) ?? new Set<string>();
  owners.set(owner, keys);
  if (keys.size >= MAX_KEYS_PER_OWNER) {
    const oldest = keys.values().next().value;
    if (oldest !== undefined) drop(oldest);
  }
  keys.add(key);
}

export function allow(
  key: string,
  limit: number,
  windowMs: number,
  owner?: string,
) {
  const now = Date.now();
  sweep(now);
  const id = key.slice(0, MAX_KEY_LENGTH);
  let bucket = buckets.get(id);
  if (bucket) {
    buckets.delete(id);
  } else {
    makeRoom(now);
    bucket = { hits: [], windowMs, limit, owner };
    if (owner) claimOwnerSlot(owner, id);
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
  const bucket = buckets.get(key.slice(0, MAX_KEY_LENGTH));
  if (bucket && bucket.hits.length > MAX_FAILURES_KEPT) {
    bucket.hits = bucket.hits.slice(-MAX_FAILURES_KEPT);
  }
}

type Waiter = {
  resolve: (others: number | null) => void;
  timer: ReturnType<typeof setTimeout>;
};
const waiting = (store.pesuWaiting ??= new Map<string, Waiter[]>());

export function beginAttempt(
  key: string,
  maxParallel: number,
  maxQueue = 20,
  maxWaitMs = 3000,
): Promise<number | null> {
  const id = key.slice(0, MAX_KEY_LENGTH);
  const running = inflight.get(id) ?? 0;
  if (running < maxParallel) {
    inflight.set(id, running + 1);
    return Promise.resolve(running);
  }
  const queue = waiting.get(id) ?? [];
  if (queue.length >= maxQueue) return Promise.resolve(null);
  return new Promise((resolve) => {
    const waiter: Waiter = {
      resolve,
      timer: setTimeout(() => {
        const list = waiting.get(id);
        if (list) {
          const index = list.indexOf(waiter);
          if (index >= 0) list.splice(index, 1);
          if (list.length === 0) waiting.delete(id);
        }
        resolve(null);
      }, maxWaitMs),
    };
    queue.push(waiter);
    waiting.set(id, queue);
  });
}

export function endAttempt(key: string) {
  const id = key.slice(0, MAX_KEY_LENGTH);
  const queue = waiting.get(id);
  const next = queue?.shift();
  if (queue && queue.length === 0) waiting.delete(id);
  if (next) {
    clearTimeout(next.timer);
    next.resolve(Math.max(0, (inflight.get(id) ?? 1) - 1));
    return;
  }
  const running = (inflight.get(id) ?? 0) - 1;
  if (running <= 0) inflight.delete(id);
  else inflight.set(id, running);
}

export function count(key: string, windowMs: number) {
  const bucket = buckets.get(key.slice(0, MAX_KEY_LENGTH));
  if (!bucket) return 0;
  const now = Date.now();
  return bucket.hits.filter((t) => now - t < windowMs).length;
}

export function clear(key: string) {
  drop(key.slice(0, MAX_KEY_LENGTH));
}

function unhit(key: string) {
  const bucket = buckets.get(key.slice(0, MAX_KEY_LENGTH));
  bucket?.hits.pop();
}

type Rule = { key: string; limit: number; owner?: string };

export function reserve(rules: Rule[], windowMs: number) {
  const taken: string[] = [];
  for (const rule of rules) {
    if (!allow(rule.key, rule.limit, windowMs, rule.owner)) {
      taken.forEach(unhit);
      return null;
    }
    taken.push(rule.key);
  }
  return () => taken.forEach(unhit);
}

export function failureDelayMs(failures: number) {
  return failures <= 5 ? 0 : Math.min(3000, (failures - 5) * 250);
}

export async function slowDown(failures: number) {
  const ms = failureDelayMs(failures);
  if (ms === 0 || delayed.count >= MAX_DELAYED) return;
  delayed.count++;
  try {
    await new Promise((resolve) => setTimeout(resolve, ms));
  } finally {
    delayed.count--;
  }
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

function fnv1a(input: string, seed: number) {
  let hash = seed >>> 0;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}

export function fingerprintFromHeaders(h: {
  get(name: string): string | null;
}) {
  const agent = h.get("user-agent");
  if (!agent) return null;
  const raw = `${agent}|${h.get("accept-language") || ""}`;
  return [2166136261, 3339675911, 1013904223, 2654435761]
    .map((seed) => fnv1a(raw, seed))
    .join("");
}

function warnUnconfigured() {
  if (store.pesuWarned || process.env.NODE_ENV !== "production") return;
  store.pesuWarned = true;
  console.warn(
    "No client address available for rate limits. Set TRUST_CLOUDFLARE=1 or TRUSTED_PROXY_HOPS.",
  );
}

export function identityFromHeaders(h: { get(name: string): string | null }) {
  const ip = ipFromHeaders(h);
  if (ip) return `ip:${ip}`;
  warnUnconfigured();
  const sid = sessionFromHeaders(h);
  if (sid) return `sid:${sid}`;
  const fingerprint = fingerprintFromHeaders(h);
  return fingerprint ? `fp:${fingerprint}` : "none";
}

export async function clientIdentity() {
  return identityFromHeaders(await headers());
}

export function whoRules(
  scope: string,
  who: string,
  perWho: number,
  noneCap: number,
): Rule[] {
  return who === "none"
    ? [{ key: `${scope}:none`, limit: noneCap }]
    : [{ key: `${scope}:${who}`, limit: perWho }];
}
