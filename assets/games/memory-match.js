/* Memory Match: four picture sets, one or two players */
(function () {
  "use strict";
  var SIZES = { s: [4, 3], m: [4, 4], l: [6, 4], xl: [6, 6] };
  var SETS = {
    things: ["🍎", "🚀", "🌻", "🎈", "🍕", "⚽", "🎸", "🍩", "🌈", "🍉", "⭐", "🚲", "⛵", "☂️", "🔑", "🕰️", "🧩", "🪁"],
    animals: ["🐶", "🐢", "🦋", "🐳", "🦊", "🐼", "🐸", "🦉", "🐝", "🐘", "🐧", "🦁", "🐙", "🦔", "🐞", "🦩", "🐿️", "🐊"]
  };
  var area = GK.area;
  var opt = GK.options([
    { k: "size", label: "Cards", o: [["s", "12"], ["m", "16"], ["l", "24"], ["xl", "36"]], d: "m", restart: true },
    { k: "set", label: "Pictures", o: [["things", "Things"], ["animals", "Animals"], ["shapes", "Shapes"], ["sums", "Sums"]], d: "things", restart: true, note: "With Sums you match a sum to its answer, like 3 × 4 and 12" },
    { k: "players", label: "Players", o: [[1, "One"], [2, "Two, taking turns"]], d: 1, restart: true },
    { k: "peek", label: "Wrong pairs stay open", o: [[500, "Short"], [900, "Normal"], [1700, "Long"]], d: 900 },
    { k: "show", label: "Show all cards at the start", t: "toggle", d: false, restart: true }
  ]);
  area.innerHTML = '<div class="mm-wrap"><div class="bd-bar"><span class="seg2"></span></div><div class="bd-score mm-score" hidden><span><i>Player 1</i><b>0</b></span><span><i>Player 2</i><b>0</b></span></div><div class="mm-grid"></div></div>';
  GK.quick(area.querySelector(".seg2"), "size");
  var gridEl = area.querySelector(".mm-grid"), scoreEl = area.querySelector(".mm-score"), cards, open, moves, found, lock, t0, timer = 0, elapsed, who, pts;
  var SHAPES = ['<circle cx="12" cy="12" r="9"/>', '<path d="M12 3 22 20H2z"/>', '<rect x="4" y="4" width="16" height="16"/>', '<path d="M12 2 21 12 12 22 3 12z"/>', '<path d="m12 2 3 7 7 .6-5.400 4.700L18.400 22 12 17.800 5.600 22l1.800-7.700L2 9.600 9 9z"/>', '<path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/>'].map(function (s) { return s.replace(/00/g, ""); });
  var TONES = ["#c8372f", "#2569ad", "#35893f"];

  function deck(n) {
    var i, list = [];
    if (opt("set") === "sums") { // every answer only once
      var seen = {}; while (list.length < n) { var a = 2 + Math.floor(Math.random() * 8), b = 2 + Math.floor(Math.random() * 8), s = [[a + b, "+"], [a * b, "×"], [a, "−"]][Math.floor(Math.random() * 3)], q = s[1] === "−" ? (a + b) + " − " + b : a + " " + s[1] + " " + b; if (seen[s[0]]) continue; seen[s[0]] = 1; list.push({ id: s[0], f: ['<b class="t">' + q + "</b>", '<b class="t">' + s[0] + "</b>"], n: [q, String(s[0])] }); }
    } else if (opt("set") === "shapes") {
      for (i = 0; i < 18; i++) { var pic = '<svg viewBox="0 0 24 24" fill="' + TONES[i % 3] + '">' + SHAPES[Math.floor(i / 3)] + "</svg>", nm = ["red", "blue", "green"][i % 3] + " " + ["circle", "triangle", "square", "diamond", "star", "cross"][Math.floor(i / 3)]; list.push({ id: i, f: [pic, pic], n: [nm, nm] }); }
      GK.shuffle(list);
    } else list = GK.shuffle(SETS[opt("set")].map(function (p) { return { id: p, f: [p, p], n: [p, p] }; }));
    list = list.slice(0, n);
    return GK.shuffle(list.map(function (p) { return { p: p.id, f: p.f[0], n: p.n[0] }; }).concat(list.map(function (p) { return { p: p.id, f: p.f[1], n: p.n[1] }; })));
  }
  function newGame() {
    GK.cancelLater(); clearInterval(timer);
    var S = SIZES[opt("size")]; cards = deck(S[0] * S[1] / 2); open = []; moves = 0; found = 0; lock = false; elapsed = 0; t0 = 0; who = 0; pts = [0, 0];
    gridEl.innerHTML = ""; scoreEl.hidden = opt("players") === 1;
    cards.forEach(function (c, i) {
      var b = document.createElement("button"); b.type = "button"; b.className = "mm-card"; b.dataset.i = i; b.innerHTML = '<span class="b"></span><span class="f">' + c.f + "</span>";
      gridEl.appendChild(b); c.el = b; c.done = false; hide(c);
    });
    fit(); stats();
    if (opt("show")) { lock = true; cards.forEach(show); GK.later(function () { cards.forEach(hide); lock = false; }, 1200 + cards.length * 90); }
  }
  function show(c) { c.el.classList.add("up"); c.el.setAttribute("aria-label", c.n); }
  function hide(c) { c.el.classList.remove("up", "miss"); c.el.setAttribute("aria-label", "Card " + (+c.el.dataset.i + 1) + ", face down"); }
  function fit() {
    var S = SIZES[opt("size")], cols = S[0], rows = S[1]; if (area.clientWidth < 520 && cols === 6) { cols = opt("size") === "xl" ? 6 : 4; rows = cards.length / cols; }
    var full = !!document.fullscreenElement, w = area.clientWidth - 24, h = (full ? area.clientHeight - 80 : window.innerHeight - 330), gap = cols > 4 ? 8 : 10;
    var cw = Math.floor(Math.min((w - (cols - 1) * gap) / cols, (h - (rows - 1) * gap) / rows / 1.2, 124));
    gridEl.style.setProperty("--cols", cols); gridEl.style.setProperty("--w", Math.max(cw, 44) + "px"); gridEl.style.gap = gap + "px";
  }
  function key() { return "moves-" + cards.length + " cards" + (opt("set") === "sums" ? ", sums" : ""); }
  function stats() {
    var o = { Turns: moves, Pairs: found + " of " + cards.length / 2, Time: GK.time(elapsed) };
    if (opt("players") === 1 && GK.best(key())) o.Best = GK.best(key()) + " turns";
    GK.stats(o);
    scoreEl.querySelectorAll("span").forEach(function (s, i) { s.classList.toggle("turn", i === who); s.querySelector("b").textContent = pts[i]; });
  }
  gridEl.addEventListener("click", function (e) {
    var el = e.target.closest(".mm-card"); if (!el || lock) return;
    var c = cards[+el.dataset.i]; if (c.done || open.indexOf(c) > -1) return;
    if (!t0) { t0 = GK.now(); timer = setInterval(function () { elapsed = Math.floor((GK.now() - t0) / 1000); stats(); }, 1000); }
    show(c); open.push(c); GK.sfx("click");
    if (open.length < 2) return;
    moves++; var a = open[0], b = open[1];
    if (a.p === b.p) {
      a.done = b.done = true; found++; pts[who]++; a.el.classList.add("done"); b.el.classList.add("done"); open = []; GK.sfx("score");
      if (found === cards.length / 2) finish();
    } else {
      lock = true; a.el.classList.add("miss"); b.el.classList.add("miss");
      GK.later(function () { hide(a); hide(b); open = []; lock = false; if (opt("players") === 2) { who = 1 - who; stats(); } }, opt("peek"));
    }
    stats();
  });
  function finish() {
    clearInterval(timer); elapsed = Math.floor((GK.now() - t0) / 1000);
    var two = opt("players") === 2, b = two ? null : GK.best(key(), moves, true); if (!two) GK.best("time-" + cards.length + " cards", elapsed, true);
    stats(); GK.sfx("win");
    GK.later(function () {
      GK.overlay({ title: two ? (pts[0] === pts[1] ? "It's a draw" : "Player " + (pts[0] > pts[1] ? 1 : 2) + " wins") : "All pairs found",
        stats: two ? [["Player 1", pts[0] + " pairs"], ["Player 2", pts[1] + " pairs"]] : [["Turns", moves + (b.isNew ? " (best yet)" : "")], ["Time", GK.time(elapsed)]], buttons: [{ label: "Play again", onClick: newGame }] });
    }, 600);
  }
  window.addEventListener("resize", fit);
  GK.onRestart(newGame);
  window.__mm = { state: function () { return { moves: moves, found: found, n: cards.length, lock: lock }; }, solve: function (k) { var by = {}; cards.forEach(function (c) { if (!c.done) (by[c.p] = by[c.p] || []).push(c); }); Object.keys(by).slice(0, k).forEach(function (p) { by[p][0].el.click(); by[p][1].el.click(); }); } };
  newGame();
})();
