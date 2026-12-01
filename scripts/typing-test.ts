import assert from "node:assert/strict";
import { UNIT_CONTENT } from "../prisma/content";
import { sameMeaning } from "../src/lib/near-meanings";
import { gradeTyped, type TypedItem } from "../src/lib/practice-grading";
import { expandCommonVariants, softNormalize } from "../src/lib/romanization";

const survival: TypedItem[] = [
  { romanized: "Vanakkam", english: "Hello / greetings" },
  { romanized: "Aama", english: "Yes", alternates: ["Aam"] },
  { romanized: "Illa", english: "No / not", alternates: ["Illai"] },
  { romanized: "Nandri", english: "Thank you" },
  { romanized: "Sari", english: "Okay / alright" },
  { romanized: "Enna", english: "What" },
  { romanized: "Yaar", english: "Who" },
  { romanized: "Enga", english: "Where", alternates: ["Enge"] },
  { romanized: "Theriyaathu", english: "I don't know" },
  { romanized: "Puriyuthu", english: "I understand" },
  { romanized: "Puriyala", english: "I don't understand" },
  { romanized: "Thayavu seithu", english: "Please" },
];

const items: TypedItem[] = [...survival];
const seen = new Set(items.map((i) => softNormalize(i.romanized)));
for (const unit of UNIT_CONTENT) {
  for (const lesson of unit.lessons) {
    for (const w of lesson.words) {
      if (seen.has(softNormalize(w.romanized))) continue;
      seen.add(softNormalize(w.romanized));
      items.push({
        romanized: w.romanized,
        english: w.english,
        alternates: [...(w.formal ? [w.formal] : []), ...(w.variants ?? [])],
      });
    }
  }
}
for (const unit of UNIT_CONTENT) {
  for (const lesson of unit.lessons) {
    for (const p of lesson.phrases) {
      if (seen.has(softNormalize(p.romanized))) continue;
      seen.add(softNormalize(p.romanized));
      items.push({ romanized: p.romanized, english: p.english });
    }
  }
}

const forms = (item: TypedItem) => [item.romanized, ...(item.alternates ?? [])];

for (const item of items) {
  for (const form of forms(item)) {
    assert.ok(gradeTyped(form, item, items), `${form} should be accepted for ${item.english}`);
    assert.ok(gradeTyped(form.toLowerCase(), item, items), `${form.toLowerCase()} should be accepted`);
    assert.ok(
      gradeTyped(form.replace(/[?.!]+$/, ""), item, items),
      `${form} without punctuation should be accepted`
    );
  }
}

const index = new Map<string, TypedItem[]>();
for (const item of items) {
  const spellings = new Set<string>();
  for (const form of forms(item)) {
    for (const variant of expandCommonVariants(softNormalize(form))) spellings.add(variant);
  }
  for (const spelling of spellings) {
    const list = index.get(spelling) ?? [];
    list.push(item);
    index.set(spelling, list);
  }
}
let exactRejected = 0;
let ambiguous = 0;
const lostVariants: string[] = [];
for (const [spelling, list] of index) {
  const meanings = list.filter((item, i) => list.findIndex((o) => sameMeaning(o.english, item.english)) === i);
  if (meanings.length < 2) continue;
  for (const item of list) {
    const exact = forms(item).some((f) => softNormalize(f) === spelling);
    if (exact) continue;
    if (list.some((other) => forms(other).some((f) => softNormalize(f) === spelling))) exactRejected++;
    ambiguous++;
    assert.equal(
      gradeTyped(spelling, item, items),
      false,
      `${spelling} is a variant of several different items and must not be accepted for ${item.english}`
    );
    lostVariants.push(`${spelling} (${item.romanized})`);
  }
}

console.log(
  `typing ok: ${items.length} items, ${exactRejected} exact collisions rejected, ${ambiguous} ambiguous variant spellings rejected`
);
if (process.env.TYPING_VERBOSE) console.log(lostVariants.join("\n"));
