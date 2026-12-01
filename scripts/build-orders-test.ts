import assert from "node:assert/strict";
import { UNIT_CONTENT } from "../prisma/content";
import { buildAnswers } from "../prisma/seed-content";
import { matchesBuild } from "../src/lib/grading";

function tokens(text: string) {
  return text
    .replace(/[?.!,]/g, "")
    .split(/\s+/)
    .filter(Boolean)
    .map((t) => t.toLowerCase());
}

function permutations<T>(items: T[]): T[][] {
  if (items.length <= 1) return [items];
  return items.flatMap((item, i) =>
    permutations([...items.slice(0, i), ...items.slice(i + 1)]).map((rest) => [item, ...rest])
  );
}

type Row = { romanized: string; orders?: string[] };

const rows: Row[] = UNIT_CONTENT.flatMap((unit) =>
  unit.lessons.flatMap((lesson) => [
    ...lesson.phrases,
    ...(lesson.dialogue?.lines ?? []),
  ])
);

let checked = 0;
let alternates = 0;
for (const row of rows) {
  const own = tokens(row.romanized);
  if (own.length < 2 || own.length > 6) continue;
  const answers = buildAnswers(row.romanized, row.orders);
  const allowed = new Set(answers.map((a) => tokens(a).join(" ")));
  alternates += allowed.size - 1;
  for (const order of permutations(own)) {
    const given = order.join(" ");
    assert.equal(
      matchesBuild(given, answers),
      allowed.has(given),
      `${row.romanized} -> ${given}`
    );
    checked++;
  }
  for (const alt of row.orders ?? []) {
    assert.deepEqual([...tokens(alt)].sort(), [...own].sort(), `${row.romanized} alternate uses other words`);
  }
}

console.log(`build orders ok: ${checked} orders checked, ${alternates} alternates`);
