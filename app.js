"use strict";
const $ = (id) => document.getElementById(id),
  root = $("root");
function node(tag, text = "", cls = "") {
  const x = document.createElement(tag);
  x.textContent = text;
  x.className = cls;
  return x;
}
const div = (c, ...children) => {
  let el = node("div", "", c);
  el.append(...children);
  return el;
};
function btn(text, fn, cls = "") {
  const b = node("button", text, cls);
  b.type = "button";
  b.onclick = fn;
  return b;
}
function face(n, size = "") {
  const p = node("i", "", "face " + size);
  p.style.backgroundPosition =
    (n % 3) * 50 + "% " + Math.floor(n / 3) * 50 + "%";
  p.role = "img";
  p.setAttribute(
    "aria-label",
    [
      "モカ",
      "笑顔のモカ",
      "ハイタッチ",
      "Leo",
      "モカとLeo",
      "星のお祝い",
      "考えるモカ",
      "紙ぶくろのモカ",
      "宝箱を開けたよ",
    ][n],
  );
  p.dataset.face = n;
  return p;
}
function shuffle(a) {
  a = [...a];
  for (let i = a.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
const pick = (a, n) => shuffle(a).slice(0, n);
const unique = (a) => [...new Set(a)];
const DAY = 86400000,
  intervals = [1, 3, 7, 14, 30];
const today = () => {
  let d = new Date(Date.now());
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0"),
  ].join("-");
};
const modesText = {
  recognize: "英語 → 日本語",
  recall: "日本語 → 英語",
  pair: "ペア探し",
  letters: "文字を並べる",
  spell: "スペルを書く",
  missing: "文字の穴埋め",
  listen: "聞いて意味を選ぶ",
  dictate: "聞いて書く",
  grammar: "文法の穴埋め",
  sentence: "重要例文",
  order: "英文を組み立てる",
  review: "今日の復習",
  errors: "間違い直し",
  boss: "まとめテスト",
  exam: "高校入試の基礎",
  u6: "Unit 6 ・ 比較",
  u7: "Unit 7 ・ 受け身",
  base: "中１・中２の基礎",
};
const areas = {
  forest: [
    "ことばの森",
    "単語を覚える",
    14,
    25,
    24,
    23,
    ["recognize", "recall", "pair"],
  ],
  cave: [
    "文字の洞窟",
    "スペルを練習する",
    37,
    31,
    21,
    22,
    ["letters", "spell", "missing"],
  ],
  lake: ["音の湖", "英語を聞く", 69, 74, 21, 19, ["listen", "dictate"]],
  garden: [
    "文法の花園",
    "文法・例文を学ぶ",
    41,
    76,
    21,
    22,
    ["grammar", "sentence", "order", "u6", "u7", "base"],
  ],
  library: [
    "記憶の図書館",
    "復習・間違い直し",
    49,
    50,
    23,
    20,
    ["review", "errors"],
  ],
  castle: ["魔法のお城", "実力を試す", 66, 23, 20, 21, ["boss", "exam"]],
};
const all = [...words, ...sentences, ...orders];
for (const w of all)
  Object.assign(w, {
    publisher: w.book ? "東京書籍" : null,
    edition: w.book ? 2025 : null,
    chapter: w.unit,
    knowledgeId: "english:" + w.id.replace(/^(line|gap)-/, "pattern-"),
    difficulty: w.group === "exam" ? 3 : w.grade,
    types: w.en
      ? [
          "recognize",
          "recall",
          "pair",
          "spell",
          "listen",
          "dictate",
          "missing",
          ...(!w.en.includes(" ") ? ["letters"] : []),
        ]
      : w.mode
        ? ["order"]
        : ["grammar", "sentence"],
  });
const worlds = {
  english: {
    name: "ことばの王国",
    label: "英語",
    map: "art/map.png",
    areas,
    bank: all,
  },
  math: { name: "数の迷宮", label: "数学" },
  japanese: { name: "文字の里", label: "国語" },
  science: { name: "科学の島", label: "理科" },
  social: { name: "時空の大陸", label: "社会" },
};
const items = new Map();
function register(subject, config) {
  if (
    !config.bank ||
    !config.areas ||
    !config.map ||
    !config.generate ||
    !config.plan
  )
    throw Error("設定が足りません");
  for (const w of config.bank) {
    if (
      items.has(w.id) ||
      w.subject !== subject ||
      !w.knowledgeId ||
      !w.types?.length
    )
      throw Error("問題IDまたは設定を確認してください");
    items.set(w.id, w);
  }
  worlds[subject] = config;
}
register("english", {
  ...worlds.english,
  generate: englishQuestion,
  plan: englishPlan,
});
const by = (id) => items.get(id);
const queryTrial =
  new URLSearchParams(location.search).get("trial") === "1" ||
  location.pathname.split("/").includes("preview-03");
const testSite = location.pathname
  .toLowerCase()
  .split("/")
  .includes("moka-leo-test");
const key = queryTrial
  ? "moka-d-preview"
  : testSite
    ? "moka-d-test"
    : "moka-d-main";
const legacy = queryTrial ? "moka-trial-03" : "moka-demo-v1";
$("env").textContent = queryTrial
  ? "おためし版 ・ "
  : testSite
    ? "テスト版 ・ "
    : "";
let blocked = false,
  raw = null;
function validate(obj) {
  const dict = (v) => v && typeof v === "object" && !Array.isArray(v);
  if (
    !dict(obj) ||
    !dict(obj.records) ||
    ![obj.stars, obj.correct, obj.total].every(
      (x) => Number.isSafeInteger(x) && x >= 0,
    ) ||
    obj.correct > obj.total
  )
    throw Error();
  if (
    obj.history !== undefined &&
    (!Array.isArray(obj.history) ||
      obj.history.some((r) => !Array.isArray(r) || !Number.isFinite(r[0])))
  )
    throw Error();
  for (const r of Object.values(obj.records)) {
    if (!dict(r)) throw Error();
    for (const m of Object.values(r))
      if (
        !dict(m) ||
        !Number.isFinite(m.correct) ||
        !Number.isFinite(m.attempts) ||
        (m.due != null && !Number.isFinite(m.due))
      )
        throw Error();
  }
  if (obj.schema != null && obj.schema !== 4) throw Error();
  if (obj.days !== undefined && !dict(obj.days)) throw Error();
  if (
    obj.prizes !== undefined &&
    (!dict(obj.prizes) ||
      Object.values(obj.prizes).some(
        (a) =>
          !dict(a) ||
          typeof a.label !== "string" ||
          !Number.isInteger(a.icon) ||
          a.icon < 0 ||
          a.icon > 8,
      ))
  )
    throw Error();
  if (obj.days) {
    if (!dict(obj.days)) throw Error();
    for (const d of Object.values(obj.days)) {
      if (
        !dict(d) ||
        !Array.isArray(d.steps) ||
        !d.steps.length ||
        !Array.isArray(d.trail) ||
        !dict(d.zones) ||
        !Array.isArray(d.learned) ||
        !Array.isArray(d.reviewed) ||
        !Array.isArray(d.fixed) ||
        !dict(d.free)
      )
        throw Error();
      if (
        d.trail.some((v) => !v || !Object.hasOwn(areas, v.area)) ||
        ![d.seconds, d.count, d.right, d.run, d.best].every(
          (v) => Number.isFinite(v) && v >= 0,
        )
      )
        throw Error();
      for (const s of [...d.steps, ...Object.values(d.free)]) {
        if (
          !s ||
          !Array.isArray(s.tasks) ||
          !s.tasks.length ||
          !Object.hasOwn(areas, s.area) ||
          !Object.hasOwn(modesText, s.kind)
        )
          throw Error();
        for (const t of s.tasks) {
          if (
            !by(t.id)?.types.includes(t.mode) ||
            (t.result !== undefined && typeof t.result !== "boolean")
          )
            throw Error();
          if (t.question) {
            const q = t.question;
            if (
              !dict(q) ||
              typeof q.q !== "string" ||
              typeof q.a !== "string" ||
              (q.opts && !Array.isArray(q.opts)) ||
              (q.tokens && !Array.isArray(q.tokens))
            )
              throw Error();
          }
          if (
            t.picks &&
            (!Array.isArray(t.picks) ||
              !t.question?.tokens ||
              t.picks.some(
                (i) =>
                  !Number.isInteger(i) ||
                  i < 0 ||
                  i >= t.question.tokens.length,
              ))
          )
            throw Error();
        }
      }
    }
  }
  return obj;
}
function freshState() {
  return { records: {}, stars: 0, total: 0, correct: 0 };
}
function protect() {
  blocked = true;
  $("warning").textContent =
    "記録を保護するため保存を停止しました。別のタブを閉じて読み直すか、学習の記録から復元してください。";
}
function read() {
  try {
    raw = localStorage.getItem(key);
    const source = raw ?? localStorage.getItem(legacy);
    if (source === null) return freshState();
    return validate(JSON.parse(source));
  } catch {
    protect();
    return freshState();
  }
}
const state = read();
state.schema = 4;
state.days ??= {};
state.history ??= [];
state.prizes ??= {};
for (const rec of Object.values(state.records))
  for (const m of Object.values(rec)) {
    m.errors ??= Math.max(0, m.attempts - m.correct);
    m.recovery ??= m.errors > 0 && (m.last === false || !m.delayed);
    m.stage ??= 0;
    if (m.recovery && !m.due) m.due = Date.now();
  }
function save() {
  $("stars").textContent = "★ " + state.stars;
  if (blocked) return;
  try {
    if (localStorage.getItem(key) !== raw) return protect();
    let next = JSON.stringify(state);
    localStorage.setItem(key, next);
    raw = next;
  } catch {
    $("warning").textContent =
      "保存できませんでした。記録を書き出して空き容量をご確認ください。";
  }
}
window.addEventListener("storage", (e) => {
  if ((e.key === key || e.key === null) && localStorage.getItem(key) !== raw)
    protect();
});
const modes = (w) => Object.entries(state.records[w.id] || {});
const weak = (w) => modes(w).some(([, m]) => m.recovery);
const ever = (w) => modes(w).some(([, m]) => m.errors);
const due = (w) => modes(w).some(([, m]) => Date.now() >= (m.due || 0));
const dueList = () =>
  all
    .filter(due)
    .sort(
      (a, b) => Number(weak(b)) - Number(weak(a)) || nextDate(a) - nextDate(b),
    );
const nextDate = (w) => Math.min(...modes(w).map(([, m]) => m.due || 0));
function mastery(w) {
  const r = state.records[w.id] || {};
  const n = ["recognize", "recall", "listen", "spell"].filter(
    (k) => r[k]?.last && !r[k]?.recovery,
  ).length;
  return n + Number(n === 4 && Object.values(r).some((x) => x.delayed));
}
function task(w, mode = "recognize") {
  return {
    id: w.id,
    mode: w.en
      ? mode
      : w.mode === "order"
        ? "order"
        : mode === "sentence"
          ? "sentence"
          : "grammar",
  };
}
function retry(w, errors = false) {
  const best = modes(w)
    .filter(
      ([k, r]) =>
        w.types.includes(k) &&
        (errors ? r.recovery : Date.now() >= (r.due || 0)),
    )
    .sort(
      (a, b) =>
        Number(b[1].recovery) - Number(a[1].recovery) ||
        (a[1].due || 0) - (b[1].due || 0),
    )[0];
  return task(w, best?.[0] || "recall");
}
function englishQuestion(w, mode) {
  if (mode === "order")
    return {
      q: w.q,
      a: w.a,
      note: w.note,
      tokens: shuffle(w.a.replace(/\.$/, "").split(" ")),
    };
  if (!w.en) return { ...w, opts: shuffle(w.opts) };
  let q = { q: w.ja, a: w.en, audio: w.en, note: w.en + " ＝ " + w.ja };
  if (mode === "letters") return { ...q, tokens: shuffle([...w.en]) };
  if (mode === "missing") {
    let i = pick(
        [...w.en]
          .map((c, i) => (/[a-z]/i.test(c) ? i : -1))
          .filter((i) => i >= 0),
        1,
      )[0],
      a = w.en[i];
    return {
      ...q,
      q: w.ja + "　" + w.en.slice(0, i) + "＿" + w.en.slice(i + 1),
      a,
      opts: shuffle([
        a,
        ...pick(
          [..."abcdefghijklmnopqrstuvwxyz"].filter((x) => x !== a),
          3,
        ),
      ]),
    };
  }
  if (mode === "listen" || mode === "dictate") q.q = "音声を聞こう";
  if (mode === "recognize" || mode === "pair") q.q = w.en;
  if (!["spell", "dictate"].includes(mode)) {
    const field = mode === "recall" ? "en" : "ja";
    q.a = w[field];
    q.opts = shuffle([
      q.a,
      ...pick(
        unique(words.map((x) => x[field])).filter((x) => x !== q.a),
        3,
      ),
    ]);
  }
  return q;
}
function generate(t) {
  const w = by(t.id);
  return worlds[w.subject].generate(w, t.mode);
}
function stage(area, kind, tasks) {
  return {
    area,
    kind,
    tasks,
    base: tasks.length,
    subject: by(tasks[0].id).subject,
  };
}
function englishPlan() {
  const route = [],
    dueNow = dueList().slice(0, 5);
  if (dueNow.length)
    route.push(
      stage(
        "library",
        "review",
        dueNow.map((w) => retry(w)),
      ),
    );
  const fresh = (pool) =>
    shuffle(pool).sort(
      (a, b) => Number(!!state.records[a.id]) - Number(!!state.records[b.id]),
    );
  const quota =
    (state.round || 0) % 4 === 1 ? ["base", "base"] : ["base", "exam"];
  const vocab = quota.map((group) =>
    fresh(
      words.filter(
        (w) =>
          w.group === group &&
          !dueNow.includes(w) &&
          !w.en.includes(" ") &&
          w.en.length < 11,
      ),
    ),
  );
  const selected = [vocab[0][0], vocab[1].find((w) => w !== vocab[0][0])];
  // Prefer familiar items for consolidation. Only the two core words count toward new-item slots.
  const extras = shuffle(
    words.filter(
      (w) =>
        !selected.includes(w) && !dueNow.includes(w) && !!state.records[w.id],
    ),
  )
    .sort((a, b) => Number(weak(b)) - Number(weak(a)))
    .slice(0, 2);
  if (extras.length < 2)
    extras.push(
      ...pick(
        words.filter(
          (w) =>
            !extras.includes(w) && !selected.includes(w) && !dueNow.includes(w),
        ),
        2 - extras.length,
      ),
    );
  const set = [...selected, ...extras];
  route.push(
    stage(
      "forest",
      "recognize",
      selected.map((w) => task(w)),
    ),
    stage(
      "forest",
      "pair",
      set.map((w) => task(w, "pair")),
    ),
    stage(
      "cave",
      "letters",
      selected.map((w) => task(w, "letters")),
    ),
    stage(
      "lake",
      "listen",
      set.slice(0, 3).map((w) => task(w, "listen")),
    ),
  );
  const units = [6, 7, (state.round || 0) % 2 ? 7 : 6],
    g = [];
  for (const u of units) {
    let candidates = sentences.filter((w) => w.unit === u && !g.includes(w));
    g.push(
      fresh(candidates.filter((w) => !dueNow.includes(w)))[0] || candidates[0],
    );
  }
  route.push(
    stage(
      "garden",
      "grammar",
      g.map((w) => task(w)),
    ),
  );
  return route;
}
function planSubjects(ids = ["english"]) {
  return ids.flatMap((id) =>
    worlds[id].plan().map((s) => ({ ...s, subject: id })),
  );
}
function newDay() {
  return {
    steps: planSubjects(),
    free: {},
    zones: {},
    trail: [],
    learned: [],
    reviewed: [],
    fixed: [],
    seconds: 0,
    right: 0,
    count: 0,
    best: 0,
    run: 0,
  };
}
let date = today(),
  day = (state.days[date] ??= newDay()),
  session = null,
  view = "",
  lastTick = 0,
  activity = 0;
const complete = (s) => s.tasks.every((t) => t.result !== undefined);
const done = (s) => s.tasks.filter((t) => t.result !== undefined).length;
const progress = () =>
  day.steps.filter(complete).length + "／" + day.steps.length;
const recommended = () => day.steps.find((s) => !complete(s));
function award(id, label, icon = 0) {
  if (Object.hasOwn(state.prizes, id)) return;
  state.prizes[id] = { date, label, icon };
  return label;
}
function rewards() {
  const earned = [];
  for (const [n, label] of [
    [1, "桜のしおり"],
    [10, "湖のしずく"],
    [30, "金の肉球"],
    [100, "星の王冠"],
  ])
    if (state.stars >= n) earned.push(award("star" + n, label, 5));
  for (const n of [10, 30, 50])
    if (day.right >= n)
      earned.push(award(date + "ok" + n, "今日の正解 " + n + "問", 4));
  if (day.fixed.length >= 5)
    earned.push(award(date + "fix", "やり直し名人", 6));
  if (words.filter((w) => mastery(w) === 5).length >= 10)
    earned.push(award("master", "単語マスター 10語", 2));
  for (const u of [6, 7])
    if (
      all
        .filter((w) => w.unit === u)
        .every((w) => modes(w).some(([, r]) => r.last))
    )
      earned.push(award("unit" + u, "Unit " + u + " 自作問題クリア", 1));
  for (const n of [3, 5, 10, 20])
    if (day.best >= n)
      earned.push(
        award(
          "run" + n,
          n + "問連続正解",
          n === 3 ? 2 : n === 5 ? 3 : n === 10 ? 4 : 5,
        ),
      );
  return earned.filter(Boolean);
}
function roll() {
  if (date === today()) return false;
  date = today();
  day = state.days[date] ??= newDay();
  session = null;
  save();
  home();
  return true;
}
function clock(active = false) {
  const now = Date.now();
  if (view === "play" && lastTick && date === today() && now > lastTick)
    day.seconds +=
      Math.max(0, Math.min(now, activity + 45000) - lastTick) / 1000;
  lastTick = view === "play" && !document.hidden ? now : 0;
  if (active) activity = now;
}
for (const e of ["pointerdown", "keydown", "input"])
  document.addEventListener(e, () => clock(true), true);
document.addEventListener("visibilitychange", () => {
  clock();
  if (document.hidden) save();
  else if (!roll()) clock(true);
});
window.addEventListener("pagehide", () => {
  clock();
  save();
});
setInterval(() => {
  if (!document.hidden && !roll() && view === "play") {
    clock();
    save();
  }
}, 15000);
let pan = 0;
function screen(id) {
  if (view === "home" && $("scroll")) pan = $("scroll").scrollLeft;
  clock();
  view = id;
  clock(true);
  window.speechSynthesis?.cancel();
  root.replaceChildren();
  root.className = id;
  $("back").textContent = id === "home" ? "✧ 世界地図" : "‹ 地図へ";
  $("back").onclick = id === "home" ? world : home;
  window.scrollTo(0, 0);
}
function panel(title, sub = "", icon) {
  screen("panel");
  const p = div("paper");
  if (icon != null) p.append(face(icon, "large"));
  p.append(node("h1", title));
  if (sub) p.append(node("p", sub, "sub"));
  root.append(p);
  return p;
}
const zoneName = (k) => areas[k][0];
function visit(area, free) {
  const last = day.trail.at(-1);
  if (last?.area !== area || last?.free !== free)
    day.trail.push({ area, free, at: Date.now() });
  save();
}
// Trail network, in the native 1672 x 941 map coordinates. Shared junctions follow the roads.
const roads = {
  forest: [["west", "M205 192 C195 282 333 251 429 297 Q522 321 570 391"]],
  cave: [["west", "M626 211 C686 271 531 285 570 391"]],
  west: [["square", "M570 391 Q554 438 645 456 T818 480"]],
  library: [["square", "M831 387 Q853 435 818 480"]],
  castle: [
    [
      "square",
      "M1128 157 C1320 231 1234 270 1131 307 Q978 371 1021 423 C1054 469 880 453 818 480",
    ],
  ],
  garden: [
    ["square", "M700 601 Q699 521 818 480"],
    ["start", "M700 601 C778 632 940 693 835 790 L772 839"],
  ],
  lake: [["start", "M1129 647 Q1034 730 957 758 T772 839"]],
  chest: [["start", "M1174 835 Q1013 936 772 839"]],
};
function pathBetween(a, b, seen = []) {
  if (a === b) return [];
  for (const [from, links] of Object.entries(roads))
    for (const [to, d] of links) {
      let dest = from === a ? to : to === a ? from : null;
      if (!dest || seen.includes(dest)) continue;
      const found = pathBetween(dest, b, [...seen, a]);
      if (found) return [{ d, reverse: from !== a }, ...found];
    }
}
function drawTracks() {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", "0 0 1672 941");
  svg.classList.add("tracks");
  const paths = new Map();
  let prev = "start";
  function link(dest, color) {
    for (const road of pathBetween(prev, dest) || []) {
      const types = paths.get(road.d) || {};
      types[color] = road;
      paths.set(road.d, types);
    }
    prev = dest;
  }
  for (const v of day.trail) {
    if (v.free) link(v.area, "blue");
    else if (v.finished) link(v.area, "green");
  }
  const target = recommended()?.area || "chest";
  if (prev === target)
    prev =
      target === "garden" ? "start" : target === "lake" ? "start" : "square";
  link(target, "gold");
  for (const [d, types] of paths) {
    const colors = Object.keys(types);
    colors.forEach((c, i) => {
      const offset = (i - (colors.length - 1) / 2) * 13;
      const line = document.createElementNS(svg.namespaceURI, "path");
      line.setAttribute("d", d);
      line.setAttribute(
        "transform",
        "translate(" + offset + " " + offset + ")",
      );
      line.setAttribute("class", c + (types[c].reverse ? " reverse" : ""));
      const edge = line.cloneNode();
      edge.setAttribute("class", "rim");
      svg.append(edge, line);
      if (c === "gold") {
        const dots = line.cloneNode();
        dots.classList.add("spark");
        svg.append(dots);
      }
    });
  }
  return svg;
}
function zoneStatus(k) {
  const steps = day.steps.filter((s) => s.area === k),
    z = day.zones[k],
    num = steps.reduce((a, s) => a + done(s), 0),
    total = steps.reduce((a, s) => a + s.tasks.length, 0);
  if ((total && num === total) || (!total && z?.finished))
    return z?.right === z?.n && z?.n ? "★ 花まる" : "✓ クリア";
  if (num || z?.n) return "途中 " + (num ? num + " / " + total : z.n + "問");
  if (day.trail.some((v) => v.area === k && v.started)) return "挑戦中";
  if (day.trail.some((v) => v.area === k)) return "訪問済み";
  return "";
}
function home() {
  if (roll()) return;
  session = null;
  screen("home");
  save();
  const next = recommended(),
    n = dueList().length;
  const daily = btn(
    !next
      ? "今日の成果を見る"
      : day.count || day.trail.some((v) => v.started)
        ? "今日の冒険を続ける"
        : "今日の冒険を始める",
    startDaily,
    "primary",
  );
  daily.id = "daily";
  const nav = div(
    "nav",
    daily,
    btn("自由に探検", explore),
    btn("学習の記録", () => report()),
    btn("宝物", treasure),
  );
  const title = div(
    "title",
    node("b", "英語　ことばの王国"),
    node(
      "span",
      "今日の冒険 " +
        progress() +
        "　" +
        (next
          ? "次は " + zoneName(next.area) + " ・ " + modesText[next.kind]
          : "ゴール！"),
    ),
  );
  const land = div("land");
  land.id = "land";
  const img = new Image();
  img.src = worlds.english.map;
  img.alt = "モカとLeoの学びの冒険";
  land.append(img, drawTracks());
  for (const [k, [name, desc, x, y, w, h]] of Object.entries(areas)) {
    const active = k === next?.area,
      b = btn("", () => enter(k), "pin" + (active ? " active" : ""));
    b.id = "pin-" + k;
    b.style.cssText =
      "width:" +
      w +
      "%;height:" +
      h +
      "%;left:" +
      (x - w / 2) +
      "%;top:" +
      (y - h) +
      "%";
    const label = node("strong", name);
    if (k === "cave")
      label.innerHTML = "文字の<ruby>洞窟<rt>どうくつ</rt></ruby>";
    if (k === "library")
      label.innerHTML = "<ruby>記憶<rt>きおく</rt></ruby>の図書館";
    const tag = div(
      "tag",
      label,
      node("small", desc + (k === "library" ? " " + n + "件" : "")),
    );
    if (day.trail.at(-1)?.area === k) {
      const paw = node("i", "", "paw");
      paw.setAttribute("aria-label", "今いる場所");
      for (let i = 0; i < 4; i++) paw.append(node("i"));
      tag.append(paw);
    }
    let status = zoneStatus(k);
    if (active || status)
      tag.prepend(node("em", (active ? "⚑ 次へ " : "") + status));
    b.append(tag);
    land.append(b);
  }
  for (const [text, x, y, w, h, action] of [
    ["モカ", 17, 62, 14, 23, bag],
    ["Leo", 6, 49, 11, 35, leo],
    ["宝箱", 65, 84, 10, 11, treasure],
  ]) {
    const b = btn("", action, "secret");
    b.setAttribute("aria-label", text);
    b.style.cssText =
      "left:" + x + "%;top:" + y + "%;width:" + w + "%;height:" + h + "%";
    if (text === "宝箱" && !next) b.classList.add("shine");
    land.append(b);
  }
  const scroll = div("scroll", land);
  scroll.id = "scroll";
  const legend = div(
    "legend",
    node("span", "✓ 進んだ道", "green"),
    node("span", "⚑ 次の道", "gold"),
    node("span", "‥ 自由な足あと", "blue"),
    node("span", "復習 " + n + "件"),
  );
  root.append(nav, title, scroll, legend);
  scroll.scrollLeft = pan;
  const a = land.querySelector(".active");
  if (
    a &&
    (a.offsetLeft < scroll.scrollLeft ||
      a.offsetLeft + a.offsetWidth > scroll.scrollLeft + scroll.clientWidth)
  )
    scroll.scrollLeft = a.offsetLeft - (scroll.clientWidth - a.offsetWidth) / 2;
  const route = node("details");
  route.append(node("summary", "今日の道のりと足あと"), routeDisplay(day));
  root.append(route);
}
function routeDisplay(d) {
  const box = div("log");
  for (const s of d.steps)
    box.append(
      node(
        "p",
        (complete(s) ? "✓ " : "○ ") +
          zoneName(s.area) +
          " ・ " +
          modesText[s.kind] +
          "　" +
          done(s) +
          "／" +
          s.tasks.length,
      ),
    );
  box.append(
    node(
      "p",
      "足あと　" +
        (d.trail
          .map(
            (v) =>
              zoneName(v.area) +
              (v.free ? "（自由）" : "") +
              (v.finished ? "✓" : ""),
          )
          .join(" → ") || "まだありません"),
    ),
  );
  return box;
}
function explore() {
  const p = panel(
    "自由に探検",
    "好きな場所から始めよう。今日の課題と同じ問題は進みに数えるよ。",
  );
  const row = div("grid");
  for (const [id, [name, desc]] of Object.entries(areas))
    row.append(btn(name + "　" + desc, () => enter(id)));
  p.append(row);
  if (Object.keys(day.free).length)
    p.append(
      node("h2", "続きから"),
      ...Object.entries(day.free).map(([k, s]) =>
        btn(modesText[k] + " " + done(s) + "／" + s.tasks.length, () =>
          launch(s, true),
        ),
      ),
    );
}
function enter(k) {
  if (roll()) return;
  visit(k, true);
  const p = panel(zoneName(k), areas[k][1]),
    r = div("grid");
  for (const m of areas[k][6]) {
    const count =
      m === "review"
        ? dueList().length
        : m === "errors"
          ? all.filter(weak).length
          : null;
    const b = btn(
      modesText[m] +
        (count != null ? "　" + count + "件" : "") +
        (day.free[m] ? " ・ 続き" : ""),
      () => free(k, m),
    );
    b.id = "mode-" + m;
    r.append(b);
  }
  p.append(r);
  if (k === "garden")
    p.append(
      node(
        "p",
        "東京書籍 NEW HORIZON 2（令和7年度版）に合わせた自作問題。単語は一般の基礎練習です。",
        "sub",
      ),
    );
}
function free(k, m) {
  if (roll()) return;
  if (day.free[m]) return launch(day.free[m], true);
  const matching = day.steps.find((s) => s.kind === m && !complete(s));
  let a = [];
  if (matching)
    a = matching.tasks
      .filter((t) => t.result === undefined)
      .map(({ id, mode }) => ({ id, mode }));
  else if (m === "review" || m === "errors")
    a = (m === "review" ? dueList() : shuffle(all.filter(weak)))
      .slice(0, 10)
      .map((w) => retry(w, m === "errors"));
  else if (m === "boss")
    a = [
      ...pick(words, 5).map((w, i) =>
        task(w, ["recognize", "recall", "listen", "spell", "missing"][i]),
      ),
      ...pick(sentences, 2).map((w) => task(w)),
      task(pick(orders, 1)[0]),
    ];
  else if (m === "base" || m === "u6" || m === "u7")
    a = pick(
      all.filter((w) =>
        m === "base" ? w.group === "base" : w.unit === Number(m[1]),
      ),
      8,
    ).map((w) => task(w));
  else if (m === "exam")
    a = pick(
      words.filter((w) => w.group === "exam"),
      5,
    ).map((w) => task(w));
  else if (m === "order" || m === "grammar" || m === "sentence")
    a = pick(m === "order" ? orders : sentences, 5).map((w) => task(w, m));
  else
    a = shuffle(
      words.filter(
        (w) => w.types.includes(m) && (m !== "letters" || w.en.length <= 11),
      ),
    )
      .sort(
        (a, b) => Number(!!state.records[a.id]) - Number(!!state.records[b.id]),
      )
      .slice(0, m === "pair" ? 4 : 5)
      .map((w) => task(w, m));
  if (!a.length) {
    panel("今は該当する問題がないよ", "ほかの場所も探検してみよう。", 0).append(
      btn("自由に探検", explore),
    );
    return;
  }
  const s = stage(k, m, a);
  day.free[m] = s;
  launch(s, true);
}
function startDaily() {
  if (roll()) return;
  const s = recommended();
  if (s) launch(s, false);
  else goal();
}
function launch(s, free) {
  if (roll()) return;
  session = { s, free };
  visit(s.area, free);
  day.trail.at(-1).started = true;
  save();
  play();
}
function pause() {
  if (roll()) return;
  const hold = session?.finished ? null : session;
  panel(
    "ちょっと休憩",
    "ここまでの記録を残したよ。また一緒に続けよう。",
    0,
  ).append(
    btn(
      "続きを始める",
      () => (hold ? launch(hold.s, hold.free) : startDaily()),
      "primary",
    ),
    btn("地図に戻る", home),
  );
  save();
}
function speak(text, rate = 1) {
  const tell = () => {
    if ($("sound")) $("sound").textContent = "音量や消音モードを確認してね。";
  };
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance)
    return tell();
  const u = new SpeechSynthesisUtterance(text);
  u.rate = rate;
  u.lang = "en-US";
  u.onerror = (e) => {
    if (!["interrupted", "canceled"].includes(e.error)) tell();
  };
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}
const pending = (s) => s.tasks.find((t) => t.result === undefined);
function classify(t) {
  let r = state.records[t.id]?.[t.mode];
  return r?.recovery ? "間違い直し" : r ? "復習" : "初めて";
}
function play() {
  if (roll()) return;
  const { s, free } = session,
    t = pending(s);
  if (!t) return transition(s);
  screen("play");
  const q = (t.question ??= generate(t));
  const cls = classify(t);
  const head = div(
    "hud",
    div(
      "line",
      node("b", zoneName(s.area)),
      node("span", modesText[t.mode]),
      btn("休憩", pause),
    ),
    div(
      "line",
      node(
        "span",
        "第" + (done(s) + 1) + "問／" + s.tasks.length + "問　" + cls,
      ),
      node("span", "今日の冒険 " + progress()),
      node("span", "連続 " + day.run + "問"),
    ),
  );
  let bar = node("progress");
  bar.max = s.tasks.length;
  bar.value = done(s);
  bar.id = "progress";
  head.append(bar);
  const card = div("paper"),
    question = node("h1", q.q),
    controls = div("controls"),
    feedback = div("feedback");
  feedback.id = "feedback";
  feedback.setAttribute("role", "status");
  controls.id = "choices";
  const sound = node("small", "", "sub");
  sound.id = "sound";
  root.append(head, card);
  card.append(question, sound, controls, feedback);
  const answer = (v) => grade(t, v, cls);
  if (["listen", "dictate"].includes(t.mode)) {
    const alt = btn("音なしで練習", () => {
      if (roll()) return;
      const altMode = t.mode === "listen" ? "recognize" : "spell";
      t.original = t.mode;
      t.mode = altMode;
      delete t.question;
      save();
      play();
    });
    controls.append(
      div(
        "line",
        btn("▶ ふつう", () => speak(q.audio)),
        btn("▶ ゆっくり", () => speak(q.audio, 0.5)),
        alt,
      ),
    );
    sound.textContent = "音が出ないときは、消音モードや音量を確認してね。";
  }
  if (t.mode === "recognize")
    controls.append(
      div(
        "line",
        btn("▶ 発音", () => speak(q.audio)),
        btn("ヒント", () => (sound.textContent = q.note)),
      ),
    );
  if (q.tokens) {
    const line = div("picked"),
      cards = div("cards"),
      indices = (t.picks ??= []);
    const undo = btn(t.mode === "letters" ? "⌫ 1文字戻す" : "⌫ 1語戻す", () => {
        indices.pop();
        update();
      }),
      clear = btn("↺ やり直す", () => {
        indices.length = 0;
        update();
      }),
      submit = btn("答え合わせ", () => answer(line.textContent), "primary");
    submit.id = "check";
    undo.id = "undo";
    clear.id = "clear";
    function update() {
      line.textContent =
        indices.map((i) => q.tokens[i]).join(t.mode === "letters" ? "" : " ") +
        (indices.length === q.tokens.length && t.mode === "order" ? "." : "");
      [...cards.children].forEach((b, i) => (b.disabled = indices.includes(i)));
      undo.disabled = clear.disabled = !indices.length;
      submit.disabled = indices.length !== q.tokens.length;
      save();
    }
    q.tokens.forEach((token, i) =>
      cards.append(
        btn(token, () => {
          indices.push(i);
          update();
        }),
      ),
    );
    controls.append(line, cards, div("actions", undo, clear, submit));
    update();
  } else if (
    t.mode === "pair" &&
    s.kind === "pair" &&
    s.tasks.filter((x) => x.result === undefined).length > 1
  ) {
    question.textContent = "英語を選んで、日本語とつなごう";
    const pool = s.tasks.filter((x) => x.result === undefined),
      left = shuffle(pool),
      right = shuffle(pool),
      grid = div("grid pairs");
    let first;
    left.forEach((option, i) => {
      const en = btn(by(option.id).en, () => {
        first = option;
        for (const b of grid.children) b.classList.toggle("selected", b === en);
        sound.textContent = "";
      });
      const ja = btn(by(right[i].id).ja, () => {
        if (!first) {
          sound.textContent = "先に英語を選んでね。";
          return;
        }
        first.question ??= generate(first);
        grade(first, by(right[i].id).ja, classify(first));
      });
      grid.append(en, ja);
    });
    controls.append(grid);
  } else if (q.opts) {
    const grid = div("grid answers");
    for (const v of q.opts) grid.append(btn(v, () => answer(v)));
    controls.append(grid);
  } else {
    let f = node("form"),
      inp = node("input"),
      check = btn("答え合わせ", null, "primary");
    inp.id = "answer";
    inp.autocomplete = "off";
    inp.setAttribute("autocorrect", "off");
    inp.autocapitalize = "none";
    inp.spellcheck = false;
    inp.lang = "en";
    inp.placeholder = "英語で入力";
    inp.value = t.draft || "";
    check.type = "submit";
    check.disabled = !inp.value.trim();
    inp.oninput = () => {
      t.draft = inp.value;
      check.disabled = !inp.value.trim();
      save();
    };
    f.onsubmit = (e) => {
      e.preventDefault();
      if (inp.value.trim()) answer(inp.value);
    };
    f.append(inp, check);
    controls.append(f);
  }
  save();
}
function schedule(t, ok) {
  const r = (state.records[t.id] ??= {}),
    m = (r[t.mode] ??= { attempts: 0, correct: 0, stage: 0, errors: 0 }),
    now = Date.now(),
    fixed = m.last === false && ok;
  if (!ok) {
    m.errors++;
    m.recovery = true;
    m.stage = 0;
    m.due = now;
    m.delayed = false;
  } else if (m.recovery) {
    if (!m.stage) {
      m.stage = 1;
      m.due = now + DAY;
    } else if (now >= m.due) {
      m.delayed = true;
      m.stage++;
      if (m.stage > 5) {
        m.recovery = false;
        m.due = now + 30 * DAY;
      } else m.due = now + intervals[m.stage - 1] * DAY;
    }
  } else if (!m.due || now >= m.due) {
    if (m.date && now - Date.parse(m.date) >= DAY) m.delayed = true;
    m.stage = Math.min(m.stage + 1, 5);
    m.due = now + intervals[m.stage - 1] * DAY;
  }
  m.streak = ok ? (m.streak || 0) + 1 : 0;
  m.attempts++;
  m.correct += Number(ok);
  m.last = ok;
  m.date = new Date(now).toISOString();
  return fixed;
}
function mark(s, t, ok) {
  t.result = ok;
  delete t.picks;
  delete t.draft;
  delete t.question;
  if (!ok && !t.retry && s.tasks.length < 25)
    s.tasks.splice(Math.min(s.tasks.length, s.tasks.indexOf(t) + 4), 0, {
      id: t.id,
      mode: t.mode,
      retry: true,
    });
  if (complete(s)) s.finished = true;
}
function grade(t, v, cls) {
  if (
    roll() ||
    view !== "play" ||
    !session ||
    t.result !== undefined ||
    !t.question ||
    !v.trim()
  )
    return;
  const { s, free } = session,
    q = t.question,
    w = by(t.id);
  const ok = v.trim().replace(/\s+/g, " ").toLowerCase() === q.a.toLowerCase(),
    isNew = !state.records[t.id];
  const fixed = schedule(t, ok);
  state.total++;
  day.count++;
  state.correct += +ok;
  state.stars += +ok;
  day.right += +ok;
  day.run = ok ? day.run + 1 : 0;
  day.best = Math.max(day.best, day.run);
  if (w.en) {
    const target = isNew ? day.learned : day.reviewed;
    if (!target.includes(w.id) && !day.learned.includes(w.id))
      target.push(w.id);
  }
  if (fixed && !day.fixed.includes(w.id)) day.fixed.push(w.id);
  const z = (day.zones[s.area] ??= { n: 0, right: 0 });
  z.n++;
  z.right += +ok;
  state.history.push([
    Date.now(),
    t.id,
    t.mode,
    ok,
    cls,
    free ? "自由" : "冒険",
    s.area,
    w.subject,
  ]);
  mark(s, t, ok);
  // Share credit by stable question ID and modality, even when attempted out of order.
  for (const x of [...day.steps, ...Object.values(day.free)]) {
    if (x === s || complete(x)) continue;
    const match = x.tasks.find(
      (a) => a.result === undefined && a.id === t.id && a.mode === t.mode,
    );
    if (match) mark(x, match, ok);
  }
  const awards = rewards();
  for (const [i, x] of day.steps.entries())
    if (complete(x) && !x.claimed) {
      x.claimed = true;
      awards.push(
        award(date + "stage" + i, modesText[x.kind] + " クリア", i % 5),
      );
    }
  for (const [m, x] of Object.entries(day.free))
    if (complete(x)) delete day.free[m];
  if (complete(s)) {
    z.finished = true;
    day.trail.at(-1).finished = true;
  }
  if (!recommended() && !day.goal) {
    day.goal = true;
    state.round = ((state.round || 0) + 1) % 4;
    awards.push(award(date + "goal", "今日の宝箱", 8));
  }
  save();
  $("progress").value = done(s);
  for (const b of root.querySelectorAll("#choices button,#choices input")) {
    b.disabled = true;
    if (b.textContent === q.a) b.classList.add("good");
    else if (b.textContent === v) b.classList.add("pickedWrong");
  }
  const f = $("feedback");
  let n = day.run,
    icon = !ok
      ? 6
      : n >= 20
        ? 5
        : n >= 10 || fixed
          ? 4
          : n >= 5
            ? 3
            : n >= 3
              ? 2
              : n === 2
                ? 1
                : 0;
  const praise = !ok
    ? "ゆっくりで大丈夫だよ。"
    : fixed
      ? "できたね！ 前より成長したよ！"
      : n >= 20
        ? "★ " + n + "問連続！ ふたりでお祝い！"
        : n >= 10
          ? n + "問連続正解！ お見事！"
          : n >= 5
            ? "Leo：やったね！ " + n + "問連続！"
            : n >= 3
              ? n + "問連続正解！ すごい！"
              : n === 2
                ? "その調子！"
                : "いい調子！";
  const box = div(
    "message",
    node("b", praise),
    node("p", (ok ? "正解！ " : "答えは " + q.a + "　") + q.note),
  );
  if (awards.filter(Boolean).length)
    box.append(node("small", "✦ " + awards.filter(Boolean).join(" ・ ")));
  if (complete(s)) session.finished = true;
  const next = btn(
    complete(s) ? "成果を見る" : "次の問題へ",
    () => {
      if (roll()) return;
      if (complete(s)) transition(s);
      else play();
    },
    "primary",
  );
  next.id = "next";
  f.append(
    div("reaction" + (n >= 20 ? " sparkle" : ""), face(icon), box),
    div(
      "actions",
      ...(q.audio ? [btn("▶ 発音", () => speak(q.audio))] : []),
      next,
    ),
  );
  root.querySelector(".hud .line:nth-child(2) span:last-child").textContent =
    "連続 " + n + "問";
  root.querySelector(".hud .line:nth-child(2) span:nth-child(2)").textContent =
    "今日の冒険 " + progress();
  next.scrollIntoView({ block: "nearest" });
}
function transition(s) {
  const next = recommended();
  session = null;
  const p = panel(
    zoneName(s.area) + " ・ " + modesText[s.kind] + "クリア！",
    s.tasks.length +
      "問中 " +
      s.tasks.filter((t) => t.result).length +
      "問正解！",
    s.area === "forest" ? 3 : 4,
  );
  p.append(
    node("b", "よくがんばったね！　今日の冒険 " + progress()),
    node(
      "h2",
      next
        ? "次は、" + zoneName(next.area) + "へ！"
        : "ゴール！ 宝箱が開いたよ",
    ),
  );
  p.append(
    node(
      "p",
      next
        ? {
            review: "忘れかけた問題をもう一度解こう。",
            recognize: "英語を見て、意味を選ぼう。",
            pair: "覚えた単語と日本語をつなごう。",
            letters: "文字を並べて単語を作ってみよう。",
            listen: "音を聞いて、意味を選ぼう。",
            grammar: "例文の空欄に合う言葉を選ぼう。",
          }[next.kind] || areas[next.area][1]
        : "ふたりと一緒に今日の成果を見よう。",
    ),
    div(
      "actions",
      btn(next ? "次の冒険へ" : "今日の成果へ", startDaily, "primary"),
      btn("ちょっと休憩", pause),
      btn("地図に戻る", home),
    ),
  );
}
function stats(d) {
  const grid = div("metrics");
  for (const [label, v] of [
    [
      "学習時間",
      Math.floor(d.seconds / 60) + "分 " + Math.floor(d.seconds % 60) + "秒",
    ],
    ["新しく学んだ単語", d.learned.length + "語"],
    ["復習した単語", d.reviewed.length + "語"],
    ["正解数", d.right + "／" + d.count],
    ["間違いを直した問題", d.fixed.length + "問"],
    ["最高連続正解", d.best + "問"],
    ["獲得した星", "★ " + d.right],
  ])
    grid.append(div("", node("small", label), node("b", v)));
  return grid;
}
function goal() {
  const p = panel(
    "今日の冒険クリア！",
    "モカとLeoが宝箱を開けたよ。今日も一緒に歩いてくれてありがとう！",
    8,
  );
  p.append(
    stats(day),
    div(
      "actions",
      btn("宝物を見る", treasure, "primary"),
      btn("自由に探検", explore),
      btn("地図に戻る", home),
    ),
  );
}
function leo() {
  panel(
    "Leo とひと休み",
    "モカのそばに紙ぶくろがあるみたい。地図でモカにタッチしてみて！",
    3,
  ).append(btn("地図に戻る", home));
}
function bag() {
  award("bag", "紙ぶくろのモカ", 7);
  save();
  panel("見つかっちゃった！", "ひみつの紙ぶくろを宝物に入れたよ。", 7).append(
    btn("宝物を見る", treasure),
  );
}
function treasure() {
  rewards();
  save();
  const p = panel(
    "ふたりの宝物",
    "星は使わずに集められるよ。絵をタップして大きく見てみよう。　★ " +
      state.stars,
  );
  const cards = div("grid collection");
  const list = new Map();
  for (const a of Object.values(state.prizes))
    list.set(a.label, { ...a, count: (list.get(a.label)?.count || 0) + 1 });
  for (const a of list.values()) {
    const b = btn("", () => {
      panel(a.label, a.date + "　獲得 " + a.count + "回", a.icon).append(
        btn("宝物に戻る", treasure),
      );
    });
    b.append(
      face(a.icon),
      node("span", a.label + (a.count > 1 ? " ×" + a.count : "")),
    );
    cards.append(b);
  }
  p.append(cards, node("h2", "これからのお楽しみ"));
  for (const [id, title] of [
    ["star1", "星を1個集める"],
    ["star10", "星を10個集める"],
    ["star30", "星を30個集める"],
    ["star100", "星を100個集める"],
    ["run3", "3問連続"],
    ["run5", "5問連続でLeoが登場"],
    ["run10", "10問連続"],
    ["run20", "20問連続で特別な絵"],
    ["master", "10語を星5つにする"],
    ["unit6", "Unit 6 の全問題を正解"],
    ["unit7", "Unit 7 の全問題を正解"],
    ["bag", "地図にいるモカを探そう"],
    [date + "goal", "今日の冒険をクリア"],
    [date + "fix", "今日5問の間違いを直す"],
    ...[10, 30, 50].map((n) => [date + "ok" + n, "今日" + n + "問正解"]),
  ])
    if (!state.prizes[id]) p.append(node("span", "◇ " + title, "chip"));
  p.append(div("actions", btn("地図に戻る", home)));
}
function world() {
  const p = panel("ワールドマップ", "モカとLeoと、学びの世界へ。");
  const row = div("grid world");
  for (const [id, c] of Object.entries(worlds)) {
    const b = btn("", home);
    b.append(node("small", c.label), node("b", c.name));
    if (!c.bank) {
      b.disabled = true;
      b.append(node("span", "☁ 準備中"));
    }
    row.append(b);
  }
  const b = btn("", () =>
    panel("モカとLeoの家", "おかえり！ 今日の思い出を見てみよう。", 4).append(
      btn("宝物", treasure),
      btn("学習の記録", () => report()),
    ),
  );
  b.append(face(4), node("b", "モカとLeoの家"));
  row.append(b);
  p.append(row);
}
function historyView() {
  const p = panel(
      "日ごとの記録",
      "日付をタップすると、その日の足あとが見られるよ。",
    ),
    history = {};
  for (const [time, , , ok] of state.history) {
    const d = new Date(time);
    const k = [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, "0"),
      String(d.getDate()).padStart(2, "0"),
    ].join("-");
    const a = (history[k] ??= [0, 0]);
    a[0]++;
    a[1] += +ok;
  }
  for (const k of unique([...Object.keys(state.days), ...Object.keys(history)])
    .sort()
    .reverse()) {
    const d = state.days[k],
      row = node("details"),
      [cnt, right] = history[k] || [0, 0];
    row.append(
      node(
        "summary",
        k + "　" + cnt + "問中 " + right + "問正解" + (d?.goal ? "　★" : ""),
      ),
    );
    if (d) row.append(stats(d), routeDisplay(d));
    else row.append(node("p", "この日の足あとは記録されていません。"));
    p.append(row);
  }
  p.append(btn("学習の記録", () => report()));
}
function backup() {
  const a = node("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(state)], { type: "application/json" }),
  );
  a.download = key + "-" + date + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
function restore(text) {
  try {
    const obj = validate(JSON.parse(text));

    if (
      !confirm(
        "星 " +
          obj.stars +
          "個、解答 " +
          obj.total +
          "問の記録に入れ替えますか？ 今の記録は直前の控えに残ります。",
      )
    )
      return;
    const prev = localStorage.getItem(key);
    if (prev != null) localStorage.setItem(key + "-undo", prev);
    localStorage.setItem(key, JSON.stringify(obj));
    location.reload();
  } catch {
    alert("復元できません。ファイルの内容と空き容量を確認してください。");
  }
}
function report(filter = "all") {
  const p = panel(
    "学習の記録",
    "★ " +
      state.stars +
      "　全 " +
      state.total +
      "問　正解率 " +
      (state.total ? Math.round((state.correct / state.total) * 100) : 0) +
      "%　復習 " +
      dueList().length +
      "件　苦手 " +
      all.filter(weak).length +
      "件",
  );
  const row = div("actions");
  const counts = {};
  for (const h of state.history)
    if (h[4]) counts[h[4]] = (counts[h[4]] || 0) + 1;
  p.append(
    node(
      "p",
      "V0.3d から　初めて " +
        (counts["初めて"] || 0) +
        "問 ・ 復習 " +
        (counts["復習"] || 0) +
        "問 ・ 間違い直し " +
        (counts["間違い直し"] || 0) +
        "問",
      "sub",
    ),
  );
  const filters = {
    all: ["すべて", () => true],
    due: ["今日の復習", due],
    weak: ["克服中", weak],
    ever: ["間違えたことがある", ever],
    master: ["習得済み", (w) => w.en && mastery(w) === 5],
  };
  for (const [id, [name]] of Object.entries(filters))
    row.append(btn(name, () => report(id), id === filter ? "selected" : ""));
  const file = node("input");
  file.type = "file";
  file.accept = ".json,application/json";
  file.hidden = true;
  file.onchange = async () => {
    if (file.files[0]) restore(await file.files[0].text());
    file.value = "";
  };
  const box = node("details");
  box.append(
    node("summary", "記録のバックアップと復元"),
    file,
    btn("記録を書き出す", backup),
    btn("ファイルから復元", () => file.click()),
    btn("入れ替え前に戻す", () => restore(localStorage.getItem(key + "-undo"))),
  );
  if (testSite || queryTrial)
    box.append(
      btn("テスト記録を消去", () => {
        if (confirm("テスト記録だけを初期化しますか？"))
          restore(JSON.stringify(freshState()));
      }),
    );
  p.append(btn("日ごとの記録", historyView), box, row);
  const results = all.filter((w) => modes(w).length && filters[filter][1](w));
  for (const w of results) {
    const d = node("details"),
      errors = modes(w).reduce((n, [, r]) => n + r.errors, 0);
    d.append(
      node(
        "summary",
        (w.en ? w.en + " ＝ " + w.ja : w.q) +
          "　" +
          (w.en ? "★".repeat(mastery(w)) + "☆".repeat(5 - mastery(w)) : "") +
          "　累計ミス " +
          errors +
          "回　" +
          (due(w)
            ? "今日復習"
            : new Date(nextDate(w)).toLocaleDateString("ja-JP") + " 以降"),
      ),
    );
    for (const [m, r] of modes(w))
      d.append(
        node(
          "p",
          (modesText[m] || m) +
            "　正解 " +
            r.correct +
            "／" +
            r.attempts +
            "　" +
            (r.recovery ? "克服中" : "") +
            "　次回 " +
            new Date(r.due || 0).toLocaleDateString("ja-JP"),
        ),
      );
    p.append(d);
  }
  if (!results.length) p.append(node("p", "該当する項目はありません。"));
}
home();
