/* Checkers (English draughts) vs computer or 2 players */
(function () {
  "use strict";
  var area = GK.area;
  var level = GK.store("ck:level") || "medium", mode = GK.store("ck:mode") || "ai";
  area.innerHTML = '<div class="bd"><div class="bd-bar"><span class="seg2" data-g="mode"><button data-v="ai">vs Computer</button><button data-v="2p">2 Players</button></span>' +
    '<span class="seg2" data-g="level"><button data-v="easy">Easy</button><button data-v="medium">Medium</button><button data-v="hard">Hard</button></span>' +
    '<button class="bd-btn" data-act="undo">Undo</button></div><div class="bd-status" aria-live="polite"></div><div class="bd-frame"><div class="ck-board bd-grid"></div></div></div>';
  var el = area.querySelector(".ck-board"), statusEl = area.querySelector(".bd-status");
  var sq = [];
  for (var i = 0; i < 64; i++) { var d = document.createElement("div"); d.className = "ck-sq " + (((i >> 3) + i) % 2 ? "dk" : "lt"); d.dataset.i = i; el.appendChild(d); sq.push(d); }
  var B, turn, sel, hist, lastMove, over, busy, quiet;

  function reset() {
    B = new Array(64).fill(0);
    for (var k = 0; k < 64; k++) if (((k >> 3) + k) % 2) { if (k < 24) B[k] = -1; else if (k >= 40) B[k] = 1; }
    turn = 1; sel = -1; hist = []; lastMove = null; over = false; busy = false; quiet = 0;
    paintBar(); draw();
  }
  function paintBar() {
    area.querySelectorAll(".seg2").forEach(function (g) { var v = g.dataset.g === "mode" ? mode : level; g.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.v === v ? "true" : "false"); }); });
    area.querySelector('[data-g="level"]').style.display = mode === "ai" ? "" : "none";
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
    return jumps.length ? jumps : plain;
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
    var ms = moves(B, -1), depth = { easy: 1, medium: 4, hard: 7 }[level];
    var scored = ms.map(function (m) { return { m: m, v: search(apply(B, m), 1, depth - 1, -1e9, 1e9) + (level === "easy" ? Math.random() * 120 : Math.random() * 4) }; });
    scored.sort(function (x, y) { return x.v - y.v; });
    return scored[0].m;
  }
  function play(m) {
    hist.push({ B: B.slice(), turn: turn, last: lastMove, quiet: quiet });
    var capt = m.caps.length;
    B = apply(B, m); lastMove = m; sel = -1;
    quiet = capt ? 0 : quiet + 1;
    GK.sfx(capt ? "score" : "place");
    turn = -turn; draw(); check();
    if (!over && mode === "ai" && turn === -1) { busy = true; draw(); setTimeout(function () { var mv = aiMove(); busy = false; play(mv); }, 380); }
  }
  function check() {
    var ms = moves(B, turn);
    if (!ms.length) {
      over = true; var youWin = mode === "ai" ? turn === -1 : null;
      GK.sfx(youWin === false ? "lose" : "win");
      if (mode === "ai") { var key = youWin ? "ck:w" : "ck:l"; GK.store(key, (GK.store(key) || 0) + 1); }
      stats();
      GK.overlay({ title: mode === "ai" ? (youWin ? "You win! 🎉" : "Computer wins") : (turn === -1 ? "Red wins!" : "Black wins!"), text: mode === "ai" ? (youWin ? "Great game on " + level + "." : "Try again or pick an easier level.") : "Well played, both of you.", buttons: [{ label: "Play again", onClick: reset }] });
    } else if (quiet >= 80) { over = true; GK.overlay({ title: "Draw", text: "40 moves each without a capture.", buttons: [{ label: "Play again", onClick: reset }] }); }
  }
  function stats() {
    var red = 0, blk = 0; B.forEach(function (p) { if (p > 0) red++; if (p < 0) blk++; });
    var o = { Red: red, Black: blk }; if (mode === "ai") { o.Wins = GK.store("ck:w") || 0; } GK.stats(o);
  }
  function draw() {
    var ms = over || busy ? [] : moves(B, turn), mustJump = ms.length && ms[0].caps.length;
    var movable = {}; ms.forEach(function (m) { movable[m.path[0]] = 1; });
    var targets = {}; ms.forEach(function (m) { if (m.path[0] === sel) targets[m.path[m.path.length - 1]] = 1; });
    for (var k = 0; k < 64; k++) {
      var p = B[k], s = sq[k];
      s.className = "ck-sq " + (((k >> 3) + k) % 2 ? "dk" : "lt") + (lastMove && lastMove.path.indexOf(k) >= 0 ? " last" : "") + (k === sel ? " sel" : "") + (targets[k] ? " tgt" : "") + (movable[k] && (mode === "2p" || turn === 1) ? " can" : "");
      s.innerHTML = p ? '<span class="pc ' + (p > 0 ? "red" : "blk") + (Math.abs(p) === 2 ? " king" : "") + '"></span>' : "";
    }
    statusEl.innerHTML = over ? "" : busy ? "Computer is thinking…" : '<span class="chip-dot" style="background:' + (turn > 0 ? "#e03131" : "#222") + '"></span>' +
      (mode === "ai" ? "Your move (Red)" : (turn > 0 ? "Red" : "Black") + " to move") + (mustJump ? " — you must capture" : "");
    stats();
  }
  el.addEventListener("click", function (e) {
    var s = e.target.closest(".ck-sq"); if (!s || over || busy) return;
    if (mode === "ai" && turn !== 1) return;
    var k = +s.dataset.i, ms = moves(B, turn);
    if (sel >= 0) { var m = ms.filter(function (x) { return x.path[0] === sel && x.path[x.path.length - 1] === k; })[0]; if (m) return play(m); }
    if (B[k] && Math.sign(B[k]) === turn && ms.some(function (x) { return x.path[0] === k; })) { sel = k; GK.sfx("click"); }
    else { if (B[k] && Math.sign(B[k]) === turn && ms.length && ms[0].caps.length) GK.toast("A capture is available — you must take it"); sel = -1; }
    draw();
  });
  area.querySelector(".bd-bar").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    var g = b.parentNode.dataset.g;
    if (g === "mode") { mode = b.dataset.v; GK.store("ck:mode", mode); reset(); }
    else if (g === "level") { level = b.dataset.v; GK.store("ck:level", level); paintBar(); }
    else if (b.dataset.act === "undo" && hist.length && !busy) {
      var h = hist.pop(); if (mode === "ai" && h.turn === -1 && hist.length) h = hist.pop();
      B = h.B; turn = h.turn; lastMove = h.last; quiet = h.quiet; over = false; sel = -1; GK.hideOverlay(); draw();
    }
  });
  GK.onRestart(reset);
  window.__ck = { moves: function () { return moves(B, turn); }, play: function (m) { play(m); }, state: function () { return { turn: turn, over: over, busy: busy, pieces: B.filter(Boolean).length }; } };
  reset();
})();
