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
  ["Woman / female", "Girl", "Penn", "Ponnu"],
  ["Buy", "Take", "Vaangu", "Edu"],
  ["Sleep", "Sleepiness", "Thoongu", "Thookkam"],
  ["Road", "Way", "Saalai", "Vazhi"],
  ["Hometown", "Village", "City", "Oor", "Kiraamam", "Nagaram"],
  ["Time", "Hour", "Neram", "Mani"],
].map((group) => group.map(clean));

const FAMILIES = [
  {
    parent: ["Fruit", "Pazham"],
    children: ["Apple", "Orange", "Grapes", "Banana", "Mango", "Thiraatchai", "Vaazhaipazham", "Maambazham"],
  },
  {
    parent: ["Vegetables", "Kaaikari"],
    children: [
      "Onion",
      "Tomato",
      "Potato",
      "Carrot",
      "Cabbage",
      "Garlic",
      "Ginger",
      "Chilli",
      "Vengaayam",
      "Thakkaali",
      "Urulaikkizhangu",
      "Muttaikkos",
      "Poondu",
      "Inji",
      "Milagaai",
    ],
  },
  {
    parent: ["Food / meal", "Saappaadu"],
    children: [
      "Idli",
      "Dosa",
      "Dosai",
      "Sambar",
      "Rasam",
      "Gravy",
      "Kuzhambu",
      "Dry vegetable side",
      "Poriyal",
      "Chapati",
      "Chappaathi",
      "Biryani",
      "Biriyaani",
      "Cooked rice",
      "Saatham",
    ],
  },
  { parent: ["Child", "Kuzhanthai"], children: ["Boy", "Girl", "Paiyan", "Ponnu"] },
].map((family) => ({ parent: family.parent.map(clean), children: family.children.map(clean) }));

function related(x: string, y: string) {
  return FAMILIES.some(
    (family) =>
      (family.parent.includes(x) && family.children.includes(y)) ||
      (family.parent.includes(y) && family.children.includes(x))
  );
}

function inside(small: string, big: string) {
  return (" " + big + " ").includes(" " + small + " ");
}

export function nearMeaning(a: string, b: string) {
  const x = clean(a);
  const y = clean(b);
  if (x === y) return true;
  if (GROUPS.some((group) => group.includes(x) && group.includes(y))) return true;
  if (related(x, y)) return true;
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
