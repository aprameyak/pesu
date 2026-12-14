import assert from "node:assert/strict";
import {
  expandCommonVariants,
  matchesRomanized,
  normalizeRomanized,
  softNormalize,
} from "../src/lib/romanization";

// ---- normalizeRomanized ----------------------------------------------------

assert.equal(normalizeRomanized("  Vanakkam  "), "vanakkam", "trims and lowercases");
assert.equal(normalizeRomanized("Nandri!"), "nandri", "strips trailing punctuation");
assert.equal(normalizeRomanized("Po'onga"), "punga", "strips typographic apostrophes; oo folds to u");
assert.equal(normalizeRomanized("Vaṇakkam"), "vaakkam", "drops non a-z characters (diacritics removed in the final pass)");
assert.equal(normalizeRomanized("nalla   irukken"), "nalla irukken", "collapses runs of whitespace");
assert.equal(normalizeRomanized("Theriyaathu"), "teriyatu", "aa->a and th->t transliteration");
assert.equal(normalizeRomanized("Veezh"), "vil", "ee->i and zh->l transliteration");

// ---- softNormalize ---------------------------------------------------------

assert.equal(softNormalize("  VANAKKAM!? "), "vanakkam", "trims, lowercases, strips trailing punctuation");
assert.equal(softNormalize("Nalla' irukken"), "nalla irukken", "strips apostrophes and collapses whitespace");
assert.equal(softNormalize("Theriyaathu"), "theriyaathu", "keeps doubled vowels (no transliteration)");
assert.equal(softNormalize("thee"), "thee", "keeps th digraph (no transliteration)");
assert.equal(softNormalize(""), "", "empty input stays empty");
assert.equal(softNormalize("  Aama?  "), "aama", "trims case and a trailing question mark");
assert.equal(softNormalize("Nalla’ irukken"), "nalla irukken", "strips a curly apostrophe");
assert.equal(softNormalize("Enna,,, "), "enna", "strips a run of trailing punctuation");

// ---- matchesRomanized ------------------------------------------------------

assert.equal(
  matchesRomanized("Aama!", ["aama"]),
  true,
  "matches despite case and trailing punctuation"
);
assert.equal(
  matchesRomanized("  nandri  ", ["Nandri"]),
  true,
  "matches despite surrounding whitespace and case"
);
assert.equal(
  matchesRomanized("theriyathu", ["Theriyaathu"]),
  true,
  "matches a single-a spelling against a doubled-a accepted form via variants"
);
assert.equal(
  matchesRomanized("teriyathu", ["Theriyaathu"]),
  true,
  "matches a t spelling against a th accepted form after normalization"
);
assert.equal(
  matchesRomanized("koncham", ["konjam"], ["koncham"]),
  true,
  "matches via extraAlternatives"
);
assert.equal(
  matchesRomanized("ennanga", ["enna"]),
  false,
  "does not match an unrelated word"
);
assert.equal(
  matchesRomanized("theriyaathu", []),
  false,
  "never matches when no accepted forms are given"
);
assert.equal(matchesRomanized("AAMA", ["aama"]), true, "matches uppercase answers");
assert.equal(matchesRomanized("vanakkam", ["Vanakkam"]), true, "matches a greeting across case");
assert.equal(matchesRomanized("sari", ["SARI"]), true, "matches when the accepted form is uppercase");
assert.equal(matchesRomanized("", ["sari"]), false, "empty answer does not match");
assert.equal(matchesRomanized("sari   ", ["sari"]), true, "matches despite trailing spaces");

// ---- expandCommonVariants --------------------------------------------------

{
  const variants = expandCommonVariants("theriyaathu");
  assert.ok(variants.includes("theriyathu"), "doubled a folds to single a");
  assert.ok(variants.includes("teriyatu"), "th folds to t (combined passes)");
  assert.ok(new Set(variants).size === variants.length, "no duplicate variants");
}

console.log("romanization tests: all passed");
