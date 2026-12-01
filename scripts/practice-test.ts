import assert from "node:assert/strict";
import { UNIT_CONTENT } from "../prisma/content";
import { survivalVocab } from "../prisma/survival";
import { softNormalize } from "../src/lib/romanization";
import { buildQuestion, startSession, type PracticeItem } from "../src/lib/practice-questions";

const items: PracticeItem[] = [];
const seen = new Set<string>();
const add = (item: PracticeItem) => {
  const key = softNormalize(item.romanized);
  if (seen.has(key)) return;
  seen.add(key);
  items.push(item);
};
survivalVocab.forEach((v, i) =>
  add({ id: `s${i}`, romanized: v.romanized, english: v.english, tamil: v.tamil, group: v.category })
);
for (const unit of UNIT_CONTENT) {
  for (const lesson of unit.lessons) {
    lesson.words.forEach((w) =>
      add({ id: w.slug, romanized: w.romanized, english: w.english, tamil: w.tamil, group: w.category })
    );
    lesson.phrases.forEach((p, i) =>
      add({ id: `${lesson.slug}-${i}`, romanized: p.romanized, english: p.english, tamil: p.tamil, group: "phrases" })
    );
  }
}

let questions = 0;
for (const mode of ["pick", "reverse"] as const) {
  for (let round = 0; round < 3; round++) {
    for (const item of items) {
      const q = buildQuestion(item, items, mode);
      questions++;
      if (q.options.length === 0) continue;
      assert.equal(q.options.length, 4, `${mode} ${item.romanized} has ${q.options.length} options`);
      assert.equal(new Set(q.options.map((o) => softNormalize(o))).size, 4, `${item.romanized} has duplicate options`);
      const answer = mode === "pick" ? item.english : item.romanized;
      assert.ok(q.options.includes(answer), `${item.romanized} is missing its answer`);
    }
  }
}

const tiny = items.slice(0, 4);
for (const mode of ["pick", "reverse"] as const) {
  for (const q of startSession(tiny, tiny, mode, 0)) assert.equal(q.options.length, 4);
}
assert.equal(startSession(items.slice(0, 3), items.slice(0, 3), "pick", 0).length, 0);
assert.equal(startSession(items.slice(0, 3), items.slice(0, 3), "type", 0).length, 3);

console.log(`practice ok: ${questions} questions built from ${items.length} items`);
