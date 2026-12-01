import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { softNormalize } from "@/lib/romanization";
import { parseJsonArray } from "@/lib/utils";
import { PracticeClient, type PracticeItem } from "@/components/practice/PracticeClient";

export default async function PracticePage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/login");

  const [words, sentences] = await Promise.all([
    prisma.vocabularyItem.findMany({
      where: { status: "published" },
      orderBy: { romanized: "asc" },
    }),
    prisma.sentence.findMany({
      where: { status: "published" },
      orderBy: { romanizedTamil: "asc" },
    }),
  ]);

  const items: PracticeItem[] = words.map((w) => ({
    id: w.id,
    romanized: w.romanized,
    english: w.english,
    tamil: w.tamilScript,
    group: w.category || "words",
    alternates: [
      ...(w.formalEquivalent ? [w.formalEquivalent] : []),
      ...parseJsonArray(w.commonVariants).filter(
        (v) => softNormalize(v) !== softNormalize(w.romanized)
      ),
    ],
  }));

  const seen = new Set(items.map((i) => softNormalize(i.romanized)));
  for (const s of sentences) {
    const key = softNormalize(s.romanizedTamil);
    if (seen.has(key)) continue;
    seen.add(key);
    items.push({
      id: s.id,
      romanized: s.romanizedTamil,
      english: s.english,
      tamil: s.tamilScript,
      group: "phrases",
    });
  }

  return (
    <main className="px-5 pt-8 pb-4">
      <PracticeClient items={items} />
    </main>
  );
}
