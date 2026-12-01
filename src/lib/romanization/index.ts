export function normalizeRomanized(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[.?!,;:]+$/g, "")
    .replace(/\s+/g, " ")
    .replace(/aa/g, "a")
    .replace(/ee/g, "i")
    .replace(/oo/g, "u")
    .replace(/zh/g, "l")
    .replace(/th/g, "t")
    .replace(/[^a-z0-9\s]/g, "");
}

export function softNormalize(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[.?!,;:]+$/g, "")
    .replace(/\s+/g, " ");
}

export function matchesRomanized(
  answer: string,
  accepted: string[],
  extraAlternatives: string[] = []
): boolean {
  const soft = softNormalize(answer);
  const softAccepted = [...accepted, ...extraAlternatives].map(softNormalize);
  if (softAccepted.includes(soft)) return true;

  const expanded = softAccepted.flatMap(expandCommonVariants);
  return expanded.includes(soft) || expanded.includes(normalizeRomanized(answer));
}

const VARIANT_RULES: ((s: string) => string)[] = [
  (s) => s.replace(/a(?![aeiou])/g, "aa"),
  (s) => s.replace(/aa/g, "a"),
  (s) => s.replace(/i(?![aeiou])/g, "ee"),
  (s) => s.replace(/ee/g, "i"),
  (s) => s.replace(/u(?![aeiou])/g, "oo"),
  (s) => s.replace(/oo/g, "u"),
  (s) => s.replace(/th/g, "t"),
  (s) => s.replace(/\bt(?![h])/g, "th"),
  (s) => s.replace(/dh/g, "d"),
  (s) => s.replace(/th/g, "dh"),
  (s) => s.replace(/dh/g, "th"),
  (s) => s.replace(/([aeiou])b([aeiou])/g, "$1p$2"),
  (s) => s.replace(/([nm])b/g, "$1p"),
  (s) => s.replace(/zh/g, "l"),
  (s) => s.replace(/zh/g, "z"),
  (s) => s.replace(/kku[pt] /g, "kku "),
  (s) => s.replace(/kku\b/g, "ku"),
  (s) => s.replace(/kkuthu\b/g, "kuthu"),
  (s) => s.replace(/kkuthu\b/g, "kkudhu"),
  (s) => s.replace(/\?$/, ""),
];

export function expandCommonVariants(s: string): string[] {
  let variants = new Set<string>([s, normalizeRomanized(s)]);
  for (let pass = 0; pass < 2; pass++) {
    const next = new Set(variants);
    for (const v of variants) {
      for (const rule of VARIANT_RULES) next.add(rule(v));
    }
    variants = next;
  }
  return [...variants];
}
