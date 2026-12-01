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
  ["Fruit", "Mango", "Banana", "Pazham", "Maambazham", "Vaazhaipazham"],
  ["More", "Plenty / many", "Athigam", "Niraiya"],
  ["Good morning", "Hello / greetings", "Kaalai vanakkam", "Vanakkam"],
  ["Learn", "Read", "Kathukkonga", "Padi"],
  ["Okay / alright", "It's okay", "Okay, okay.", "Sari", "Paravaayilla"],
  ["Welcome / come in", "Come in, please sit.", "Come here.", "Vaanga"],
  ["How much is this?", "What is the price?", "Ithu evvalavu?", "Vilai enna?"],
  ["It's very sunny today.", "It is very hot today."],
  ["Stand / stop", "Stop", "Nillu", "Niruthunga"],
  ["It's nice.", "It is very good.", "The food is very good."],
  ["Child", "Son", "Daughter", "Kuzhanthai", "Magan", "Magal"],
  ["Money", "Rupee", "Kaasu", "Roopaai"],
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

function alternatives(input: string) {
  return input
    .split("/")
    .map(clean)
    .filter(Boolean);
}

export function sameMeaning(a: string, b: string) {
  const other = alternatives(b);
  return alternatives(a).some((x) => other.includes(x));
}
