/* Minesweeper — safe first click, flags, chording, long-press and flag mode for touch */
(function () {
  "use strict";
  var LEVELS = { beginner: { r: 9, c: 9, m: 10, name: "Beginner" }, intermediate: { r: 16, c: 16, m: 40, name: "Intermediate" }, expert: { r: 16, c: 30, m: 99, name: "Expert" } };
  var area = GK.area;
  var custom = function () { return opt("level") === "custom"; };
  var opt = GK.options([
    { k: "level", label: "Field", t: "select", o: [["beginner", "Beginner, 9 × 9, 10 mines"], ["intermediate", "Intermediate, 16 × 16, 40 mines"], ["expert", "Expert, 16 × 30, 99 mines"], ["custom", "Your own size"]], d: "beginner", restart: true, redraw: true, on: function (v) { levelSel.value = v; } },
    { k: "rows", label: "Rows", t: "range", min: 6, max: 24, d: 12, when: custom, restart: true },
    { k: "cols", label: "Columns", t: "range", min: 6, max: 30, d: 12, when: custom, restart: true },
    { k: "dens", label: "Mines", t: "range", min: 8, max: 25, d: 15, when: custom, restart: true, fmt: function (x) { return x + "% of squares"; } },
    { k: "flag", label: "A tap places a flag", note: "Same as the Flag button above the field", t: "toggle", d: false, on: tool },
    { k: "q", label: "Question marks", note: "The second right-click gives a question mark", t: "toggle", d: false }
  ]);
  area.innerHTML = '<div class="ms-wrap"><div class="bd-bar"><label class="sr-only" for="ms-level">Field</label><select id="ms-level" class="bd-btn">' +
    '<option value="beginner">Beginner 9 × 9</option><option value="intermediate">Intermediate 16 × 16</option><option value="expert">Expert 16 × 30</option><option value="custom">Your own size</option></select>' + GK.tool("flag", "Flag") + '</div><div class="ms-scroll"><div class="ms-grid"></div></div></div>';
  var gridEl = area.querySelector(".ms-grid"), levelSel = area.querySelector("#ms-level"), flagBtn = area.querySelector('[data-act="flag"]');
  levelSel.value = opt("level");
  function tool() { flagBtn.setAttribute("aria-pressed", opt("flag")); }
  tool();
  var R, C, M, cells, els, started, over, opened, flags, t0, timer = 0, elapsed, clicks;

  function newGame() {
    var L = LEVELS[opt("level")] || { r: opt("rows"), c: opt("cols"), m: Math.round(opt("rows") * opt("cols") * opt("dens") / 100) };
    R = L.r; C = L.c; M = L.m;
    var narrow = area.clientWidth < 640;
    if (narrow && C > R) { var tmp = R; R = C; C = tmp; } // tall board on phones
    cells = []; els = [];
    gridEl.innerHTML = "";
    gridEl.style.setProperty("--cols", C);
    for (var i = 0; i < R * C; i++) {
      cells.push({ mine: false, n: 0, open: false, flag: false, q: false });
      var b = document.createElement("button"); b.type = "button"; b.className = "ms-c"; b.dataset.i = i;
      b.setAttribute("aria-label", "Closed");
      gridEl.appendChild(b); els.push(b);
    }
    started = false; over = false; opened = 0; flags = 0; elapsed = 0; clicks = 0; clearInterval(timer);
    size(); stats();
  }
  function size() {
    var full = !!document.fullscreenElement;
    var w = area.clientWidth - 50, h = (full ? area.clientHeight - 80 : window.innerHeight - 330);
    var s = Math.floor(Math.min((w - C * 2) / C, (h - R * 2) / R, 40));
    gridEl.style.setProperty("--s", Math.max(s, 26) + "px");
  }
  function nb(i) {
    var r = Math.floor(i / C), c = i % C, out = [];
    for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      var rr = r + dr, cc = c + dc;
      if (rr >= 0 && rr < R && cc >= 0 && cc < C) out.push(rr * C + cc);
    }
    return out;
  }
  function plant(safe) {
    var banned = {}; banned[safe] = 1; nb(safe).forEach(function (j) { banned[j] = 1; });
    var pool = []; for (var i = 0; i < R * C; i++) if (!banned[i]) pool.push(i);
    GK.shuffle(pool).slice(0, M).forEach(function (i) { cells[i].mine = true; });
    for (i = 0; i < R * C; i++) cells[i].n = nb(i).filter(function (j) { return cells[j].mine; }).length;
  }
  function stats() {
    var b = !custom() && GK.best("time-" + opt("level")), o = { "Mines left": M - flags, Time: GK.time(elapsed) };
    if (b) o.Best = GK.time(b); GK.stats(o);
  }
  function paint(i) {
    var c = cells[i], el = els[i];
    if (c.open) {
      el.className = "ms-c o" + (c.n ? " n" + c.n : "");
      el.textContent = c.n || "";
      el.setAttribute("aria-label", c.n ? c.n + " mines nearby" : "Empty");
    } else {
      el.className = "ms-c";
      el.innerHTML = c.flag ? '<span class="flag"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 3v17" stroke="#2c2620" stroke-width="2.4"/><path d="M4 21h9" stroke="#2c2620" stroke-width="3"/><path d="M9 3l10 5-10 5z" fill="#b3261e"/></svg></span>' : c.q ? "?" : "";
      el.setAttribute("aria-label", c.flag ? "Flagged" : c.q ? "Question mark" : "Closed");
    }
  }
  function open(i) {
    var c = cells[i];
    if (c.open || c.flag) return;
    if (!started) { plant(i); started = true; t0 = GK.now(); timer = setInterval(function () { elapsed = Math.floor((GK.now() - t0) / 1000); stats(); }, 1000); }
    if (c.mine) { lose(i); return; }
    var stack = [i];
    while (stack.length) {
      var k = stack.pop(), cell = cells[k];
      if (cell.open || cell.flag) continue;
      cell.open = true; opened++; paint(k);
      if (cell.n === 0) nb(k).forEach(function (j) { if (!cells[j].open) stack.push(j); });
    }
    GK.sfx("click");
    if (opened === R * C - M) win();
  }
  function chord(i) {
    var c = cells[i];
    if (!c.open || !c.n) return;
    var around = nb(i), f = around.filter(function (j) { return cells[j].flag; }).length;
    if (f !== c.n) return;
    around.forEach(function (j) { if (!over) open(j); });
  }
  function toggleFlag(i) {
    var c = cells[i];
    if (c.open || over) return;
    if (c.flag) { c.flag = false; flags--; c.q = opt("q"); } else if (c.q) c.q = false; else { c.flag = true; flags++; }
    GK.sfx("move"); paint(i); stats();
  }
  function reveal(boomAt) {
    cells.forEach(function (c, i) {
      if (c.mine && !c.flag) { els[i].className = "ms-c o" + (i === boomAt ? " boom" : ""); els[i].innerHTML = '<span class="mine"></span>'; }
      if (!c.mine && c.flag) els[i].classList.add("wrong");
    });
  }
  function lose(i) {
    over = true; clearInterval(timer); reveal(i); GK.sfx("boom");
    GK.later(function () { GK.overlay({ title: "That was a mine", stats: [["Cleared", Math.round(opened / (R * C - M) * 100) + "%"], ["Time", GK.time(elapsed)]], buttons: [{ label: "New field", onClick: newGame }, { label: "Look at the field" }] }); }, 700);
  }
  function win() {
    over = true; clearInterval(timer);
    elapsed = Math.floor((GK.now() - t0) / 1000);
    cells.forEach(function (c, i) { if (c.mine && !c.flag) { c.flag = true; paint(i); } });
    flags = M;
    var b = custom() ? {} : GK.best("time-" + opt("level"), elapsed, true);
    stats(); GK.sfx("win");
    GK.later(function () { GK.overlay({ title: "Field cleared", text: b.isNew ? "Your fastest time on this field." : "", stats: [["Field", custom() ? R + " × " + C : LEVELS[opt("level")].name], ["Mines", M], ["Time", GK.time(elapsed)]], buttons: [{ label: "Play again", onClick: newGame }, { label: "Look at the field" }] }); }, 400);
  }

  var pressT = 0, longFired = false;
  gridEl.addEventListener("pointerdown", function (e) {
    var el = e.target.closest(".ms-c"); if (!el || over || e.button > 0) return;
    longFired = false;
    if (e.pointerType !== "mouse") pressT = setTimeout(function () { longFired = true; toggleFlag(+el.dataset.i); if (navigator.vibrate) navigator.vibrate(30); }, 420);
  });
  ["pointerup", "pointerleave", "pointercancel"].forEach(function (ev) { gridEl.addEventListener(ev, function () { clearTimeout(pressT); }); });
  gridEl.addEventListener("click", function (e) {
    var el = e.target.closest(".ms-c"); if (!el || over) return;
    if (longFired) { longFired = false; return; }
    var i = +el.dataset.i;
    if (cells[i].open) { chord(i); return; }
    if (opt("flag")) toggleFlag(i); else open(i);
  });
  gridEl.addEventListener("contextmenu", function (e) {
    var el = e.target.closest(".ms-c"); if (!el) return;
    e.preventDefault();
    if (longFired) return;
    var i = +el.dataset.i;
    if (cells[i].open) chord(i); else toggleFlag(i);
  });
  flagBtn.addEventListener("click", function () { GK.setOpt("flag", !opt("flag")); });
  levelSel.addEventListener("change", function () { GK.setOpt("level", levelSel.value); if (custom()) GK.openSettings(); });
  gridEl.addEventListener("keydown", function (e) { // arrows walk the field, F or Space flags
    var i = els.indexOf(e.target), d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -C, ArrowDown: C }[e.key]; if (i < 0) return;
    if (d) { e.preventDefault(); if (els[i + d]) els[i + d].focus(); } else if (e.key === " " && !over) { e.preventDefault(); toggleFlag(i); }
  });
  window.addEventListener("resize", size);
  GK.onRestart(newGame);
  window.__ms = { cells: function () { return cells; }, open: open, state: function () { return { over: over, R: R, C: C, M: M }; } };
  newGame();
})();
