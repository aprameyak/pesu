import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { compare } from "bcryptjs";
import { prisma } from "@/lib/db";
import {
  allow,
  beginAttempt,
  clear,
  count,
  endAttempt,
  identityFromHeaders,
  record,
  reserve,
  slowDown,
  whoRules,
} from "@/lib/rate-limit";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      email?: string | null;
      name?: string | null;
      role: string;
      isGuest: boolean;
      onboardingDone: boolean;
    };
  }
  interface User {
    role: string;
    isGuest: boolean;
    onboardingDone: boolean;
  }
}

const LOGIN_WINDOW_MS = 10 * 60_000;
const MAX_PARALLEL_LOGINS = 5;
const DUMMY_HASH =
  "$2b$10$0Dz/T4NXcPPDuhNGPi3pHOn3tyEHOH8PgauiSfbovcEoRHhjOdmDC";
const GUEST_WINDOW_MS = 10 * 60_000;

const PLACEHOLDER_SECRETS = [
  "generate-a-long-random-secret",
  "changeme",
  "secret",
];
if (
  process.env.NODE_ENV === "production" &&
  process.env.NEXT_PHASE !== "phase-production-build"
) {
  const secret = process.env.AUTH_SECRET;
  if (!secret || PLACEHOLDER_SECRETS.includes(secret) || secret.length < 16) {
    throw new Error("AUTH_SECRET is missing or still a placeholder");
  }
}

class RateLimited extends CredentialsSignin {
  code = "rate_limited";
}

const ROLE_SYNC_MS = 60_000;
const CACHE_MAX = 5000;

type Synced = { onboardingDone: boolean; role: string } | null;
const syncedUsers = new Map<string, { at: number; user: Synced }>();

async function syncedUser(id: string, fresh: boolean): Promise<Synced> {
  const now = Date.now();
  const hit = syncedUsers.get(id);
  if (!fresh && hit && now - hit.at < ROLE_SYNC_MS) return hit.user;
  const user = await prisma.user.findUnique({
    where: { id },
    select: { onboardingDone: true, role: true },
  });
  if (syncedUsers.size >= CACHE_MAX) {
    for (const [key, entry] of syncedUsers) {
      if (now - entry.at >= ROLE_SYNC_MS) syncedUsers.delete(key);
    }
    if (syncedUsers.size >= CACHE_MAX) syncedUsers.clear();
  }
  syncedUsers.set(id, { at: now, user });
  return user;
}

export function forgetUser(id: string) {
  syncedUsers.delete(id);
}

const GUEST_SWEEP_MS = 60 * 60_000;
const guestState = globalThis as typeof globalThis & {
  pesuGuestSweep?: number;
};

async function sweepGuests() {
  const now = Date.now();
  if (now - (guestState.pesuGuestSweep ?? 0) < GUEST_SWEEP_MS) return;
  guestState.pesuGuestSweep = now;
  const dayAgo = new Date(now - 24 * 60 * 60_000);
  const monthAgo = new Date(now - 31 * 24 * 60 * 60_000);
  await prisma.user.deleteMany({
    where: {
      isGuest: true,
      OR: [
        { updatedAt: { lt: monthAgo } },
        {
          updatedAt: { lt: dayAgo },
          lessonProgress: {
            none: { status: { in: ["in_progress", "completed"] } },
          },
        },
      ],
    },
  });
}

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
  logger: {
    error(error) {
      if (error instanceof CredentialsSignin) return;
      console.error(error);
    },
  },
  session: { strategy: "jwt" },
  pages: {
    signIn: "/login",
  },
  providers: [
    Credentials({
      id: "credentials",
      name: "Email",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials, request) {
        const email = String(credentials?.email || "")
          .toLowerCase()
          .trim()
          .slice(0, 254);
        const password = String(credentials?.password || "").slice(0, 200);
        if (!email || !password) return null;

        const who = identityFromHeaders(request.headers);
        const failureKey = `login:failures:${email}`;
        const release = reserve(
          [
            { key: `login:${who}:${email}`, limit: 8, owner: who },
            { key: `login:${who}`, limit: who === "none" ? 400 : 40 },
          ],
          LOGIN_WINDOW_MS,
        );
        if (!release) throw new RateLimited();

        const others = await beginAttempt(failureKey, MAX_PARALLEL_LOGINS);
        if (others === null) {
          release();
          throw new RateLimited();
        }
        try {
          await slowDown(count(failureKey, LOGIN_WINDOW_MS) + others);
          const user = await prisma.user.findUnique({ where: { email } });
          const valid = await compare(
            password,
            user?.passwordHash ?? DUMMY_HASH,
          );
          if (!user?.passwordHash || !valid) {
            if (user) record(failureKey, LOGIN_WINDOW_MS);
            return null;
          }
          release();
          clear(failureKey);

          return {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            isGuest: user.isGuest,
            onboardingDone: user.onboardingDone,
          };
        } finally {
          endAttempt(failureKey);
        }
      },
    }),
    Credentials({
      id: "guest",
      name: "Guest",
      credentials: {},
      async authorize(_credentials, request) {
        const who = identityFromHeaders(request.headers);
        const hourlyCap = Math.max(
          1,
          Number(process.env.GUEST_HOURLY_CAP) || 2000,
        );
        if (
          !reserve(whoRules("guest", who, 20, 6000), GUEST_WINDOW_MS) ||
          !allow("guest:hour", hourlyCap, 60 * 60_000)
        ) {
          throw new RateLimited();
        }
        await sweepGuests().catch(() => undefined);

        const guest = await prisma.user.create({
          data: {
            name: "Guest",
            isGuest: true,
            role: "learner",
          },
        });

        const firstLesson = await prisma.lesson.findFirst({
          where: { published: true, unit: { published: true } },
          orderBy: [{ unit: { order: "asc" } }, { order: "asc" }],
        });
        if (firstLesson) {
          await prisma.userLessonProgress.create({
            data: {
              userId: guest.id,
              lessonId: firstLesson.id,
              status: "available",
            },
          });
        }
        return {
          id: guest.id,
          name: guest.name,
          role: guest.role,
          isGuest: true,
          onboardingDone: false,
        };
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user, trigger, session }) {
      if (user) {
        token.id = user.id!;
        token.role = user.role;
        token.isGuest = user.isGuest;
        token.onboardingDone = user.onboardingDone;
      }
      if (trigger === "update" && session) {
        if (typeof session.onboardingDone === "boolean") {
          token.onboardingDone = session.onboardingDone;
        }
      }

      if (token.id) {
        const dbUser = await syncedUser(
          token.id as string,
          !token.onboardingDone,
        );
        if (!dbUser) return null;
        token.onboardingDone = dbUser.onboardingDone;
        token.role = dbUser.role;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = (token.role as string) || "learner";
        session.user.isGuest = Boolean(token.isGuest);
        session.user.onboardingDone = Boolean(token.onboardingDone);
      }
      return session;
    },
  },
});
