/* Checkers (English draughts) vs computer or 2 players */
(function () {
  "use strict";
  var area = GK.area;
  function isAI() { return opt("mode") === "ai"; }
  var opt = GK.options([
    { k: "mode", label: "Opponent", o: [["ai", "Computer"], ["2p", "Two players"]], d: "ai", restart: true, redraw: true },
    { k: "level", label: "Level", o: [["easy", "Easy"], ["medium", "Medium"], ["hard", "Hard"]], d: "medium", when: isAI },
    { k: "side", label: "You play", o: [["red", "Red"], ["black", "Black"]], d: "red", restart: true, when: isAI },
    { k: "first", label: "Who starts", o: [["red", "Red"], ["black", "Black"]], d: "red", restart: true },
    { k: "force", label: "Captures are compulsory", note: "The official rule", t: "toggle", d: true, restart: true },
    { k: "board", label: "Board", o: [["wood", "Wood", "#7a5233"], ["green", "Green", "#4f6f47"], ["grey", "Grey", "#5d5a55"]], d: "wood", on: look },
    { k: "show", label: "Mark pieces that can move", t: "toggle", d: true, on: function () { if (B) draw(); } }
  ]);
  area.innerHTML = '<div class="bd"><div class="bd-bar"><span class="seg2"></span>' + GK.tool("undo", "Undo") + GK.tool("redo", "Redo") + '</div><div class="bd-status" aria-live="polite"></div><div class="bd-frame"><div class="ck-board bd-grid" role="group" aria-label="Checkers board"></div></div></div>';
  GK.quick(area.querySelector(".seg2"), "mode");
  var el = area.querySelector(".ck-board"), statusEl = area.querySelector(".bd-status");
  function look() { el.dataset.board = opt("board"); }
  var sq = [];
  for (var i = 0; i < 64; i++) { var d = document.createElement("button"); d.type = "button"; d.className = "ck-sq " + (((i >> 3) + i) % 2 ? "dk" : "lt"); d.dataset.i = i; el.appendChild(d); sq.push(d); }
  var B, turn, sel, lastMove, over, busy, quiet, me = 1;
  var hist = GK.history(function () { return { B: B.slice(), turn: turn, last: lastMove, quiet: quiet }; }, function (h) { B = h.B; turn = h.turn; lastMove = h.last; quiet = h.quiet; over = false; sel = -1; GK.hideOverlay(); draw(); },
    { undo: area.querySelector('[data-act="undo"]'), redo: area.querySelector('[data-act="redo"]'), ok: function () { return !busy; } });

  function reset() {
    GK.cancelLater(); me = isAI() && opt("side") === "black" ? -1 : 1;
    B = new Array(64).fill(0);
    for (var k = 0; k < 64; k++) if (((k >> 3) + k) % 2) { if (k < 24) B[k] = -1; else if (k >= 40) B[k] = 1; }
    turn = opt("first") === "red" ? 1 : -1; sel = -1; hist.clear(); lastMove = null; over = false; busy = false; quiet = 0;
    look(); draw(); reply();
  }
  var DIRS = [-9, -7, 7, 9];
  function rc(k) { return [k >> 3, k & 7]; }
  function step(k, d) { var r = (k >> 3) + (d > 0 ? 1 : -1), c = (k & 7) + (d === -9 || d === 7 ? -1 : 1); if (r < 0 || r > 7 || c < 0 || c > 7) return -1; return r * 8 + c; }
  function dirsFor(p) { return Math.abs(p) === 2 ? DIRS : p > 0 ? [-9, -7] : [7, 9]; }
  function moves(b, side) {
    var jumps = [], plain = [];
    for (var k = 0; k < 64; k++) {
      var p = b[k]; if (!p || Math.sign(p) !== side) continue;
      jumpFrom(b, k, p, [k], [], jumps);
      dirsFor(p).forEach(function (d) { var t = step(k, d); if (t >= 0 && !b[t]) plain.push({ path: [k, t], caps: [] }); });
    }
    return jumps.length && opt("force") ? jumps : jumps.concat(plain);
  }
  function jumpFrom(b, k, p, path, caps, out) {
    var found = false;
    dirsFor(p).forEach(function (d) {
      var m = step(k, d); if (m < 0) return; var t = step(m, d); if (t < 0) return;
      if (b[m] && Math.sign(b[m]) === -Math.sign(p) && caps.indexOf(m) < 0 && !b[t]) {
        found = true;
        var nb = b.slice(); nb[t] = p; nb[k] = 0;
        var crowned = Math.abs(p) === 1 && ((p > 0 && t < 8) || (p < 0 && t >= 56));
        if (crowned) out.push({ path: path.concat(t), caps: caps.concat(m) });
        else jumpFrom(nb, t, p, path.concat(t), caps.concat(m), out);
      }
    });
    if (!found && caps.length) out.push({ path: path, caps: caps });
  }
  function apply(b, m) {
    var nb = b.slice(), from = m.path[0], to = m.path[m.path.length - 1], p = nb[from];
    nb[from] = 0; m.caps.forEach(function (c) { nb[c] = 0; });
    if (p === 1 && to < 8) p = 2; if (p === -1 && to >= 56) p = -2;
    nb[to] = p; return nb;
  }
  function evalB(b) {
    var s = 0;
    for (var k = 0; k < 64; k++) {
      var p = b[k]; if (!p) continue;
      var r = k >> 3, c = k & 7, v = Math.abs(p) === 2 ? 175 : 100 + (p > 0 ? 7 - r : r) * 4;
      if (c >= 2 && c <= 5 && r >= 2 && r <= 5) v += 6;
      if (Math.abs(p) === 1 && ((p > 0 && r === 7) || (p < 0 && r === 0))) v += 8;
      s += p > 0 ? v : -v;
    }
    return s;
  }
  function search(b, side, depth, a, be) {
    var ms = moves(b, side);
    if (!ms.length) return side > 0 ? -100000 - depth : 100000 + depth;
    if (depth <= 0 && !ms[0].caps.length) return evalB(b);
    if (depth <= -6) return evalB(b);
    if (side > 0) { var best = -1e9; for (var i = 0; i < ms.length; i++) { best = Math.max(best, search(apply(b, ms[i]), -1, depth - 1, a, be)); a = Math.max(a, best); if (a >= be) break; } return best; }
    var worst = 1e9; for (i = 0; i < ms.length; i++) { worst = Math.min(worst, search(apply(b, ms[i]), 1, depth - 1, a, be)); be = Math.min(be, worst); if (a >= be) break; } return worst;
  }
  function aiMove() {
    var level = opt("level"), ms = moves(B, -me), depth = { easy: 1, medium: 4, hard: 7 }[level];
    var scored = ms.map(function (m) { return { m: m, v: me * search(apply(B, m), me, depth - 1, -1e9, 1e9) + (level === "easy" ? Math.random() * 120 : Math.random() * 4) }; });
    scored.sort(function (x, y) { return x.v - y.v; });
    return scored[0].m;
  }
  function play(m) {
    if (!isAI() || turn === me) hist.push();
    var capt = m.caps.length;
    B = apply(B, m); lastMove = m; sel = -1;
    quiet = capt ? 0 : quiet + 1;
    GK.sfx(capt ? "score" : "place");
    turn = -turn; draw(); check();
    reply();
  }
  function reply() { if (!over && isAI() && turn === -me) { busy = true; draw(); GK.later(function () { var mv = aiMove(); busy = false; play(mv); }, 420); } }
  function check() {
    var ms = moves(B, turn);
    if (!ms.length) {
      over = true; var winner = turn === -1 ? "Red" : "Black", youWin = isAI() ? turn === -me : null, left = B.filter(Boolean).length, rows = [["Pieces left", left]];
      GK.sfx(youWin === false ? "lose" : "win");
      if (isAI()) { var rec = GK.store("ck:record") || {}, r = rec[opt("level")] = rec[opt("level")] || [0, 0]; r[youWin ? 0 : 1]++; GK.store("ck:record", rec); rows.push(["On " + opt("level"), r[0] + " won, " + r[1] + " lost"]); }
      draw(); GK.later(function () { GK.overlay({ title: isAI() ? (youWin ? "You won" : "The computer won") : winner + " wins", stats: rows, buttons: [{ label: "Play again", onClick: reset }, { label: "Look at the board" }] }); }, 500);
    } else if (quiet >= 80) { over = true; GK.overlay({ title: "Draw", text: "Forty moves each without a capture.", buttons: [{ label: "Play again", onClick: reset }] }); }
  }
  function stats() {
    var red = 0, blk = 0; B.forEach(function (p) { if (p > 0) red++; if (p < 0) blk++; });
    var o = { Red: red, Black: blk }; if (isAI()) { var r = (GK.store("ck:record") || {})[opt("level")] || [0, 0]; o["Won on " + opt("level")] = r[0]; } GK.stats(o);
  }
  function draw() {
    var ms = over || busy ? [] : moves(B, turn), mustJump = ms.length && ms[0].caps.length;
    var movable = {}; ms.forEach(function (m) { movable[m.path[0]] = 1; });
    var targets = {}; ms.forEach(function (m) { if (m.path[0] === sel) targets[m.path[m.path.length - 1]] = 1; });
    for (var v = 0; v < 64; v++) {
      var k = me < 0 ? 63 - v : v, p = B[k], s = sq[v]; s.dataset.i = k; s.tabIndex = movable[k] || targets[k] ? 0 : -1;
      s.setAttribute("aria-label", "Row " + ((k >> 3) + 1) + " column " + ((k & 7) + 1) + (p ? (p > 0 ? ", red" : ", black") + (Math.abs(p) === 2 ? " king" : "") : "") + (targets[k] ? ", move here" : ""));
      s.className = "ck-sq " + (((k >> 3) + k) % 2 ? "dk" : "lt") + (lastMove && lastMove.path.indexOf(k) >= 0 ? " last" : "") + (k === sel ? " sel" : "") + (targets[k] ? " tgt" : "") + (movable[k] && opt("show") && (!isAI() || turn === me) ? " can" : "");
      s.innerHTML = p ? '<span class="pc ' + (p > 0 ? "red" : "blk") + (Math.abs(p) === 2 ? " king" : "") + '"></span>' : "";
    }
    statusEl.innerHTML = over ? "" : busy ? "Computer is thinking…" : '<span class="chip-dot" style="background:' + (turn > 0 ? "#e03131" : "#222") + '"></span>' +
      (isAI() ? "Your move" : (turn > 0 ? "Red" : "Black") + " to move") + (mustJump && opt("force") ? ", and you must capture" : "");
    stats();
  }
  el.addEventListener("click", function (e) {
    var s = e.target.closest(".ck-sq"); if (!s || over || busy) return;
    if (isAI() && turn !== me) return;
    var k = +s.dataset.i, ms = moves(B, turn);
    if (sel >= 0) { var m = ms.filter(function (x) { return x.path[0] === sel && x.path[x.path.length - 1] === k; })[0]; if (m) return play(m); }
    if (B[k] && Math.sign(B[k]) === turn && ms.some(function (x) { return x.path[0] === k; })) { sel = k; GK.sfx("click"); }
    else { if (B[k] && Math.sign(B[k]) === turn && opt("force") && ms.length && ms[0].caps.length) GK.toast("A capture is available, you must take it"); sel = -1; }
    draw();
  });
  GK.onRestart(reset);
  window.__ck = { undo: hist.undo, redo: hist.redo, moves: function () { return moves(B, turn); }, play: function (m) { play(m); }, state: function () { return { turn: turn, over: over, busy: busy, pieces: B.filter(Boolean).length }; } };
  reset();
})();
