/* Chess: the board, clocks and settings. The rules and the computer player are in lib/chess-engine.js */
(function () {
  "use strict";
  var E = window.ChessEngine, white = E.white, colorOf = E.colorOf, sqName = E.sqName, area = GK.area;
  var NAMES = { K: "king", Q: "queen", R: "rook", B: "bishop", N: "knight", P: "pawn" };
  var GLYPH = { K: "♚", Q: "♛", R: "♜", B: "♝", N: "♞", P: "♟" };
  var LEVEL = ["", "1 Beginner", "2 Casual", "3 Easy", "4 Steady", "5 Club", "6 Strong", "7 Expert", "8 Full power"];
  function isAI() { return opt("vs") === "ai"; }
  function isTwo() { return opt("vs") === "2p"; }

  var opt = GK.options([
    { k: "vs", label: "Opponent", o: [["ai", "Computer"], ["2p", "Friend, same screen"]], d: "ai", restart: true, redraw: true },
    { k: "level", label: "Computer level", t: "select", o: LEVEL.slice(1).map(function (n, i) { return [i + 1, n]; }), d: 2, restart: true, when: isAI },
    { k: "side", label: "You play", o: [["w", "White"], ["b", "Black"], ["r", "Random"]], d: "w", restart: true, when: isAI },
    { k: "clock", label: "Clock", t: "select", o: [["0", "No clock"], ["1+0", "1 minute"], ["3+2", "3 minutes, 2 s a move"], ["5+0", "5 minutes"], ["10+0", "10 minutes"], ["15+10", "15 minutes, 10 s a move"], ["30+0", "30 minutes"]], d: "0", restart: true },
    { k: "board", label: "Board", o: [["walnut", "Walnut", "#b58a5e"], ["green", "Green", "#6f8f57"], ["blue", "Blue", "#6d8ba6"], ["slate", "Slate", "#77746e"], ["sand", "Sand", "#cfa76c"]], d: "walnut", on: look },
    { k: "pieces", label: "Pieces", o: [["classic", "Classic"], ["wood", "Wooden"], ["symbols", "Symbols"], ["letters", "Letters"]], d: "classic", on: look },
    { k: "dots", label: "Show legal moves", t: "toggle", d: true, on: look },
    { k: "coords", label: "Show coordinates", t: "toggle", d: true, on: look },
    { k: "turnboard", label: "Turn the board for Black", t: "toggle", d: false, when: isTwo, on: look }
  ]);

  /* ---------- drawing ---------- */
  var BASE = '<path d="M11 39.5h23V36c0-2-1.5-3.5-3.5-3.5h-16C12.5 32.5 11 34 11 36z"/>';
  var SHAPE = {
    P: '<path d="M22.5 16c-5 3-4.5 10-7.5 16.5h15C27 26 27.5 19 22.5 16z"/><circle cx="22.5" cy="13.5" r="6"/>',
    R: '<path d="M11.5 8h5v3.5h3.5V8h5v3.5h3.5V8h5v8.5L30 19.5l1 13H14l1-13-3.5-3z"/><path class="ln" d="M15 19.5h15"/>',
    N: '<path d="M13.5 32.5c0-8.5 8.5-9 8-14.5l-6 4.5c-1.5 1-3.5 1.5-4.5.5l-2-3.5L15.5 11l.5-5.5 4 3.5c9.5 0 13.5 9 13 23.5z"/><circle class="dt" cx="19" cy="13.5" r="1.3"/><path class="ln" d="M24 12.5c4 2.5 5.5 8 5.5 14"/>',
    B: '<circle cx="22.5" cy="7.5" r="2.8"/><path d="M22.5 10c-6.5 4.5-9.5 9.5-8.5 14.5.6 3.2 3.5 4.5 4 8h9c.5-3.5 3.4-4.8 4-8 1-5-2-10-8.5-14.5z"/><path class="ln" d="M22.5 16v8M18.5 20h8"/>',
    Q: '<path d="M8.5 13.5 14 32.5h17l5.5-19-7.5 9-2-12-4.5 11-4.5-11-2 12z"/><circle cx="8.5" cy="12" r="2.3"/><circle cx="18" cy="9" r="2.3"/><circle cx="27" cy="9" r="2.3"/><circle cx="36.5" cy="12" r="2.3"/><path class="ln" d="M13.5 28.5h18"/>',
    K: '<path d="M21 4.5h3v3h3v3h-3v4h-3v-4h-3v-3h3z"/><path d="M22.5 15.5c-3-4.5-13.5-3.5-13.5 4 0 5 5 8 5.5 13h16c.5-5 5.5-8 5.5-13 0-7.5-10.5-8.5-13.5-4z"/><path class="ln" d="M22.5 17v11M14 28.5h17"/>'
  };
  var sprite = '<svg width="0" height="0" style="position:absolute" aria-hidden="true">' + Object.keys(SHAPE).map(function (k) {
    return '<symbol id="cp-' + k + '" viewBox="4 2 37 41">' + SHAPE[k] + BASE + "</symbol>"; }).join("") + "</svg>";
  function piece(p) {
    var u = p.toUpperCase(), c = white(p) ? "w" : "b", st = opt("pieces");
    if (st === "symbols") return '<span class="pc gl ' + c + '">' + GLYPH[u] + "︎</span>";
    if (st === "letters") return '<span class="pc lt ' + c + '"><i>' + u + "</i></span>";
    return '<svg class="pc sv ' + c + '" aria-hidden="true"><use href="#cp-' + u + '"/></svg>';
  }

  area.innerHTML = sprite +
    '<div class="ch-wrap"><div class="ch-main"><div class="ch-pl top"></div><div class="ch-board" role="grid" aria-label="Chess board"></div><div class="ch-pl bot"></div></div>' +
    '<div class="ch-panel"><button type="button" class="ch-set" data-a="set"><span></span>Change</button>' +
    '<div class="ch-status" aria-live="polite"></div><div class="ch-moves" tabindex="0" aria-label="Moves"></div>' +
    '<div class="ch-row">' + ["undo|Undo", "redo|Redo", "hint|Hint", "flip|Flip", "flag|Resign"].map(function (x) {
      var a = x.split("|"); return '<button type="button" data-a="' + a[0] + '" title="' + a[1] + '">' + GK.icon[a[0]] + "<span>" + a[1] + "</span></button>"; }).join("") + "</div></div></div>";
  function $(s) { return area.querySelector(s); }
  var boardEl = $(".ch-board"), statusEl = $(".ch-status"), movesEl = $(".ch-moves"), btn = {};
  area.querySelectorAll("[data-a]").forEach(function (b) { btn[b.dataset.a] = b; });

  var state = null, past, future, sans, legalNow, selected = null, last = null, flipped = false, over = null, thinking = 0, seen = {};
  var me = "w", clock = null, tips = null, focusSq = 52, squares = [];
  for (var r0 = 0; r0 < 8; r0++) {
    var line = document.createElement("div"); line.setAttribute("role", "row"); line.style.display = "contents"; boardEl.appendChild(line);
    for (var c0 = 0; c0 < 8; c0++) { var d = document.createElement("div"); d.className = "ch-sq"; d.setAttribute("role", "gridcell"); line.appendChild(d); squares.push(d); }
  }
  function look() {
    boardEl.dataset.board = opt("board"); boardEl.dataset.pieces = opt("pieces"); boardEl.classList.toggle("noco", !opt("coords"));
    if (state) render();
  }

  /* ---------- a game ---------- */
  function fresh() {
    state = E.newState(); past = []; future = []; sans = []; selected = null; last = null; over = null; thinking = 0; tips = null; seen = {};
    seen[E.posKey(state)] = 1; legalNow = E.legal(state);
    me = opt("side") === "r" ? (Math.random() < 0.5 ? "w" : "b") : opt("side");
    var c = opt("clock").split("+");
    clock = +c[0] ? { w: c[0] * 60, b: c[0] * 60, inc: +c[1] || 0 } : null;
    flipped = isAI() && me === "b";
  }
  function newGame() { fresh(); GK.store("chess:game", null); size(); render(); maybeAI(); }
  function save() {
    if (over || !sans.length) { GK.store("chess:game", null); return; }
    GK.store("chess:game", { vs: opt("vs"), level: opt("level"), me: me, clockOpt: opt("clock"), clock: clock && { w: clock.w, b: clock.b },
      moves: past.slice(1).map(function (h) { return h.move; }).concat([last]).map(function (m) { return [m.from, m.to, m.promo || ""]; }) });
  }
  function load() { // carry on with the game from the last visit
    var g = GK.store("chess:game");
    fresh();
    if (!g || !g.moves || g.vs !== opt("vs") || g.level !== opt("level") || g.clockOpt !== opt("clock")) return;
    try {
      me = g.me; flipped = isAI() && me === "b";
      g.moves.forEach(function (x) { apply(legalNow.filter(function (m) { return m.from === x[0] && m.to === x[1] && (m.promo || "") === x[2]; })[0]); });
      if (clock && g.clock) { clock.w = g.clock.w; clock.b = g.clock.b; }
      judge(); if (over) fresh(); else GK.toast("Your last game is back on the board");
    } catch (e) { fresh(); }
  }

  function apply(m) {
    var s = E.san(state, m, legalNow);
    past.push({ state: state, move: last, seen: JSON.stringify(seen), clock: clock && { w: clock.w, b: clock.b } });
    if (clock) clock[state.turn] += clock.inc;
    state = E.make(state, m); sans.push(s); last = m; selected = null; tips = null;
    var k = E.posKey(state); seen[k] = (seen[k] || 0) + 1;
    legalNow = E.legal(state);
  }
  function judge() {
    var winner = state.turn === "w" ? "Black" : "White";
    if (!legalNow.length) over = E.inCheck(state, state.turn) ? { win: winner, why: "Checkmate" } : { why: "Stalemate, no legal move left" };
    else if (state.half >= 100) over = { why: "Fifty moves without a capture or a pawn move" };
    else if (E.insufficient(state.b)) over = { why: "Not enough pieces left to checkmate" };
    else if (seen[E.posKey(state)] >= 3) over = { why: "The same position came up three times" };
  }
  function play(m, dragged) {
    future = []; apply(m); judge();
    GK.sfx(m.cap !== "." ? "place" : "move");
    if (!over && E.inCheck(state, state.turn)) GK.sfx("hit");
    render(); if (!dragged) slide(m); save();
    if (over) finish(); else maybeAI();
  }
  function finish() {
    thinking = 0; GK.store("chess:game", null);
    var mine = me === "w" ? "White" : "Black", res = !over.win ? "draw" : !isAI() ? "two" : over.win === mine ? "win" : "loss", lv = opt("level"), r;
    render();
    if (isAI()) {
      var rec = GK.store("chess:record") || {}; r = rec["L" + lv] = rec["L" + lv] || { win: 0, loss: 0, draw: 0 }; r[res]++; GK.store("chess:record", rec);
      if (res === "win") GK.best("level", lv);
    }
    GK.sfx(res === "win" || res === "two" ? "win" : res === "loss" ? "lose" : "score");
    var rows = [["Result", over.why], ["Moves", Math.ceil(sans.length / 2)]], g = state;
    if (r) rows.push(["Level " + lv + " so far", r.win + " won, " + r.loss + " lost, " + r.draw + " drawn"]);
    setTimeout(function () {
      if (state !== g || !over) return;
      GK.overlay({ title: res === "win" ? "You won" : res === "loss" ? "The computer wins" : res === "draw" ? "It's a draw" : over.win + " wins", stats: rows,
        buttons: [{ label: "New game", onClick: newGame }, { label: "Look at the board" }] });
    }, 600);
  }

  /* ---------- computer ---------- */
  var worker = null, job = 0, waiting = {};
  try {
    worker = new Worker(document.querySelector('script[src*="chess-engine"]').src);
    worker.onmessage = function (e) { var f = waiting[e.data.id]; delete waiting[e.data.id]; if (f) f(e.data.move); };
    worker.onerror = function () { worker = null; var all = waiting; waiting = {}; Object.keys(all).forEach(function (k) { all[k](null); }); };
  } catch (e) { worker = null; }
  function ask(level, limit, done) {
    var id = ++job, s = state, sn = seen;
    if (worker) { waiting[id] = function (m) { done(m || E.think(s, level, sn, 900)); }; worker.postMessage({ id: id, state: s, level: level, seen: sn, limit: limit }); }
    else setTimeout(function () { done(E.think(s, level, sn, Math.min(limit, 1500))); }, 30);
    return id;
  }
  function maybeAI() {
    if (over || !isAI() || state.turn === me || thinking) return;
    var t0 = Date.now(), limit = clock ? Math.max(150, clock[state.turn] * 1000 / 35) : 9999;
    var mine = thinking = ask(opt("level"), limit, function (m) {
      (function land() { // the reply waits at least half a second, and never arrives while the game is paused
        if (thinking !== mine) return;
        if (GK.paused() || Date.now() - t0 < 500) { setTimeout(land, 60); return; }
        thinking = 0; play(legalNow.filter(function (x) { return x.from === m.from && x.to === m.to && x.promo === m.promo; })[0]);
      })();
    });
    render();
  }
  function hint() {
    if (!myTurn()) return;
    statusEl.textContent = "Looking for a good move…"; btn.hint.disabled = true;
    var s = state;
    ask(7, 1200, function (m) { btn.hint.disabled = false; if (state !== s || over) return; tips = m; selected = m.from; render(); });
  }

  /* ---------- clocks ---------- */
  var tickAt = GK.now();
  setInterval(function () {
    var now = GK.now(), dt = (now - tickAt) / 1000; tickAt = now;
    if (!clock || over || !sans.length) return; // the clock starts after White's first move
    var t = state.turn, before = Math.ceil(clock[t]); clock[t] = Math.max(0, clock[t] - dt);
    if (clock[t] <= 10 && Math.ceil(clock[t]) !== before && (!isAI() || t === me)) GK.sfx("click");
    if (!clock[t]) {
      var other = t === "w" ? "b" : "w", lone = state.b.every(function (p) { return p === "." || colorOf(p) !== other || p.toUpperCase() === "K"; });
      over = lone ? { why: "Time ran out, but a lone king cannot win" } : { win: other === "w" ? "White" : "Black", why: "Time ran out" };
      GK.hideOverlay(); finish(); return;
    }
    paintPlayers();
  }, 100);
  function clockText(s) { var c = Math.ceil(s); return s < 20 ? s.toFixed(1) : Math.floor(c / 60) + ":" + ("0" + c % 60).slice(-2); }

  /* ---------- painting ---------- */
  function size() {
    var full = !!document.fullscreenElement, w = area.clientWidth - 28, wide = w > 700;
    $(".ch-wrap").classList.toggle("wide", wide);
    var h = (full ? area.clientHeight : Math.max(window.innerHeight - 190, 380)) - 118;
    var sq = Math.floor((Math.min(wide ? w - 284 : w, h, 680) - 16) / 8);
    boardEl.style.width = boardEl.style.height = sq * 8 + 16 + "px";
    area.style.setProperty("--sq", sq + "px");
  }
  function taken() {
    var n = {}, out = { w: "", b: "", diff: 0 };
    E.START.split("").forEach(function (p) { if (p !== ".") n[p] = (n[p] || 0) + 1; });
    state.b.forEach(function (p) { if (p !== ".") { n[p]--; out.diff += (white(p) ? 1 : -1) * { P: 1, N: 3, B: 3, R: 5, Q: 9, K: 0 }[p.toUpperCase()]; } });
    "QRBNP".split("").forEach(function (u) { for (var k = 0; k < n[u.toLowerCase()]; k++) out.w += GLYPH[u] + "︎"; for (k = 0; k < n[u]; k++) out.b += GLYPH[u] + "︎"; });
    return out;
  }
  function paintPlayers() {
    var cap = taken(), view = turned();
    [[".top", view ? "w" : "b"], [".bot", view ? "b" : "w"]].forEach(function (x) {
      var c = x[1], name = c === "w" ? "White" : "Black", lead = c === "w" ? cap.diff : -cap.diff;
      if (isAI()) name = c === me ? "You" : "Computer, level " + opt("level");
      $(".ch-pl" + x[0]).innerHTML = '<i class="' + c + '"></i><b>' + name + "</b><span>" + cap[c] + (lead > 0 ? " +" + lead : "") + "</span>" +
        (clock ? '<time class="' + (state.turn === c && !over ? "on" : "") + (clock[c] < 20 ? " low" : "") + '">' + clockText(clock[c]) + "</time>" : "");
    });
  }
  function turned() { return isTwo() && opt("turnboard") ? (state.turn === "b") !== flipped : flipped; }
  function render() {
    var targets = {}, flip = turned(), canMove = myTurn();
    if (selected !== null) legalNow.forEach(function (m) { if (m.from === selected) targets[m.to] = m; });
    var checkSq = E.inCheck(state, state.turn) ? E.kingSq(state.b, state.turn) : -1;
    for (var v = 0; v < 64; v++) {
      var idx = flip ? 63 - v : v, p = state.b[idx], el = squares[v], r = idx >> 3, c = idx & 7;
      el.className = "ch-sq " + ((r + c) % 2 ? "d" : "l") + (last && (last.from === idx || last.to === idx) ? " last" : "") + (selected === idx ? " sel" : "") +
        (checkSq === idx ? " check" : "") + (tips && tips.to === idx ? " tip" : "") + (canMove && p !== "." && colorOf(p) === state.turn ? " mine" : "");
      el.dataset.i = idx; el.tabIndex = idx === focusSq ? 0 : -1;
      var html = p !== "." ? piece(p) : "";
      if (targets[idx] && opt("dots")) html += p !== "." || targets[idx].ep ? '<span class="ring"></span>' : '<span class="dot"></span>';
      if ((v & 7) === 0) html += '<span class="co r">' + (8 - r) + "</span>";
      if (v >= 56) html += '<span class="co f">' + E.FILES[c] + "</span>";
      el.innerHTML = html;
      el.setAttribute("aria-label", sqName(idx) + (p !== "." ? ", " + (white(p) ? "white " : "black ") + NAMES[p.toUpperCase()] : "") + (targets[idx] ? ", can move here" : ""));
    }
    statusEl.textContent = over ? (over.win ? over.win + " wins. " : "Draw. ") + over.why : tips ? "Try " + E.san(state, tips, legalNow) : thinking ? "Computer is thinking…" :
      (isAI() ? "Your move" : (state.turn === "w" ? "White" : "Black") + " to move") + (checkSq > -1 ? ". Check!" : "");
    statusEl.classList.toggle("end", !!over);
    var mh = "", n = sans.length;
    for (var k = 0; k < n; k += 2) mh += '<span class="n">' + (k / 2 + 1) + "</span><span" + (k === n - 1 ? ' class="cur"' : "") + ">" + sans[k] + "</span><span" + (k + 1 === n - 1 ? ' class="cur"' : "") + ">" + (sans[k + 1] || "") + "</span>";
    movesEl.innerHTML = mh || "<p>Moves will be listed here.</p>"; movesEl.scrollTop = movesEl.scrollHeight;
    btn.set.firstChild.textContent = (isAI() ? "Level " + LEVEL[opt("level")] : "Two players") + (clock ? ", " + opt("clock").replace("+0", " min") : "");
    btn.undo.disabled = !past.length || (isAI() && past.length === 1 && me === "b"); btn.redo.disabled = !future.length || !!thinking;
    btn.flag.disabled = !!over || !n; btn.hint.disabled = !canMove;
    paintPlayers();
    GK.stats({ Move: state.full, Turn: state.turn === "w" ? "White" : "Black" });
  }
  function at(idx) { return squares[turned() ? 63 - idx : idx]; }
  function slide(m) {
    var el = at(m.to).querySelector(".pc"); if (!el || !el.animate || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var k = (turned() ? -1 : 1) * parseFloat(area.style.getPropertyValue("--sq")), dx = (m.from & 7) - (m.to & 7), dy = (m.from >> 3) - (m.to >> 3);
    at(m.to).style.zIndex = 4; setTimeout(function () { squares.forEach(function (q) { q.style.zIndex = ""; }); }, 170);
    el.animate([{ transform: "translate(" + dx * k + "px," + dy * k + "px)" }, { transform: "none" }], { duration: 160, easing: "ease-out" });
  }

  /* ---------- input: tap, drag or arrow keys ---------- */
  function myTurn() { return !over && !thinking && (!isAI() || state.turn === me); }
  function movable(idx) { return legalNow.some(function (m) { return m.from === idx; }); }
  function tryMove(from, to, dragged) {
    var o = legalNow.filter(function (m) { return m.from === from && m.to === to; });
    if (!o.length) return false;
    if (o.length > 1) { render(); askPromotion(o); } else play(o[0], dragged);
    return true;
  }
  function press(idx) {
    if (!myTurn()) return;
    focusSq = idx; tips = null;
    if (selected !== null && selected !== idx && tryMove(selected, idx)) return;
    if (selected === idx) selected = null;
    else if (movable(idx)) { selected = idx; GK.sfx("click"); }
    else {
      if (state.b[idx] !== "." && colorOf(state.b[idx]) === state.turn && E.inCheck(state, state.turn)) GK.toast("You are in check. That piece cannot help.");
      selected = null;
    }
    render();
  }
  var drag = null;
  boardEl.addEventListener("pointerdown", function (e) {
    var el = e.target.closest(".ch-sq"); if (!el || e.button > 0 || !myTurn()) return;
    var idx = +el.dataset.i;
    drag = { from: idx, x: e.clientX, y: e.clientY, can: movable(idx), on: false };
    if (drag.can && selected !== idx) { tips = null; selected = focusSq = idx; GK.sfx("click"); render(); drag.fresh = true; }
    try { boardEl.setPointerCapture(e.pointerId); } catch (x) {}
  });
  boardEl.addEventListener("pointermove", function (e) {
    if (!drag || !drag.can) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.on && Math.hypot(dx, dy) < 6) return;
    if (!drag.on) { drag.on = true; drag.el = at(drag.from).querySelector(".pc"); at(drag.from).classList.add("lift"); }
    if (drag.el) drag.el.style.transform = "translate(" + dx + "px," + dy + "px) scale(1.12)";
  });
  boardEl.addEventListener("pointerup", function (e) {
    var g = drag; drag = null; if (!g || !myTurn()) return;
    if (!g.on) { if (!g.fresh) press(g.from); return; }
    var r = boardEl.getBoundingClientRect(), sq = (r.width - 16) / 8, c = Math.floor((e.clientX - r.left - 8) / sq), w = Math.floor((e.clientY - r.top - 8) / sq);
    var to = c >= 0 && c < 8 && w >= 0 && w < 8 ? (turned() ? 63 - (w * 8 + c) : w * 8 + c) : -1;
    if (to < 0 || to === g.from || !tryMove(g.from, to, true)) render();
  });
  boardEl.addEventListener("pointercancel", function () { drag = null; render(); });
  boardEl.addEventListener("keydown", function (e) {
    var st = { ArrowUp: -8, ArrowDown: 8, ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (st) {
      e.preventDefault(); if (turned()) st = -st;
      var n = focusSq + st; if (n < 0 || n > 63 || (Math.abs(st) === 1 && (n >> 3) !== (focusSq >> 3))) return;
      focusSq = n; squares.forEach(function (el) { el.tabIndex = +el.dataset.i === n ? 0 : -1; }); at(n).focus();
    } else if (e.key === "Enter" || e.key === " ") { e.preventDefault(); press(focusSq); at(focusSq).focus(); }
  });
  function askPromotion(o) {
    var ov = GK.overlay({ title: "Promote to", buttons: [] }), row = document.createElement("div"); row.className = "ch-promo"; row.dataset.pieces = opt("pieces");
    ["Q", "R", "B", "N"].forEach(function (q) {
      var b = document.createElement("button"); b.type = "button"; b.innerHTML = piece(state.turn === "w" ? q : q.toLowerCase()) + "<small>" + NAMES[q] + "</small>";
      b.addEventListener("click", function () { GK.hideOverlay(); play(o.filter(function (m) { return m.promo === q; })[0]); });
      row.appendChild(b);
    });
    ov.querySelector(".box").appendChild(row);
  }

  /* ---------- undo, redo, resign ---------- */
  function back() {
    var h = past.pop(); future.push({ move: last, clock: clock && { w: clock.w, b: clock.b } }); sans.pop();
    state = h.state; last = h.move; seen = JSON.parse(h.seen); if (clock && h.clock) { clock.w = h.clock.w; clock.b = h.clock.b; }
    legalNow = E.legal(state); over = null; selected = null; tips = null;
  }
  function undo() {
    if (btn.undo.disabled) return;
    thinking = 0; GK.hideOverlay();
    back(); while (isAI() && state.turn !== me && past.length) back();
    GK.sfx("move"); render(); save(); maybeAI();
  }
  function redo() {
    if (btn.redo.disabled) return;
    do { var f = future.pop(); apply(f.move); if (clock && f.clock) { clock.w = f.clock.w; clock.b = f.clock.b; } } while (isAI() && state.turn !== me && future.length);
    judge(); GK.sfx("move"); render(); save(); if (over) finish(); else maybeAI();
  }
  $(".ch-panel").addEventListener("click", function (e) {
    var b = e.target.closest("[data-a]"); if (!b) return;
    var a = b.dataset.a;
    if (a === "undo") undo(); else if (a === "redo") redo(); else if (a === "hint") hint(); else if (a === "flip") { flipped = !flipped; render(); } else if (a === "set") GK.openSettings();
    else if (a === "flag") GK.overlay({ title: "Resign this game?", buttons: [{ label: "Resign", onClick: function () {
      if (!over) { over = { win: (isAI() ? me : state.turn) === "w" ? "Black" : "White", why: "Resignation" }; finish(); } } }, { label: "Keep playing" }] });
  });
  GK.undoKeys(undo, redo);
  window.addEventListener("resize", size);
  GK.onRestart(newGame);
  window.__chess = { state: function () { return { sans: sans.slice(), over: over, turn: state.turn, thinking: thinking, clock: clock, me: me, future: future.length, worker: !!worker }; }, press: press,
    uci: function (u) { return tryMove((8 - u[1]) * 8 + "abcdefgh".indexOf(u[0]), (8 - u[3]) * 8 + "abcdefgh".indexOf(u[2])); } }; // used by automated tests
  load(); look(); size(); render(); maybeAI();
})();
