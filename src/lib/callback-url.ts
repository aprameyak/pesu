export function isSafeCallback(value: string) {
  if (!value.startsWith("/") || value.startsWith("//")) return false;
  if (/[\u0000-\u001f\u007f\\]/.test(value)) return false;
  try {
    return new URL(value, "http://pesu.invalid").origin === "http://pesu.invalid";
  } catch {
    return false;
  }
}
