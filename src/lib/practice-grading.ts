import { sameMeaning } from "@/lib/near-meanings";
import { matchesRomanized, softNormalize } from "@/lib/romanization";

export type TypedItem = {
  romanized: string;
  english: string;
  alternates?: string[];
};

function forms(item: TypedItem) {
  return [item.romanized, ...(item.alternates ?? [])];
}

export function gradeTyped(value: string, item: TypedItem, items: TypedItem[]) {
  const same = items.filter((other) => sameMeaning(other.english, item.english));
  const others = items.filter((other) => !same.includes(other));
  const key = softNormalize(value);
  if (same.some((other) => forms(other).some((form) => softNormalize(form) === key))) return true;
  if (others.some((other) => forms(other).some((form) => softNormalize(form) === key))) return false;
  if (!matchesRomanized(value, same.flatMap(forms))) return false;
  return !others.some((other) => matchesRomanized(value, forms(other)));
}
