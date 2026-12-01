import assert from "node:assert/strict";
import { UNIT_CONTENT } from "../prisma/content";
import { survivalVocab } from "../prisma/survival";
import { sameMeaning } from "../src/lib/near-meanings";
import { gradeTyped, type TypedItem } from "../src/lib/practice-grading";
import { expandCommonVariants, softNormalize } from "../src/lib/romanization";

const survival: TypedItem[] = survivalVocab.map((v) => ({
  romanized: v.romanized,
  english: v.english,
  alternates: [
    ...("formal" in v ? [v.formal] : []),
    ...("variants" in v ? [...v.variants] : []),
  ],
}));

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

const named = (notes: string) => {
  const found: string[] = [];
  for (const match of notes.matchAll(/Formal:\s*([A-Za-z]+)/g)) found.push(match[1]);
  for (const match of notes.matchAll(/Often said(?: as)? ([a-z]+(?: [a-z]+)?)(?= in speech|:|\.|,|$)/g)) found.push(match[1]);
  return found;
};
const noted: { romanized: string; english: string; notes: string }[] = [
  ...survivalVocab.map((v) => ({
    romanized: v.romanized,
    english: v.english,
    notes: "notes" in v ? v.notes : "",
  })),
  ...UNIT_CONTENT.flatMap((u) =>
    u.lessons.flatMap((l) =>
      l.words.map((w) => ({ romanized: w.romanized, english: w.english, notes: w.notes ?? "" }))
    )
  ),
];
let notedForms = 0;
for (const entry of noted) {
  const item = items.find((i) => softNormalize(i.romanized) === softNormalize(entry.romanized));
  assert.ok(item, `${entry.romanized} is missing from the typing items`);
  for (const form of named(entry.notes)) {
    notedForms++;
    assert.ok(
      gradeTyped(form, item, items),
      `${form} is named in the note for ${entry.romanized} but is not accepted`
    );
  }
}

console.log(
  `typing ok: ${items.length} items, ${notedForms} note forms accepted, ${exactRejected} exact collisions rejected, ${ambiguous} ambiguous variant spellings rejected`
);
if (process.env.TYPING_VERBOSE) console.log(lostVariants.join("\n"));
