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
  variants?: string[];
  loan?: boolean;
};

export type Phrase = {
  romanized: string;
  tamil: string;
  english: string;
  literal?: string;
  notes?: string;
  register?: string;
  loan?: boolean;
  orders?: string[];
};

export type DialogueLineDef = {
  speaker: string;
  romanized: string;
  tamil: string;
  english: string;
  loan?: boolean;
  orders?: string[];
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
        description: "I, you, he, she, we, they, and to me, to you and your.",
        words: [
          w("naan", "Naan", "நான்", "I", "pronouns"),
          w("nee", "Nee", "நீ", "You (informal)", "pronouns", { notes: "For friends and younger people. Use neenga with elders and strangers." }),
          w("neenga", "Neenga", "நீங்க", "You (polite)", "pronouns", { formal: "Neengal", formalScript: "நீங்கள்" }),
          w("avan", "Avan", "அவன்", "He", "pronouns"),
          w("aval", "Aval", "அவள்", "She", "pronouns"),
          w("avanga", "Avanga", "அவங்க", "They", "pronouns", { notes: "Also used for one respected person, he or she." }),
          w("naanga", "Naanga", "நாங்க", "We (not including you)", "pronouns"),
          w("naama", "Naama", "நாம", "We (including you)", "pronouns"),
          w("enakku", "Enakku", "எனக்கு", "To me", "pronouns", { notes: "Used as enakku ... venum, I want." }),
          w("ungalukku", "Ungalukku", "உங்களுக்கு", "To you (polite)", "pronouns"),
          w("unga", "Unga", "உங்க", "Your (polite)", "pronouns"),
        ],
        phrases: [
          p("Unga peru enna?", "உங்க பேரு என்ன?", "What is your name?", { literal: "Your name what?" }),
          p("En peru Arun.", "என் பேரு அருண்.", "My name is Arun.", { literal: "My name Arun." }),
          p("Naan nallaa irukken.", "நான் நல்லா இருக்கேன்.", "I am fine."),
        ],
      },
      {
        slug: "family-1",
        title: "Ammaa and appaa",
        description: "Parents, siblings and grandparents.",
        words: [
          w("amma", "Ammaa", "அம்மா", "Mother", "family", { variants: ["Amma"] }),
          w("appa", "Appaa", "அப்பா", "Father", "family", { variants: ["Appa"] }),
          w("anna", "Annaa", "அண்ணா", "Elder brother", "family", { variants: ["Anna"] }),
          w("akka", "Akkaa", "அக்கா", "Elder sister", "family", { variants: ["Akka"] }),
          w("thambi", "Thambi", "தம்பி", "Younger brother", "family"),
          w("thangachi", "Thangachi", "தங்கச்சி", "Younger sister", "family"),
          w("thaatha", "Thaatha", "தாத்தா", "Grandfather", "family"),
          w("paatti", "Paatti", "பாட்டி", "Grandmother", "family"),
        ],
        phrases: [
          p("Ammaa veettula irukkaanga.", "அம்மா வீட்டுல இருக்காங்க.", "Mom is at home.", { orders: ["Veettula ammaa irukkaanga."] }),
          p("Appaa velaikku poyirukkaaru.", "அப்பா வேலைக்கு போயிருக்காரு.", "Dad has gone to work.", { orders: ["Velaikku appaa poyirukkaaru."] }),
          p("Enakku oru akkaa irukkaanga.", "எனக்கு ஒரு அக்கா இருக்காங்க.", "I have an older sister."),
        ],
      },
      {
        slug: "family-2",
        title: "Aunts and uncles",
        description: "The extended family, each with its own word.",
        words: [
          w("athai", "Athai", "அத்தை", "Father's sister", "family", { notes: "Also a mother-in-law." }),
          w("maama", "Maama", "மாமா", "Mother's brother", "family", { notes: "Also used for any friendly uncle." }),
          w("chithappa", "Chithappaa", "சித்தப்பா", "Father's younger brother", "family", { variants: ["Chithappa"] }),
          w("periyappa", "Periyappaa", "பெரியப்பா", "Father's elder brother", "family", { variants: ["Periyappa"] }),
          w("chithi", "Chithi", "சித்தி", "Mother's younger sister", "family"),
          w("periyamma", "Periyammaa", "பெரியம்மா", "Mother's elder sister", "family", { variants: ["Periyamma"] }),
        ],
        phrases: [],
      },
      {
        slug: "family-3",
        title: "Husband, wife, children",
        description: "Your own household.",
        words: [
          w("kudumbam", "Kudumbam", "குடும்பம்", "Family", "family"),
          w("kanavan", "Kanavan", "கணவன்", "Husband", "family", { notes: "A formal word." }),
          w("manaivi", "Manaivi", "மனைவி", "Wife", "family", { notes: "A formal word." }),
          w("magan", "Magan", "மகன்", "Son", "family"),
          w("magal", "Magal", "மகள்", "Daughter", "family"),
          w("kuzhanthai", "Kuzhanthai", "குழந்தை", "Child", "family", { notes: "Everyday speech often says kozhantha.", variants: ["kozhantha"] }),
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
          p("Ungalukku Thamizh theriyumaa?", "உங்களுக்கு தமிழ் தெரியுமா?", "Do you know Tamil?", { orders: ["Thamizh ungalukku theriyumaa?"] }),
        ],
      },
      {
        slug: "people-around",
        title: "People around you",
        description: "Boy, girl, woman and guest.",
        words: [
          w("paiyan", "Paiyan", "பையன்", "Boy", "people"),
          w("ponnu", "Ponnu", "பொண்ணு", "Girl", "people"),
          w("penn", "Penn", "பெண்", "Woman / female", "people"),
          w("virunthinar", "Virunthinar", "விருந்தினர்", "Guest", "people", { notes: "A formal word." }),
        ],
        phrases: [],
      },
      {
        slug: "jobs",
        title: "Jobs",
        description: "Teacher, student, doctor and more.",
        words: [
          w("aasiriyar", "Aasiriyar", "ஆசிரியர்", "Teacher", "jobs"),
          w("maanavar", "Maanavar", "மாணவர்", "Student", "jobs", { notes: "A formal word." }),
          w("doctor", "Doctor", "டாக்டர்", "Doctor", "jobs", { loan: true, formal: "Maruthuvar", formalScript: "மருத்துவர்" }),
          w("vivasaayi", "Vivasaayi", "விவசாயி", "Farmer", "jobs"),
          w("thozhilaali", "Thozhilaali", "தொழிலாளி", "Worker", "jobs"),
        ],
        phrases: [],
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
          p("Ithu enna?", "இது என்ன?", "What is this?", { orders: ["Enna ithu?"] }),
          p("Avanga yaaru?", "அவங்க யாரு?", "Who is that person?", { orders: ["Yaaru avanga?"] }),
          p("Naan inga irukken.", "நான் இங்க இருக்கேன்.", "I am here."),
          p("Nee enga irukka?", "நீ எங்க இருக்க?", "Where are you?"),
          p("Bathroom enga irukku?", "பாத்ரூம் எங்க இருக்கு?", "Where is the bathroom?", { loan: true }),
        ],
      },
      {
        slug: "want-can-like",
        title: "Venum, mudiyum",
        description: "Want, can, know and like, plus water, very and a little.",
        words: [
          w("venum", "Venum", "வேணும்", "Want / need", "patterns", { formal: "Vendum", formalScript: "வேண்டும்", notes: "Used as enakku ... venum, literally to-me ... is-needed." }),
          w("venaam", "Venaam", "வேணாம்", "Don't want", "patterns", { formal: "Vendaam", formalScript: "வேண்டாம்" }),
          w("mudiyum", "Mudiyum", "முடியும்", "Can", "patterns"),
          w("mudiyaathu", "Mudiyaathu", "முடியாது", "Cannot", "patterns"),
          w("theriyum", "Theriyum", "தெரியும்", "Know", "patterns"),
          w("pidikkum", "Pidikkum", "பிடிக்கும்", "Like", "patterns", { notes: "Also enakku ... pidikkum, to-me ... is-liked." }),
          w("thanni", "Thanni", "தண்ணி", "Water", "food", { formal: "Thanneer", formalScript: "தண்ணீர்" }),
          w("romba", "Romba", "ரொம்ப", "Very", "descriptions", { notes: "Also used to mean a lot.", formal: "Migavum", formalScript: "மிகவும்" }),
          w("konjam", "Konjam", "கொஞ்சம்", "A little", "descriptions"),
        ],
        phrases: [
          p("Enakku thanni venum.", "எனக்கு தண்ணி வேணும்.", "I want water.", { orders: ["Thanni enakku venum."] }),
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
      {
        slug: "everyday-1",
        title: "Everyday sentences",
        description: "Short sentences you will use all the time.",
        words: [],
        phrases: [
          p("Enakkup puriyala.", "எனக்குப் புரியல.", "I don't understand."),
          p("Inga vaanga.", "இங்க வாங்க.", "Come here.", { orders: ["Vaanga inga."] }),
          p("Naan varen.", "நான் வரேன்.", "I'm coming."),
          p("Nallaa irunga.", "நல்லா இருங்க.", "Take care."),
          p("Naan Thamizh kathukkittu irukken.", "நான் தமிழ் கத்துக்கிட்டு இருக்கேன்.", "I am learning Tamil."),
          p("Enakku neram illa.", "எனக்கு நேரம் இல்ல.", "I don't have time."),
          p("Thamizh sulabam.", "தமிழ் சுலபம்.", "Tamil is easy."),
          p("Kavalaippadaatheenga.", "கவலைப்படாதீங்க.", "Don't worry."),
        ],
      },
      {
        slug: "everyday-2",
        title: "Coming and going",
        description: "Ask, answer and make small plans.",
        words: [
          w("naalaikku", "Naalaikku", "நாளைக்கு", "Tomorrow", "time", { formal: "Naalai", formalScript: "நாளை" }),
        ],
        phrases: [
          p("Neenga vareengalaa?", "நீங்க வரீங்களா?", "Are you coming?"),
          p("Naan varala.", "நான் வரல.", "I am not coming."),
          p("Naan naalaikku varen.", "நான் நாளைக்கு வரேன்.", "I will come tomorrow."),
          p("Polaam.", "போலாம்.", "Let's go."),
          p("Ungalukku enna venum?", "உங்களுக்கு என்ன வேணும்?", "What do you want?"),
          p("Inga ukkaarunga.", "இங்க உக்காருங்க.", "Please sit here."),
          p("Oru nimisham irunga.", "ஒரு நிமிஷம் இருங்க.", "Wait a minute."),
                  ],
      },
      {
        slug: "wishes",
        title: "Wishes and thanks",
        description: "Birthdays, congratulations and thank-yous.",
        words: [],
        phrases: [
          p("Piranthanaal vaazhthukkal!", "பிறந்தநாள் வாழ்த்துக்கள்!", "Happy birthday!", { register: "standard" }),
          p("Vaazhthukkal!", "வாழ்த்துக்கள்!", "Congratulations!", { register: "standard" }),
          p("Uthavi pannathukku romba nandri.", "உதவி பண்ணதுக்கு ரொம்ப நன்றி.", "Thank you for your help."),
          p("Naan romba santhoshamaa irukken.", "நான் ரொம்ப சந்தோஷமா இருக்கேன்.", "I am very happy."),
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
          w("ethanai", "Ethanai", "எத்தனை", "How many", "questions", { notes: "Often said ethana in speech.", variants: ["ethana"] }),
          w("evvalavu", "Evvalavu", "எவ்வளவு", "How much", "questions", { notes: "Often said evlo in speech.", variants: ["evlo"] }),
          w("saappaadu", "Saappaadu", "சாப்பாடு", "Food / meal", "food"),
        ],
        phrases: [
          p("Ithu evvalavu?", "இது எவ்வளவு?", "How much is this?", { orders: ["Evvalavu ithu?"] }),
          p("Ippo mani enna?", "இப்போ மணி என்ன?", "What time is it?", { literal: "Now hour what?" }),
          p("Ennaachu?", "என்னாச்சு?", "What happened?"),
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
          w("saatham", "Saatham", "சாதம்", "Cooked rice", "food"),
          w("arisi", "Arisi", "அரிசி", "Raw rice", "food"),
          w("paal", "Paal", "பால்", "Milk", "food"),
          w("tea", "Tea", "டீ", "Tea", "food", { loan: true }),
          w("kaapi", "Kaapi", "காபி", "Coffee", "food"),
        ],
        phrases: [
          p("Saappaadu romba nallaa irukku.", "சாப்பாடு ரொம்ப நல்லா இருக்கு.", "The food is very good."),
          p("Neenga saappitteengalaa?", "நீங்க சாப்பிட்டீங்களா?", "Have you eaten?", { notes: "A caring question, often asked by elders and family around mealtimes." }),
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
        description: "Salt, spice, sweet and sour, plus curd and buttermilk.",
        words: [
          w("uppu", "Uppu", "உப்பு", "Salt", "taste"),
          w("kaaram", "Kaaram", "காரம்", "Spicy", "taste"),
          w("inippu", "Inippu", "இனிப்பு", "Sweet", "taste"),
          w("puli", "Pulippu", "புளிப்பு", "Sour", "taste", { notes: "Puli on its own is tamarind." }),
          w("thayir", "Thayir", "தயிர்", "Curd", "taste"),
          w("mor", "Mor", "மோர்", "Buttermilk", "taste"),
        ],
        phrases: [
          p("Kaaram konjam kammiyaa podunga.", "காரம் கொஞ்சம் கம்மியா போடுங்க.", "Please add a little less spice.", { orders: ["Konjam kaaram kammiyaa podunga."] }),
        ],
      },
      {
        slug: "eat-drink",
        title: "Eat, drink, give",
        description: "The verbs you need at a table.",
        words: [
          w("saappidu", "Saappidu", "சாப்பிடு", "Eat", "verbs", { notes: `${verbNote} Also used for taking medicine.` }),
          w("kudi", "Kudi", "குடி", "Drink", "verbs", { notes: "Polite form: kudinga." }),
          w("kudu", "Kudu", "குடு", "Give", "verbs", { formal: "Kodu", formalScript: "கொடு", notes: verbNote }),
          w("vaangu", "Vaangu", "வாங்கு", "Buy", "verbs", { notes: "Also means to receive. " + verbNote }),
          w("edu", "Edu", "எடு", "Take", "verbs", { notes: verbNote }),
          w("vai", "Vai", "வை", "Put", "verbs", { notes: "Polite form: vaiyunga." }),
        ],
        phrases: [
          p("Naan saappitten.", "நான் சாப்பிட்டேன்.", "I ate."),
          p("Konjam thanni kudunga.", "கொஞ்சம் தண்ணி குடுங்க.", "Please give me a little water.", { orders: ["Thanni konjam kudunga."] }),
        ],
      },
      {
        slug: "kitchen-items",
        title: "In the kitchen",
        description: "Plate, spoon, knife, stove and bottle.",
        words: [
          w("thattu", "Thattu", "தட்டு", "Plate", "kitchen"),
          w("karandi", "Karandi", "கரண்டி", "Spoon", "kitchen"),
          w("kathi", "Kathi", "கத்தி", "Knife", "kitchen"),
          w("aduppu", "Aduppu", "அடுப்பு", "Stove", "kitchen"),
          w("bottle", "Bottle", "பாட்டில்", "Bottle", "kitchen", { loan: true }),
        ],
        phrases: [],
      },
      {
        slug: "veg-spices",
        title: "Vegetables and spices",
        description: "Onion, tomato, potato and more.",
        words: [
          w("vengaayam", "Vengaayam", "வெங்காயம்", "Onion", "food"),
          w("thakkaali", "Thakkaali", "தக்காளி", "Tomato", "food"),
          w("urulaikkizhangu", "Urulaikkizhangu", "உருளைக்கிழங்கு", "Potato", "food"),
          w("thengaai", "Thengaai", "தேங்காய்", "Coconut", "food"),
          w("poondu", "Poondu", "பூண்டு", "Garlic", "food"),
          w("inji", "Inji", "இஞ்சி", "Ginger", "food"),
          w("milagaai", "Milagaai", "மிளகாய்", "Chilli", "food"),
          w("carrot", "Carrot", "கேரட்", "Carrot", "food", { loan: true }),
          w("muttaikkos", "Muttaikkos", "முட்டைக்கோஸ்", "Cabbage", "food", { loan: true }),
        ],
        phrases: [],
      },
      {
        slug: "more-food",
        title: "Fruit and sweet things",
        description: "Apple, orange, grapes, sugar and honey.",
        words: [
          w("apple", "Apple", "ஆப்பிள்", "Apple", "food", { loan: true }),
          w("orange", "Orange", "ஆரஞ்சு", "Orange", "food", { loan: true }),
          w("thiraatchai", "Thiraatchai", "திராட்சை", "Grapes", "food"),
          w("sarkkarai", "Sarkkarai", "சர்க்கரை", "Sugar", "food"),
          w("ennai", "Ennai", "எண்ணெய்", "Oil", "food"),
          w("milagu", "Milagu", "மிளகு", "Pepper", "food"),
          w("then", "Then", "தேன்", "Honey", "food"),
        ],
        phrases: [],
      },
      {
        slug: "pantry",
        title: "In the pantry",
        description: "Wheat, butter, ghee and jaggery.",
        words: [
          w("kothumai", "Kothumai", "கோதுமை", "Wheat", "food"),
          w("vennai", "Vennai", "வெண்ணெய்", "Butter", "food"),
          w("nei", "Nei", "நெய்", "Ghee", "food"),
          w("vellam", "Vellam", "வெல்லம்", "Jaggery", "food"),
        ],
        phrases: [],
      },
      {
        slug: "food-talk",
        title: "Talking about food",
        description: "Is it ready, is it hot, is it good.",
        words: [],
        phrases: [
          p("Saappaadu ready aayiduchaa?", "சாப்பாடு ரெடி ஆயிடுச்சா?", "Is the food ready?", { loan: true }),
          p("Saappaadu soodaa irukku.", "சாப்பாடு சூடா இருக்கு.", "The food is hot."),
          p("Tea romba soodaa irukku.", "டீ ரொம்ப சூடா இருக்கு.", "The tea is very hot.", { loan: true }),
          p("Thanni kulirchiyaa irukku.", "தண்ணி குளிர்ச்சியா இருக்கு.", "The water is cold."),
          p("Oru cup tea kudunga.", "ஒரு கப் டீ குடுங்க.", "Give me one cup of tea.", { loan: true }),
          p("Romba nallaa irukku.", "ரொம்ப நல்லா இருக்கு.", "It is very good."),
          p("Naan thanni kudichen.", "நான் தண்ணி குடிச்சேன்.", "I drank water."),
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
          p("Naan veettukku poren.", "நான் வீட்டுக்கு போறேன்.", "I'm going home.", { orders: ["Veettukku naan poren."] }),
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
      {
        slug: "more-things",
        title: "Around the house",
        description: "Clock, mirror, soap, pen, lock and more.",
        words: [
          w("kadikaaram", "Kadikaaram", "கடிகாரம்", "Clock", "home"),
          w("kannaadi", "Kannaadi", "கண்ணாடி", "Mirror", "home"),
          w("soppu", "Soppu", "சோப்பு", "Soap", "home"),
          w("pena", "Pena", "பேனா", "Pen", "home"),
          w("poottu", "Poottu", "பூட்டு", "Lock", "home"),
          w("mezhuguvarthi", "Mezhuguvarthi", "மெழுகுவர்த்தி", "Candle", "home"),
          w("kayiru", "Kayiru", "கயிறு", "Rope", "home"),
        ],
        phrases: [],
      },
      {
        slug: "house-parts",
        title: "Parts of the house",
        description: "Wall, roof and garden.",
        words: [
          w("suvar", "Suvar", "சுவர்", "Wall", "home"),
          w("koorai", "Koorai", "கூரை", "Roof", "home"),
          w("thottam", "Thottam", "தோட்டம்", "Garden", "home"),
        ],
        phrases: [
          p("Ithu ennoda veedu.", "இது என்னோட வீடு.", "This is my house."),
        ],
      },
      {
        slug: "clothes-gold",
        title: "Clothes",
        description: "Shirt and saree.",
        words: [
          w("sattai", "Sattai", "சட்டை", "Shirt", "home"),
          w("selai", "Selai", "சேலை", "Saree", "home"),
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
          w("sollu", "Sollu", "சொல்லு", "Say / tell", "verbs", { notes: verbNote }),
          w("kelu", "Kelu", "கேளு", "Ask", "verbs", { notes: verbNote }),
          w("pesu", "Pesu", "பேசு", "Speak / talk", "verbs", { notes: verbNote }),
        ],
        phrases: [
          p("Naalaikku paakkalaam.", "நாளைக்கு பாக்கலாம்.", "Let's see tomorrow.", { notes: "Often used to say see you tomorrow." }),
          p("Sari, appuram pesalaam.", "சரி, அப்புறம் பேசலாம்.", "Okay, let's talk later."),
        ],
      },
      {
        slug: "more-verbs",
        title: "More everyday verbs",
        description: "Read, write, sleep, sit, stand, run, cook and play.",
        words: [
          w("padi", "Padi", "படி", "Read", "verbs", { notes: "Also means to study. Polite form: padinga." }),
          w("ezhuthu", "Ezhuthu", "எழுது", "Write", "verbs", { notes: verbNote }),
          w("thoongu", "Thoongu", "தூங்கு", "Sleep", "verbs", { notes: verbNote }),
          w("ukkaaru", "Ukkaaru", "உக்காரு", "Sit", "verbs", { notes: verbNote }),
          w("nillu", "Nillu", "நில்லு", "Stand / stop", "verbs", { notes: verbNote }),
          w("odu", "Odu", "ஓடு", "Run", "verbs", { notes: verbNote }),
          w("samai", "Samai", "சமை", "Cook", "verbs", { notes: "Polite form: samaiyunga." }),
          w("vilaiyaadu", "Vilaiyaadu", "விளையாடு", "Play", "verbs", { notes: verbNote }),
        ],
        phrases: [
          p("Nee enna panra?", "நீ என்ன பண்ற?", "What are you doing?", { orders: ["Enna nee panra?"] }),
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
          w("aaspathri", "Aaspathiri", "ஆஸ்பத்திரி", "Hospital", "places", { formal: "Maruthuvamanai", formalScript: "மருத்துவமனை", notes: "Everyday word. Formal: maruthuvamanai." }),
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
      {
        slug: "body",
        title: "Parts of the body",
        description: "Head, eyes, nose and mouth.",
        words: [
          w("thalai", "Thalai", "தலை", "Head", "body"),
          w("kan", "Kan", "கண்", "Eye", "body"),
          w("mookku", "Mookku", "மூக்கு", "Nose", "body"),
          w("vaai", "Vaai", "வாய்", "Mouth", "body"),
          w("mugam", "Mugam", "முகம்", "Face", "body"),
        ],
        phrases: [
          p("Thala valikkuthu.", "தல வலிக்குது.", "My head hurts."),
        ],
      },
      {
        slug: "body-2",
        title: "Hands, legs and more",
        description: "Hand, leg, stomach, hair and heart.",
        words: [
          w("kai", "Kai", "கை", "Hand", "body"),
          w("kaal", "Kaal", "கால்", "Leg", "body"),
          w("vayiru", "Vayiru", "வயிறு", "Stomach", "body"),
          w("mudi", "Mudi", "முடி", "Hair", "body"),
          w("ithayam", "Ithayam", "இதயம்", "Heart", "body"),
        ],
        phrases: [
          p("Enakku vayiru valikkuthu.", "எனக்கு வயிறு வலிக்குது.", "My stomach hurts."),
        ],
      },
      {
        slug: "body-3",
        title: "Smaller parts",
        description: "Tooth, finger, neck, skin and bone.",
        words: [
          w("pal", "Pal", "பல்", "Tooth", "body"),
          w("viral", "Viral", "விரல்", "Finger", "body"),
          w("kazhuthu", "Kazhuthu", "கழுத்து", "Neck", "body"),
          w("tholpattai", "Tholpattai", "தோள்பட்டை", "Shoulder", "body"),
          w("nagam", "Nagam", "நகம்", "Nail", "body"),
          w("thol", "Thol", "தோல்", "Skin", "body"),
          w("ratham", "Ratham", "ரத்தம்", "Blood", "body", { formal: "Iratham", formalScript: "இரத்தம்" }),
          w("elumbu", "Elumbu", "எலும்பு", "Bone", "body"),
          w("naakku", "Naakku", "நாக்கு", "Tongue", "body"),
        ],
        phrases: [],
      },
      {
        slug: "clinic",
        title: "At the clinic",
        description: "Medicine, cough, wound and injection.",
        words: [
          w("marunthu", "Marunthu", "மருந்து", "Medicine", "health"),
          w("irumal", "Irumal", "இருமல்", "Cough", "health"),
          w("kaayam", "Kaayam", "காயம்", "Wound", "health"),
          w("oosi", "Oosi", "ஊசி", "Injection", "health"),
        ],
        phrases: [
          p("Enakku kaaichal irukku.", "எனக்கு காய்ச்சல் இருக்கு.", "I have a fever."),
          p("Enakku romba thookkamaa irukku.", "எனக்கு ரொம்ப தூக்கமா இருக்கு.", "I am very sleepy."),
        ],
      },
      {
        slug: "travel",
        title: "Getting around",
        description: "Train, car, road, street and ticket.",
        words: [
          w("rayil", "Rayil", "ரயில்", "Train", "travel"),
          w("car", "Car", "கார்", "Car", "travel", { loan: true }),
          w("bicycle", "Cycle", "சைக்கிள்", "Bicycle", "travel", { loan: true }),
          w("saalai", "Saalai", "சாலை", "Road", "travel"),
          w("theru", "Theru", "தெரு", "Street", "travel"),
          w("rayilnilaiyam", "Rayil nilaiyam", "ரயில் நிலையம்", "Railway station", "travel"),
          w("ticket", "Ticket", "டிக்கெட்", "Ticket", "travel", { loan: true }),
        ],
        phrases: [],
      },
      {
        slug: "places-2",
        title: "More places",
        description: "Bank, park, beach, village and office.",
        words: [
          w("vangi", "Vangi", "வங்கி", "Bank", "places"),
          w("poonga", "Poonga", "பூங்கா", "Park", "places"),
          w("kadarkarai", "Kadarkarai", "கடற்கரை", "Beach", "places"),
          w("kiraamam", "Kiraamam", "கிராமம்", "Village", "places"),
          w("aluvalagam", "Aluvalagam", "அலுவலகம்", "Office", "places"),
          w("vimaananilaiyam", "Vimaana nilaiyam", "விமான நிலையம்", "Airport", "places"),
          w("paalam", "Paalam", "பாலம்", "Bridge", "places"),
          w("theevu", "Theevu", "தீவு", "Island", "places"),
        ],
        phrases: [],
      },
      {
        slug: "town-talk",
        title: "Around town",
        description: "Distance, shops and prices.",
        words: [],
        phrases: [
          p("Evvalavu thooram irukku?", "எவ்வளவு தூரம் இருக்கு?", "How far is it?"),
          p("Inga niruthunga.", "இங்க நிறுத்துங்க.", "Please stop here.", { orders: ["Niruthunga inga."] }),
          p("Kathavath thiranga.", "கதவத் திறங்க.", "Open the door."),
          p("Kadai thiranthirukku.", "கடை திறந்திருக்கு.", "The shop is open."),
          p("Kadai moodi irukku.", "கடை மூடி இருக்கு.", "The shop is closed."),
          p("Naan kadaikkup poren.", "நான் கடைக்குப் போறேன்.", "I am going to the shop."),
          p("Vilai enna?", "விலை என்ன?", "What is the price?"),
          p("Ithu romba vilai athigam.", "இது ரொம்ப விலை அதிகம்.", "It is very expensive."),
          p("Ethanai per irukkaanga?", "எத்தனை பேர் இருக்காங்க?", "How many people are there?"),
        ],
      },
      {
        slug: "polite-verbs",
        title: "Polite requests",
        description: "Send, stop, sing, wash, learn and walk.",
        words: [
          w("anuppunga", "Anuppunga", "அனுப்புங்க", "Send", "verbs", { notes: "Polite form." }),
          w("niruthunga", "Niruthunga", "நிறுத்துங்க", "Stop", "verbs", { notes: "Polite form." }),
          w("paadunga", "Paadunga", "பாடுங்க", "Sing", "verbs", { notes: "Polite form." }),
          w("kazhuvunga", "Kazhuvunga", "கழுவுங்க", "Wash", "verbs", { notes: "Polite form." }),
          w("kathukkonga", "Kathukkonga", "கத்துக்கோங்க", "Learn", "verbs", { notes: "Polite form." }),
          w("nadanga", "Nadanga", "நடங்க", "Walk", "verbs", { notes: "Polite form." }),
        ],
        phrases: [],
      },
      {
        slug: "at-home-work",
        title: "At home and at work",
        description: "What people are doing.",
        words: [],
        phrases: [
          p("Naan inga vela paakkaren.", "நான் இங்க வேல பாக்கறேன்.", "I work here."),
          p("Avanga samaichittu irukkaanga.", "அவங்க சமைச்சிட்டு இருக்காங்க.", "She is cooking.", { notes: "Avanga can also mean they." }),
          p("Avaru thoongittu irukkaaru.", "அவரு தூங்கிட்டு இருக்காரு.", "He is sleeping.", { notes: "Avaru is a respectful he." }),
          p("Kuzhanthai vilaiyaadittu irukku.", "குழந்தை விளையாடிட்டு இருக்கு.", "The child is playing."),
          p("Naan oru puthagam padichittu irukken.", "நான் ஒரு புத்தகம் படிச்சிட்டு இருக்கேன்.", "I am reading a book."),
          p("Naan kaaikari vaangitten.", "நான் காய்கறி வாங்கிட்டேன்.", "I bought vegetables."),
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
        title: "Plenty, hot, cold",
        description: "A lot, hot and cold.",
        words: [
          w("niraiya", "Niraiya", "நிறைய", "Plenty / many", "descriptions"),
          w("soodu", "Soodu", "சூடு", "Hot / heat", "descriptions"),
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
        title: "Twenty to a thousand",
        description: "Twenty, ninety, hundred and thousand.",
        words: [
          w("irupathu", "Irubathu", "இருபது", "Twenty", "numbers"),
          w("thonnooru", "Thonnooru", "தொண்ணூறு", "Ninety", "numbers"),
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
          p("Naalaikku mazhai varum.", "நாளைக்கு மழை வரும்.", "It will rain tomorrow.", { orders: ["Mazhai naalaikku varum."] }),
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
          w("maadu", "Maadu", "மாடு", "Cow / cattle", "animals"),
          w("yaanai", "Yaanai", "யானை", "Elephant", "animals"),
          w("kuthirai", "Kuthirai", "குதிரை", "Horse", "animals"),
        ],
        phrases: [],
      },
      {
        slug: "describing-more",
        title: "More describing words",
        description: "Easy, tall and slowly.",
        words: [
          w("sulabam", "Sulabam", "சுலபம்", "Easy", "descriptions"),
          w("uyaramaana", "Uyaramaana", "உயரமான", "Tall", "descriptions"),
          w("methuvaa", "Methuvaa", "மெதுவா", "Slowly", "descriptions"),
        ],
        phrases: [],
      },
      {
        slug: "sky-and-land",
        title: "Sky and land",
        description: "Star, forest, lake, stone and sand.",
        words: [
          w("natchathiram", "Natchathiram", "நட்சத்திரம்", "Star", "nature"),
          w("kaadu", "Kaadu", "காடு", "Forest", "nature"),
          w("yeri", "Yeri", "ஏரி", "Lake", "nature"),
          w("kal", "Kal", "கல்", "Stone", "nature"),
          w("manal", "Manal", "மணல்", "Sand", "nature"),
        ],
        phrases: [
          p("Innaikku romba veyil adikkuthu.", "இன்னைக்கு ரொம்ப வெயில் அடிக்குது.", "It is very hot today."),
          p("Innaikku vaanilai eppadi irukku?", "இன்னைக்கு வானிலை எப்படி இருக்கு?", "How is the weather today?"),
        ],
      },
      {
        slug: "animals-2",
        title: "More animals",
        description: "Lion, monkey, snake, goat, rat and duck.",
        words: [
          w("singam", "Singam", "சிங்கம்", "Lion", "animals"),
          w("kurangu", "Kurangu", "குரங்கு", "Monkey", "animals"),
          w("paambu", "Paambu", "பாம்பு", "Snake", "animals"),
          w("aadu", "Aadu", "ஆடு", "Goat", "animals"),
          w("eli", "Eli", "எலி", "Rat", "animals"),
          w("vaathu", "Vaathu", "வாத்து", "Duck", "animals"),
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
          w("thingal", "Thingal", "திங்கள்", "Monday", "days", { notes: "Often said as thingal kizhamai.", variants: ["thingal kizhamai"] }),
          w("sevvaai", "Sevvaai", "செவ்வாய்", "Tuesday", "days", { notes: "Often said as sevvaai kizhamai.", variants: ["sevvaai kizhamai"] }),
          w("puthan", "Puthan", "புதன்", "Wednesday", "days", { notes: "Often said as puthan kizhamai.", variants: ["puthan kizhamai"] }),
          w("viyaazhan", "Viyaazhan", "வியாழன்", "Thursday", "days", { notes: "Often said as viyaazhak kizhamai.", variants: ["viyaazhak kizhamai", "viyaazhan kizhamai"] }),
          w("velli", "Velli", "வெள்ளி", "Friday", "days", { notes: "Often said as velli kizhamai.", variants: ["velli kizhamai"] }),
          w("sani", "Sani", "சனி", "Saturday", "days", { notes: "Often said as sani kizhamai.", variants: ["sani kizhamai"] }),
          w("nyaayiru", "Nyaayiru", "ஞாயிறு", "Sunday", "days", { notes: "Often said as nyaayiru kizhamai.", variants: ["nyaayiru kizhamai"] }),
        ],
        phrases: [],
      },
      {
        slug: "today-tomorrow",
        title: "Today and tomorrow",
        description: "Now, later, yesterday and tomorrow.",
        words: [
          w("innaikku", "Innaikku", "இன்னைக்கு", "Today", "time", { formal: "Indru", formalScript: "இன்று" }),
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
      {
        slug: "time-words",
        title: "How often",
        description: "Always, sometimes, soon and a minute.",
        words: [
          w("eppavum", "Eppavum", "எப்பவும்", "Always", "time", { formal: "Eppothum", formalScript: "எப்போதும்" }),
          w("silasamayam", "Sila samayam", "சில சமயம்", "Sometimes", "time"),
          w("seekkiram", "Seekkiram", "சீக்கிரம்", "Soon / quickly", "time"),
          w("nimisham", "Nimisham", "நிமிஷம்", "Minute", "time", { formal: "Nimidam", formalScript: "நிமிடம்" }),
        ],
        phrases: [],
      },
      {
        slug: "celebrations",
        title: "Celebrations and stories",
        description: "Birthday, wedding, festival, song, letter, story and dream.",
        words: [
          w("piranthanaal", "Piranthanaal", "பிறந்தநாள்", "Birthday", "celebrations"),
          w("kalyaanam", "Kalyaanam", "கல்யாணம்", "Wedding", "celebrations", { formal: "Thirumanam", formalScript: "திருமணம்" }),
          w("thiruvizha", "Thiruvizha", "திருவிழா", "Festival", "celebrations"),
          w("paattu", "Paattu", "பாட்டு", "Song", "celebrations", { formal: "Paadal", formalScript: "பாடல்" }),
          w("kaditham", "Kaditham", "கடிதம்", "Letter", "stories"),
          w("kathai", "Kathai", "கதை", "Story", "stories"),
          w("kanavu", "Kanavu", "கனவு", "Dream", "stories"),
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
            { from: 0, wrong: ["Theriyaathu.", "Enakku venaam."] },
            { from: 1, wrong: ["Athu romba thooram.", "Naalaikku paakkalaam."] },
            { from: 2, wrong: ["Enakku pasikkuthu.", "Athu romba thooram."] },
          ],
        },
      },
      {
        slug: "ordering-food",
        title: "Ordering food",
        description: "Ask for a dish and some water.",
        words: [w("vera", "Vera", "வேற", "Other / else", "patterns", { notes: "Used as vera enna, what else?" })],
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
            { speaker: "You", romanized: "Konjam thanni kudunga.", tamil: "கொஞ்சம் தண்ணி குடுங்க.", english: "Please give me a little water.", orders: ["Thanni konjam kudunga."] },
          ],
          replies: [
            { from: 0, wrong: ["Naan veettukku poren.", "Naalaikku mazhai varum."] },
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
            { speaker: "You", romanized: "Ithu evvalavu?", tamil: "இது எவ்வளவு?", english: "How much is this?", orders: ["Evvalavu ithu?"] },
            { speaker: "Shopkeeper", romanized: "Nooru roopaai.", tamil: "நூறு ரூபாய்.", english: "One hundred rupees." },
            { speaker: "You", romanized: "Konjam kammi pannunga.", tamil: "கொஞ்சம் கம்மி பண்ணுங்க.", english: "Please bring the price down a little." },
            { speaker: "Shopkeeper", romanized: "Sari, thonnooru roopaai.", tamil: "சரி, தொண்ணூறு ரூபாய்.", english: "Okay, ninety rupees." },
          ],
          replies: [
            { from: 0, wrong: ["Naan inga irukken.", "Ammaa veettula irukkaanga."] },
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
            { speaker: "You", romanized: "Naan veettula irukken.", tamil: "நான் வீட்டுல இருக்கேன்.", english: "I am at home.", orders: ["Veettula naan irukken."] },
            { speaker: "Friend", romanized: "Naalaikku paakkalaam.", tamil: "நாளைக்கு பாக்கலாம்.", english: "Let's see tomorrow." },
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
            { speaker: "You", romanized: "Illa ammaa, pasikkuthu.", tamil: "இல்ல அம்மா, பசிக்குது.", english: "No, Amma, I'm hungry." },
            { speaker: "Amma", romanized: "Ukkaaru, saappidu.", tamil: "உக்காரு, சாப்பிடு.", english: "Sit, eat." },
            { speaker: "You", romanized: "Nandri ammaa.", tamil: "நன்றி அம்மா.", english: "Thank you, Amma." },
          ],
          replies: [
            { from: 0, wrong: ["Athu romba thooram.", "En peru Arun."] },
            { from: 1, wrong: ["Naalaikku mazhai varum.", "En peru Arun."] },
            { from: 2, wrong: ["Athu romba thooram.", "Naan veettukku poren."] },
          ],
        },
      },
      {
        slug: "at-the-doctor-lesson",
        title: "At the doctor",
        description: "Tell the doctor how you feel.",
        words: [
          w("intha", "Intha", "இந்த", "This (before a noun)", "patterns"),
          w("irunthu", "Irunthu", "இருந்து", "From / since", "patterns", { notes: "Irunthe adds emphasis, as in nethu irunthe (since yesterday).", variants: ["irunthe"] }),
        ],
        phrases: [],
        dialogue: {
          slug: "at-the-doctor",
          title: "At the doctor",
          scenario: "You tell the doctor you are not well.",
          participants: ["Doctor", "You"],
          lines: [
            { speaker: "Doctor", romanized: "Ennaachu?", tamil: "என்னாச்சு?", english: "What happened?" },
            { speaker: "You", romanized: "Enakku kaaichal irukku.", tamil: "எனக்கு காய்ச்சல் இருக்கு.", english: "I have a fever." },
            { speaker: "Doctor", romanized: "Eppo irunthu?", tamil: "எப்போ இருந்து?", english: "Since when?" },
            { speaker: "You", romanized: "Nethu irunthe.", tamil: "நேத்து இருந்தே.", english: "Since yesterday." },
            { speaker: "Doctor", romanized: "Intha maruntha saappidunga.", tamil: "இந்த மருந்த சாப்பிடுங்க.", english: "Take this medicine." },
            { speaker: "You", romanized: "Doctor, romba nandri.", tamil: "டாக்டர், ரொம்ப நன்றி.", english: "Thank you very much, doctor.", loan: true },
          ],
          replies: [
            { from: 0, wrong: ["En peru Arun.", "Nooru roopaai."] },
            { from: 1, wrong: ["Konjam thanni kudunga.", "Athu romba thooram."] },
            { from: 2, wrong: ["Naalaikku mazhai varum.", "En peru Arun."] },
            { from: 3, wrong: ["Enakku pasikkuthu.", "Naan veettukku poren."] },
            { from: 4, wrong: ["Nooru roopaai.", "Athu romba thooram."] },
          ],
        },
      },
      {
        slug: "on-the-phone-lesson",
        title: "On the phone",
        description: "Answer a call and make a plan.",
        words: [w("pesaren", "Pesaren", "பேசறேன்", "I'm speaking", "verbs")],
        phrases: [p("Yaaru pesarathu?", "யாரு பேசறது?", "Who is speaking?")],
        dialogue: {
          slug: "on-the-phone",
          title: "On the phone",
          scenario: "You call a friend and make a plan.",
          participants: ["Friend", "You"],
          lines: [
            { speaker: "Friend", romanized: "Hello, yaaru pesarathu?", tamil: "ஹலோ, யாரு பேசறது?", english: "Hello, who is this?", loan: true },
            { speaker: "You", romanized: "Naan Arun pesaren.", tamil: "நான் அருண் பேசறேன்.", english: "It's Arun here." },
            { speaker: "Friend", romanized: "Nee enga irukka?", tamil: "நீ எங்க இருக்க?", english: "Where are you?" },
            { speaker: "You", romanized: "Naan veettula irukken.", tamil: "நான் வீட்டுல இருக்கேன்.", english: "I am at home.", orders: ["Veettula naan irukken."] },
            { speaker: "Friend", romanized: "Naalaikku vaa.", tamil: "நாளைக்கு வா.", english: "Come tomorrow." },
            { speaker: "You", romanized: "Sari, naan varen.", tamil: "சரி, நான் வரேன்.", english: "Okay, I'll come." },
          ],
          replies: [
            { from: 0, wrong: ["Ithu evvalavu?", "Enakku pasikkuthu."] },
            { from: 1, wrong: ["Nooru roopaai.", "Konjam thanni kudunga."] },
            { from: 2, wrong: ["Naalaikku mazhai varum.", "Athu romba thooram."] },
            { from: 3, wrong: ["Enakku venaam.", "Naan veettukku poren."] },
            { from: 4, wrong: ["Konjam thanni kudunga.", "Nooru roopaai."] },
          ],
        },
      },
      {
        slug: "at-the-tea-shop-lesson",
        title: "At the tea shop",
        description: "Order a tea and pay.",
        words: [],
        phrases: [],
        dialogue: {
          slug: "at-the-tea-shop",
          title: "At the tea shop",
          scenario: "You order a tea at a small shop.",
          participants: ["Seller", "You"],
          lines: [
            { speaker: "Seller", romanized: "Ungalukku enna venum?", tamil: "உங்களுக்கு என்ன வேணும்?", english: "What would you like?" },
            { speaker: "You", romanized: "Oru tea kudunga.", tamil: "ஒரு டீ குடுங்க.", english: "One tea, please.", loan: true },
            { speaker: "Seller", romanized: "Ungalukku sarkkarai venumaa?", tamil: "உங்களுக்கு சர்க்கரை வேணுமா?", english: "Do you want sugar?" },
            { speaker: "You", romanized: "Konjam sarkkarai kudunga.", tamil: "கொஞ்சம் சர்க்கரை குடுங்க.", english: "A little sugar, please.", orders: ["Sarkkarai konjam kudunga."] },
            { speaker: "Seller", romanized: "Ezhu roopaai.", tamil: "ஏழு ரூபாய்.", english: "Seven rupees." },
            { speaker: "You", romanized: "Romba nandri.", tamil: "ரொம்ப நன்றி.", english: "Thank you very much." },
          ],
          replies: [
            { from: 0, wrong: ["Naalaikku mazhai varum.", "Athu romba thooram."] },
            { from: 1, wrong: ["Nee enga irukka?", "Naan nallaa irukken."] },
            { from: 2, wrong: ["Athu romba thooram.", "En peru Arun."] },
            { from: 3, wrong: ["Naan veettula irukken.", "Enakku pasikkuthu."] },
            { from: 4, wrong: ["Enakku venaam.", "Naalaikku paakkalaam."] },
          ],
        },
      },
    ],
  },
];

export const RETIRED_LESSONS = [{ unit: "time", slug: "stories" }];
