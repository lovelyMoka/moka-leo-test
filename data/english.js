const words = [
  { id: "demo-w0", en: "beautiful", ja: "美しい" },
  { id: "demo-w1", en: "different", ja: "異なる" },
  { id: "demo-w2", en: "important", ja: "大切な" },
  { id: "demo-w3", en: "popular", ja: "人気のある" },
  { id: "demo-w4", en: "easy", ja: "簡単な" },
  { id: "demo-w5", en: "difficult", ja: "難しい" },
  { id: "demo-w6", en: "interesting", ja: "おもしろい" },
  { id: "demo-w7", en: "big", ja: "大きい" },
  { id: "demo-w8", en: "small", ja: "小さい" },
  { id: "demo-w9", en: "fast", ja: "速い" },
  { id: "demo-w10", en: "slow", ja: "遅い" },
  { id: "demo-w11", en: "together", ja: "一緒に" },
  { id: "demo-w12", en: "visit", ja: "訪れる" },
  { id: "demo-w13", en: "learn", ja: "学ぶ" },
  { id: "demo-w14", en: "choose", ja: "選ぶ" },
  { id: "demo-w15", en: "remember", ja: "覚えている" },
  { id: "demo-w16", en: "each", ja: "それぞれの" },
  { id: "demo-w17", en: "activity", ja: "活動" },
  { id: "demo-w18", en: "volunteer", ja: "ボランティア" },
  { id: "demo-w19", en: "join", ja: "参加する" },
  { id: "demo-w20", en: "spend", ja: "過ごす" },
  { id: "demo-w21", en: "surprised", ja: "驚いた" },
  { id: "demo-w22", en: "similar", ja: "似ている" },
  { id: "demo-w23", en: "become", ja: "〜になる" },
  { id: "demo-w24", en: "compare", ja: "比べる" },
  { id: "demo-w25", en: "than", ja: "〜より" },
  { id: "demo-w26", en: "most", ja: "最も" },
  { id: "demo-w27", en: "useful", ja: "役に立つ" },
  { id: "demo-w28", en: "large", ja: "広い・大きな" },
  { id: "demo-w29", en: "heavy", ja: "重い" },
  { id: "demo-w30", en: "light", ja: "軽い" },
  { id: "demo-w31", en: "young", ja: "若い" },
  { id: "demo-w32", en: "old", ja: "古い" },
  { id: "demo-w33", en: "early", ja: "早く" },
  { id: "demo-w34", en: "late", ja: "遅く" },
  { id: "demo-w35", en: "careful", ja: "注意深い" },
  { id: "demo-w36", en: "famous", ja: "有名な" },
  { id: "demo-w37", en: "practice", ja: "練習する" },
  { id: "demo-w38", en: "finish", ja: "終える" },
  { id: "demo-w39", en: "start", ja: "始める" },
  { id: "demo-w40", en: "help", ja: "助ける" },
  { id: "demo-w41", en: "need", ja: "必要とする" },
  { id: "demo-w42", en: "find", ja: "見つける" },
  { id: "demo-w43", en: "make", ja: "作る" },
  { id: "demo-w44", en: "bring", ja: "持ってくる" },
  { id: "demo-w45", en: "take", ja: "取る" },
];
const sentences = [
  {
    id: "demo-s1",
    q: "Leo is ___ than Moka.",
    a: "bigger",
    opts: ["big", "biggest", "bigger", "more big"],
    note: "比較級：big → bigger。than は「〜より」。",
  },
  {
    id: "demo-s2",
    q: "This book is ___ interesting than that one.",
    a: "more",
    opts: ["most", "more", "much", "many"],
    note: "長い形容詞の比較級は more + 形容詞。",
  },
  {
    id: "demo-s3",
    q: "Moka is the ___ cat in my family.",
    a: "cutest",
    opts: ["cute", "cuter", "cutest", "more cute"],
    note: "最上級：the + cutest。「一番かわいい」。",
  },
  {
    id: "demo-s4",
    q: "I want ___ English.",
    a: "to learn",
    opts: ["learn", "to learn", "learned", "to learning"],
    note: "want to + 動詞の原形。「〜したい」。",
  },
];
sentences.push(
  {
    id: "s5",
    q: "This bag is ___ than mine.",
    a: "heavier",
    opts: ["heavy", "heavier", "heaviest", "more heavy"],
    note: "heavy の y を i に変えて er を付ける。",
  },
  {
    id: "s6",
    q: "She enjoys ___ books.",
    a: "reading",
    opts: ["read", "reading", "to reading", "reads"],
    note: "enjoy の後ろは動詞の ing 形。",
  },
  {
    id: "s7",
    q: "I have ___ my homework.",
    a: "to finish",
    opts: ["finish", "to finish", "finishing", "finished to"],
    note: "have to + 動詞の原形：〜しなければならない。",
  },
  {
    id: "s8",
    q: "This picture was ___ by my sister.",
    a: "drawn",
    opts: ["draw", "drawing", "drawn", "drew"],
    note: "受け身：be 動詞 + 過去分詞。",
  },
);
const orders = [
  {
    id: "order1",
    q: "レオはモカより大きい。",
    a: "Leo is bigger than Moka.",
    note: "比較級 + than",
    mode: "order",
  },
  {
    id: "order2",
    q: "私は英語を学びたい。",
    a: "I want to learn English.",
    note: "want to + 動詞の原形",
    mode: "order",
  },
];
for (const w of words)
  if (
    [
      "choose",
      "remember",
      "compare",
      "important",
      "different",
      "useful",
    ].includes(w.en)
  )
    w.group = "exam";
function addWords(group, grade, rows) {
  for (const row of rows.split("|")) {
    const [en, ja] = row.split(":");
    words.push({
      id: "en-" + en.replaceAll(" ", "-"),
      en,
      ja,
      grade,
      group,
      topic: en.includes(" ")
        ? "熟語"
        : group === "exam"
          ? "入試基礎"
          : "基本語",
    });
  }
}
addWords(
  "base",
  1,
  "always:いつも|usually:たいてい|often:よく・しばしば|sometimes:ときどき|never:一度も〜ない|before:〜の前に|after:〜の後に|during:〜の間に|between:〜の間に（２つのもの）|under:〜の下に|near:〜の近くに|busy:忙しい|hungry:おなかがすいた|tired:疲れた|yesterday:昨日|tomorrow:明日|because:なぜなら|where:どこに|when:いつ|whose:だれの|which:どちらの|why:なぜ|write:書く|speak:話す|teach:教える|buy:買う|think:考える|know:知っている|give:与える|leave:出発する|arrive:到着する|get up:起きる|look at:〜を見る|listen to:〜を聞く|wait for:〜を待つ|a lot of:たくさんの|be good at:〜が得意だ|go to bed:寝る",
);
addWords(
  "base",
  2,
  "tall:背が高い|short:短い|long:長い|strong:強い|warm:暖かい|cold:寒い|wide:幅が広い|high:高い（高さ）|deep:深い|expensive:値段が高い|cheap:安い|safe:安全な|dangerous:危険な|build:建てる|grow:育つ|sell:売る|use:使う|protect:守る|castle:城|bridge:橋|world:世界|history:歴史|language:言語|as soon as:〜するとすぐに|more than:〜を超えて|as many as:〜もの数の|be made of:〜でできている（材料）|be known for:〜で知られている|have to:〜しなければならない|want to:〜したい|look for:〜を探す|take care of:〜の世話をする|be interested in:〜に興味がある",
);
addWords(
  "exam",
  2,
  "environment:環境|experience:経験|future:未来|information:情報|reason:理由|problem:問題|example:例|culture:文化|society:社会|opinion:意見|decide:決める|understand:理解する|continue:続ける|explain:説明する|improve:改善する|believe:信じる|change:変える|receive:受け取る|necessary:必要な|possible:可能な|especially:特に|however:しかしながら|without:〜なしで|for example:例えば|each other:お互いに|all over the world:世界中で|in order to:〜するために|according to:〜によると|thanks to:〜のおかげで|such as:〜のような（例を挙げる）",
);
function line(id, unit, ja, q, choices, note) {
  const opts = choices.split("|"),
    a = opts[0];
  sentences.push({ id: "gap-" + id, unit, q: ja + "　" + q, a, opts, note });
  if (q.endsWith("."))
    orders.push({
      id: "line-" + id,
      unit,
      q: ja,
      a: q.replace("___", a),
      mode: "order",
      note,
    });
}
line(
  "tall",
  6,
  "ケンは兄より背が高い。",
  "Ken is ___ than his brother.",
  "taller|tall|tallest|the tallest",
  "２人を比べるときは taller than。",
);
line(
  "lake",
  6,
  "これは日本で一番深い湖です。",
  "This is the ___ lake in Japan.",
  "deepest|deeper|deep|more deep",
  "一番深い → the deepest",
);
line(
  "same",
  6,
  "この橋はあの橋と同じくらい長い。",
  "This bridge is as ___ as that one.",
  "long|longer|longest|length",
  "as と as の間は元の形。",
);
line(
  "better",
  6,
  "私は冬より春が好きです。",
  "I like spring ___ than winter.",
  "better|best|good|well",
  "like A better than B で「BよりAが好き」。",
);
line(
  "best",
  6,
  "どの季節が一番好きですか。",
  "Which season do you like ___?",
  "best|better than|good|the better",
  "３つ以上から一番好きなものを聞くときは best。",
);
line(
  "most",
  6,
  "これは町で一番人気のある店です。",
  "This is the ___ popular shop in town.",
  "most|more|many|much",
  "popular の最上級（さいじょうきゅう）は the most popular。",
);
line(
  "hot",
  6,
  "今日は昨日より暑い。",
  "Today is ___ than yesterday.",
  "hotter|hot|hottest|hoter",
  "hot は t を重ねて hotter。",
);
line(
  "price",
  6,
  "このかばんは私のより高い。",
  "This bag is ___ expensive than mine.",
  "more|most|many|very",
  "expensive の前に more を置こう。",
);
line(
  "pass",
  7,
  "この町では英語が話されています。",
  "English is ___ in this town.",
  "spoken|speak|spoke|speaking",
  "受け身は be 動詞＋過去分詞（かこぶんし）。speak → spoke → spoken",
);
line(
  "bridge",
  7,
  "この橋は昨年建てられました。",
  "This bridge ___ built last year.",
  "was|is|were|are",
  "過去のこと。主語は単数なので was built。",
);
line(
  "books",
  7,
  "これらの本は多くの人に読まれています。",
  "These books ___ read by many people.",
  "are|is|am|be",
  "複数の主語には are。read の過去分詞の発音は「レッド」。",
);
line(
  "by",
  7,
  "この歌は姉が書いたものです。",
  "This song was written ___ my sister.",
  "by|at|into|under",
  "だれがしたかを by で表すよ。",
);
line(
  "can",
  7,
  "この部屋は使うことができます。",
  "This room can ___ used.",
  "be|is|was|being",
  "can の後は原形。can be ＋過去分詞。",
);
line(
  "wash",
  7,
  "この車は毎日洗われますか。",
  "___ this car washed every day?",
  "Is|Are|Do|Does",
  "受け身の疑問文は be 動詞を前へ。",
);
line(
  "made",
  7,
  "この机は木でできています。",
  "This desk is ___ of wood.",
  "made|make|makes|making",
  "be made of は材料を表すよ。",
);
line(
  "must",
  7,
  "この森は守られなければならない。",
  "This forest must be ___.",
  "protected|protect|protects|protecting",
  "must be の後には過去分詞。",
);
line(
  "third",
  null,
  "妹は毎日ピアノを弾きます。",
  "My sister ___ the piano every day.",
  "plays|play|playing|to play",
  "現在の習慣。主語が三人称単数なので plays。",
);
line(
  "did",
  null,
  "昨日学校へ行きましたか。",
  "Did you ___ to school yesterday?",
  "go|went|goes|going",
  "Did の後には動詞の原形。",
);
line(
  "now",
  null,
  "モカは今寝ています。",
  "Moka is ___ now.",
  "sleeping|sleep|sleeps|slept",
  "進行形は be 動詞＋動詞の ing 形。",
);
line(
  "canrun",
  null,
  "レオは速く走れます。",
  "Leo can ___ fast.",
  "run|runs|running|ran",
  "can の後は動詞の原形。",
);
line(
  "there",
  null,
  "机の上に２冊の本があります。",
  "There ___ two books on the desk.",
  "are|is|am|be",
  "two books は複数。",
);
line(
  "past",
  null,
  "私たちは昨日公園に行きました。",
  "We ___ to the park yesterday.",
  "went|go|goes|going",
  "go の過去形は went。",
);
line(
  "plan",
  null,
  "私は京都を訪れる予定です。",
  "I plan ___ Kyoto.",
  "to visit|visit|visits|visited",
  "plan to ＋動詞の原形。",
);
line(
  "if",
  null,
  "雨が降ったら家にいます。",
  "If it ___, I will stay home.",
  "rains|rain|raining|to rain",
  "条件を表す if の中は未来のことも現在形。",
);
for (const item of [...words, ...sentences, ...orders]) {
  const unit =
    item.unit ||
    (["demo-s1", "demo-s2", "demo-s3", "s5", "order1"].includes(item.id)
      ? 6
      : item.id === "s8"
        ? 7
        : null);
  Object.assign(item, {
    subject: "english",
    grade:
      item.grade ||
      ([
        "gap-third",
        "gap-did",
        "gap-now",
        "gap-canrun",
        "gap-there",
        "gap-past",
      ].includes(item.id.replace("line-", "gap-"))
        ? 1
        : 2),
    unit,
    book: unit ? "東京書籍 NEW HORIZON English Course 2 (2025)" : null,
    topic:
      item.topic ||
      (unit === 6
        ? "比較"
        : unit === 7
          ? "受け身"
          : item.en
            ? "基礎語彙"
            : "基本文"),
    group: item.group || (unit ? "unit" : "base"),
    source: unit ? "単元対応の自作問題" : "一般基礎",
  });
}
