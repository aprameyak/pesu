"use client";

import { useEffect, useRef, useState } from "react";
import { Check, X } from "lucide-react";
import { cn, shuffle } from "@/lib/utils";
import { matchesRomanized, softNormalize } from "@/lib/romanization";
import { nearMeaning, sameMeaning } from "@/lib/near-meanings";

export type PracticeItem = {
  id: string;
  romanized: string;
  english: string;
  tamil: string;
  group: string;
  alternates?: string[];
};

type Mode = "pick" | "reverse" | "type";

type Question = {
  item: PracticeItem;
  options: string[];
};

type Result = {
  correct: boolean;
  answer: string;
};

const MODES: { id: Mode; title: string; hint: string }[] = [
  { id: "pick", title: "Pick the meaning", hint: "See the Tamil, choose the English" },
  { id: "reverse", title: "Pick the Tamil", hint: "See the English, choose the Tamil" },
  { id: "type", title: "Type it", hint: "See the English, type it in Romanized Tamil" },
];

const LENGTHS = [10, 20, 0];

function label(group: string) {
  return group.charAt(0).toUpperCase() + group.slice(1);
}

function buildQuestion(item: PracticeItem, all: PracticeItem[], mode: Mode): Question {
  if (mode === "type") return { item, options: [] };
  const read = (i: PracticeItem) => (mode === "pick" ? i.english : i.romanized);
  const taken = new Set([softNormalize(read(item))]);
  const others: string[] = [];
  const phrase = (i: PracticeItem) => i.group === "phrases";
  const sameKind = shuffle(all.filter((c) => phrase(c) === phrase(item)));
  const otherKind = shuffle(all.filter((c) => phrase(c) !== phrase(item)));
  for (const c of [...sameKind, ...otherKind]) {
    if (c.english === item.english) continue;
    const key = softNormalize(read(c));
    if (taken.has(key)) continue;
    if (nearMeaning(read(c), read(item))) continue;
    if (others.some((o) => nearMeaning(read(c), o))) continue;
    taken.add(key);
    others.push(read(c));
    if (others.length === 3) break;
  }
  return { item, options: shuffle([read(item), ...others]) };
}

function startSession(pool: PracticeItem[], all: PracticeItem[], mode: Mode, length: number) {
  const picked = shuffle(pool);
  const chosen = length > 0 ? picked.slice(0, length) : picked;
  return chosen.map((item) => buildQuestion(item, all, mode));
}

export function PracticeClient({ items }: { items: PracticeItem[] }) {
  const groups = Array.from(new Set(items.map((i) => i.group))).sort();
  const [mode, setMode] = useState<Mode>("pick");
  const [selected, setSelected] = useState<string[]>(groups);
  const [length, setLength] = useState(10);
  const [phase, setPhase] = useState<"setup" | "play" | "done">("setup");
  const [questions, setQuestions] = useState<Question[]>([]);
  const [index, setIndex] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const [typed, setTyped] = useState("");
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [best, setBest] = useState(0);
  const [missed, setMissed] = useState<PracticeItem[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);

  const pool = items.filter((i) => selected.includes(i.group));
  const needsFour = mode !== "type" && items.length < 4;
  const current = phase === "play" ? questions[index] : undefined;

  const begin = (source: PracticeItem[], count: number) => {
    const askable = mode === "type" ? source.filter((i) => !i.english.includes("(")) : source;
    setQuestions(startSession(askable.length > 0 ? askable : source, items, mode, count));
    setIndex(0);
    setResult(null);
    setTyped("");
    setScore(0);
    setStreak(0);
    setBest(0);
    setMissed([]);
    setPhase("play");
  };

  const answer = (value: string) => {
    if (!current || result) return;
    const { item } = current;
    let correct: boolean;
    if (mode === "pick") correct = value === item.english;
    else if (mode === "reverse") correct = value === item.romanized;
    else {
      const accepted = items
        .filter((i) => sameMeaning(i.english, item.english))
        .flatMap((i) => [i.romanized, ...(i.alternates ?? [])]);
      const typedKey = softNormalize(value);
      if (accepted.some((a) => softNormalize(a) === typedKey)) correct = true;
      else if (items.some((i) => softNormalize(i.romanized) === typedKey)) correct = false;
      else correct = matchesRomanized(value, accepted);
    }
    setResult({ correct, answer: value });
    if (correct) {
      setScore((s) => s + 1);
      setStreak(streak + 1);
      setBest((b) => Math.max(b, streak + 1));
    } else {
      setStreak(0);
      setMissed((m) => [...m, item]);
    }
  };

  const next = () => {
    if (index + 1 >= questions.length) {
      setPhase("done");
      return;
    }
    setIndex(index + 1);
    setResult(null);
    setTyped("");
  };

  useEffect(() => {
    if (phase === "play" && mode === "type" && !result) inputRef.current?.focus();
  }, [phase, mode, index, result]);

  useEffect(() => {
    if (phase !== "play" || mode === "type" || result) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const n = Number(e.key);
      const option = questions[index]?.options[n - 1];
      if (option) answer(option);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (phase === "setup") {
    const toggle = (g: string) =>
      setSelected((s) => (s.includes(g) ? s.filter((x) => x !== g) : [...s, g]));
    const canStart = pool.length > 0 && !needsFour;
    return (
      <div>
        <h1 className="font-display text-2xl font-semibold">Practice</h1>
        <p className="mt-1 text-sm text-ink-muted">
          Quick drills on the words and phrases in your course. They do not change your XP or review
          queue.
        </p>

        {items.length === 0 ? (
          <p className="mt-8 text-sm text-ink-muted">No words are published yet.</p>
        ) : (
          <>
            <h2 className="mt-8 font-display text-lg font-semibold">Mode</h2>
            <div className="mt-3 flex flex-col gap-2">
              {MODES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMode(m.id)}
                  className={cn(
                    "rounded-2xl border-2 px-4 py-3 text-left transition",
                    mode === m.id ? "border-mango bg-mango/10" : "border-border bg-white/70 hover:border-mango/50"
                  )}
                >
                  <p className="font-semibold">{m.title}</p>
                  <p className="text-sm text-ink-muted">{m.hint}</p>
                </button>
              ))}
            </div>

            <h2 className="mt-8 font-display text-lg font-semibold">Topics</h2>
            <div className="mt-3 flex flex-wrap gap-2">
              {groups.map((g) => {
                const on = selected.includes(g);
                const count = items.filter((i) => i.group === g).length;
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => toggle(g)}
                    aria-pressed={on}
                    className={cn(
                      "rounded-full border-2 px-3 py-1.5 text-sm font-medium transition",
                      on ? "border-mango bg-mango/10" : "border-border bg-white/70 text-ink-muted"
                    )}
                  >
                    {label(g)} · {count}
                  </button>
                );
              })}
            </div>

            <h2 className="mt-8 font-display text-lg font-semibold">Questions</h2>
            <div className="mt-3 flex gap-2">
              {LENGTHS.map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setLength(n)}
                  className={cn(
                    "flex-1 rounded-full border-2 px-3 py-2 text-sm font-semibold transition",
                    length === n ? "border-mango bg-mango/10" : "border-border bg-white/70"
                  )}
                >
                  {n === 0 ? "All" : n}
                </button>
              ))}
            </div>

            {needsFour && (
              <p className="mt-6 text-sm text-ink-muted">
                Multiple choice needs at least four words. Try Type it for now.
              </p>
            )}
            <button
              type="button"
              className="btn-primary mt-8 w-full"
              disabled={!canStart}
              onClick={() => begin(pool, length)}
            >
              Start
            </button>
          </>
        )}
      </div>
    );
  }

  if (phase === "done") {
    const total = questions.length;
    const accuracy = total ? Math.round((score / total) * 100) : 0;
    return (
      <div>
        <h1 className="font-display text-2xl font-semibold">Done</h1>
        <div className="mt-6 grid grid-cols-3 gap-3">
          <Stat value={`${score}/${total}`} label="Correct" />
          <Stat value={`${accuracy}%`} label="Accuracy" />
          <Stat value={String(best)} label="Best streak" />
        </div>

        {missed.length > 0 && (
          <>
            <h2 className="mt-8 font-display text-lg font-semibold">Missed</h2>
            <ul className="mt-3 flex flex-col gap-2">
              {missed.map((m, i) => (
                <li key={`${m.id}-${i}`} className="rounded-xl border border-border bg-white/70 px-3 py-2 text-sm">
                  <span className="font-medium">{m.romanized}</span>
                  <span className="text-ink-muted"> · {m.english}</span>
                </li>
              ))}
            </ul>
          </>
        )}

        <div className="mt-8 flex flex-col gap-3">
          {missed.length > 0 && (
            <button type="button" className="btn-primary w-full" onClick={() => begin(missed, 0)}>
              Retry missed
            </button>
          )}
          <button type="button" className="btn-secondary w-full" onClick={() => setPhase("setup")}>
            Back to setup
          </button>
        </div>
      </div>
    );
  }

  if (!current) return null;
  const { item, options } = current;
  const prompt = mode === "pick" ? item.romanized : item.english;

  return (
    <div>
      <div className="flex items-center justify-between text-sm text-ink-muted">
        <span>
          {index + 1} of {questions.length}
        </span>
        <span>Streak {streak}</span>
      </div>
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-border">
        <div
          className="h-full rounded-full bg-mango transition-[width]"
          style={{ width: `${((index + (result ? 1 : 0)) / questions.length) * 100}%` }}
        />
      </div>

      <p className="mt-10 text-center font-display text-3xl font-semibold">{prompt}</p>
      <p className="mt-2 text-center text-sm text-ink-muted">
        {mode === "pick" && "What does it mean?"}
        {mode === "reverse" && "How do you say it?"}
        {mode === "type" && "Type it in Romanized Tamil"}
      </p>

      {mode === "type" ? (
        <form
          className="mt-8"
          onSubmit={(e) => {
            e.preventDefault();
            if (!result && typed.trim()) answer(typed);
          }}
        >
          <input
            className="input-field"
            value={typed}
            onChange={(e) => setTyped(e.target.value)}
            disabled={!!result}
            ref={inputRef}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            aria-label="Your answer"
          />
          {!result && (
            <button type="submit" className="btn-primary mt-4 w-full" disabled={!typed.trim()}>
              Check
            </button>
          )}
        </form>
      ) : (
        <div className="mt-8 flex flex-col gap-3">
          {options.map((opt, i) => {
            const isAnswer = opt === (mode === "pick" ? item.english : item.romanized);
            const state = !result
              ? "idle"
              : isAnswer
                ? "correct"
                : result.answer === opt
                  ? "wrong"
                  : "idle";
            return (
              <button
                key={opt}
                type="button"
                disabled={!!result}
                onClick={() => answer(opt)}
                className={cn(
                  "min-h-14 w-full rounded-2xl border-2 px-4 py-3 text-left text-base font-medium transition active:scale-[0.99]",
                  state === "correct" && "border-success bg-success/10 text-success",
                  state === "wrong" && "border-coral bg-coral/10 text-coral",
                  state === "idle" && "border-border bg-white/70",
                  state === "idle" && !result && "hover:border-mango/50"
                )}
              >
                <span className="mr-3 text-ink-faint">{i + 1}</span>
                {opt}
              </button>
            );
          })}
        </div>
      )}

      {result && (
        <>
          <div
            role="status"
            className={cn(
              "mt-4 flex items-start gap-2 rounded-2xl px-4 py-3 text-sm",
              result.correct ? "bg-success/10 text-success" : "bg-coral/10 text-coral"
            )}
          >
            {result.correct ? (
              <Check className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <X className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <div>
              <p className="font-semibold">{result.correct ? "Correct" : "Not quite"}</p>
              <p className="mt-0.5">
                {item.romanized} · {item.english}
              </p>
              <p className="font-tamil text-xs opacity-80" lang="ta">
                {item.tamil}
              </p>
            </div>
          </div>
          <button type="button" className="btn-primary mt-4 w-full" onClick={next} autoFocus>
            {index + 1 >= questions.length ? "See results" : "Next"}
          </button>
        </>
      )}
    </div>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div className="rounded-2xl border border-border bg-white/70 px-3 py-3 text-center">
      <p className="font-display text-xl font-semibold">{value}</p>
      <p className="text-xs text-ink-faint">{label}</p>
    </div>
  );
}
