import { prisma } from "../src/lib/db";

async function main() {
  const email = (process.argv[2] || "").toLowerCase().trim();
  if (!email) {
    console.error("Usage: npm run promote -- email@example.com");
    process.exit(1);
  }
  const user = await prisma.user.findUnique({ where: { email } });
  if (!user) {
    console.error(`No account for ${email}`);
    process.exit(1);
  }
  await prisma.user.update({ where: { id: user.id }, data: { role: "admin" } });
  console.log(`${email} is now an admin`);
}

main().finally(() => prisma.$disconnect());
