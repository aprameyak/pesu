import { existsSync, readFileSync } from "fs";
import path from "path";

function databaseUrl() {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  for (const file of [".env", path.join("prisma", ".env")]) {
    if (!existsSync(file)) continue;
    const line = readFileSync(file, "utf8")
      .split("\n")
      .find((l) => l.startsWith("DATABASE_URL="));
    if (line) return line.slice("DATABASE_URL=".length).trim().replace(/^["']|["']$/g, "");
  }
  return "";
}

export function isLocalDatabase() {
  return databaseUrl().startsWith("file:");
}

if (
  (process.env.NODE_ENV === "production" || !isLocalDatabase()) &&
  process.env.ALLOW_PRODUCTION_SEED !== "1"
) {
  console.error(
    "Refusing to seed a production or non-local database. Reseeding deletes learner progress. Set ALLOW_PRODUCTION_SEED=1 to override."
  );
  process.exit(1);
}
