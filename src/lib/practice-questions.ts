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

export function buildQuestion(item: PracticeItem, all: PracticeItem[], mode: PracticeMode): Question {
  if (mode === "type") return { item, options: [] };
  const read = (i: PracticeItem) => (mode === "pick" ? i.english : i.romanized);
  const phrase = (i: PracticeItem) => i.group === "phrases";
  const candidates = [
    ...shuffle(all.filter((c) => phrase(c) === phrase(item))),
    ...shuffle(all.filter((c) => phrase(c) !== phrase(item))),
  ];
  const pick = (strict: boolean) => {
    const taken = new Set([softNormalize(read(item))]);
    const others: string[] = [];
    for (const c of candidates) {
      if (c.english === item.english) continue;
      const key = softNormalize(read(c));
      if (taken.has(key)) continue;
      if (strict && nearMeaning(read(c), read(item))) continue;
      if (strict && others.some((o) => nearMeaning(read(c), o))) continue;
      taken.add(key);
      others.push(read(c));
      if (others.length === OPTION_COUNT - 1) break;
    }
    return others;
  };
  let others = pick(true);
  if (others.length < OPTION_COUNT - 1) others = pick(false);
  return { item, options: shuffle([read(item), ...others]) };
}

export function startSession(pool: PracticeItem[], all: PracticeItem[], mode: PracticeMode, length: number) {
  const picked = shuffle(pool);
  const chosen = length > 0 ? picked.slice(0, length) : picked;
  return chosen
    .map((item) => buildQuestion(item, all, mode))
    .filter((q) => mode === "type" || q.options.length === OPTION_COUNT);
}
