if (process.env.NODE_ENV === "production" && process.env.ALLOW_PRODUCTION_SEED !== "1") {
  console.error("Refusing to seed in production. Reseeding deletes learner progress. Set ALLOW_PRODUCTION_SEED=1 to override.");
  process.exit(1);
}
