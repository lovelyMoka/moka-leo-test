"use strict";
const $ = (id) => document.getElementById(id);
const areas = [
  ["recognize", "🌳", "ことばの森"],
  ["recall", "🌉", "ペアの橋"],
  ["listen", "💧", "音の湖"],
  ["spell", "💎", "文字の洞窟"],
  ["sentence", "🏘️", "例文の街"],
  ["grammar", "🌷", "文法の花園"],
  ["review", "📚", "記憶の図書館"],
  ["errors", "🍂", "忘れられた森"],
  ["boss", "🏰", "魔法のお城"],
  ["order", "🗝️", "英作文の塔"],
];
// Preview directories never write to the regular learning record.
const trial =
  location.pathname.split("/").includes("preview-03") ||
  new URLSearchParams(location.search).get("trial") === "1";
const storageKey = trial ? "moka-trial-03" : "moka-demo-v1";
if (trial)
  $("warning").textContent = "おためし版 ・ いつもの記録とは別に保存します";
let blocked = false;
let state = { stars: 0, records: {}, total: 0, correct: 0 },
  queue = [],
  pos = 0,
  locked = false,
  current,
  sessionCorrect = 0;
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved) {
    if (
      !saved.records ||
      typeof saved.records !== "object" ||
      Array.isArray(saved.records) ||
      Object.values(saved.records).some(
        (r) =>
          !r ||
          typeof r !== "object" ||
          Object.values(r).some((m) => !m || typeof m !== "object"),
      ) ||
      (saved.history && !Array.isArray(saved.history))
    )
      throw Error();
    state = { ...state, ...saved };
  }
} catch (e) {
  blocked = true;
  $("warning").textContent = "記録を読み込めないため保存を停止しました。";
}
function save() {
  if (blocked) return;
  try {
    localStorage.setItem(storageKey, JSON.stringify(state));
  } catch (e) {
    $("warning").textContent = "この環境では記録を保存できません。";
  }
  $("stars").textContent = "⭐ " + state.stars;
}
function shuffle(a) {
  a = a.slice();
  for (let i = a.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
function show(id) {
  window.scrollTo(0, 0);
  if (id === "map") refresh();
  if (window.speechSynthesis) speechSynthesis.cancel();
  for (const x of ["map", "play", "report"])
    $(x).classList.toggle("hidden", x !== id);
}
function btn(label, fn) {
  let b = document.createElement("button");
  b.textContent = label;
  b.onclick = fn;
  return b;
}
function speak(t, rate = 1) {
  if (!window.speechSynthesis || !window.SpeechSynthesisUtterance) {
    $("feedback").textContent = "この端末では音声を利用できません。";
    return;
  }
  let u = new SpeechSynthesisUtterance(t);
  u.lang = "en-US";
  u.rate = rate;
  u.onerror = (e) => {
    if (!["canceled", "interrupted"].includes(e.error) && !locked)
      $("feedback").textContent = "音声が使えません。音量を確認してね。";
  };
  speechSynthesis.cancel();
  speechSynthesis.speak(u);
}
function wordQ(w, mode) {
  let reverse = mode === "recall" || mode === "spell" || mode === "listen";
  let answer = mode === "listen" ? w.ja : reverse ? w.en : w.ja;
  let field = mode === "listen" || !reverse ? "ja" : "en";
  if (mode === "letters")
    return {
      id: w.id,
      mode,
      q: w.ja,
      a: w.en,
      tokens: shuffle([...w.en]),
      note: w.en + " ＝ " + w.ja,
    };
  return {
    id: w.id,
    mode,
    q: mode === "listen" ? "🔊 音声を聞こう" : reverse ? w.ja : w.en,
    a: answer,
    opts:
      mode === "spell"
        ? null
        : shuffle([
            answer,
            ...shuffle(words.filter((x) => x.id !== w.id))
              .slice(0, 3)
              .map((x) => x[field]),
          ]),
    audio: w.en,
    note: w.en + " ＝ " + w.ja,
  };
}
function sentenceQ(s, mode) {
  return { ...s, mode, opts: shuffle(s.opts) };
}
const DAY = 86400000,
  intervals = [1, 3, 7, 14, 30];

const all = [...words, ...sentences, ...orders];
for (const rec of Object.values(state.records))
  for (const m of Object.values(rec)) {
    if (m.errors === undefined)
      m.errors = Math.max(0, (m.attempts || 0) - (m.correct || 0));
    if (m.recovery === undefined)
      m.recovery = m.errors > 0 && (m.last === false || !m.delayed);
    if (m.stage === undefined) m.stage = 0;
    if (m.recovery && !m.due) m.due = Date.now();
  }
function modes(w) {
  return Object.entries(state.records[w.id] || {});
}
function weak(w) {
  return all.filter((x) => modes(x).some(([k, r]) => r.recovery));
}
function due(w) {
  return modes(w).some(([k, r]) => Date.now() >= (r.due || 0));
}
function retry(w, errorsOnly = false) {
  let entries = modes(w)
    .filter(([, r]) => (errorsOnly ? r.recovery : Date.now() >= (r.due || 0)))
    .sort(
      (a, b) =>
        Number(b[1].recovery) - Number(a[1].recovery) ||
        (a[1].due || 0) - (b[1].due || 0),
    );
  let m = entries[0]?.[0] || "recall";
  return w.en
    ? wordQ(w, m)
    : w.mode === "order"
      ? { ...w, tokens: shuffle(w.a.replace(/\.$/, "").split(" ")) }
      : sentenceQ(w, m);
}
function mastery(w) {
  let r = state.records[w.id] || {};
  return Math.min(
    5,
    ["recognize", "recall", "listen", "spell"].filter(
      (k) => r[k]?.last && !r[k]?.recovery,
    ).length +
      Number(
        ["recognize", "recall", "listen", "spell"].every(
          (k) => r[k]?.last && !r[k]?.recovery,
        ) && Object.values(r).some((x) => x.delayed),
      ),
  );
}
function start(q) {
  if (!q.length)
    return menu("今は復習する問題がないよ", [
      ["ことばの森へ", () => go("recognize")],
    ]);
  $("notice").textContent = "";
  queue = q;
  pos = 0;
  sessionCorrect = 0;
  show("play");
  render();
}
function render() {
  window.scrollTo(0, 0);
  locked = false;
  current = queue[pos];
  $("area").textContent =
    (areas.find((a) => a[0] === current.mode) || [])[2] || "冒険";
  $("progress").max = queue.length;
  $("progress").value = pos;
  $("instruction").textContent =
    pos +
    1 +
    " / " +
    queue.length +
    "　" +
    (current.mode === "order"
      ? "単語を順番に並べよう"
      : current.mode === "spell"
        ? "英単語を書こう"
        : current.mode === "listen"
          ? "聞こえた単語の意味を選ぼう"
          : current.mode === "sentence" || current.mode === "grammar"
            ? "空欄に入る言葉を選ぼう"
            : "正しい答えを選ぼう");
  $("question").textContent = current.q;
  $("choices").replaceChildren();
  $("feedback").textContent = "";
  $("petfeedback").textContent = "";
  $("next").classList.add("hidden");
  $("form").classList.toggle("hidden", !!current.opts || !!current.tokens);
  $("answer").value = "";
  $("answer").disabled = false;
  $("form").querySelector("button").disabled = false;
  $("choices").style.gridTemplateColumns = "";
  if (
    current.mode === "pair" &&
    queue.every((q) => q.mode === "pair") &&
    queue.length - pos > 1
  ) {
    drawPair();
    return;
  }
  if (current.mode === "recognize") {
    const box = document.createElement("div");
    box.className = "row";
    box.append(
      btn("▶ 発音", () => speak(current.audio)),
      btn("ヒント", () => {
        if (!locked) $("feedback").textContent = current.note;
      }),
    );
    $("question").append(box);
  }
  if (current.mode === "listen") {
    let row = document.createElement("div");
    row.className = "row";
    row.append(
      btn("音なしで意味を選ぶ", () => {
        if (!locked) {
          current = queue[pos] = wordQ(
            words.find((w) => w.id === current.id),
            "recognize",
          );
          render();
        }
      }),
      btn("▶ ふつう", () => speak(current.audio, 1)),
      btn("▶ ゆっくり", () => speak(current.audio, 0.5)),
    );
    let hint = document.createElement("p");
    hint.className = "soundhint";
    hint.textContent = "音が聞こえない場合は、消音モードを解除してください。";
    $("question").append(row, hint);
  }
  if (current.mode === "pair")
    $("instruction").textContent = "同じ意味の日本語を選ぼう";
  if (current.mode === "letters")
    $("instruction").textContent = "文字を並べて単語を作ろう";
  if (current.tokens) {
    $("choices").style.gridTemplateColumns =
      current.mode === "letters"
        ? "repeat(auto-fit,minmax(52px,1fr))"
        : "repeat(auto-fit,minmax(90px,1fr))";
    let picked = [];
    let line = document.createElement("p");
    line.style.gridColumn = "1/-1";
    $("choices").append(line);
    let reset = btn("やり直す", () => render());
    current.tokens.forEach((t) => {
      let b = btn(t, () => {
        picked.push(t);
        b.disabled = true;
        line.textContent = picked.join(current.mode === "letters" ? "" : " ");
        if (picked.length === current.tokens.length)
          grade(
            picked.join(current.mode === "letters" ? "" : " ") +
              (current.mode === "letters" ? "" : "."),
          );
      });
      $("choices").append(b);
    });
    $("choices").append(reset);
  }
  if (current.opts)
    current.opts.forEach((v) =>
      $("choices").appendChild(btn(v, () => grade(v))),
    );
}
function grade(v) {
  if (locked) return;
  locked = true;
  let ok =
    v.trim().replace(/\s+/g, " ").toLowerCase() === current.a.toLowerCase();
  if (current.advanceRound) {
    state.round = ((state.round || 0) + 1) % 4;
    delete current.advanceRound;
  }
  state.total++;
  if (ok) {
    state.correct++;
    state.stars++;
    sessionCorrect++;
  }
  let r = state.records[current.id] || (state.records[current.id] = {});
  let m = r[current.mode] || (r[current.mode] = { attempts: 0, correct: 0 });
  let now = Date.now();
  m.errors = m.errors || 0;
  m.stage = m.stage || 0;
  if (!ok) {
    m.errors++;
    m.recovery = true;
    m.stage = 0;
    m.due = now;
    m.delayed = false;
  } else if (m.recovery) {
    if (m.stage === 0) {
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
  } else {
    if (!m.due || now >= m.due) {
      if (m.date && now - Date.parse(m.date) >= DAY) m.delayed = true;
      m.stage = Math.min(m.stage + 1, 5);
      m.due = now + intervals[m.stage - 1] * DAY;
    }
  }
  m.streak = ok ? (m.streak || 0) + 1 : 0;
  if (
    !ok &&
    current.mode !== "pair" &&
    queue.length < 25 &&
    !queue
      .slice(pos + 1)
      .some((x) => x.id === current.id && x.mode === current.mode)
  ) {
    queue.splice(Math.min(queue.length, pos + 4), 0, { ...current });
    $("progress").max = queue.length;
  }
  m.attempts++;
  m.correct += Number(ok);
  m.last = ok;
  m.date = new Date().toISOString();
  (state.history ??= []).push([now, current.id, current.mode, ok]);
  save();
  $("petfeedback").textContent = "";
  $("petfeedback").className = "feedbackpet" + (ok ? " celebrate" : "");
  $("feedback").className = ok ? "good" : "bad";
  $("feedback").textContent =
    (ok
      ? "モカ：すごい！ ⭐ "
      : "Leo：だいじょうぶ、次はできるよ！ 正解：" + current.a + "。 ") +
    current.note;
  if (current.audio)
    $("feedback").append(
      document.createElement("br"),
      btn("▶ 発音を確認", () => speak(current.audio)),
    );
  $("petfeedback").innerHTML =
    '<i class="face ' + (ok ? "happy" : "") + '"></i>';
  for (let b of $("choices").children) {
    b.disabled = true;
    if (b.textContent === current.a) b.classList.add("correct");
    else if (b.textContent === v) b.classList.add("wrong");
  }
  $("answer").disabled = true;
  $("form").querySelector("button").disabled = true;
  $("next").classList.remove("hidden");
  $("progress").value = pos + 1;
  if ($("next").getBoundingClientRect().bottom > innerHeight)
    $("next").scrollIntoView({ block: "end" });
  $("next").textContent = pos + 1 === queue.length ? "冒険の結果へ" : "次へ";
}
$("form").onsubmit = (e) => {
  e.preventDefault();
  if ($("answer").value.trim()) grade($("answer").value);
};
$("next").onclick = () => {
  if (++pos < queue.length) render();
  else {
    show("report");
    $("report").replaceChildren();
    let h = document.createElement("h2");
    h.textContent = "🎁 冒険クリア！";
    let p = document.createElement("p");
    p.textContent =
      queue.length +
      "問に挑戦！ 正解 " +
      sessionCorrect +
      "問・星 " +
      sessionCorrect +
      "個";
    $("report").append(
      h,
      p,
      btn("地図に戻る", () => show("map")),
    );
  }
};
$("home").onclick = () => show("map");
function report(filter = "all") {
  show("report");
  $("report").replaceChildren();
  let h = document.createElement("h2");
  h.textContent = "📚 学習の記録";
  let p = document.createElement("p");
  p.textContent =
    "星 " +
    state.stars +
    "個 ／ 解答 " +
    state.total +
    "問 ／ 正解率 " +
    (state.total ? Math.round((100 * state.correct) / state.total) : 0) +
    "%";
  let summary = document.createElement("p");
  summary.textContent =
    "復習待ち：" +
    all.filter(due).length +
    "項目 ／ 要復習・苦手：" +
    weak().length +
    "項目";
  let bar = document.createElement("div");
  bar.className = "filterbar";
  for (let [k, n] of [
    ["all", "すべて"],
    ["weak", "要復習・苦手"],
    ["due", "今日の復習"],
    ["master", "習得済み"],
  ]) {
    let b = btn(n, () => report(k));
    if (k === filter) b.classList.add("selected");
    bar.append(b);
  }
  $("report").append(h, p, summary, bar);
  let items = all.filter(
    (w) =>
      state.records[w.id] &&
      (filter === "all" ||
        (filter === "weak" && weak().includes(w)) ||
        (filter === "due" && due(w)) ||
        (filter === "master" && w.en && mastery(w) === 5)),
  );
  for (let w of items) {
    let d = document.createElement("div");
    d.className = "detail";
    d.textContent = w.en ? w.en + " — " + w.ja : w.q;
    let sm = document.createElement("small");
    let r = modes(w),
      errors = r.reduce((n, [k, m]) => n + (m.errors || 0), 0);
    let next = Math.min(...r.map(([k, m]) => m.due || 0));
    sm.textContent =
      (w.en ? "★".repeat(mastery(w)) + "☆".repeat(5 - mastery(w)) + "　" : "") +
      (weak().includes(w)
        ? errors >= 2
          ? "苦手・克服中"
          : "要復習"
        : "学習中") +
      " ／ 累計ミス " +
      errors +
      "回 ／ " +
      (next <= Date.now()
        ? "今日復習"
        : new Date(next).toLocaleDateString("ja-JP") + " 以降復習");
    d.append(sm);
    $("report").append(d);
  }
  if (!items.length) {
    let p = document.createElement("p");
    p.textContent = "該当する項目はありません。";
    $("report").append(p);
  }
  $("report").append(
    btn("日ごとの記録", historyView),
    btn("記録を書き出す", backup),
  );
  let reset = btn("この記録を消去", () => {
    if (
      confirm(
        "この端末の星・学習記録をすべて消去しますか？ 元に戻せません。",
      ) &&
      confirm("本当に消去しますか？")
    ) {
      state = { stars: 0, records: {}, total: 0, correct: 0 };
      save();
      report();
    }
  });
  reset.className = "danger";
  $("report").append(
    btn("地図に戻る", () => show("map")),
    reset,
  );
}
$("stats").onclick = () => report();
areas.push(
  ["village", "", "学びの村"],
  ["exam", "", "ひみつの島"],
  ["letters", "", "文字の洞窟"],
  ["pair", "", "ペアの橋"],
);
const places = [
  ["recognize", 13, 25, 23, 23, "英語から日本語へ"],
  ["spell", 37, 28, 20, 21, "つづり・文字並べ"],
  ["boss", 64, 24, 21, 23, "まとめ問題"],
  ["errors", 89, 22, 21, 21, "苦手の練習"],
  ["village", 20, 48, 22, 19, "単元を選ぶ"],
  ["review", 48, 50, 23, 21, "今日の復習"],
  ["pair", 74, 46, 17, 15, "ペア探し"],
  ["order", 92, 50, 15, 25, "英文を組み立てる"],
  ["grammar", 41, 73, 18, 18, "文法の穴埋め"],
  ["exam", 65, 67, 16, 13, "入試基礎"],
  ["sentence", 89, 74, 20, 21, "例文の穴埋め"],
  ["listen", 64, 81, 15, 13, "聞き取り"],
];
const nameOf = (id) => areas.find((a) => a[0] === id)[2];
function refresh() {
  const n = all.filter(due).length;
  $("stars").textContent = "⭐ " + state.stars;
  $("due").textContent = "復習 " + n + "件";
  $("notice").textContent = "";
  $("areas").replaceChildren();
  for (const [id, x, y, w, h, desc] of places) {
    const b = btn("", () => go(id)),
      label = document.createElement("span");
    label.textContent = nameOf(id) + (id === "review" ? " " + n : "");
    if (["spell", "review"].includes(id))
      label.innerHTML =
        id === "spell"
          ? "文字の<ruby>洞窟<rt>どうくつ</rt></ruby>"
          : "<ruby>記憶<rt>きおく</rt></ruby>の図書館 " + n;
    b.append(label);
    b.id = "pin-" + id;
    b.title = desc;
    b.className =
      "pin" + (id === (n ? "review" : "recognize") ? " active" : "");
    b.style.cssText =
      "left:" +
      (x - w / 2) +
      "%;top:" +
      (y - h) +
      "%;width:" +
      w +
      "%;height:" +
      h +
      "%";
    $("areas").append(b);
  }
  for (const [title, x, y, w, h] of [
    ["モカ", 18, 65, 13, 20],
    ["宝箱", 66, 85, 9, 10],
    ["Leo", 7, 52, 10, 31],
  ]) {
    const b = btn("", () => gift(title));
    b.className = "pin";
    b.setAttribute("aria-label", title);
    b.style.cssText =
      "left:" + x + "%;top:" + y + "%;width:" + w + "%;height:" + h + "%";
    $("areas").append(b);
  }
}
function menu(title, items, detail = "") {
  show("report");
  const root = $("report"),
    h = document.createElement("h2"),
    p = document.createElement("p"),
    row = document.createElement("div");
  h.textContent = title;
  p.textContent = detail;
  row.className = "row";
  for (const [text, fn] of items) row.append(btn(text, fn));
  root.replaceChildren(
    h,
    p,
    row,
    btn("地図に戻る", () => show("map")),
  );
}
function gift(pet) {
  menu(
    pet === "モカ"
      ? "紙ぶくろのモカを見つけた！"
      : pet === "Leo"
        ? "Leo：いっしょに歩こう！"
        : "星の宝箱",
    [],
    pet === "宝箱"
      ? ["桜のしおり", "湖のしずく", "金の肉球"]
          .map((s, i) =>
            state.stars >= [1, 10, 30][i]
              ? s
              : "⭐ " + [1, 10, 30][i] + "個で開く",
          )
          .join(" ／ ")
      : "きみのペースでいいよ。",
  );
  if (pet === "モカ")
    $("report").prepend(
      Object.assign(document.createElement("i"), { className: "bag" }),
    );
}
function historyView() {
  const days = {};
  for (const [t, , , ok] of state.history || []) {
    const d = new Date(t).toLocaleDateString("ja-JP"),
      r = (days[d] ??= [0, 0]);
    r[0]++;
    r[1] += Number(ok);
  }
  menu(
    "日ごとの記録",
    [["学習の記録", () => report()]],
    "この版で解いた問題から表示します。",
  );
  for (const [date, [total, right]] of Object.entries(days).reverse()) {
    const p = document.createElement("p");
    p.textContent = date + "　" + total + "問中 " + right + "問正解";
    $("report").append(p);
  }
}
function backup() {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([JSON.stringify(state)], { type: "application/json" }),
  );
  a.download = "moka-progress.json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
}
const pick = (pool, n = 5) => shuffle(pool).slice(0, n);
function question(w, m = "recognize") {
  if (w.en) return wordQ(w, m);
  if (w.mode === "order")
    return { ...w, tokens: shuffle(w.a.slice(0, -1).split(" ")) };
  return sentenceQ(w, m === "sentence" ? m : "grammar");
}
function go(id) {
  if (id === "review" || id === "errors")
    return start(
      pick(id === "review" ? all.filter(due) : weak(), 10).map((w) =>
        retry(w, id === "errors"),
      ),
    );
  if (id === "village")
    return menu(
      nameOf(id),
      [
        [6, "比較"],
        [7, "受け身"],
        [null, "中１・中２の基礎"],
      ].map(([unit, n]) => [
        (unit ? "Unit " + unit + "　" : "") + n,
        () =>
          start(
            pick(
              all.filter((w) => w.unit === unit && w.group !== "exam"),
              8,
            ).map((w) => question(w)),
          ),
      ]),
      "東京書籍 NEW HORIZON 2（令和7年度版）・文法に合わせた自作問題",
    );
  if (id === "pair")
    return menu(nameOf(id), [
      ["ペアを探す", pairs],
      ["日本語から英語へ", () => go("recall")],
    ]);
  if (id === "spell")
    return menu(nameOf(id), [
      ["キーボードで書く", () => go("type")],
      ["文字を並べる", () => go("letters")],
    ]);
  if (id === "exam")
    return start(
      pick(words.filter((w) => w.group === "exam")).map((w) => question(w)),
    );
  if (id === "order") return start(pick(orders).map((w) => question(w)));
  if (["sentence", "grammar"].includes(id))
    return start(pick(sentences, 8).map((w) => question(w, id)));
  if (id === "boss")
    return start([
      ...pick(words).map((w, i) =>
        question(w, ["recognize", "recall", "listen", "spell", "letters"][i]),
      ),
      ...pick(sentences, 2).map((w) => question(w)),
      question(pick(orders)[0]),
    ]);
  const pool =
    id === "letters"
      ? words.filter((w) => !w.en.includes(" ") && w.en.length <= 9)
      : words;
  start(
    shuffle(pool)
      .sort(
        (a, b) => Number(!!state.records[a.id]) - Number(!!state.records[b.id]),
      )
      .slice(0, 5)
      .map((w) => question(w, id === "type" ? "spell" : id)),
  );
}
function pairs() {
  const set = pick(words, 4);
  start(set.map((w) => question(w, "pair")));
}
function drawPair() {
  $("instruction").textContent = "同じ意味の英語と日本語を１つずつ選ぼう";
  $("question").textContent = "あと " + (queue.length - pos) + " 組";
  const pool = queue.slice(pos).map((q) => words.find((w) => w.id === q.id));
  const left = shuffle(pool),
    right = shuffle(pool);
  let first;
  $("choices").replaceChildren();
  $("choices").style.gridTemplateColumns = "1fr 1fr";
  left.forEach((w, i) => {
    const b = btn(w.en, () => {
      $("feedback").textContent = "";
      if (first) first.b.classList.remove("correct");
      first = { w, b };
      b.classList.add("correct");
    });
    const c = btn(right[i].ja, () => {
      if (!first) {
        $("feedback").textContent = "先に英語を選んでね。";
        return;
      }
      const j = queue.findIndex((q, k) => k >= pos && q.id === first.w.id);
      [queue[pos], queue[j]] = [queue[j], queue[pos]];
      current = queue[pos];
      grade(right[i].ja);
    });
    $("choices").append(b, c);
  });
}
$("list").onclick = () =>
  menu(
    "場所一覧",
    places.map(([id, , , , , desc]) => [
      nameOf(id) + " ・ " + desc,
      () => go(id),
    ]),
  );
$("due").onclick = () => go("review");
document.addEventListener("visibilitychange", () => {
  if (!document.hidden && !$("map").classList.contains("hidden")) refresh();
});
// Four consecutive five-item batches target 12 unit, 5 foundation, 3 exam items.
function plan() {
  const slots = ["6b7e6", "7b6b7", "6e7b6", "7b6e7"];
  const seen = (w) => !!state.records[w.id];
  const fresh = shuffle(all.filter((w) => !seen(w)));
  const result = [];
  for (const code of slots[(state.round || 0) % 4]) {
    let i = fresh.findIndex(
      (w) =>
        w.unit === Number(code) || w.group === { e: "exam", b: "base" }[code],
    );
    if (i < 0) i = fresh.findIndex((w) => w.group === "unit");
    if (i < 0) i = 0;
    if (fresh.length) result.push(fresh.splice(i, 1)[0]);
  }
  return result;
}
$("daily").onclick = () => {
  const review = pick(all.filter(due), 5).map((w) => retry(w));
  const fresh = plan();
  const tasks = [...review, ...fresh.map((w) => question(w))];
  if (fresh.length) {
    const vocab = fresh.filter((w) => w.en);
    vocab.forEach((w, i) =>
      tasks.push(question(w, ["recall", "listen", "spell"][i % 3])),
    );
    tasks[review.length + fresh.length - 1].advanceRound = true;
  }
  if (!tasks.length)
    tasks.push(
      ...pick(words).map((w) => question(w, "recall")),
      question(pick(sentences)[0]),
    );
  start(tasks);
};

refresh();
