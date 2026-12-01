const TRANSIENT_CODES = new Set(["P1008", "P2034", "P2024"]);

function transient(e: unknown) {
  const err = e as { code?: string; message?: string };
  if (err.code && TRANSIENT_CODES.has(err.code)) return true;
  const message = err.message ?? "";
  return /database is locked|SQLITE_BUSY|Timed out|Transaction already closed/i.test(
    message,
  );
}

export async function withRetry<T>(
  run: () => Promise<T>,
  attempts = 5,
): Promise<T> {
  let last: unknown;
  for (let i = 0; i < attempts; i++) {
    try {
      return await run();
    } catch (e) {
      last = e;
      if (!transient(e) || i === attempts - 1) throw e;
      await new Promise((resolve) =>
        setTimeout(resolve, 40 * 2 ** i + Math.random() * 40),
      );
    }
  }
  throw last;
}
