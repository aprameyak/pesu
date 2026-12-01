import { softNormalize } from "./romanization";

function clean(input: string) {
  return softNormalize(input)
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const GROUPS = [
  ["Very", "Plenty / many", "Romba", "Niraiya"],
  ["Say / tell", "Speak / talk", "Sollu", "Pesu"],
  ["He", "She", "They", "Avan", "Aval", "Avanga"],
  ["Road", "Street", "Saalai", "Theru"],
  ["Fruit", "Mango", "Pazham", "Maambazham"],
  ["Okay / alright", "It's okay", "Okay, okay.", "Sari", "Paravaayilla"],
  ["Welcome / come in", "Come in, please sit.", "Come here.", "Vaanga"],
].map((group) => group.map(clean));

function inside(small: string, big: string) {
  return (" " + big + " ").includes(" " + small + " ");
}

export function nearMeaning(a: string, b: string) {
  const x = clean(a);
  const y = clean(b);
  if (x === y) return true;
  if (GROUPS.some((group) => group.includes(x) && group.includes(y))) return true;
  return inside(x, y) || inside(y, x);
}
