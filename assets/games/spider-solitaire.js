/* Spider Solitaire */
(function () {
  "use strict";
  var C = window.Cards, area = GK.area;
  area.classList.add("felt");
  var suits = [1, 2, 4].indexOf(GK.store("spider:suits")) >= 0 ? GK.store("spider:suits") : 1;
  area.innerHTML = '<div class="sol-bar"><span class="seg" role="group" aria-label="Suits">' +
    '<button data-s="1">1 suit</button><button data-s="2">2 suits</button><button data-s="4">4 suits</button></span>' +
    '<span class="sol-acts"><button data-act="undo">' + C.ICON.undo + '<span>Undo</span></button><button data-act="hint">' + C.ICON.bulb + '<span>Hint</span></button></span></div><div class="sol-board"></div>';
  var bar = area.querySelector(".sol-bar"), board = area.querySelector(".sol-board");
  var cards = [], tab, stock, done, hist, moves, score, L = {}, slots = [], stockSlot, doneSlots = [], startT, timer, won;

  function newGame() {
    board.querySelectorAll(".c").forEach(function (e) { e.remove(); });
    cards = [];
    var suitList = suits === 1 ? [0] : suits === 2 ? [0, 1] : [0, 1, 2, 3];
    for (var i = 0; i < 104; i++) {
      var s = suitList[Math.floor(i / 13) % suitList.length], r = (i % 13) + 1;
      var c = C.make(i, r, s); c.up = false; cards.push(c); board.appendChild(c.el);
    }
    var deck = GK.shuffle(cards.slice());
    tab = []; for (var t = 0; t < 10; t++) tab.push([]);
    for (i = 0; i < 54; i++) tab[i % 10].push(deck[i]);
    tab.forEach(function (col) { col[col.length - 1].up = true; });
    stock = deck.slice(54); done = []; hist = []; moves = 0; score = 500; won = false;
    startT = Date.now(); clearInterval(timer); timer = setInterval(stats, 1000);
    paintBar(); layout(); render(); stats();
  }
  function paintBar() { bar.querySelectorAll("[data-s]").forEach(function (b) { b.setAttribute("aria-pressed", +b.dataset.s === suits ? "true" : "false"); }); }
  function stats() { GK.stats({ Score: score, Moves: moves, Time: GK.time((Date.now() - startT) / 1000), Deals: Math.floor(stock.length / 10) }); }
  function mkSlot(cls) { var d = document.createElement("div"); d.className = "sol-slot " + cls; board.appendChild(d); return d; }
  for (var k = 0; k < 10; k++) slots.push(mkSlot("tab"));
  stockSlot = mkSlot("stock"); stockSlot.innerHTML = C.ICON.deal;
  for (k = 0; k < 8; k++) { var d = mkSlot("done"); d.textContent = ""; doneSlots.push(d); }
  function layout() {
    var full = !!document.fullscreenElement;
    var W = Math.min(area.clientWidth - 16, 1000), gap = Math.max(3, Math.round(W * 0.01));
    var cw = Math.min(Math.floor((W - gap * 11) / 10), 92);
    W = cw * 10 + gap * 11;
    L = { gap: gap, cw: cw, ch: Math.round(cw * 1.42) };
    L.tabY = L.ch + gap * 3;
    var viewH = full ? area.clientHeight - 70 : Math.max(window.innerHeight - 210, 460);
    L.maxCol = Math.max(viewH - L.tabY - gap, L.ch * 2.4);
    board.style.width = W + "px"; board.style.setProperty("--cw", cw + "px");
    board.classList.toggle("small", cw < 62);
    cards.forEach(function (c) { c.el.style.width = cw + "px"; c.el.style.height = L.ch + "px"; });
    function place(el, x, y) { el.style.left = x + "px"; el.style.top = y + "px"; el.style.width = cw + "px"; el.style.height = L.ch + "px"; }
    slots.forEach(function (el, i) { place(el, X(i), L.tabY); });
    place(stockSlot, X(9), gap);
    doneSlots.forEach(function (el, i) { place(el, gap + i * (cw * 0.42), gap); el.style.visibility = i < done.length || i === 0 ? "" : "hidden"; });
  }
  function X(i) { return L.gap + i * (L.cw + L.gap); }
  function render() {
    var z = 1;
    stock.forEach(function (c, i) { C.pos(c, X(9) - Math.floor(i / 10) * 7, L.gap, z++); c.up = false; });
    done.forEach(function (run, i) { run.forEach(function (c) { C.pos(c, L.gap + i * (L.cw * 0.42), L.gap, z++); }); });
    tab.forEach(function (col, t) {
      var down = 0, up = 0; col.forEach(function (c) { if (c.up) up++; else down++; });
      var od = L.ch * 0.1, ou = L.ch * 0.26, need = down * od + Math.max(up - 1, 0) * ou;
      if (need > L.maxCol - L.ch) { var f = (L.maxCol - L.ch) / need; od *= f; ou *= f; }
      var y = L.tabY;
      col.forEach(function (c) { C.pos(c, X(t), y, z++); y += c.up ? ou : od; });
    });
    cards.forEach(function (c) { c.el.classList.toggle("down", !c.up); c.el.setAttribute("aria-label", c.up ? c.el.dataset.label : "face-down card"); c.el.classList.remove("hint"); });
    stockSlot.style.visibility = stock.length ? "" : "hidden";
    doneSlots.forEach(function (el, i) { el.style.visibility = i <= done.length && i < 8 ? "" : "hidden"; });
  }
  function find(id) { return cards[id]; }
  function loc(c) { for (var t = 0; t < 10; t++) { var i = tab[t].indexOf(c); if (i >= 0) return { t: t, i: i }; } return null; }
  function runFrom(c) {
    var l = loc(c); if (!l || !c.up) return null;
    var col = tab[l.t];
    for (var i = l.i; i < col.length - 1; i++) if (col[i + 1].s !== col[i].s || col[i + 1].r !== col[i].r - 1) return null;
    return col.slice(l.i);
  }
  function canPut(stack, t) { var col = tab[t], top = col[col.length - 1]; return !top || top.r === stack[0].r + 1; }
  function snap() { return { tab: tab.map(function (c) { return c.slice(); }), stock: stock.slice(), done: done.map(function (r) { return r.slice(); }), up: cards.map(function (c) { return c.up; }), moves: moves, score: score }; }
  function restore(s) { tab = s.tab; stock = s.stock; done = s.done; cards.forEach(function (c, i) { c.up = s.up[i]; }); moves = s.moves; score = s.score; }
  function move(stack, t) {
    hist.push(snap());
    var from = loc(stack[0]);
    tab[from.t].splice(from.i);
    stack.forEach(function (c) { tab[t].push(c); });
    var rem = tab[from.t]; if (rem.length) rem[rem.length - 1].up = true;
    moves++; score = Math.max(0, score - 1); GK.sfx("move");
    checkRuns(t); render(); stats(); checkWin();
  }
  function checkRuns(t) {
    var col = tab[t]; if (col.length < 13) return;
    var top = col.slice(-13);
    for (var i = 0; i < 13; i++) if (!top[i].up || top[i].r !== 13 - i || top[i].s !== top[0].s) return;
    col.splice(col.length - 13); done.push(top); score += 100; GK.sfx("score");
    if (col.length) col[col.length - 1].up = true;
  }
  function deal() {
    if (!stock.length) return;
    if (tab.some(function (c) { return !c.length; })) { GK.toast("Fill every empty column before dealing"); return; }
    hist.push(snap());
    for (var t = 0; t < 10; t++) { var c = stock.pop(); c.up = true; tab[t].push(c); }
    for (t = 0; t < 10; t++) checkRuns(t);
    moves++; GK.sfx("place"); render(); stats(); checkWin();
  }
  function targets(stack) {
    var from = loc(stack[0]).t, res = [];
    for (var t = 0; t < 10; t++) if (t !== from && canPut(stack, t)) res.push(t);
    res.sort(function (a, b) { return score2(stack, b) - score2(stack, a); });
    return res;
  }
  function score2(stack, t) { var col = tab[t], top = col[col.length - 1]; if (!top) return 1; return top.s === stack[0].s ? 3 : 2; }
  function tap(c) {
    if (stock.indexOf(c) >= 0) return deal();
    var st = runFrom(c); if (!st) { shake(c); return; }
    var tg = targets(st);
    if (!tg.length) { shake(c); return; }
    move(st, tg[0]);
  }
  function shake(c) { c.el.classList.remove("shake"); void c.el.offsetWidth; c.el.classList.add("shake"); GK.sfx("bad"); }
  function hint() {
    render();
    var best = null;
    tab.forEach(function (col) {
      col.forEach(function (c) {
        var st = runFrom(c); if (!st) return;
        targets(st).forEach(function (t) {
          var top = tab[t][tab[t].length - 1], l = loc(c), below = tab[l.t][l.i - 1];
          var val = (top ? (top.s === c.s ? 30 : 10) : 2) + (below && !below.up ? 15 : 0) + (below && below.up && below.r === c.r + 1 && below.s === c.s ? -40 : 0) + (!below ? -5 : 0);
          if (!top && !below) val = -99;
          if (!best || val > best.v) best = { c: c, st: st, t: t, v: val };
        });
      });
    });
    if (best && best.v > 0) { best.st.forEach(function (c) { c.el.classList.add("hint"); }); var tp = tab[best.t][tab[best.t].length - 1]; if (tp) tp.el.classList.add("hint"); else slots[best.t].classList.add("hint"); setTimeout(function () { slots[best.t].classList.remove("hint"); }, 1500); }
    else if (stock.length) { stock[stock.length - 1].el.classList.add("hint"); GK.toast("Deal a new row from the stock"); }
    else GK.toast("No useful moves left. Try Undo.");
  }
  function checkWin() {
    if (done.length === 8 && !won) {
      won = true; clearInterval(timer); GK.sfx("win");
      var secs = Math.floor((Date.now() - startT) / 1000), b = GK.best("score-" + suits, score);
      setTimeout(function () { GK.overlay({ title: "You won! 🎉", text: "Score " + score + " in " + moves + " moves and " + GK.time(secs) + (b.isNew ? ". New best!" : "."), buttons: [{ label: "New game", onClick: newGame }] }); }, 400);
    }
  }
  C.drag(board, find, {
    start: function (c) { return stock.indexOf(c) >= 0 ? null : runFrom(c); },
    tap: tap,
    cancel: render,
    drop: function (stack, x) {
      var t = Math.max(0, Math.min(9, Math.floor((x - L.gap / 2) / (L.cw + L.gap))));
      if (t !== loc(stack[0]).t && canPut(stack, t)) { move(stack, t); return true; }
      return false;
    }
  });
  stockSlot.addEventListener("click", deal);
  bar.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.dataset.s) { suits = +b.dataset.s; GK.store("spider:suits", suits); newGame(); }
    if (b.dataset.act === "undo" && hist.length) { restore(hist.pop()); render(); stats(); }
    if (b.dataset.act === "hint") hint();
  });
  window.addEventListener("keydown", function (e) { if ((e.ctrlKey || e.metaKey) && e.key === "z" && hist.length) { e.preventDefault(); restore(hist.pop()); render(); stats(); } });
  window.addEventListener("resize", function () { layout(); render(); });
  GK.onRestart(newGame);
  window.__spider = { state: function () { return { done: done.length, stock: stock.length, moves: moves, cols: tab.map(function (c) { return c.length; }) }; }, tap: function (t) { var col = tab[t]; for (var i = 0; i < col.length; i++) if (runFrom(col[i])) { tap(col[i]); return; } }, deal: deal, hint: hint };
  newGame();
})();
