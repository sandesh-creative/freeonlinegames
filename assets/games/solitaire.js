/* Klondike Solitaire */
(function () {
  "use strict";
  var area = GK.area;
  var SUITS = ["♠", "♥", "♣", "♦"], RANKS = ["", "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
  var draw = GK.store("sol:draw") === 3 ? 3 : 1;
  function svg(p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + "</svg>"; }
  var ICON = { undo: svg('<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>'),
    bulb: svg('<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>'),
    bolt: svg('<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>') };
  /* pip positions (x%, y%) for number cards, like a real deck */
  var PIPS = {
    1: [[50, 50]], 2: [[50, 16], [50, 84]], 3: [[50, 16], [50, 50], [50, 84]],
    4: [[30, 16], [70, 16], [30, 84], [70, 84]], 5: [[30, 16], [70, 16], [50, 50], [30, 84], [70, 84]],
    6: [[30, 16], [70, 16], [30, 50], [70, 50], [30, 84], [70, 84]],
    7: [[30, 16], [70, 16], [50, 33], [30, 50], [70, 50], [30, 84], [70, 84]],
    8: [[30, 16], [70, 16], [50, 33], [30, 50], [70, 50], [50, 67], [30, 84], [70, 84]],
    9: [[30, 16], [70, 16], [30, 38], [70, 38], [50, 50], [30, 62], [70, 62], [30, 84], [70, 84]],
    10: [[30, 16], [70, 16], [50, 27], [30, 38], [70, 38], [30, 62], [70, 62], [50, 73], [30, 84], [70, 84]]
  };
  function faceHTML(r, s) {
    var sym = SUITS[s], ix = '<span class="ix">' + RANKS[r] + "<i>" + sym + "</i></span>";
    var body;
    if (r === 1) body = '<div class="ace">' + sym + "</div>";
    else if (r > 10) body = '<div class="court"><b>' + RANKS[r] + "</b><i>" + sym + "</i><em>" + ["Jack", "Queen", "King"][r - 11] + "</em></div>";
    else body = '<div class="pips">' + PIPS[r].map(function (p) {
      return '<i style="left:' + p[0] + "%;top:" + p[1] + "%" + (p[1] > 55 ? ";transform:translate(-50%,-50%) rotate(180deg)" : "") + '">' + sym + "</i>";
    }).join("") + "</div>";
    return ix + body + '<span class="ix br">' + RANKS[r] + "<i>" + sym + "</i></span>" + '<span class="mini">' + sym + "</span>";
  }

  area.innerHTML =
    '<div class="sol-bar">' +
    '<span class="seg" role="group" aria-label="Draw mode"><button data-draw="1">Draw 1</button><button data-draw="3">Draw 3</button></span>' +
    '<span class="sol-acts"><button class="auto" data-act="auto" hidden>' + ICON.bolt + 'Auto finish</button>' +
    '<button data-act="undo">' + ICON.undo + '<span>Undo</span></button><button data-act="hint">' + ICON.bulb + '<span>Hint</span></button></span></div>' +
    '<div class="sol-board"></div>';
  var bar = area.querySelector(".sol-bar"), board = area.querySelector(".sol-board");
  var autoBtn = bar.querySelector('[data-act="auto"]');

  /* ---------- state ---------- */
  var cards = [], stock, waste, found, tab, history, moves, started, startTime, elapsed, won, busy = false, timer = 0;
  var L = {}; // layout numbers
  var slots = {};

  for (var i = 0; i < 52; i++) {
    var s = Math.floor(i / 13), r = (i % 13) + 1;
    var el = document.createElement("div");
    el.className = "c " + (s % 2 ? "red" : "blk");
    el.dataset.id = i;
    el.innerHTML = faceHTML(r, s);
    el.dataset.label = RANKS[r] + " of " + ["spades", "hearts", "clubs", "diamonds"][s];
    cards.push({ id: i, s: s, r: r, red: s % 2 === 1, up: false, el: el });
  }
  function mkSlot(cls, txt) {
    var d = document.createElement("div");
    d.className = "sol-slot " + cls;
    d.innerHTML = txt || "";
    board.appendChild(d);
    return d;
  }
  slots.stock = mkSlot("stock", '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M3 12a9 9 0 1 0 3-6.7"/><polyline points="3 3 3 9 9 9"/></svg>');
  var countEl = document.createElement("span"); countEl.className = "sol-count"; board.appendChild(countEl);
  slots.waste = mkSlot("waste");
  slots.f = [0, 1, 2, 3].map(function (k) { return mkSlot("found s" + k, SUITS[k]); });
  slots.t = [0, 1, 2, 3, 4, 5, 6].map(function () { return mkSlot("tab", ""); });
  cards.forEach(function (c) { board.appendChild(c.el); });

  function newGame() {
    clearInterval(timer);
    var deck = GK.shuffle(cards.slice());
    stock = []; waste = []; found = [[], [], [], []]; tab = [[], [], [], [], [], [], []];
    deck.forEach(function (c) { c.up = false; });
    var k = 0;
    for (var col = 0; col < 7; col++) {
      for (var j = 0; j <= col; j++) { tab[col].push(deck[k++]); }
      tab[col][col].up = true;
    }
    while (k < 52) stock.push(deck[k++]);
    history = []; moves = 0; started = false; elapsed = 0; won = false;
    paintBar(); layout(); render(); stats();
  }

  function paintBar() {
    bar.querySelectorAll("[data-draw]").forEach(function (b) { b.setAttribute("aria-pressed", +b.dataset.draw === draw ? "true" : "false"); });
  }
  function stats() {
    var w = GK.store("sol:won") || 0, p = GK.store("sol:played") || 0, best = GK.best("time");
    GK.stats({ Moves: moves, Time: GK.time(elapsed), Won: w + "/" + p, Best: best ? GK.time(best) : "–" });
  }
  function startClock() {
    if (started) return;
    started = true; startTime = Date.now();
    GK.store("sol:played", (GK.store("sol:played") || 0) + 1);
    timer = setInterval(function () { if (!won) { elapsed = Math.floor((Date.now() - startTime) / 1000); stats(); } }, 1000);
  }

  /* ---------- layout ---------- */
  function layout() {
    var full = !!document.fullscreenElement;
    var W = Math.min(area.clientWidth - 20, 920);
    var gap = Math.max(4, Math.round(W * 0.014));
    var cw = Math.floor((W - gap * 8) / 7);
    var maxByHeight = full ? (area.clientHeight - 70) / 4.4 / 1.42 : 999;
    cw = Math.min(cw, 112, Math.floor(maxByHeight));
    W = cw * 7 + gap * 8;
    L = { W: W, gap: gap, cw: cw, ch: Math.round(cw * 1.42) };
    L.tabY = L.ch + gap * 3;
    var viewH = full ? area.clientHeight - 60 : Math.max(window.innerHeight - 190, 420);
    L.maxCol = Math.max(viewH - L.tabY - gap, L.ch * 2.2);
    board.style.width = W + "px";
    board.style.setProperty("--cw", cw + "px");
    board.classList.toggle("small", cw < 62);
    countEl.style.left = colX(0) + cw / 2 + "px"; countEl.style.top = gap + L.ch - 2 + "px";
    cards.forEach(function (c) { c.el.style.width = cw + "px"; c.el.style.height = L.ch + "px"; });
    function place(el, x, y) { el.style.left = x + "px"; el.style.top = y + "px"; el.style.width = cw + "px"; el.style.height = L.ch + "px"; }
    place(slots.stock, colX(0), gap);
    place(slots.waste, colX(1), gap); slots.waste.style.visibility = "hidden";
    slots.f.forEach(function (el, i) { place(el, colX(3 + i), gap); });
    slots.t.forEach(function (el, i) { place(el, colX(i), L.tabY); });
  }
  function colX(i) { return L.gap + i * (L.cw + L.gap); }
  function colOffsets(col) {
    var down = 0, up = 0;
    col.forEach(function (c) { if (c.up) up++; else down++; });
    var dDown = L.ch * 0.12, dUp = L.ch * 0.27;
    var need = down * dDown + Math.max(0, up - 1) * dUp + L.ch;
    if (need > L.maxCol && up > 1) {
      dUp = Math.max(L.ch * 0.14, (L.maxCol - L.ch - down * dDown) / (up - 1));
    }
    return { d: dDown, u: dUp };
  }

  function render() {
    var z = 1, maxBottom = L.tabY + L.ch;
    stock.forEach(function (c, i) { pos(c, colX(0), L.gap, z++); c.el.classList.add("down"); });
    var fan = draw === 3 ? L.cw * 0.24 : 0;
    var showFrom = Math.max(0, waste.length - (draw === 3 ? 3 : 1));
    waste.forEach(function (c, i) {
      var k = Math.max(0, i - showFrom);
      pos(c, colX(1) + k * fan, L.gap, z++);
    });
    found.forEach(function (pile, f) { pile.forEach(function (c) { pos(c, colX(3 + f), L.gap, z++); }); });
    tab.forEach(function (col, t) {
      var off = colOffsets(col), y = L.tabY;
      col.forEach(function (c) { pos(c, colX(t), y, z++); y += c.up ? off.u : off.d; });
      if (col.length) maxBottom = Math.max(maxBottom, y - (col[col.length - 1].up ? off.u : off.d) + L.ch);
    });
    cards.forEach(function (c) { c.el.classList.toggle("down", !c.up); if (c.up) c.el.setAttribute("aria-label", c.el.dataset.label); else c.el.setAttribute("aria-label", "face-down card"); });
    board.style.height = maxBottom + L.gap + "px";
    countEl.textContent = stock.length ? stock.length + " left" : (waste.length ? "Tap to reuse" : "");
    var canAuto = !won && !stock.length && !waste.length && tab.every(function (col) { return col.every(function (c) { return c.up; }); });
    autoBtn.hidden = !canAuto;
  }
  function pos(c, x, y, z) { c.el.style.left = x + "px"; c.el.style.top = y + "px"; c.el.style.zIndex = z; c.x = x; c.y = y; }

  /* ---------- rules ---------- */
  function where(c) {
    var i;
    if ((i = stock.indexOf(c)) > -1) return { p: "stock", i: i };
    if ((i = waste.indexOf(c)) > -1) return { p: "waste", i: i };
    for (var f = 0; f < 4; f++) if ((i = found[f].indexOf(c)) > -1) return { p: "f", n: f, i: i };
    for (var t = 0; t < 7; t++) if ((i = tab[t].indexOf(c)) > -1) return { p: "t", n: t, i: i };
  }
  function pile(loc) { return loc.p === "stock" ? stock : loc.p === "waste" ? waste : loc.p === "f" ? found[loc.n] : tab[loc.n]; }
  function top(arr) { return arr[arr.length - 1]; }
  function canFound(c, f) {
    var t = top(found[f]);
    return t ? (t.s === c.s && c.r === t.r + 1) : c.r === 1;
  }
  function canTab(c, t) {
    var tp = top(tab[t]);
    return tp ? (tp.up && tp.red !== c.red && c.r === tp.r - 1) : c.r === 13;
  }
  function snapshot() {
    return { stock: stock.slice(), waste: waste.slice(), found: found.map(function (a) { return a.slice(); }),
      tab: tab.map(function (a) { return a.slice(); }), up: cards.map(function (c) { return c.up; }), moves: moves };
  }
  function undo() {
    if (busy || !history.length || won) return;
    var s = history.pop();
    stock = s.stock; waste = s.waste; found = s.found; tab = s.tab; moves = s.moves;
    cards.forEach(function (c, i) { c.up = s.up[i]; });
    GK.sfx("move"); render(); stats();
  }
  function doMove(from, count, to) {
    history.push(snapshot());
    if (history.length > 300) history.shift();
    var src = pile(from);
    var moved = src.splice(src.length - count, count);
    var dst = to.p === "f" ? found[to.n] : tab[to.n];
    moved.forEach(function (c) { dst.push(c); });
    if (from.p === "t" && src.length && !top(src).up) top(src).up = true;
    moves++; startClock();
    GK.sfx(to.p === "f" ? "score" : "place");
    render(); stats(); checkWin();
  }
  function drawStock() {
    if (busy || won) return;
    if (!stock.length && !waste.length) return;
    history.push(snapshot());
    if (!stock.length) {
      while (waste.length) { var c = waste.pop(); c.up = false; stock.push(c); }
    } else {
      for (var k = 0; k < draw && stock.length; k++) { var d = stock.pop(); d.up = true; waste.push(d); }
    }
    moves++; startClock(); GK.sfx("click"); render(); stats();
  }
  function stackFrom(c) {
    var loc = where(c);
    if (!loc || loc.p === "stock") return null;
    var p = pile(loc);
    if (loc.p !== "t" && loc.i !== p.length - 1) return null;
    if (!c.up) return null;
    return { loc: loc, cards: p.slice(loc.i) };
  }
  function legalTargets(st) {
    var c = st.cards[0], out = [];
    if (st.cards.length === 1) for (var f = 0; f < 4; f++) if (!(st.loc.p === "f" && st.loc.n === f) && canFound(c, f)) out.push({ p: "f", n: f });
    for (var t = 0; t < 7; t++) if (!(st.loc.p === "t" && st.loc.n === t) && canTab(c, t)) out.push({ p: "t", n: t });
    return out;
  }
  function bestTarget(st) {
    var opts = legalTargets(st);
    if (!opts.length) return null;
    var f = opts.filter(function (o) { return o.p === "f"; });
    if (f.length) return f[0];
    var nonEmpty = opts.filter(function (o) { return tab[o.n].length; });
    if (nonEmpty.length) return nonEmpty[0];
    // empty column: pointless if the king is already at the bottom of a column
    if (st.loc.p === "t" && st.loc.i === 0) return null;
    return opts[0];
  }
  function checkWin() {
    if (found.every(function (p) { return p.length === 13; })) {
      won = true; clearInterval(timer);
      elapsed = Math.floor((Date.now() - startTime) / 1000);
      GK.store("sol:won", (GK.store("sol:won") || 0) + 1);
      var b = GK.best("time", elapsed, true);
      stats(); GK.sfx("win"); autoBtn.hidden = true;
      setTimeout(function () {
        GK.overlay({ title: "You won! 🎉", text: "Finished in " + GK.time(elapsed) + " with " + moves + " moves." + (b.isNew ? " That is a new best time!" : ""),
          buttons: [{ label: "Play again", onClick: newGame }] });
      }, 400);
    }
  }

  /* ---------- hint ---------- */
  function findHint() {
    var tops = tab.map(top).filter(Boolean);
    if (waste.length) tops.unshift(top(waste));
    // 1. anything that can go to a foundation
    for (var k = 0; k < tops.length; k++) {
      for (var f = 0; f < 4; f++) if (tops[k].up && canFound(tops[k], f)) return { c: tops[k], t: { p: "f", n: f } };
    }
    // 2. move a whole face-up run off a face-down card (reveals a card) or into an empty column
    for (var t = 0; t < 7; t++) {
      var col = tab[t], i = 0;
      while (i < col.length && !col[i].up) i++;
      if (i >= col.length) continue;
      var st = { loc: { p: "t", n: t, i: i }, cards: col.slice(i) };
      var tg = legalTargets(st).filter(function (o) { return o.p === "t"; });
      for (var j = 0; j < tg.length; j++) {
        if (tab[tg[j].n].length && i > 0) return { c: col[i], t: tg[j] };
        if (!tab[tg[j].n].length && i > 0) return { c: col[i], t: tg[j] };
      }
    }
    // 3. waste card onto the tableau
    if (waste.length) {
      var ws = { loc: { p: "waste", i: waste.length - 1 }, cards: [top(waste)] };
      var wt = legalTargets(ws).filter(function (o) { return o.p === "t"; });
      if (wt.length) return { c: top(waste), t: wt[0] };
    }
    return null;
  }
  function hint() {
    if (won || busy) return;
    clearHint();
    var h = findHint();
    if (h) {
      h.c.el.classList.add("hint");
      var tp = h.t.p === "f" ? top(found[h.t.n]) : top(tab[h.t.n]);
      if (tp) tp.el.classList.add("hint"); else (h.t.p === "f" ? slots.f[h.t.n] : slots.t[h.t.n]).classList.add("hint");
    } else if (stock.length || waste.length) {
      (stock.length ? top(stock).el : slots.stock).classList.add("hint");
      GK.toast("Draw a card from the stock");
    } else { GK.toast("No more moves. Try Undo or a new game."); }
    setTimeout(clearHint, 1600);
  }
  function clearHint() { board.querySelectorAll(".hint").forEach(function (el) { el.classList.remove("hint"); }); }

  /* ---------- auto finish ---------- */
  function autoFinish() {
    if (busy) return;
    busy = true; autoBtn.hidden = true;
    (function step() {
      if (won) { busy = false; return; }
      var best = null;
      tab.forEach(function (col, t) {
        var c = top(col);
        if (!c) return;
        for (var f = 0; f < 4; f++) if (canFound(c, f) && (!best || c.r < best.c.r)) best = { c: c, from: { p: "t", n: t }, f: f };
      });
      if (!best) { busy = false; render(); return; }
      busy = false; doMove(best.from, 1, { p: "f", n: best.f }); busy = true;
      setTimeout(step, 110);
    })();
  }

  /* ---------- pointer input ---------- */
  var drag = null;
  board.addEventListener("pointerdown", function (e) {
    if (busy || won || e.button > 0) return;
    clearHint();
    var el = e.target.closest(".c");
    if (!el) { if (e.target.closest(".stock")) drawStock(); return; }
    var c = cards[+el.dataset.id];
    var loc = where(c);
    if (loc.p === "stock") { drawStock(); return; }
    var st = stackFrom(c);
    if (!st) return;
    e.preventDefault();
    drag = { st: st, x0: e.clientX, y0: e.clientY, moved: false, id: e.pointerId };
    try { board.setPointerCapture(e.pointerId); } catch (err) {}
  });
  board.addEventListener("pointermove", function (e) {
    if (!drag || e.pointerId !== drag.id) return;
    var dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
    if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 7) return;
    drag.moved = true;
    drag.st.cards.forEach(function (c, i) {
      c.el.classList.add("drag");
      c.el.style.left = c.x + dx + "px"; c.el.style.top = c.y + dy + "px"; c.el.style.zIndex = 500 + i;
    });
  });
  function endDrag(e) {
    if (!drag || e.pointerId !== drag.id) return;
    var d = drag; drag = null;
    d.st.cards.forEach(function (c) { c.el.classList.remove("drag"); });
    if (!d.moved) { tapMove(d.st); return; }
    var c0 = d.st.cards[0];
    var cx = parseFloat(c0.el.style.left) + L.cw / 2, cy = parseFloat(c0.el.style.top) + L.ch / 3;
    var target = null, bestDist = 1e9;
    legalTargets(d.st).forEach(function (t) {
      var x = colX(t.p === "f" ? 3 + t.n : t.n) + L.cw / 2;
      var y;
      if (t.p === "f") y = L.gap + L.ch / 2;
      else { var tp = top(tab[t.n]); y = tp ? tp.y + L.ch / 2 : L.tabY + L.ch / 2; }
      var dist = Math.hypot(cx - x, cy - y);
      var withinCol = Math.abs(cx - x) < L.cw * 0.9 && (t.p === "f" ? cy < L.tabY : cy > L.tabY - L.ch * 0.3);
      if (withinCol && dist < bestDist) { bestDist = dist; target = t; }
    });
    if (target) doMove(d.st.loc, d.st.cards.length, target);
    else render();
  }
  board.addEventListener("pointerup", endDrag);
  board.addEventListener("pointercancel", function (e) { if (drag) { drag = null; render(); } });
  function tapMove(st) {
    var t = bestTarget(st);
    if (t) doMove(st.loc, st.cards.length, t);
    else { var el = st.cards[0].el; el.classList.remove("shake"); void el.offsetWidth; el.classList.add("shake"); GK.sfx("bad"); }
  }

  bar.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.draw) {
      var nd = +b.dataset.draw;
      if (nd === draw) return;
      draw = nd; GK.store("sol:draw", draw); newGame(); GK.toast("New game: Draw " + draw);
    } else if (b.dataset.act === "undo") undo();
    else if (b.dataset.act === "hint") hint();
    else if (b.dataset.act === "auto") autoFinish();
  });
  window.addEventListener("keydown", function (e) {
    if (e.target.tagName === "INPUT") return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); undo(); }
    else if (e.key.toLowerCase() === "h" && !e.ctrlKey) hint();
  });
  window.addEventListener("resize", function () { layout(); render(); });
  GK.onRestart(newGame);
  newGame();
})();
