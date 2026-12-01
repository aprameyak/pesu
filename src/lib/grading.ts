import { matchesRomanized } from "@/lib/romanization";
import { parseJsonArray } from "@/lib/utils";

export const DIMENSIONS = ["recognize", "meaning", "production", "conversation", "listening"] as const;
export type Dimension = (typeof DIMENSIONS)[number];

export function isDimension(value: unknown): value is Dimension {
  return typeof value === "string" && (DIMENSIONS as readonly string[]).includes(value);
}

export function softEq(a: string, b: string) {
  return a.trim().toLowerCase().replace(/\?$/, "") === b.trim().toLowerCase().replace(/\?$/, "");
}

function stripPunctuation(value: string) {
  return value.replace(/[.?!,;:]/g, "").replace(/\s+/g, " ").trim();
}

export function matchesBuild(answer: string, accepted: string[]) {
  const given = stripPunctuation(answer);
  const targets = accepted.map(stripPunctuation);
  const swapped = targets.flatMap((t) => {
    const words = t.split(" ");
    return words.length === 2 ? [`${words[1]} ${words[0]}`] : [];
  });
  return matchesRomanized(given, [...targets, ...swapped]);
}

export function dimensionFor(type: string): Dimension | null {
  switch (type) {
    case "intro":
    case "pattern_intro":
    case "word_matching":
      return "recognize";
    case "tamil_to_english":
    case "find_mistake":
      return "meaning";
    case "listening_recognition":
    case "listening_meaning":
      return "listening";
    case "english_to_tamil":
    case "fill_blank":
    case "build_sentence":
      return "production";
    case "conversation_response":
      return "conversation";
    default:
      return null;
  }
}

const CHOICE_TYPES = new Set([
  "tamil_to_english",
  "english_to_tamil",
  "listening_recognition",
  "listening_meaning",
  "conversation_response",
  "fill_blank",
  "find_mistake",
]);

export function gradeExercise(
  exercise: { type: string; correctAnswers: string },
  answer: string
): boolean | null {
  if (exercise.type === "intro" || exercise.type === "pattern_intro") return true;
  const accepted = parseJsonArray(exercise.correctAnswers);
  if (CHOICE_TYPES.has(exercise.type)) {
    return matchesRomanized(answer, accepted) || accepted.some((c) => softEq(c, answer));
  }
  if (exercise.type === "build_sentence") return matchesBuild(answer, accepted);
  return null;
}
