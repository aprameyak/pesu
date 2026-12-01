export type Word = {
  slug: string;
  romanized: string;
  tamil: string;
  english: string;
  category: string;
  pos?: string;
  notes?: string;
  formal?: string;
  formalScript?: string;
  loan?: boolean;
};

export type Phrase = {
  romanized: string;
  tamil: string;
  english: string;
  literal?: string;
  notes?: string;
  loan?: boolean;
};

export type DialogueLineDef = {
  speaker: string;
  romanized: string;
  tamil: string;
  english: string;
  loan?: boolean;
};

export type DialogueDef = {
  slug: string;
  title: string;
  scenario: string;
  participants: [string, string];
  lines: DialogueLineDef[];
  replies: { from: number; wrong: string[] }[];
};

export type LessonDef = {
  slug: string;
  title: string;
  description: string;
  words: Word[];
  phrases: Phrase[];
  dialogue?: DialogueDef;
};

export type UnitContent = {
  slug: string;
  lessons: LessonDef[];
};

function w(
  slug: string,
  romanized: string,
  tamil: string,
  english: string,
  category: string,
  extra: Partial<Word> = {}
): Word {
  return { slug, romanized, tamil, english, category, ...extra };
}

function p(romanized: string, tamil: string, english: string, extra: Partial<Phrase> = {}): Phrase {
  return { romanized, tamil, english, ...extra };
}

const verbNote = "Add -unga to be polite.";

export const UNIT_CONTENT: UnitContent[] = [
  {
    slug: "people",
    lessons: [
      {
        slug: "pronouns",
        title: "Naan, nee, neenga",
        description: "I, you, he, she, we and they.",
        words: [
          w("naan", "Naan", "நான்", "I", "pronouns"),
          w("nee", "Nee", "நீ", "You (informal)", "pronouns", { notes: "For friends and younger people. Use neenga with elders and strangers." }),
          w("neenga", "Neenga", "நீங்க", "You (polite)", "pronouns", { formal: "Neengal", formalScript: "நீங்கள்" }),
          w("avan", "Avan", "அவன்", "He", "pronouns"),
          w("aval", "Aval", "அவள்", "She", "pronouns"),
          w("avanga", "Avanga", "அவங்க", "They", "pronouns", { notes: "Also used for one respected person." }),
          w("naanga", "Naanga", "நாங்க", "We (not including you)", "pronouns"),
          w("naama", "Naama", "நாம", "We (including you)", "pronouns"),
        ],
        phrases: [
          p("Unga peru enna?", "உங்க பேரு என்ன?", "What is your name?", { literal: "Your name what?" }),
          p("En peru Arun.", "என் பேரு அருண்.", "My name is Arun.", { literal: "My name Arun." }),
          p("Naan nallaa irukken.", "நான் நல்லா இருக்கேன்.", "I am fine."),
        ],
      },
      {
        slug: "family-1",
        title: "Amma and appa",
        description: "Parents, siblings and grandparents.",
        words: [
          w("amma", "Amma", "அம்மா", "Mother", "family"),
          w("appa", "Appa", "அப்பா", "Father", "family"),
          w("anna", "Anna", "அண்ணா", "Elder brother", "family"),
          w("akka", "Akka", "அக்கா", "Elder sister", "family"),
          w("thambi", "Thambi", "தம்பி", "Younger brother", "family"),
          w("thangachi", "Thangachi", "தங்கச்சி", "Younger sister", "family"),
          w("thaatha", "Thaatha", "தாத்தா", "Grandfather", "family"),
          w("paatti", "Paatti", "பாட்டி", "Grandmother", "family"),
        ],
        phrases: [
          p("Amma veettula irukkaanga.", "அம்மா வீட்டுல இருக்காங்க.", "Mom is at home."),
          p("Appa velaikku poyirukkaaru.", "அப்பா வேலைக்கு போயிருக்காரு.", "Dad has gone to work."),
          p("Enakku oru akka irukkaanga.", "எனக்கு ஒரு அக்கா இருக்காங்க.", "I have an older sister."),
        ],
      },
      {
        slug: "family-2",
        title: "Aunts and uncles",
        description: "The extended family, each with its own word.",
        words: [
          w("athai", "Athai", "அத்தை", "Father's sister", "family", { notes: "Also a mother-in-law." }),
          w("maama", "Maama", "மாமா", "Mother's brother", "family", { notes: "Also used for any friendly uncle." }),
          w("chithappa", "Chithappa", "சித்தப்பா", "Father's younger brother", "family"),
          w("periyappa", "Periyappa", "பெரியப்பா", "Father's elder brother", "family"),
          w("chithi", "Chithi", "சித்தி", "Mother's younger sister", "family"),
          w("periyamma", "Periyamma", "பெரியம்மா", "Mother's elder sister", "family"),
        ],
        phrases: [],
      },
      {
        slug: "family-3",
        title: "Husband, wife, children",
        description: "Your own household.",
        words: [
          w("kudumbam", "Kudumbam", "குடும்பம்", "Family", "family"),
          w("kanavan", "Kanavan", "கணவன்", "Husband", "family"),
          w("manaivi", "Manaivi", "மனைவி", "Wife", "family"),
          w("magan", "Magan", "மகன்", "Son", "family"),
          w("magal", "Magal", "மகள்", "Daughter", "family"),
          w("kuzhanthai", "Kuzhanthai", "குழந்தை", "Child", "family", { notes: "Everyday speech often says kozhandha." }),
        ],
        phrases: [],
      },
      {
        slug: "friends",
        title: "Friends and names",
        description: "Introduce yourself and talk about friends.",
        words: [
          w("nanban", "Nanban", "நண்பன்", "Friend (male)", "people"),
          w("thozhi", "Thozhi", "தோழி", "Friend (female)", "people"),
          w("peru", "Peru", "பேரு", "Name", "people", { formal: "Peyar", formalScript: "பெயர்" }),
          w("oor", "Oor", "ஊர்", "Hometown", "people", { notes: "Asking someone's oor is a common way to start a conversation." }),
        ],
        phrases: [
          p("Avan en nanban.", "அவன் என் நண்பன்.", "He is my friend."),
          p("Ungalukku Thamizh theriyumaa?", "உங்களுக்கு தமிழ் தெரியுமா?", "Do you know Tamil?"),
        ],
      },
    ],
  },
  {
    slug: "patterns",
    lessons: [
      {
        slug: "this-that",
        title: "Ithu, athu",
        description: "This, that, here and there.",
        words: [
          w("ithu", "Ithu", "இது", "This", "patterns"),
          w("athu", "Athu", "அது", "That", "patterns"),
          w("inga", "Inga", "இங்க", "Here", "patterns", { formal: "Inge", formalScript: "இங்கே" }),
          w("anga", "Anga", "அங்க", "There", "patterns", { formal: "Ange", formalScript: "அங்கே" }),
          w("ellam", "Ellaam", "எல்லாம்", "Everything", "patterns"),
          w("ellaarum", "Ellaarum", "எல்லாரும்", "Everyone", "patterns"),
          w("oru", "Oru", "ஒரு", "A / one (before a noun)", "patterns"),
          w("irukku", "Irukku", "இருக்கு", "There is / it is", "patterns", { formal: "Irukkirathu", formalScript: "இருக்கிறது" }),
        ],
        phrases: [
          p("Ithu enna?", "இது என்ன?", "What is this?"),
          p("Avanga yaaru?", "அவங்க யாரு?", "Who is that person?"),
          p("Naan inga irukken.", "நான் இங்க இருக்கேன்.", "I am here."),
          p("Nee enga irukka?", "நீ எங்க இருக்க?", "Where are you?"),
          p("Bathroom enga irukku?", "பாத்ரூம் எங்க இருக்கு?", "Where is the bathroom?", { loan: true }),
        ],
      },
      {
        slug: "want-can-like",
        title: "Venum, mudiyum",
        description: "Want, can, know and like.",
        words: [
          w("venum", "Venum", "வேணும்", "Want / need", "patterns", { formal: "Vendum", formalScript: "வேண்டும்", notes: "Used as enakku ... venum, literally to-me ... is-needed." }),
          w("venaam", "Venaam", "வேணாம்", "Don't want", "patterns", { formal: "Vendaam", formalScript: "வேண்டாம்" }),
          w("mudiyum", "Mudiyum", "முடியும்", "Can", "patterns"),
          w("mudiyaathu", "Mudiyaathu", "முடியாது", "Cannot", "patterns"),
          w("theriyum", "Theriyum", "தெரியும்", "Know", "patterns"),
          w("pidikkum", "Pidikkum", "பிடிக்கும்", "Like", "patterns", { notes: "Also enakku ... pidikkum, to-me ... is-liked." }),
        ],
        phrases: [
          p("Enakku thanni venum.", "எனக்கு தண்ணி வேணும்.", "I want water."),
          p("Enakku venaam.", "எனக்கு வேணாம்.", "I don't want it."),
          p("Enakku theriyum.", "எனக்கு தெரியும்.", "I know."),
          p("Konjam konjam theriyum.", "கொஞ்சம் கொஞ்சம் தெரியும்.", "I know a little."),
          p("Enakku Thamizh romba pidikkum.", "எனக்கு தமிழ் ரொம்ப பிடிக்கும்.", "I like Tamil a lot."),
        ],
      },
      {
        slug: "polite-phrases",
        title: "Everyday politeness",
        description: "Phrases for greeting, apologizing and leaving.",
        words: [
          w("kaalai-vanakkam", "Kaalai vanakkam", "காலை வணக்கம்", "Good morning", "politeness"),
          w("vaanga", "Vaanga", "வாங்க", "Welcome / come in", "politeness", { notes: "The polite form of vaa, come." }),
          w("paravaailla", "Paravaayilla", "பரவாயில்ல", "It's okay", "politeness", { formal: "Paravaayillai", formalScript: "பரவாயில்லை" }),
          w("mannikkanum", "Mannikkanum", "மன்னிக்கணும்", "Sorry / excuse me", "politeness"),
          w("romba-nandri", "Romba nandri", "ரொம்ப நன்றி", "Thank you very much", "politeness"),
        ],
        phrases: [
          p("Eppadi irukkeenga?", "எப்படி இருக்கீங்க?", "How are you?", { notes: "The polite form. With a friend: eppadi irukka?" }),
          p("Marubadiyum sollunga.", "மறுபடியும் சொல்லுங்க.", "Please say it again."),
          p("Konjam methuvaa pesunga.", "கொஞ்சம் மெதுவா பேசுங்க.", "Please speak a little slowly."),
          p("Vaanga, ukkaarunga.", "வாங்க, உக்காருங்க.", "Come in, please sit."),
          p("Poyittu varen.", "போயிட்டு வரேன்.", "I'm leaving, see you.", { literal: "Having gone, I'll come." }),
        ],
      },
    ],
  },
  {
    slug: "questions",
    lessons: [
      {
        slug: "how-when-why",
        title: "Eppadi, eppo, yen",
        description: "How, when, why, which and how much.",
        words: [
          w("eppadi", "Eppadi", "எப்படி", "How", "questions"),
          w("eppo", "Eppo", "எப்போ", "When", "questions", { formal: "Eppothu", formalScript: "எப்போது" }),
          w("yen", "Yen", "ஏன்", "Why", "questions"),
          w("ethu", "Ethu", "எது", "Which", "questions"),
          w("ethanai", "Ethanai", "எத்தனை", "How many", "questions"),
          w("evvalavu", "Evvalavu", "எவ்வளவு", "How much", "questions"),
        ],
        phrases: [
          p("Ithu evvalavu?", "இது எவ்வளவு?", "How much is this?"),
          p("Ippo mani enna?", "இப்போ மணி என்ன?", "What time is it?", { literal: "Now hour what?" }),
          p("Enna aachu?", "என்ன ஆச்சு?", "What happened?"),
          p("Onnum illa.", "ஒண்ணும் இல்ல.", "It's nothing."),
          p("Naan onnu kekkalaamaa?", "நான் ஒண்ணு கேக்கலாமா?", "Can I ask something?"),
          p("Innaikku enna saappaadu?", "இன்னைக்கு என்ன சாப்பாடு?", "What's for food today?"),
        ],
      },
    ],
  },
  {
    slug: "food",
    lessons: [
      {
        slug: "meals",
        title: "Saappaadu",
        description: "Meals, rice and everyday drinks.",
        words: [
          w("saappaadu", "Saappaadu", "சாப்பாடு", "Food / meal", "food"),
          w("saatham", "Saatham", "சாதம்", "Cooked rice", "food"),
          w("arisi", "Arisi", "அரிசி", "Raw rice", "food"),
          w("thanni", "Thanni", "தண்ணி", "Water", "food", { formal: "Thanneer", formalScript: "தண்ணீர்" }),
          w("paal", "Paal", "பால்", "Milk", "food"),
          w("tea", "Tea", "டீ", "Tea", "food", { loan: true }),
          w("kaapi", "Kaapi", "காபி", "Coffee", "food"),
        ],
        phrases: [
          p("Saappaadu romba nallaa irukku.", "சாப்பாடு ரொம்ப நல்லா இருக்கு.", "The food is very good."),
          p("Neenga saappiteengalaa?", "நீங்க சாப்பிட்டீங்களா?", "Have you eaten?", { notes: "A common way to greet someone." }),
        ],
      },
      {
        slug: "tiffin",
        title: "Idli, dosai and more",
        description: "Dishes you will see on a menu.",
        words: [
          w("idli", "Idli", "இட்லி", "Idli", "food", { loan: true }),
          w("dosai", "Dosai", "தோசை", "Dosa", "food", { loan: true }),
          w("sambar", "Sambar", "சாம்பார்", "Sambar", "food", { loan: true }),
          w("rasam", "Rasam", "ரசம்", "Rasam", "food", { loan: true }),
          w("kuzhambu", "Kuzhambu", "குழம்பு", "Gravy", "food"),
          w("poriyal", "Poriyal", "பொரியல்", "Dry vegetable side", "food"),
          w("chappaathi", "Chappaathi", "சப்பாத்தி", "Chapati", "food"),
          w("biriyaani", "Biriyaani", "பிரியாணி", "Biryani", "food"),
        ],
        phrases: [],
      },
      {
        slug: "fruit-veg",
        title: "Fruit, vegetables and more",
        description: "Fruit, vegetables, eggs, fish and chicken.",
        words: [
          w("pazham", "Pazham", "பழம்", "Fruit", "food"),
          w("vaazhaipazham", "Vaazhaipazham", "வாழைப்பழம்", "Banana", "food"),
          w("maambazham", "Maambazham", "மாம்பழம்", "Mango", "food"),
          w("kaaikari", "Kaaikari", "காய்கறி", "Vegetables", "food"),
          w("muttai", "Muttai", "முட்டை", "Egg", "food"),
          w("meen", "Meen", "மீன்", "Fish", "food"),
          w("kozhi", "Kozhi", "கோழி", "Chicken", "food"),
        ],
        phrases: [],
      },
      {
        slug: "taste",
        title: "Taste",
        description: "Spicy, sweet, sour and salty.",
        words: [
          w("uppu", "Uppu", "உப்பு", "Salt", "taste"),
          w("kaaram", "Kaaram", "காரம்", "Spicy", "taste"),
          w("inippu", "Inippu", "இனிப்பு", "Sweet", "taste"),
          w("puli", "Pulippu", "புளிப்பு", "Sour", "taste", { notes: "Puli on its own is tamarind." }),
          w("thayir", "Thayir", "தயிர்", "Curd", "taste"),
          w("mor", "Mor", "மோர்", "Buttermilk", "taste"),
        ],
        phrases: [
          p("Kaaram konjam kammiyaa podunga.", "காரம் கொஞ்சம் கம்மியா போடுங்க.", "Please add a little less spice."),
        ],
      },
      {
        slug: "eat-drink",
        title: "Eat, drink, give",
        description: "The verbs you need at a table.",
        words: [
          w("saappidu", "Saappidu", "சாப்பிடு", "Eat", "verbs", { notes: verbNote }),
          w("kudi", "Kudi", "குடி", "Drink", "verbs", { notes: verbNote }),
          w("kudu", "Kudu", "குடு", "Give", "verbs", { formal: "Kodu", formalScript: "கொடு", notes: verbNote }),
          w("vaangu", "Vaangu", "வாங்கு", "Buy", "verbs", { notes: "Also means to receive. " + verbNote }),
          w("edu", "Edu", "எடு", "Take", "verbs", { notes: verbNote }),
          w("vai", "Vai", "வை", "Put", "verbs", { notes: verbNote }),
        ],
        phrases: [
          p("Naan saappitten.", "நான் சாப்பிட்டேன்.", "I ate."),
          p("Konjam thanni kudunga.", "கொஞ்சம் தண்ணி குடுங்க.", "Please give me a little water."),
        ],
      },
    ],
  },
  {
    slug: "home",
    lessons: [
      {
        slug: "house",
        title: "Veedu",
        description: "Rooms and furniture.",
        words: [
          w("veedu", "Veedu", "வீடு", "House / home", "home"),
          w("kathavu", "Kathavu", "கதவு", "Door", "home"),
          w("jannal", "Jannal", "ஜன்னல்", "Window", "home"),
          w("arai", "Arai", "அறை", "Room", "home"),
          w("samaiyalarai", "Samaiyalarai", "சமையலறை", "Kitchen", "home"),
          w("kattil", "Kattil", "கட்டில்", "Bed", "home"),
          w("naarkaali", "Naarkaali", "நாற்காலி", "Chair", "home"),
          w("mesai", "Mesai", "மேசை", "Table", "home"),
        ],
        phrases: [
          p("Naan veettukku poren.", "நான் வீட்டுக்கு போறேன்.", "I'm going home."),
        ],
      },
      {
        slug: "things",
        title: "Things around you",
        description: "Everyday objects.",
        words: [
          w("vilakku", "Vilakku", "விளக்கு", "Lamp", "home"),
          w("saavi", "Saavi", "சாவி", "Key", "home"),
          w("pai", "Pai", "பை", "Bag", "home"),
          w("thuni", "Thuni", "துணி", "Clothes", "home"),
          w("cheruppu", "Cheruppu", "செருப்பு", "Slippers", "home"),
          w("puthagam", "Puthagam", "புத்தகம்", "Book", "home"),
          w("kudai", "Kudai", "குடை", "Umbrella", "home"),
        ],
        phrases: [],
      },
    ],
  },
  {
    slug: "daily",
    lessons: [
      {
        slug: "go-come",
        title: "Po, vaa, paaru",
        description: "Go, come, look, say, ask and speak.",
        words: [
          w("po", "Po", "போ", "Go", "verbs", { notes: "Polite: ponga." }),
          w("vaa", "Vaa", "வா", "Come", "verbs", { notes: "Polite: vaanga." }),
          w("paaru", "Paaru", "பாரு", "Look", "verbs", { notes: verbNote }),
          w("sollu", "Sollu", "சொல்லு", "Say", "verbs", { notes: verbNote }),
          w("kelu", "Kelu", "கேளு", "Ask", "verbs", { notes: verbNote }),
          w("pesu", "Pesu", "பேசு", "Speak", "verbs", { notes: verbNote }),
        ],
        phrases: [
          p("Naalaikku paakkalaam.", "நாளைக்கு பாக்கலாம்.", "Let's see tomorrow.", { notes: "Often used to say see you tomorrow." }),
          p("Sari, appuram pesalaam.", "சரி, அப்புறம் பேசலாம்.", "Okay, let's talk later."),
        ],
      },
      {
        slug: "more-verbs",
        title: "More everyday verbs",
        description: "Read, write, sleep, sit and cook.",
        words: [
          w("padi", "Padi", "படி", "Read", "verbs", { notes: "Also means to study. " + verbNote }),
          w("ezhuthu", "Ezhuthu", "எழுது", "Write", "verbs", { notes: verbNote }),
          w("thoongu", "Thoongu", "தூங்கு", "Sleep", "verbs", { notes: verbNote }),
          w("ukkaaru", "Ukkaaru", "உக்காரு", "Sit", "verbs", { notes: verbNote }),
          w("nillu", "Nillu", "நில்லு", "Stand", "verbs", { notes: verbNote }),
          w("odu", "Odu", "ஓடு", "Run", "verbs", { notes: verbNote }),
          w("samai", "Samai", "சமை", "Cook", "verbs", { notes: verbNote }),
          w("vilaiyaadu", "Vilaiyaadu", "விளையாடு", "Play", "verbs", { notes: verbNote }),
        ],
        phrases: [
          p("Nee enna panra?", "நீ என்ன பண்ற?", "What are you doing?"),
        ],
      },
      {
        slug: "places",
        title: "Places",
        description: "School, temple, market and the rest of town.",
        words: [
          w("palli", "Palli", "பள்ளி", "School", "places"),
          w("kalloori", "Kalloori", "கல்லூரி", "College", "places"),
          w("kovil", "Kovil", "கோவில்", "Temple", "places"),
          w("santhai", "Santhai", "சந்தை", "Market", "places"),
          w("aaspathri", "Aaspathiri", "ஆஸ்பத்திரி", "Hospital", "places", { notes: "Everyday word. Formal: maruthuvamanai." }),
          w("kadai", "Kadai", "கடை", "Shop", "places"),
          w("nagaram", "Nagaram", "நகரம்", "City", "places"),
        ],
        phrases: [],
      },
      {
        slug: "directions",
        title: "Directions",
        description: "Left, right, straight, near and far.",
        words: [
          w("idathu", "Idathu", "இடது", "Left", "directions"),
          w("valathu", "Valathu", "வலது", "Right", "directions"),
          w("neraa", "Neraa", "நேரா", "Straight", "directions"),
          w("pakkam", "Pakkam", "பக்கம்", "Side", "directions"),
          w("thooram", "Thooram", "தூரம்", "Far", "directions"),
          w("kitta", "Kitta", "கிட்ட", "Near", "directions"),
          w("vazhi", "Vazhi", "வழி", "Way", "directions"),
          w("thirumbu", "Thirumbu", "திரும்பு", "Turn", "directions", { notes: verbNote }),
        ],
        phrases: [
          p("Bus stop enga?", "பஸ் ஸ்டாப் எங்க?", "Where is the bus stop?", { loan: true }),
          p("Neraa ponga.", "நேரா போங்க.", "Go straight."),
          p("Idathu pakkam thirumbunga.", "இடது பக்கம் திரும்புங்க.", "Turn left."),
          p("Valathu pakkam thirumbunga.", "வலது பக்கம் திரும்புங்க.", "Turn right."),
          p("Athu romba thooram.", "அது ரொம்ப தூரம்.", "That is very far."),
          p("Inga kittathaan irukku.", "இங்க கிட்டதான் இருக்கு.", "It's just near here."),
        ],
      },
      {
        slug: "feelings",
        title: "How you feel",
        description: "Hungry, thirsty, sleepy, happy and afraid.",
        words: [
          w("pasi", "Pasi", "பசி", "Hunger", "feelings"),
          w("thaagam", "Thaagam", "தாகம்", "Thirst", "feelings"),
          w("thookkam", "Thookkam", "தூக்கம்", "Sleepiness", "feelings"),
          w("santhosham", "Santhosham", "சந்தோஷம்", "Happiness", "feelings"),
          w("kobam", "Kobam", "கோபம்", "Anger", "feelings"),
          w("payam", "Payam", "பயம்", "Fear", "feelings"),
        ],
        phrases: [
          p("Enakku pasikkuthu.", "எனக்கு பசிக்குது.", "I'm hungry."),
          p("Enakku thaagamaa irukku.", "எனக்கு தாகமா இருக்கு.", "I'm thirsty."),
        ],
      },
      {
        slug: "health",
        title: "Not feeling well",
        description: "Pain, fever and tiredness.",
        words: [
          w("vali", "Vali", "வலி", "Pain", "health"),
          w("kaaichal", "Kaaichal", "காய்ச்சல்", "Fever", "health"),
          w("sorvu", "Sorvu", "சோர்வு", "Tiredness", "health"),
          w("udambu", "Udambu", "உடம்பு", "Body", "health"),
        ],
        phrases: [
          p("Enakku udambu sari illa.", "எனக்கு உடம்பு சரி இல்ல.", "I'm not feeling well.", { literal: "To-me body not right." }),
        ],
      },
      {
        slug: "shopping",
        title: "Shopping",
        description: "Prices and bargaining.",
        words: [
          w("vilai", "Vilai", "விலை", "Price", "money"),
          w("kaasu", "Kaasu", "காசு", "Money", "money"),
          w("roopaai", "Roopaai", "ரூபாய்", "Rupee", "money"),
          w("kammi", "Kammi", "கம்மி", "Less", "money"),
          w("athigam", "Athigam", "அதிகம்", "More", "money"),
        ],
        phrases: [
          p("Konjam kammi pannunga.", "கொஞ்சம் கம்மி பண்ணுங்க.", "Please bring the price down a little."),
        ],
      },
    ],
  },
  {
    slug: "descriptions",
    lessons: [
      {
        slug: "size-quality",
        title: "Big, small, good, bad",
        description: "Describe things around you.",
        words: [
          w("periya", "Periya", "பெரிய", "Big", "descriptions"),
          w("chinna", "Chinna", "சின்ன", "Small", "descriptions"),
          w("nalla", "Nalla", "நல்ல", "Good", "descriptions"),
          w("ketta", "Ketta", "கெட்ட", "Bad", "descriptions"),
          w("puthu", "Puthu", "புது", "New", "descriptions"),
          w("pazhaya", "Pazhaiya", "பழைய", "Old", "descriptions"),
          w("azhagu", "Azhagu", "அழகு", "Beauty", "descriptions", { notes: "Azhagaa irukku means it looks beautiful." }),
        ],
        phrases: [
          p("Nallaa irukku.", "நல்லா இருக்கு.", "It's nice."),
          p("Romba azhagaa irukku.", "ரொம்ப அழகா இருக்கு.", "It looks very beautiful."),
        ],
      },
      {
        slug: "how-much",
        title: "Very, a little, a lot",
        description: "Words for degree and temperature.",
        words: [
          w("romba", "Romba", "ரொம்ப", "Very", "descriptions", { formal: "Migavum", formalScript: "மிகவும்" }),
          w("konjam", "Konjam", "கொஞ்சம்", "A little", "descriptions"),
          w("niraiya", "Niraiya", "நிறைய", "A lot", "descriptions"),
          w("soodu", "Soodu", "சூடு", "Heat", "descriptions"),
          w("kulir", "Kulir", "குளிர்", "Cold", "descriptions"),
        ],
        phrases: [],
      },
      {
        slug: "colors",
        title: "Colors",
        description: "The basic colors.",
        words: [
          w("sivappu", "Sivappu", "சிவப்பு", "Red", "colors"),
          w("neelam", "Neelam", "நீலம்", "Blue", "colors"),
          w("pachai", "Pachai", "பச்சை", "Green", "colors"),
          w("manjal", "Manjal", "மஞ்சள்", "Yellow", "colors"),
          w("vellai", "Vellai", "வெள்ளை", "White", "colors"),
          w("karuppu", "Karuppu", "கருப்பு", "Black", "colors"),
        ],
        phrases: [],
      },
      {
        slug: "numbers-1",
        title: "One to five",
        description: "Spoken numbers.",
        words: [
          w("onnu", "Onnu", "ஒண்ணு", "One", "numbers", { formal: "Ondru", formalScript: "ஒன்று" }),
          w("rendu", "Rendu", "ரெண்டு", "Two", "numbers", { formal: "Irandu", formalScript: "இரண்டு" }),
          w("moonu", "Moonu", "மூணு", "Three", "numbers", { formal: "Moondru", formalScript: "மூன்று" }),
          w("naalu", "Naalu", "நாலு", "Four", "numbers", { formal: "Naangu", formalScript: "நான்கு" }),
          w("anju", "Anju", "அஞ்சு", "Five", "numbers", { formal: "Ainthu", formalScript: "ஐந்து" }),
        ],
        phrases: [],
      },
      {
        slug: "numbers-2",
        title: "Six to ten",
        description: "Keep counting.",
        words: [
          w("aaru", "Aaru", "ஆறு", "Six", "numbers"),
          w("ezhu", "Ezhu", "ஏழு", "Seven", "numbers"),
          w("ettu", "Ettu", "எட்டு", "Eight", "numbers"),
          w("onbathu", "Onbathu", "ஒன்பது", "Nine", "numbers"),
          w("pathu", "Pathu", "பத்து", "Ten", "numbers"),
        ],
        phrases: [],
      },
      {
        slug: "numbers-big",
        title: "Twenty, hundred, thousand",
        description: "Bigger numbers.",
        words: [
          w("irupathu", "Irupathu", "இருபது", "Twenty", "numbers"),
          w("nooru", "Nooru", "நூறு", "Hundred", "numbers"),
          w("aayiram", "Aayiram", "ஆயிரம்", "Thousand", "numbers"),
        ],
        phrases: [],
      },
      {
        slug: "weather",
        title: "Weather",
        description: "Sky, rain, sun and wind.",
        words: [
          w("vaanam", "Vaanam", "வானம்", "Sky", "nature"),
          w("mazhai", "Mazhai", "மழை", "Rain", "nature"),
          w("veyil", "Veyil", "வெயில்", "Sunshine", "nature"),
          w("kaathu", "Kaathu", "காத்து", "Wind", "nature"),
        ],
        phrases: [
          p("Naalaikku mazhai varum.", "நாளைக்கு மழை வரும்.", "It will rain tomorrow."),
          p("Innaikku romba veyil.", "இன்னைக்கு ரொம்ப வெயில்.", "It's very sunny today."),
        ],
      },
      {
        slug: "nature",
        title: "Nature",
        description: "Trees, flowers, rivers and the sea.",
        words: [
          w("maram", "Maram", "மரம்", "Tree", "nature"),
          w("poo", "Poo", "பூ", "Flower", "nature"),
          w("nathi", "Nathi", "நதி", "River", "nature"),
          w("kadal", "Kadal", "கடல்", "Sea", "nature"),
          w("malai", "Malai", "மலை", "Hill", "nature"),
        ],
        phrases: [],
      },
      {
        slug: "animals",
        title: "Animals",
        description: "Pets and animals you will hear about.",
        words: [
          w("naai", "Naai", "நாய்", "Dog", "animals"),
          w("poonai", "Poonai", "பூனை", "Cat", "animals"),
          w("paravai", "Paravai", "பறவை", "Bird", "animals"),
          w("maadu", "Maadu", "மாடு", "Cow", "animals"),
          w("yaanai", "Yaanai", "யானை", "Elephant", "animals"),
          w("kuthirai", "Kuthirai", "குதிரை", "Horse", "animals"),
        ],
        phrases: [],
      },
    ],
  },
  {
    slug: "time",
    lessons: [
      {
        slug: "days",
        title: "Days of the week",
        description: "Monday to Sunday.",
        words: [
          w("thingal", "Thingal", "திங்கள்", "Monday", "days", { notes: "Often said as thingal kizhamai." }),
          w("sevvaai", "Sevvaai", "செவ்வாய்", "Tuesday", "days"),
          w("puthan", "Puthan", "புதன்", "Wednesday", "days"),
          w("viyaazhan", "Viyaazhan", "வியாழன்", "Thursday", "days"),
          w("velli", "Velli", "வெள்ளி", "Friday", "days"),
          w("sani", "Sani", "சனி", "Saturday", "days"),
          w("nyaayiru", "Nyaayiru", "ஞாயிறு", "Sunday", "days"),
        ],
        phrases: [],
      },
      {
        slug: "today-tomorrow",
        title: "Today and tomorrow",
        description: "Now, later, yesterday and tomorrow.",
        words: [
          w("innaikku", "Innaikku", "இன்னைக்கு", "Today", "time", { formal: "Indru", formalScript: "இன்று" }),
          w("naalaikku", "Naalaikku", "நாளைக்கு", "Tomorrow", "time", { formal: "Naalai", formalScript: "நாளை" }),
          w("nethu", "Nethu", "நேத்து", "Yesterday", "time", { formal: "Netru", formalScript: "நேற்று" }),
          w("ippo", "Ippo", "இப்போ", "Now", "time", { formal: "Ippothu", formalScript: "இப்போது" }),
          w("appuram", "Appuram", "அப்புறம்", "Later", "time"),
          w("neram", "Neram", "நேரம்", "Time", "time"),
          w("mani", "Mani", "மணி", "Hour", "time", { notes: "Also the clock time, as in moonu mani, three o'clock." }),
        ],
        phrases: [],
      },
      {
        slug: "parts-of-day",
        title: "Morning to night",
        description: "Parts of the day and longer spans of time.",
        words: [
          w("kaalai", "Kaalai", "காலை", "Morning", "time"),
          w("mathiyam", "Mathiyam", "மதியம்", "Afternoon", "time"),
          w("saayangaalam", "Saayangaalam", "சாயங்காலம்", "Evening", "time"),
          w("iravu", "Iravu", "இரவு", "Night", "time"),
          w("naal", "Naal", "நாள்", "Day", "time"),
          w("vaaram", "Vaaram", "வாரம்", "Week", "time"),
          w("maatham", "Maatham", "மாதம்", "Month", "time"),
          w("varusham", "Varusham", "வருஷம்", "Year", "time"),
        ],
        phrases: [],
      },
    ],
  },
  {
    slug: "conversations",
    lessons: [
      {
        slug: "meeting",
        title: "Meeting someone",
        description: "A first hello.",
        words: [],
        phrases: [],
        dialogue: {
          slug: "meeting-someone",
          title: "Meeting someone",
          scenario: "Two people greet each other and ask how they are.",
          participants: ["Priya", "You"],
          lines: [
            { speaker: "Priya", romanized: "Vanakkam!", tamil: "வணக்கம்!", english: "Hello!" },
            { speaker: "You", romanized: "Vanakkam. Eppadi irukkeenga?", tamil: "வணக்கம். எப்படி இருக்கீங்க?", english: "Hello. How are you?" },
            { speaker: "Priya", romanized: "Naan nallaa irukken. Neenga eppadi irukkeenga?", tamil: "நான் நல்லா இருக்கேன். நீங்க எப்படி இருக்கீங்க?", english: "I am fine. How are you?" },
            { speaker: "You", romanized: "Nallaa irukken. Nandri.", tamil: "நல்லா இருக்கேன். நன்றி.", english: "I am fine. Thank you." },
          ],
          replies: [
            { from: 0, wrong: ["Theriyathu.", "Enakku venaam."] },
            { from: 1, wrong: ["Puriyala.", "Naalaikku paakkalaam."] },
            { from: 2, wrong: ["Enakku pasikkuthu.", "Athu romba thooram."] },
          ],
        },
      },
      {
        slug: "ordering-food",
        title: "Ordering food",
        description: "Ask for a dish and some water.",
        words: [],
        phrases: [],
        dialogue: {
          slug: "ordering-food",
          title: "Ordering food",
          scenario: "You order at a small restaurant.",
          participants: ["Waiter", "You"],
          lines: [
            { speaker: "Waiter", romanized: "Vaanga. Enna venum?", tamil: "வாங்க. என்ன வேணும்?", english: "Welcome. What would you like?" },
            { speaker: "You", romanized: "Rendu dosai kudunga.", tamil: "ரெண்டு தோசை குடுங்க.", english: "Please give me two dosas.", loan: true },
            { speaker: "Waiter", romanized: "Vera enna venum?", tamil: "வேற என்ன வேணும்?", english: "What else would you like?" },
            { speaker: "You", romanized: "Konjam thanni kudunga.", tamil: "கொஞ்சம் தண்ணி குடுங்க.", english: "Please give me a little water." },
          ],
          replies: [
            { from: 0, wrong: ["Naan veettukku poren.", "Puriyala."] },
            { from: 1, wrong: ["Nee enga irukka?", "Naan nallaa irukken."] },
            { from: 2, wrong: ["Naalaikku mazhai varum.", "Naan nallaa irukken."] },
          ],
        },
      },
      {
        slug: "bargaining",
        title: "Asking the price",
        description: "Ask how much and bargain a little.",
        words: [],
        phrases: [],
        dialogue: {
          slug: "asking-the-price",
          title: "Asking the price",
          scenario: "You ask a shopkeeper about a price.",
          participants: ["Shopkeeper", "You"],
          lines: [
            { speaker: "You", romanized: "Ithu evvalavu?", tamil: "இது எவ்வளவு?", english: "How much is this?" },
            { speaker: "Shopkeeper", romanized: "Nooru roopaai.", tamil: "நூறு ரூபாய்.", english: "One hundred rupees." },
            { speaker: "You", romanized: "Konjam kammi pannunga.", tamil: "கொஞ்சம் கம்மி பண்ணுங்க.", english: "Please bring the price down a little." },
            { speaker: "Shopkeeper", romanized: "Sari, thonnooru roopaai.", tamil: "சரி, தொண்ணூறு ரூபாய்.", english: "Okay, ninety rupees." },
          ],
          replies: [
            { from: 0, wrong: ["Naan veettula irukken.", "Amma veettula irukkaanga."] },
            { from: 1, wrong: ["Enakku thaagamaa irukku.", "Naalaikku paakkalaam."] },
            { from: 2, wrong: ["Naalaikku mazhai varum.", "Enakku pasikkuthu."] },
          ],
        },
      },
      {
        slug: "asking-way",
        title: "Asking the way",
        description: "Find a bus stop.",
        words: [],
        phrases: [],
        dialogue: {
          slug: "asking-the-way",
          title: "Asking the way",
          scenario: "You ask a passerby how to reach the bus stop.",
          participants: ["Passerby", "You"],
          lines: [
            { speaker: "You", romanized: "Bus stop enga?", tamil: "பஸ் ஸ்டாப் எங்க?", english: "Where is the bus stop?", loan: true },
            { speaker: "Passerby", romanized: "Neraa ponga. Appuram idathu pakkam thirumbunga.", tamil: "நேரா போங்க. அப்புறம் இடது பக்கம் திரும்புங்க.", english: "Go straight. Then turn left." },
            { speaker: "You", romanized: "Romba thooramaa?", tamil: "ரொம்ப தூரமா?", english: "Is it very far?" },
            { speaker: "Passerby", romanized: "Illa, kittathaan.", tamil: "இல்ல, கிட்டதான்.", english: "No, it's close." },
          ],
          replies: [
            { from: 0, wrong: ["Enakku venaam.", "En peru Arun."] },
            { from: 1, wrong: ["Naan saappitten.", "Naalaikku mazhai varum."] },
            { from: 2, wrong: ["Naan saappitten.", "Konjam methuvaa pesunga."] },
          ],
        },
      },
      {
        slug: "making-plans",
        title: "Making plans",
        description: "Where are you, and when can you meet?",
        words: [],
        phrases: [],
        dialogue: {
          slug: "making-plans",
          title: "Making plans",
          scenario: "Two friends talk on the phone.",
          participants: ["Friend", "You"],
          lines: [
            { speaker: "Friend", romanized: "Nee enga irukka?", tamil: "நீ எங்க இருக்க?", english: "Where are you?" },
            { speaker: "You", romanized: "Naan veettula irukken.", tamil: "நான் வீட்டுல இருக்கேன்.", english: "I am at home." },
            { speaker: "Friend", romanized: "Naalaikku paakkalaam.", tamil: "நாளைக்கு பாக்கலாம்.", english: "Let's see each other tomorrow." },
            { speaker: "You", romanized: "Sari, appuram pesalaam.", tamil: "சரி, அப்புறம் பேசலாம்.", english: "Okay, let's talk later." },
          ],
          replies: [
            { from: 0, wrong: ["Ithu evvalavu?", "Enakku Thamizh romba pidikkum."] },
            { from: 1, wrong: ["Kaaram konjam kammiyaa podunga.", "Nooru roopaai."] },
            { from: 2, wrong: ["Konjam thanni kudunga.", "Enakku thaagamaa irukku."] },
          ],
        },
      },
      {
        slug: "at-home",
        title: "At home",
        description: "A parent asks if you have eaten.",
        words: [],
        phrases: [],
        dialogue: {
          slug: "at-home",
          title: "At home",
          scenario: "Your mother checks whether you have eaten.",
          participants: ["Amma", "You"],
          lines: [
            { speaker: "Amma", romanized: "Saappittiyaa?", tamil: "சாப்பிட்டியா?", english: "Have you eaten?" },
            { speaker: "You", romanized: "Illa amma, pasikkuthu.", tamil: "இல்ல அம்மா, பசிக்குது.", english: "No, Amma, I'm hungry." },
            { speaker: "Amma", romanized: "Ukkaaru, saappidu.", tamil: "உக்காரு, சாப்பிடு.", english: "Sit, eat." },
            { speaker: "You", romanized: "Nandri amma.", tamil: "நன்றி அம்மா.", english: "Thank you, Amma." },
          ],
          replies: [
            { from: 0, wrong: ["Athu romba thooram.", "En peru Arun."] },
            { from: 1, wrong: ["Naalaikku mazhai varum.", "En peru Arun."] },
            { from: 2, wrong: ["Athu romba thooram.", "Naan veettukku poren."] },
          ],
        },
      },
    ],
  },
];
