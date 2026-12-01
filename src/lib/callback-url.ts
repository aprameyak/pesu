const ORIGIN = "http://pesu.invalid";

export function safeCallback(value: string) {
  if (!value.startsWith("/") || /^\/[\/\\]/.test(value)) return null;
  if (/[\u0000-\u001f\u007f\\]/.test(value) || /%(5c|0[0-9a-d]|1[0-9a-f]|7f)/i.test(value)) return null;
  try {
    const url = new URL(value, ORIGIN);
    if (url.origin !== ORIGIN) return null;
    const result = url.pathname + url.search + url.hash;
    if (!result.startsWith("/") || /^\/[\/\\]/.test(result)) return null;
    if (new URL(result, ORIGIN).origin !== ORIGIN) return null;
    return result;
  } catch {
    return null;
  }
}

export function isSafeCallback(value: string) {
  return safeCallback(value) !== null;
}
