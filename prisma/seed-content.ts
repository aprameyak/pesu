import { prisma } from "../src/lib/db";
import { nearMeaning } from "../src/lib/near-meanings";
import { matchesRomanized, softNormalize } from "../src/lib/romanization";
import {
  RETIRED_LESSONS,
  UNIT_CONTENT,
  type DialogueDef,
  type LessonDef,
  type Phrase,
  type Word,
} from "./content";

type Row = {
  order: number;
  type: string;
  promptRomanized?: string;
  promptTamil?: string;
  promptEnglish?: string;
  promptText?: string;
  ttsText?: string;
  correctAnswers: string[];
  options?: string[];
  tokens?: string[];
  pairs?: { left: string; right: string }[];
  explanation?: string;
  literalMeaning?: string;
  formalNote?: string;
  conceptKeys: string[];
};

const SURVIVAL_WORDS: Word[] = [
  ["vanakkam", "Vanakkam", "Hello / greetings", "greetings"],
  ["aama", "Aama", "Yes", "basics"],
  ["illa", "Illa", "No / not", "basics"],
  ["nandri", "Nandri", "Thank you", "politeness"],
  ["sari", "Sari", "Okay / alright", "basics"],
  ["enna", "Enna", "What", "questions"],
  ["yaar", "Yaar", "Who", "questions"],
  ["enga", "Enga", "Where", "questions"],
  ["theriyaathu", "Theriyaathu", "I don't know", "survival"],
  ["puriyuthu", "Puriyuthu", "I understand", "survival"],
  ["puriyala", "Puriyala", "I don't understand", "survival"],
  ["thayavu", "Thayavu seithu", "Please", "politeness"],
].map(([slug, romanized, english, category]) => ({ slug, romanized, tamil: "", english, category }));

function toData(row: Row) {
  return {
    order: row.order,
    type: row.type,
    promptRomanized: row.promptRomanized ?? null,
    promptTamil: row.promptTamil ?? null,
    promptEnglish: row.promptEnglish ?? null,
    promptText: row.promptText ?? null,
    ttsText: row.ttsText ?? row.promptTamil ?? null,
    correctAnswers: JSON.stringify(row.correctAnswers),
    options: row.options ? JSON.stringify(row.options) : null,
    tokens: row.tokens ? JSON.stringify(row.tokens) : null,
    pairs: row.pairs ? JSON.stringify(row.pairs) : null,
    explanation: row.explanation ?? null,
    literalMeaning: row.literalMeaning ?? null,
    formalNote: row.formalNote ?? null,
    conceptKeys: JSON.stringify(row.conceptKeys),
  };
}

function pickDistractors(correct: string, tiers: string[][], count: number, offset: number) {
  const chosen: string[] = [];
  for (const tier of tiers) {
    const clean = tier.filter(
      (c) =>
        softNormalize(c) !== softNormalize(correct) &&
        !matchesRomanized(c, [correct]) &&
        !nearMeaning(c, correct)
    );
    for (let i = 0; i < clean.length && chosen.length < count; i++) {
      const candidate = clean[(offset + i) % clean.length];
      if (chosen.includes(candidate)) continue;
      if (chosen.some((c) => matchesRomanized(candidate, [c]) || nearMeaning(candidate, c))) continue;
      chosen.push(candidate);
    }
    if (chosen.length >= count) break;
  }
  if (chosen.length < count) {
    throw new Error(`Not enough distractors for "${correct}"`);
  }
  return chosen;
}

function words(text: string) {
  return text
    .replace(/[?.!,]/g, "")
    .split(/\s+/)
    .filter(Boolean);
}

function tiles(text: string) {
  return words(text).map((t) => t.toLowerCase());
}

const FILLER_TILES = new Set([
  "romba",
  "konjam",
  "innum",
  "ippo",
  "naalaikku",
  "nethu",
  "indru",
  "eppavum",
  "mella",
  "seekkiram",
  "sari",
  "aama",
  "illai",
  "illa",
  "inga",
  "anga",
]);

export function buildAnswers(romanized: string, orders: string[] = []) {
  return [romanized.trim(), ...orders];
}

function otherTiles(pool: string[], own: string[], offset: number) {
  const usable = pool.map((t) => t.toLowerCase()).filter((t) => !own.includes(t) && !FILLER_TILES.has(t));
  return usable.length && own.length > 2 ? [usable[offset % usable.length]] : [];
}

export async function seedContent(courseId: string) {
  const allWords = UNIT_CONTENT.flatMap((u) => u.lessons.flatMap((l) => l.words));
  const allPhrases = UNIT_CONTENT.flatMap((u) => u.lessons.flatMap((l) => l.phrases));

  const existingVocab = await prisma.vocabularyItem.findMany({
    select: { romanized: true, english: true, concept: { select: { key: true } } },
  });
  const seenRomanized = new Map<string, string>();
  const seenEnglish = new Map<string, string>();
  for (const v of existingVocab) {
    if (allWords.some((w) => `vocab:${w.slug}` === v.concept.key)) continue;
    seenRomanized.set(softNormalize(v.romanized), v.concept.key);
    seenEnglish.set(v.english.toLowerCase(), v.concept.key);
  }
  for (const wd of allWords) {
    const rKey = softNormalize(wd.romanized);
    const eKey = wd.english.toLowerCase();
    if (seenRomanized.has(rKey)) throw new Error(`Duplicate romanized: ${wd.romanized}`);
    if (seenEnglish.has(eKey)) throw new Error(`Duplicate english: ${wd.english}`);
    seenRomanized.set(rKey, wd.slug);
    seenEnglish.set(eKey, wd.slug);
  }
  for (const ph of allPhrases) {
    const eKey = ph.english.toLowerCase();
    if (seenEnglish.has(eKey)) throw new Error(`Duplicate english: ${ph.english}`);
    seenEnglish.set(eKey, ph.romanized);
  }

  const taughtWords: Word[] = [...SURVIVAL_WORDS];
  const taughtPhrases: string[] = [];

  let wordCount = 0;
  let phraseCount = 0;
  let lessonCount = 0;
  let exerciseCount = 0;
  let dialogueCount = 0;
  const keptSentences = new Set<string>();
  const contentPatternKeys = new Set<string>();

  for (const unitContent of UNIT_CONTENT) {
    const unit = await prisma.unit.findUniqueOrThrow({
      where: { courseId_slug: { courseId, slug: unitContent.slug } },
    });

    for (const retired of RETIRED_LESSONS.filter((r) => r.unit === unitContent.slug)) {
      const old = await prisma.lesson.findUnique({
        where: { unitId_slug: { unitId: unit.id, slug: retired.slug } },
      });
      if (!old) continue;
      const started = await prisma.userLessonProgress.count({ where: { lessonId: old.id } });
      if (started === 0) await prisma.lesson.delete({ where: { id: old.id } });
      else await prisma.lesson.update({ where: { id: old.id }, data: { published: false, status: "archived" } });
    }

    let lessonOrder = await prisma.lesson.count({ where: { unitId: unit.id } });

    for (const def of unitContent.lessons) {
      const existing = await prisma.lesson.findUnique({
        where: { unitId_slug: { unitId: unit.id, slug: def.slug } },
      });
      const order = existing ? existing.order : lessonOrder++;
      const lesson = await prisma.lesson.upsert({
        where: { unitId_slug: { unitId: unit.id, slug: def.slug } },
        create: {
          unitId: unit.id,
          slug: def.slug,
          title: def.title,
          description: def.description,
          order,
          xpReward: 20,
          estimatedMin: Math.max(4, Math.min(8, Math.ceil((def.words.length + def.phrases.length) / 2) + 2)),
          status: "published",
          published: true,
        },
        update: {
          title: def.title,
          description: def.description,
          status: "published",
          published: true,
        },
      });

      await prisma.exercise.deleteMany({ where: { lessonId: lesson.id } });
      await prisma.lessonConcept.deleteMany({ where: { lessonId: lesson.id } });

      const patternKey = `pattern:${unitContent.slug}-${def.slug}`;
      contentPatternKeys.add(patternKey);
      const patternConcept = await prisma.concept.upsert({
        where: { key: patternKey },
        create: { key: patternKey, kind: "pattern", title: def.title, description: def.description },
        update: { title: def.title, description: def.description },
      });
      await prisma.lessonConcept.create({
        data: { lessonId: lesson.id, conceptId: patternConcept.id },
      });

      for (const wd of def.words) {
        const concept = await prisma.concept.upsert({
          where: { key: `vocab:${wd.slug}` },
          create: { key: `vocab:${wd.slug}`, kind: "vocabulary", title: wd.romanized, description: wd.english },
          update: { title: wd.romanized, description: wd.english, kind: "vocabulary" },
        });
        const fields = {
          romanized: wd.romanized,
          tamilScript: wd.tamil,
          english: wd.english,
          partOfSpeech: wd.pos ?? null,
          category: wd.category,
          ttsText: wd.tamil,
          formalEquivalent: wd.formal ?? null,
          formalScript: wd.formalScript ?? null,
          notes: wd.notes ?? null,
          status: "published",
          difficulty: 1,
          tags: JSON.stringify([wd.category, unitContent.slug]),
          commonVariants: JSON.stringify([wd.romanized.toLowerCase(), ...(wd.variants ?? [])]),
          lessonIntroduced: def.slug,
        };
        await prisma.vocabularyItem.upsert({
          where: { conceptId: concept.id },
          create: { conceptId: concept.id, ...fields },
          update: fields,
        });
        await prisma.lessonConcept.create({
          data: { lessonId: lesson.id, conceptId: concept.id },
        });
        wordCount++;
      }

      for (const ph of def.phrases) {
        const found = await prisma.sentence.findFirst({
          where: {
            OR: [
              { romanizedTamil: ph.romanized },
              { tamilScript: ph.tamil, english: ph.english },
            ],
          },
        });
        const data = {
          romanizedTamil: ph.romanized,
          tamilScript: ph.tamil,
          english: ph.english,
          naturalMeaning: ph.english,
          literalMeaning: ph.literal ?? null,
          ttsText: ph.tamil,
          notes: ph.notes ?? null,
          conceptId: patternConcept.id,
          status: "published",
          register: ph.register ?? "colloquial",
          difficulty: 1,
        };
        if (found) {
          await prisma.sentence.update({ where: { id: found.id }, data });
          keptSentences.add(found.id);
        } else {
          const created = await prisma.sentence.create({ data });
          keptSentences.add(created.id);
        }
        phraseCount++;
      }

      taughtWords.push(...def.words);
      taughtPhrases.push(...def.phrases.map((ph) => ph.english));
      const rows = buildRows(def, patternKey, taughtWords, taughtPhrases);
      for (const row of rows) {
        await prisma.exercise.create({ data: { ...toData(row), lessonId: lesson.id } });
      }
      exerciseCount += rows.length;
      lessonCount++;

      if (def.dialogue) {
        await seedDialogue(def.dialogue);
        dialogueCount++;
      }
    }
  }

  for (const retired of RETIRED_LESSONS) contentPatternKeys.add(`pattern:${retired.unit}-${retired.slug}`);
  await prisma.sentence.updateMany({
    where: {
      status: "published",
      id: { notIn: [...keptSentences] },
      concept: { key: { in: [...contentPatternKeys] } },
    },
    data: { status: "archived" },
  });

  console.log(
    `Content: ${wordCount} words, ${phraseCount} phrases, ${dialogueCount} dialogues, ${lessonCount} lessons, ${exerciseCount} exercises`
  );
}

async function seedDialogue(d: DialogueDef) {
  const dialogue = await prisma.dialogue.upsert({
    where: { slug: d.slug },
    create: {
      slug: d.slug,
      title: d.title,
      scenario: d.scenario,
      participants: JSON.stringify(d.participants),
      difficulty: 1,
      status: "published",
      conceptKeys: JSON.stringify([`dialogue:${d.slug}`]),
    },
    update: {
      title: d.title,
      scenario: d.scenario,
      participants: JSON.stringify(d.participants),
      status: "published",
    },
  });
  await prisma.dialogueLine.deleteMany({ where: { dialogueId: dialogue.id } });
  for (let i = 0; i < d.lines.length; i++) {
    const line = d.lines[i];
    await prisma.dialogueLine.create({
      data: {
        dialogueId: dialogue.id,
        order: i,
        speaker: line.speaker,
        romanizedTamil: line.romanized,
        tamilScript: line.tamil,
        english: line.english,
        ttsText: line.tamil,
      },
    });
  }
  await prisma.concept.upsert({
    where: { key: `dialogue:${d.slug}` },
    create: { key: `dialogue:${d.slug}`, kind: "dialogue_skill", title: d.title, description: d.scenario },
    update: { title: d.title, description: d.scenario },
  });
}

function buildRows(
  def: LessonDef,
  patternKey: string,
  taughtWords: Word[],
  taughtPhrases: string[]
): Row[] {
  const rows: Row[] = [];
  let order = 0;
  const push = (row: Omit<Row, "order">) => rows.push({ ...row, order: order++ });

  const lessonWords = def.words;
  const tiersFor = (wd: Word, read: (w: Word) => string) => [
    lessonWords.map(read),
    taughtWords.filter((w) => w.category === wd.category).map(read),
    taughtWords.map(read),
  ];
  const englishTiers = (wd: Word) => tiersFor(wd, (w) => w.english);
  const romanizedTiers = (wd: Word) => tiersFor(wd, (w) => w.romanized);

  lessonWords.forEach((wd, i) => {
    const key = [`vocab:${wd.slug}`];
    push({
      type: "intro",
      promptRomanized: wd.romanized,
      promptTamil: wd.tamil,
      promptEnglish: wd.english,
      promptText: wd.notes,
      formalNote: wd.formal ? `Formal: ${wd.formal} (${wd.formalScript})` : undefined,
      correctAnswers: ["continue"],
      conceptKeys: key,
    });
    if (i % 3 === 2) {
      const group = lessonWords.slice(i - 2, i + 1);
      for (const g of group) {
        push({
          type: "tamil_to_english",
          promptRomanized: g.romanized,
          promptTamil: g.tamil,
          promptText: "What does this mean?",
          correctAnswers: [g.english],
          options: [g.english, ...pickDistractors(g.english, englishTiers(g), 3, lessonWords.indexOf(g) + 1)],
          conceptKeys: [`vocab:${g.slug}`],
        });
      }
    }
  });
  const remainder = lessonWords.length % 3;
  if (remainder !== 0) {
    for (const g of lessonWords.slice(lessonWords.length - remainder)) {
      push({
        type: "tamil_to_english",
        promptRomanized: g.romanized,
        promptTamil: g.tamil,
        promptText: "What does this mean?",
        correctAnswers: [g.english],
        options: [g.english, ...pickDistractors(g.english, englishTiers(g), 3, lessonWords.indexOf(g) + 1)],
        conceptKeys: [`vocab:${g.slug}`],
      });
    }
  }

  lessonWords.forEach((wd, i) => {
    push({
      type: "english_to_tamil",
      promptEnglish: wd.english,
      promptText: "How do you say this in Tamil?",
      correctAnswers: [wd.romanized],
      options: [wd.romanized, ...pickDistractors(wd.romanized, romanizedTiers(wd), 3, i + 1)],
      conceptKeys: [`vocab:${wd.slug}`],
    });
  });

  const matchable = lessonWords.filter((w) => softNormalize(w.romanized) !== softNormalize(w.english));
  const chunks: Word[][] = [];
  for (const w of matchable) {
    const fit = chunks.find(
      (c) => c.length < 4 && !c.some((o) => nearMeaning(o.english, w.english) || nearMeaning(o.romanized, w.romanized))
    );
    if (fit) fit.push(w);
    else chunks.push([w]);
  }
  for (const chunk of chunks) {
    if (chunk.length < 2) continue;
    push({
      type: "word_matching",
      promptText: "Match each word with its meaning",
      pairs: chunk.map((c) => ({ left: c.romanized, right: c.english })),
      correctAnswers: ["matched"],
      conceptKeys: chunk.map((c) => `vocab:${c.slug}`),
    });
  }

  const listenWords = lessonWords.filter((_, i) => i % 2 === 0).slice(0, 3);
  listenWords.forEach((wd, i) => {
    push({
      type: "listening_recognition",
      promptTamil: wd.tamil,
      ttsText: wd.tamil,
      promptText: "What did you hear?",
      correctAnswers: [wd.romanized],
      options: [wd.romanized, ...pickDistractors(wd.romanized, romanizedTiers(wd), 3, i + 2)],
      conceptKeys: [`vocab:${wd.slug}`],
    });
  });
  lessonWords
    .filter((_, i) => i % 2 === 1)
    .slice(0, 2)
    .forEach((wd, i) => {
      push({
        type: "listening_meaning",
        promptTamil: wd.tamil,
        ttsText: wd.tamil,
        promptText: "What does the speaker mean?",
        correctAnswers: [wd.english],
        options: [wd.english, ...pickDistractors(wd.english, englishTiers(wd), 3, i + 2)],
        conceptKeys: [`vocab:${wd.slug}`],
      });
    });

  const phrases = def.phrases;
  const phraseTiers = [
    phrases.map((p) => p.english),
    taughtPhrases,
    taughtWords.map((w) => w.english),
  ];
  phrases.forEach((ph, i) => {
    push({
      type: "tamil_to_english",
      promptRomanized: ph.romanized,
      promptTamil: ph.tamil,
      promptText: "What does this mean?",
      literalMeaning: ph.literal,
      explanation: ph.notes,
      correctAnswers: [ph.english],
      options: [ph.english, ...pickDistractors(ph.english, phraseTiers, 3, i + 1)],
      conceptKeys: [patternKey],
    });
  });
  const buildable = phrases.filter((p) => {
    const n = words(p.romanized).length;
    return n >= 2 && n <= 6;
  });
  buildable.slice(0, 2).forEach((ph, i) => {
    const own = tiles(ph.romanized);
    const extra = otherTiles(allExtraTokens(phrases, ph), own, i * 2);
    push({
      type: "build_sentence",
      promptEnglish: ph.english,
      promptText: "Build the sentence",
      tokens: [...own, ...extra],
      correctAnswers: buildAnswers(ph.romanized, ph.orders),
      conceptKeys: [patternKey],
    });
  });

  if (def.dialogue) {
    const d = def.dialogue;
    d.lines.forEach((line, i) => {
      push({
        type: "tamil_to_english",
        promptRomanized: line.romanized,
        promptTamil: line.tamil,
        promptText: "What does this mean?",
        correctAnswers: [line.english],
        options: [
          line.english,
          ...pickDistractors(
            line.english,
            [d.lines.map((l) => l.english), taughtPhrases, taughtWords.map((w) => w.english)],
            3,
            i + 1
          ),
        ],
        conceptKeys: [`dialogue:${d.slug}`],
      });
    });
    for (const r of d.replies) {
      const prompt = d.lines[r.from];
      const answer = d.lines[r.from + 1];
      push({
        type: "conversation_response",
        promptRomanized: prompt.romanized,
        promptTamil: prompt.tamil,
        promptEnglish: prompt.english,
        promptText: "Pick the natural reply",
        correctAnswers: [answer.romanized],
        options: [answer.romanized, ...r.wrong],
        conceptKeys: [`dialogue:${d.slug}`],
      });
    }
    d.lines
      .filter((l) => l.speaker === d.participants[1])
      .filter((l) => {
        const n = words(l.romanized).length;
        return n >= 2 && n <= 6;
      })
      .slice(0, 2)
      .forEach((line, i) => {
        const own = tiles(line.romanized);
        const pool = d.lines.filter((l) => l !== line).flatMap((l) => words(l.romanized));
        const extra = otherTiles(pool, own, i + 1);
        push({
          type: "build_sentence",
          promptEnglish: line.english,
          promptText: "Build your reply",
          tokens: [...own, ...extra],
          correctAnswers: buildAnswers(line.romanized, line.orders),
          conceptKeys: [`dialogue:${d.slug}`],
        });
      });
  }

  validateRows(def, rows);
  return rows;
}

function allExtraTokens(phrases: Phrase[], current: Phrase) {
  return phrases
    .filter((p) => p !== current)
    .flatMap((p) => words(p.romanized));
}

function validateRows(def: LessonDef, rows: Row[]) {
  for (const row of rows) {
    if (row.type === "word_matching" && row.pairs) {
      for (let i = 0; i < row.pairs.length; i++) {
        for (let j = i + 1; j < row.pairs.length; j++) {
          if (nearMeaning(row.pairs[i].right, row.pairs[j].right)) {
            throw new Error(
              `${def.slug}: matching pair "${row.pairs[i].right}" overlaps "${row.pairs[j].right}"`
            );
          }
        }
      }
    }
    if (!row.options) continue;
    const correct = row.correctAnswers[0];
    const unique = new Set(row.options.map(softNormalize));
    if (unique.size !== row.options.length) {
      throw new Error(`${def.slug}: duplicate options in ${row.type} for "${correct}"`);
    }
    for (const opt of row.options) {
      if (softNormalize(opt) === softNormalize(correct)) continue;
      if (matchesRomanized(opt, row.correctAnswers)) {
        throw new Error(`${def.slug}: option "${opt}" matches answer "${correct}"`);
      }
    }
    if (row.type !== "conversation_response" && row.type !== "find_mistake") {
      for (const opt of row.options) {
        if (opt !== correct && nearMeaning(opt, correct)) {
          throw new Error(`${def.slug}: option "${opt}" overlaps answer "${correct}"`);
        }
      }
    }
    if (!row.options.includes(correct)) {
      throw new Error(`${def.slug}: answer missing from options for "${correct}"`);
    }
  }
}
