/* FreeCell */
(function () {
  "use strict";
  var C = window.Cards, area = GK.area;
  area.classList.add("felt");
  var opt = C.options([
    { k: "cells", label: "Free cells", o: [[4, "4, usual"], [3, "3"], [2, "2, hard"], [1, "1, brutal"]], d: 4, restart: true },
    { k: "deal", label: "Deal number", note: "The same number always deals the same cards", t: "number", min: 1, max: 99999, d: 1, go: "Deal", on: function (n) { newGame(n); } },
    { k: "auto", label: "Send safe cards home by themselves", t: "toggle", d: true }
  ], function () { if (tab) stats(); });
  area.innerHTML = '<div class="sol-bar"><span class="ginfo" id="fc-info"></span><span class="sol-acts">' + GK.tool("again", "Same deal", "flip") + GK.tool("undo", "Undo") + GK.tool("redo", "Redo") + GK.tool("hint", "Hint") + '</span></div><div class="sol-board"></div>';
  var bar = area.querySelector(".sol-bar"), board = area.querySelector(".sol-board"), info = area.querySelector("#fc-info");
  var cards = [], cells, found, tab, moves, L = {}, cellSlots = [], foundSlots = [], tabSlots = [], startT, timer, won, dealNo;
  for (var i = 0; i < 52; i++) { var c = C.make(i, (i % 13) + 1, Math.floor(i / 13)); cards.push(c); }
  function mkSlot(cls, txt) { var d = document.createElement("div"); d.className = "sol-slot " + cls; d.innerHTML = txt || ""; board.appendChild(d); return d; }
  for (i = 0; i < 4; i++) cellSlots.push(mkSlot("cell"));
  for (i = 0; i < 4; i++) foundSlots.push(mkSlot("found", C.SUITS[i]));
  for (i = 0; i < 8; i++) tabSlots.push(mkSlot("tab"));
  cards.forEach(function (c) { board.appendChild(c.el); });

  var hist = GK.history(snap, restore, { undo: bar.querySelector('[data-act="undo"]'), redo: bar.querySelector('[data-act="redo"]'), ok: function () { return !won; } });
  function restore(s) { cells = s.cells; found = s.found; tab = s.tab; moves = s.moves; render(); stats(); keep(); }
  function keep() { if (won) return; var s = C.pack(snap()); s.deal = dealNo; s.n = opt("cells"); s.time = Math.floor((GK.now() - startT) / 1000); C.saved(s); }
  function resume() {
    var s = C.saved(); if (!s || s.n !== opt("cells")) return false;
    newGame(s.deal);
    try { s = C.unpack(s, cards); if (s.cells.filter(Boolean).length + s.tab.concat(s.found).reduce(function (n, a) { return n + a.length; }, 0) !== 52) return true; } catch (e) { return true; }
    restore(s); startT -= s.time * 1000; GK.toast("Deal " + dealNo + " is back on the table"); return true;
  }
  function newGame(no) {
    C.saved(null); GK.hideOverlay();
    dealNo = no || 1 + Math.floor(Math.random() * 99999);
    var deck = GK.shuffle(cards.slice(), GK.rng(dealNo * 7919 + 13));
    cells = []; for (var q = 0; q < opt("cells"); q++) cells.push(null); found = [[], [], [], []]; tab = [[], [], [], [], [], [], [], []];
    deck.forEach(function (c, k) { tab[k % 8].push(c); });
    hist.clear(); moves = 0; won = false; startT = GK.now(); clearInterval(timer); timer = setInterval(stats, 1000);
    info.textContent = "Deal " + dealNo;
    layout(); render(); stats();
  }
  function stats() { var o = { Moves: moves }; if (opt("timer")) o.Time = GK.time((GK.now() - startT) / 1000); o.Home = found.reduce(function (n, p) { return n + p.length; }, 0) + " of 52"; o.Won = GK.store("fc:won") || 0; GK.stats(o); }
  function X(i) { return L.gap + i * (L.cw + L.gap); }
  function layout() {
    var full = !!document.fullscreenElement;
    var W = Math.min(area.clientWidth - 16, 900), gap = Math.max(4, Math.round(W * 0.014));
    var cw = Math.min(Math.floor((W - gap * 9) / 8), 100);
    W = cw * 8 + gap * 9;
    L = { gap: gap, cw: cw, ch: Math.round(cw * 1.42) };
    L.tabY = L.ch + gap * 3;
    var viewH = full ? area.clientHeight - 70 : Math.max(window.innerHeight - 210, 460);
    L.maxCol = Math.max(viewH - L.tabY - gap, L.ch * 2.4);
    board.style.width = W + "px"; board.style.setProperty("--cw", cw + "px"); board.classList.toggle("small", cw < 62);
    cards.forEach(function (c) { c.el.style.width = cw + "px"; c.el.style.height = L.ch + "px"; });
    function place(el, x, y) { el.style.left = x + "px"; el.style.top = y + "px"; el.style.width = cw + "px"; el.style.height = L.ch + "px"; }
    cellSlots.forEach(function (el, k) { place(el, X(k), gap); el.hidden = k >= opt("cells"); });
    foundSlots.forEach(function (el, k) { place(el, X(4 + k), gap); });
    tabSlots.forEach(function (el, k) { place(el, X(k), L.tabY); });
  }
  function render() {
    var z = 1;
    cells.forEach(function (c, k) { if (c) C.pos(c, X(k), L.gap, z++); });
    found.forEach(function (p, k) { p.forEach(function (c) { C.pos(c, X(4 + k), L.gap, z++); }); });
    tab.forEach(function (col, t) {
      var off = L.ch * 0.27; if ((col.length - 1) * off > L.maxCol - L.ch) off = (L.maxCol - L.ch) / Math.max(col.length - 1, 1);
      col.forEach(function (c, k) { C.pos(c, X(t), L.tabY + k * off, z++); });
    });
    cards.forEach(function (c) { c.el.classList.remove("hint", "sel"); });
  }
  function where(c) {
    var k = cells.indexOf(c); if (k >= 0) return { p: "cell", n: k };
    for (k = 0; k < 4; k++) if (found[k].indexOf(c) >= 0) return { p: "f", n: k };
    for (k = 0; k < 8; k++) { var i = tab[k].indexOf(c); if (i >= 0) return { p: "t", n: k, i: i }; }
  }
  function maxMove(toEmpty) {
    var fc = cells.filter(function (c) { return !c; }).length, ec = tab.filter(function (c) { return !c.length; }).length - (toEmpty ? 1 : 0);
    return (fc + 1) * Math.pow(2, Math.max(ec, 0));
  }
  function stackFrom(c) {
    var w = where(c); if (!w || w.p === "f") return null;
    if (w.p === "cell") return [c];
    var col = tab[w.n];
    for (var i = w.i; i < col.length - 1; i++) if (col[i + 1].red === col[i].red || col[i + 1].r !== col[i].r - 1) return null;
    return col.slice(w.i);
  }
  function canFound(c, k) { var p = found[k]; return c.s === k && p.length === c.r - 1; }
  function canTab(st, t) {
    var col = tab[t], top = col[col.length - 1];
    if (st.length > maxMove(!top)) return false;
    return !top || (top.red !== st[0].red && top.r === st[0].r + 1);
  }
  function snap() { return { cells: cells.slice(), found: found.map(function (a) { return a.slice(); }), tab: tab.map(function (a) { return a.slice(); }), moves: moves }; }
  function take(st) { var w = where(st[0]); if (w.p === "cell") cells[w.n] = null; else if (w.p === "t") tab[w.n].splice(w.i); }
  function doMove(st, to) {
    hist.push(); take(st);
    if (to.p === "f") found[to.n].push(st[0]);
    else if (to.p === "cell") cells[to.n] = st[0];
    else st.forEach(function (c) { tab[to.n].push(c); });
    moves++; GK.sfx(to.p === "f" ? "score" : "move");
    if (opt("auto")) autoPlay(); render(); stats(); keep(); checkWin();
  }
  function safe(c) {
    if (c.r <= 2) return true;
    var opp = c.red ? [0, 2] : [1, 3];
    return opp.every(function (k) { return found[k].length >= c.r - 1; });
  }
  function autoPlay() {
    var moved = true;
    while (moved) {
      moved = false;
      var tops = cells.filter(Boolean).concat(tab.map(function (c) { return c[c.length - 1]; }).filter(Boolean));
      for (var i = 0; i < tops.length; i++) {
        var c = tops[i];
        if (canFound(c, c.s) && safe(c)) { take([c]); found[c.s].push(c); moved = true; break; }
      }
    }
  }
  function options(st) {
    var c = st[0], res = [], w = where(c);
    if (st.length === 1 && canFound(c, c.s)) res.push({ p: "f", n: c.s, v: 100 });
    for (var t = 0; t < 8; t++) if (!(w.p === "t" && w.n === t) && canTab(st, t)) res.push({ p: "t", n: t, v: tab[t].length ? 50 : 10 });
    if (st.length === 1 && w.p !== "cell") { var k = cells.indexOf(null); if (k >= 0) res.push({ p: "cell", n: k, v: 5 }); }
    res.sort(function (a, b) { return b.v - a.v; });
    return res;
  }
  function tap(c) {
    var st = stackFrom(c); if (!st) return shake(c);
    var o = options(st); if (!o.length) return shake(c);
    doMove(st, o[0]);
  }
  function shake(c) { c.el.classList.remove("shake"); void c.el.offsetWidth; c.el.classList.add("shake"); GK.sfx("bad"); }
  function hint() {
    render();
    var best = null;
    cells.filter(Boolean).concat([].concat.apply([], tab)).forEach(function (c) {
      var st = stackFrom(c); if (!st) return;
      options(st).forEach(function (o) {
        if (o.p === "cell") return;
        var w = where(c), v = o.v + (w.p === "cell" ? 20 : 0) + (w.p === "t" && w.i > 0 ? 5 : 0);
        if (o.p === "t" && !tab[o.n].length && w.p === "t" && w.i === 0) v = -1;
        if (!best || v > best.v) best = { st: st, v: v };
      });
    });
    if (best && best.v > 0) best.st.forEach(function (c) { c.el.classList.add("hint"); });
    else GK.toast("No good move. Try a free cell or Undo.");
  }
  function checkWin() {
    if (!won && found.every(function (p) { return p.length === 13; })) {
      won = true; clearInterval(timer); GK.store("fc:won", (GK.store("fc:won") || 0) + 1); GK.sfx("win"); stats();
      var secs = Math.floor((GK.now() - startT) / 1000), b = GK.best("time" + (opt("cells") < 4 ? "-" + opt("cells") + " cells" : ""), secs, true); C.saved(null); hist.clear();
      setTimeout(function () { GK.overlay({ title: "Solved", stats: [["Deal", dealNo], ["Moves", moves], ["Time", GK.time(secs) + (b.isNew ? " (best yet)" : "")], ["Games won", GK.store("fc:won")]], buttons: [{ label: "Next deal", onClick: function () { newGame(); } }] }); }, 400);
    }
  }
  C.drag(board, function (id) { return cards[id]; }, {
    start: stackFrom, tap: tap, cancel: render,
    drop: function (st, x, y) {
      var k = Math.max(0, Math.min(7, Math.floor((x - L.gap / 2) / (L.cw + L.gap))));
      if (y < L.tabY - L.gap) {
        if (k >= 4) { if (st.length === 1 && canFound(st[0], k - 4)) { doMove(st, { p: "f", n: k - 4 }); return true; } return false; }
        if (st.length === 1 && k < cells.length && !cells[k]) { doMove(st, { p: "cell", n: k }); return true; }
        return false;
      }
      var w = where(st[0]);
      if (!(w.p === "t" && w.n === k) && canTab(st, k)) { doMove(st, { p: "t", n: k }); return true; }
      if (st.length > 1 && tab[k].length && st.length > maxMove(false)) GK.toast("Not enough free cells to move " + st.length + " cards");
      return false;
    }
  });
  bar.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.dataset.act === "again") newGame(dealNo);
    if (b.dataset.act === "hint") hint();
  });
  window.addEventListener("keydown", function (e) { if (e.key.toLowerCase() === "h" && !e.ctrlKey) hint(); });
  window.addEventListener("resize", function () { layout(); render(); });
  GK.onRestart(function () { newGame(); });
  window.__fc = { undo: hist.undo, redo: hist.redo, deal: newGame, hint: hint, state: function () { return { found: found.map(function (p) { return p.length; }), cells: cells.filter(Boolean).length, moves: moves, deal: dealNo }; }, tapTop: function (t) { var col = tab[t]; if (col.length) tap(col[col.length - 1]); } };
  if (!resume()) newGame();
})();
