import { prisma } from "../src/lib/db";

async function main() {
  const email = (process.argv[2] || "").toLowerCase().trim();
  if (!email) {
    console.error("Usage: npm run reset-link -- email@example.com");
    process.exit(1);
  }
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    console.error(`No account for ${email}`);
    process.exit(1);
  }
  const token = crypto.randomUUID();
  await prisma.passwordResetToken.create({
    data: { userId: user.id, token, expires: new Date(Date.now() + 60 * 60 * 1000) },
  });
  console.log(`/forgot-password?token=${token}`);
}

main().finally(() => prisma.$disconnect());
