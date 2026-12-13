/* Sudoku — generator with unique solutions, daily puzzle, notes, hints, undo, saved progress */
(function () {
  "use strict";
  var LEVELS = { daily: { name: "Daily", givens: 30 }, easy: { name: "Easy", givens: 40 }, medium: { name: "Medium", givens: 33 },
    hard: { name: "Hard", givens: 28 }, expert: { name: "Expert", givens: 24 } };

  /* ---------- solver ---------- */
  function box(i) { return Math.floor((i / 9 | 0) / 3) * 3 + Math.floor((i % 9) / 3); }
  function countSolutions(g, limit) {
    var rows = new Array(9).fill(0), cols = new Array(9).fill(0), boxes = new Array(9).fill(0), i, v, count = 0;
    for (i = 0; i < 81; i++) if (g[i]) {
      v = 1 << g[i];
      if (rows[i / 9 | 0] & v || cols[i % 9] & v || boxes[box(i)] & v) return 0;
      rows[i / 9 | 0] |= v; cols[i % 9] |= v; boxes[box(i)] |= v;
    }
    var a = g.slice();
    (function solve() {
      if (count >= limit) return;
      var best = -1, bestMask = 0, bestN = 10;
      for (var k = 0; k < 81; k++) {
        if (a[k]) continue;
        var used = rows[k / 9 | 0] | cols[k % 9] | boxes[box(k)], mask = ~used & 0x3FE, n = 0;
        for (var m = mask; m; m &= m - 1) n++;
        if (n < bestN) { bestN = n; best = k; bestMask = mask; if (n <= 1) break; }
      }
      if (best === -1) { count++; return; }
      if (bestN === 0) return;
      for (var d = 1; d <= 9; d++) {
        if (!(bestMask & (1 << d))) continue;
        var bit = 1 << d, r = best / 9 | 0, c = best % 9, b = box(best);
        a[best] = d; rows[r] |= bit; cols[c] |= bit; boxes[b] |= bit;
        solve();
        a[best] = 0; rows[r] &= ~bit; cols[c] &= ~bit; boxes[b] &= ~bit;
        if (count >= limit) return;
      }
    })();
    return count;
  }
  function fullGrid(rnd) {
    var g = new Array(81).fill(0);
    (function fill(i) {
      if (i === 81) return true;
      var digits = GK.shuffle([1, 2, 3, 4, 5, 6, 7, 8, 9], rnd);
      for (var k = 0; k < 9; k++) {
        if (ok(g, i, digits[k])) { g[i] = digits[k]; if (fill(i + 1)) return true; g[i] = 0; }
      }
      return false;
    })(0);
    return g;
  }
  function ok(g, i, d) {
    var r = i / 9 | 0, c = i % 9, br = r - r % 3, bc = c - c % 3;
    for (var k = 0; k < 9; k++) {
      if (g[r * 9 + k] === d || g[k * 9 + c] === d) return false;
      if (g[(br + (k / 3 | 0)) * 9 + bc + k % 3] === d) return false;
    }
    return true;
  }
  function generate(level, rnd) {
    var sol = fullGrid(rnd), puz = sol.slice(), target = LEVELS[level].givens, givens = 81;
    var order = GK.shuffle(Array.from({ length: 81 }, function (_, i) { return i; }), rnd);
    for (var k = 0; k < 81 && givens > target; k++) {
      var i = order[k], keep = puz[i];
      puz[i] = 0;
      if (countSolutions(puz, 2) !== 1) puz[i] = keep; else givens--;
    }
    return { puzzle: puz, solution: sol };
  }

  /* ---------- UI ---------- */
  var area = GK.area;
  var opt = GK.options([
    { k: "level", label: "Puzzle", t: "select", o: [["daily", "Daily Sudoku (today)"], ["easy", "Easy"], ["medium", "Medium"], ["hard", "Hard"], ["expert", "Expert"]], d: "daily", on: function (v) { levelSel.value = v; GK.hideOverlay(); start(v, false); } },
    { k: "check", label: "Show mistakes in red", t: "toggle", d: true, on: function () { render(); } },
    { k: "limit", label: "Stop after three mistakes", t: "toggle", d: false, on: function () { stats(); } },
    { k: "auto", label: "Fill in the notes for me", note: "Every digit that still fits is written small in the square", t: "toggle", d: false, on: function (v) { if (v && G && !G.done) { push(); fillNotes(); save(); render(); } } },
    { k: "hl", label: "Highlight", o: [["all", "Lines and digits"], ["same", "Same digits"], ["off", "Nothing"]], d: "all", on: function () { render(); } }
  ]);
  var I = function (p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + p + "</svg>"; };
  area.innerHTML = '<div class="su-wrap"><div class="su-grid" role="grid" aria-label="Sudoku grid"></div><div class="su-side">' +
    '<label class="sr-only" for="su-level">Puzzle</label><select id="su-level"><option value="daily">Daily Sudoku (today)</option><option value="easy">Easy</option>' +
    '<option value="medium">Medium</option><option value="hard">Hard</option><option value="expert">Expert</option></select>' +
    '<div class="su-tools"><button data-t="undo">' + GK.icon.undo + 'Undo</button><button data-t="redo">' + GK.icon.redo + 'Redo</button>' +
    '<button data-t="erase">' + I('<path d="M20 20H8l-5-5 10-10 8 8-6 7"/>') + 'Erase</button>' +
    '<button data-t="notes" aria-pressed="false">' + I('<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z"/>') + 'Notes</button>' +
    '<button data-t="hint">' + I('<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>') + 'Hint</button></div>' +
    '<div class="su-pad"></div></div></div>';
  var gridEl = area.querySelector(".su-grid"), padEl = area.querySelector(".su-pad"), levelSel = area.querySelector("#su-level");
  var notesBtn = area.querySelector('[data-t="notes"]');
  var cellEls = [], padBtns = [];
  for (var i = 0; i < 81; i++) {
    var b = document.createElement("button");
    b.className = "su-cell"; b.dataset.i = i; b.type = "button";
    gridEl.appendChild(b); cellEls.push(b);
  }
  for (var d = 1; d <= 9; d++) {
    var pb = document.createElement("button"); pb.type = "button"; pb.dataset.n = d;
    pb.innerHTML = d + "<small></small>"; padEl.appendChild(pb); padBtns.push(pb);
  }

  var G = null, sel = -1, notesMode = false, timer = 0;

  function start(level, fresh) {
    var saved = GK.store("sudoku:game");
    if (!fresh && saved && saved.level === level && (level !== "daily" || saved.day === GK.today()) && !saved.done) { G = saved; }
    else {
      var rnd = level === "daily" ? GK.rng(GK.dailySeed(11)) : Math.random;
      var p = generate(level, rnd);
      G = { level: level, day: GK.today(), puzzle: p.puzzle, solution: p.solution, vals: p.puzzle.slice(), notes: new Array(81).fill(0),
        time: 0, mistakes: 0, hints: 0, done: false, hist: [], fut: [] };
      if (opt("auto")) fillNotes();
      if (level === "daily" && GK.dailyDone("sudoku")) G.alreadyDone = true;
    }
    G.fut = G.fut || []; levelSel.value = level;
    sel = G.puzzle.indexOf(0);
    save(); render();
    clearInterval(timer);
    timer = setInterval(function () { if (!G.done && GK.running() && !GK.overlayOpen()) { G.time++; stats(); if (G.time % 5 === 0) save(); } }, 1000);
  }
  function save() { var copy = Object.assign({}, G); copy.hist = G.hist.slice(-40); copy.fut = G.fut.slice(-40); GK.store("sudoku:game", copy); }
  function stats() {
    var name = LEVELS[G.level].name + (G.level === "daily" ? " #" + GK.dayNumber() : "");
    GK.stats({ Puzzle: name, Mistakes: G.mistakes + (opt("limit") ? " of 3" : ""), Time: GK.time(G.time) });
  }
  function peers(i) {
    var r = i / 9 | 0, c = i % 9;
    return function (j) { return (j / 9 | 0) === r || j % 9 === c || box(j) === box(i); };
  }
  function fits(i) { var m = 0, p = peers(i), j, used = 0; for (j = 0; j < 81; j++) if (p(j) && j !== i) used |= 1 << G.vals[j]; for (j = 1; j < 10; j++) if (!(used & (1 << j))) m |= 1 << j; return m; }
  function fillNotes() { for (var i = 0; i < 81; i++) G.notes[i] = G.vals[i] ? 0 : fits(i); }
  function render() {
    if (!G) return;
    var hl = opt("hl");
    var isPeer = sel >= 0 ? peers(sel) : function () { return false; }, selVal = sel >= 0 ? G.vals[sel] : 0;
    var counts = new Array(10).fill(0);
    for (var i = 0; i < 81; i++) {
      var el = cellEls[i], v = G.vals[i], given = G.puzzle[i] !== 0;
      if (v) counts[v]++;
      var bad = v && !given && opt("check") && v !== G.solution[i];
      el.className = "su-cell" + (given ? " given" : "") + (i === sel ? " sel" : (hl !== "off" && v && v === selVal ? " same" : (hl === "all" && isPeer(i) ? " peer" : ""))) + (bad ? " bad" : "");
      if (v) el.textContent = v;
      else if (G.notes[i]) {
        var h = '<span class="su-notes">';
        for (var n = 1; n <= 9; n++) h += "<span>" + (G.notes[i] & (1 << n) ? n : "") + "</span>";
        el.innerHTML = h + "</span>";
      } else el.textContent = "";
      el.setAttribute("aria-label", "Row " + ((i / 9 | 0) + 1) + " column " + (i % 9 + 1) + (v ? ", " + v : ", empty"));
    }
    padBtns.forEach(function (b, k) {
      var left = 9 - counts[k + 1];
      b.querySelector("small").textContent = left > 0 ? left : "";
      b.disabled = left <= 0;
    });
    notesBtn.setAttribute("aria-pressed", notesMode ? "true" : "false");
    area.querySelector('[data-t="undo"]').disabled = !G.hist.length || G.done; area.querySelector('[data-t="redo"]').disabled = !G.fut.length || G.done;
    stats();
  }
  function shot() { return { v: G.vals.slice(), n: G.notes.slice() }; }
  function push() { G.hist.push(shot()); G.fut = []; if (G.hist.length > 60) G.hist.shift(); }
  function enter(n) {
    if (G.done || sel < 0 || G.puzzle[sel]) return;
    if (notesMode && n) {
      if (G.vals[sel]) return;
      push(); G.notes[sel] ^= 1 << n; GK.sfx("click"); save(); render(); return;
    }
    if (G.vals[sel] === n) return;
    push();
    G.vals[sel] = n; G.notes[sel] = !n && opt("auto") ? fits(sel) : 0;
    if (n) {
      if (n !== G.solution[sel]) { G.mistakes++; if (opt("check") || opt("limit")) GK.sfx("bad"); else GK.sfx("place"); if (opt("limit") && G.mistakes >= 3) { save(); render(); return out(); } }
      else {
        GK.sfx("place");
        var isPeer = peers(sel);
        for (var j = 0; j < 81; j++) if (isPeer(j)) G.notes[j] &= ~(1 << n);
        flashUnits(sel);
      }
    }
    save(); render(); checkDone();
  }
  function out() {
    G.done = true; save(); render(); GK.sfx("lose");
    GK.overlay({ title: "Three mistakes", text: "You can start the same puzzle again from the beginning, or take a new one.", stats: [["Puzzle", LEVELS[G.level].name], ["Time", GK.time(G.time)]],
      buttons: [{ label: "Same puzzle again", onClick: function () { G.done = false; G.vals = G.puzzle.slice(); G.notes = new Array(81).fill(0); if (opt("auto")) fillNotes(); G.mistakes = 0; G.hints = 0; G.time = 0; G.hist = []; G.fut = []; save(); render(); } },
        { label: "New puzzle", onClick: function () { go(G.level === "daily" ? "medium" : G.level); } }] });
  }
  function go(level) { if (opt("level") === level) start(level, true); else GK.setOpt("level", level); }
  function flashUnits(i) {
    var r = i / 9 | 0, c = i % 9, b = box(i), groups = [[], [], []];
    for (var j = 0; j < 81; j++) {
      if ((j / 9 | 0) === r) groups[0].push(j);
      if (j % 9 === c) groups[1].push(j);
      if (box(j) === b) groups[2].push(j);
    }
    groups.forEach(function (g) {
      if (g.every(function (k) { return G.vals[k] === G.solution[k]; })) g.forEach(function (k) {
        var el = cellEls[k]; el.classList.remove("flash"); void el.offsetWidth; el.classList.add("flash");
      });
    });
  }
  function checkDone() {
    for (var i = 0; i < 81; i++) if (G.vals[i] !== G.solution[i]) return;
    G.done = true; save();
    var best = GK.best("time-" + G.level, G.time, true);
    if (G.level === "daily") GK.markDaily("sudoku");
    GK.sfx("win");
    GK.overlay({ title: "Solved", text: best.isNew ? "That is your fastest " + LEVELS[G.level].name + " puzzle." : "",
      stats: [["Puzzle", LEVELS[G.level].name], ["Time", GK.time(G.time)], ["Mistakes", G.mistakes], ["Hints", G.hints]],
      buttons: [{ label: G.level === "daily" ? "Play a Medium puzzle" : "New " + LEVELS[G.level].name + " puzzle", onClick: function () { go(G.level === "daily" ? "medium" : G.level); } }] });
  }
  function hint() {
    if (G.done) return;
    var target = sel >= 0 && !G.puzzle[sel] && G.vals[sel] !== G.solution[sel] ? sel : -1;
    if (target < 0) {
      var empty = [];
      for (var i = 0; i < 81; i++) if (G.vals[i] !== G.solution[i]) empty.push(i);
      if (!empty.length) return;
      target = empty[Math.floor(Math.random() * empty.length)];
    }
    sel = target; G.hints++;
    var wasNotes = notesMode; notesMode = false;
    enter(G.solution[target]);
    notesMode = wasNotes; render();
  }
  function step(from, to) { if (!from.length || G.done) return; to.push(shot()); var h = from.pop(); G.vals = h.v; G.notes = h.n; GK.sfx("move"); save(); render(); }
  function undo() { step(G.hist, G.fut); }
  function redo() { step(G.fut, G.hist); }

  gridEl.addEventListener("click", function (e) {
    var el = e.target.closest(".su-cell"); if (!el) return;
    sel = +el.dataset.i; render();
  });
  padEl.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) enter(+b.dataset.n); });
  area.querySelector(".su-tools").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    var t = b.dataset.t;
    if (t === "undo") undo(); else if (t === "redo") redo(); else if (t === "erase") enter(0); else if (t === "hint") hint();
    else { notesMode = !notesMode; render(); }
  });
  levelSel.addEventListener("change", function () { GK.setOpt("level", levelSel.value); });
  GK.undoKeys(undo, redo);
  window.addEventListener("keydown", function (e) {
    if (!G || e.target.tagName === "INPUT" || e.target.tagName === "SELECT") return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (/^[1-9]$/.test(e.key)) { enter(+e.key); return; }
    if (e.key === "Backspace" || e.key === "Delete" || e.key === "0") { enter(0); return; }
    if (e.key.toLowerCase() === "n") { notesMode = !notesMode; render(); return; }
    var mv = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (mv && GK.isPlaying()) {
      if (sel < 0) sel = 0;
      var r = sel / 9 | 0, c = sel % 9;
      if (mv === -9) r = (r + 8) % 9; if (mv === 9) r = (r + 1) % 9; if (mv === -1) c = (c + 8) % 9; if (mv === 1) c = (c + 1) % 9;
      sel = r * 9 + c; render();
    }
  });
  function size() {
    var full = !!document.fullscreenElement, w = area.clientWidth - 28, wide = w > 760;
    var avail = wide ? w - 300 : w, h = full ? area.clientHeight - 40 : Math.max(window.innerHeight - (wide ? 210 : 330), 260);
    var c = Math.floor((Math.min(avail, h, 560) - 6) / 9);
    area.querySelector(".su-wrap").style.setProperty("--c", c + "px");
  }
  window.addEventListener("resize", size);
  GK.onRestart(function () { var l = opt("level"); if (l === "daily") GK.store("sudoku:game", null); start(l, l !== "daily"); });
  window.__sudoku = { generate: generate, countSolutions: countSolutions, state: function () { return G; }, enter: function (i, n) { sel = i; enter(n); }, undo: undo, redo: redo };
  size();
  start(opt("level"), false);
})();
