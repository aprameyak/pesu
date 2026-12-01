import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { compare } from "bcryptjs";
import { prisma } from "@/lib/db";
import { ipFromHeaders, ipRules, reserve } from "@/lib/rate-limit";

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
const GUEST_WINDOW_MS = 10 * 60_000;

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

export const { handlers, auth, signIn, signOut } = NextAuth({
  trustHost: true,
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

        const ip = ipFromHeaders(request.headers);
        const release = reserve(
          [
            ...(ip
              ? [
                  { key: `login:${ip}:${email}`, limit: 8 },
                  { key: `login:ip:${ip}`, limit: 40 },
                ]
              : []),
            { key: `login:email:${email}`, limit: 100 },
          ],
          LOGIN_WINDOW_MS
        );
        if (!release) throw new RateLimited();

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user?.passwordHash) return null;
        const valid = await compare(password, user.passwordHash);
        if (!valid) return null;
        release();

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
          isGuest: user.isGuest,
          onboardingDone: user.onboardingDone,
        };
      },
    }),
    Credentials({
      id: "guest",
      name: "Guest",
      credentials: {},
      async authorize(_credentials, request) {
        const ip = ipFromHeaders(request.headers);
        if (!reserve(ipRules("guest", ip, 20, 300), GUEST_WINDOW_MS)) throw new RateLimited();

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
        const dbUser = await syncedUser(token.id as string, !token.onboardingDone);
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
