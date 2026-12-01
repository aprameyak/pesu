import NextAuth from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { compare } from "bcryptjs";
import { prisma } from "@/lib/db";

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
      async authorize(credentials) {
        const email = String(credentials?.email || "")
          .toLowerCase()
          .trim();
        const password = String(credentials?.password || "");
        if (!email || !password) return null;

        const user = await prisma.user.findUnique({ where: { email } });
        if (!user?.passwordHash) return null;
        const valid = await compare(password, user.passwordHash);
        if (!valid) return null;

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
      async authorize() {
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
