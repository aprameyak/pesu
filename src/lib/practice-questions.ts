import { shuffle } from "@/lib/utils";
import { softNormalize } from "@/lib/romanization";
import { nearMeaning } from "@/lib/near-meanings";

export type PracticeItem = {
  id: string;
  romanized: string;
  english: string;
  tamil: string;
  group: string;
  alternates?: string[];
};

export type PracticeMode = "pick" | "reverse" | "type";

export type Question = {
  item: PracticeItem;
  options: string[];
};

const OPTION_COUNT = 4;

export function buildQuestion(
  item: PracticeItem,
  all: PracticeItem[],
  mode: PracticeMode,
): Question {
  if (mode === "type") return { item, options: [] };
  const read = (i: PracticeItem) => (mode === "pick" ? i.english : i.romanized);
  const phrase = (i: PracticeItem) => i.group === "phrases";
  const candidates = [
    ...shuffle(all.filter((c) => phrase(c) === phrase(item))),
    ...shuffle(all.filter((c) => phrase(c) !== phrase(item))),
  ];
  const clash = (a: PracticeItem, b: PracticeItem, level: number) =>
    level > 0 &&
    (nearMeaning(a.english, b.english) ||
      (level > 1 && nearMeaning(a.romanized, b.romanized)));
  const pick = (level: number) => {
    const taken = new Set([softNormalize(read(item))]);
    const chosen: PracticeItem[] = [];
    for (const c of candidates) {
      if (c.english === item.english) continue;
      const key = softNormalize(read(c));
      if (taken.has(key)) continue;
      if (clash(c, item, level)) continue;
      if (chosen.some((o) => clash(c, o, level))) continue;
      taken.add(key);
      chosen.push(c);
      if (chosen.length === OPTION_COUNT - 1) break;
    }
    return chosen.map(read);
  };
  let others: string[] = [];
  for (const level of [2, 1, 0]) {
    others = pick(level);
    if (others.length === OPTION_COUNT - 1) break;
  }
  return { item, options: shuffle([read(item), ...others]) };
}

export function startSession(
  pool: PracticeItem[],
  all: PracticeItem[],
  mode: PracticeMode,
  length: number,
) {
  const picked = shuffle(pool);
  const chosen = length > 0 ? picked.slice(0, length) : picked;
  return chosen
    .map((item) => buildQuestion(item, all, mode))
    .filter((q) => mode === "type" || q.options.length === OPTION_COUNT);
}
