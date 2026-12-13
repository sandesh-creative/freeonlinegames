/* Reversi vs computer or 2 players */
(function () {
  "use strict";
  var area = GK.area;
  function isAI() { return opt("mode") === "ai"; }
  var opt = GK.options([
    { k: "mode", label: "Opponent", o: [["ai", "Computer"], ["2p", "Two players"]], d: "ai", restart: true, redraw: true },
    { k: "level", label: "Level", o: [["easy", "Easy"], ["medium", "Medium"], ["hard", "Hard"]], d: "medium", when: isAI },
    { k: "side", label: "You play", note: "Black always moves first", o: [["black", "Black"], ["white", "White"]], d: "black", restart: true, when: isAI },
    { k: "show", label: "Mark where you can play", t: "toggle", d: true, on: function () { if (B) draw(); } },
    { k: "board", label: "Board", o: [["green", "Green", "#1f7a4c"], ["blue", "Blue", "#2f5f86"], ["wood", "Wood", "#b5834f"]], d: "green", on: look }
  ]);
  area.innerHTML = '<div class="bd"><div class="bd-bar"><span class="seg2"></span>' + GK.tool("undo", "Undo") + GK.tool("redo", "Redo") + '</div><div class="bd-score"><span class="b"><i class="rv-d blk"></i><b>2</b></span><span class="w"><i class="rv-d wht"></i><b>2</b></span></div>' +
    '<div class="bd-status" aria-live="polite"></div><div class="bd-frame"><div class="rv-board bd-grid" role="group" aria-label="Reversi board"></div></div></div>';
  GK.quick(area.querySelector(".seg2"), "mode");
  var el = area.querySelector(".rv-board"), statusEl = area.querySelector(".bd-status");
  function look() { el.dataset.board = opt("board"); }
  var sq = [];
  for (var i = 0; i < 64; i++) { var d = document.createElement("button"); d.type = "button"; d.className = "rv-sq"; d.dataset.i = i; el.appendChild(d); sq.push(d); }
  var W8 = [120, -20, 20, 5, 5, 20, -20, 120, -20, -40, -5, -5, -5, -5, -40, -20, 20, -5, 15, 3, 3, 15, -5, 20, 5, -5, 3, 3, 3, 3, -5, 5,
    5, -5, 3, 3, 3, 3, -5, 5, 20, -5, 15, 3, 3, 15, -5, 20, -20, -40, -5, -5, -5, -5, -40, -20, 120, -20, 20, 5, 5, 20, -20, 120];
  var B, turn, last, over, busy, flipped = [], me = 1;
  var hist = GK.history(function () { return { B: B.slice(), turn: turn, last: last }; }, function (h) { B = h.B; turn = h.turn; last = h.last; over = false; flipped = []; GK.hideOverlay(); draw(); },
    { undo: area.querySelector('[data-act="undo"]'), redo: area.querySelector('[data-act="redo"]'), ok: function () { return !busy; } });
  var D = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
  function reset() { GK.cancelLater(); me = isAI() && opt("side") === "white" ? -1 : 1; B = new Array(64).fill(0); B[27] = B[36] = -1; B[28] = B[35] = 1; turn = 1; hist.clear(); last = -1; over = false; busy = false; flipped = []; look(); draw(); reply(); }
  /* 1 = black, -1 = white */
  function flips(b, k, side) {
    if (b[k]) return [];
    var r = k >> 3, c = k & 7, out = [];
    D.forEach(function (dd) {
      var line = [], rr = r + dd[0], cc = c + dd[1];
      while (rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] === -side) { line.push(rr * 8 + cc); rr += dd[0]; cc += dd[1]; }
      if (line.length && rr >= 0 && rr < 8 && cc >= 0 && cc < 8 && b[rr * 8 + cc] === side) out = out.concat(line);
    });
    return out;
  }
  function legal(b, side) { var m = []; for (var k = 0; k < 64; k++) if (!b[k] && flips(b, k, side).length) m.push(k); return m; }
  function put(b, k, side) { var nb = b.slice(); flips(b, k, side).forEach(function (f) { nb[f] = side; }); nb[k] = side; return nb; }
  function evalB(b, side) {
    var s = 0, empty = 0;
    for (var k = 0; k < 64; k++) { s += b[k] * W8[k]; if (!b[k]) empty++; }
    var mob = legal(b, 1).length - legal(b, -1).length;
    if (empty < 12) { var cnt = b.reduce(function (a, v) { return a + v; }, 0); s += cnt * 12; }
    return (s + mob * 8) * side;
  }
  function negamax(b, side, depth, a, be) {
    var ms = legal(b, side);
    if (depth === 0) return evalB(b, side);
    if (!ms.length) {
      if (!legal(b, -side).length) { var n = b.reduce(function (x, v) { return x + v; }, 0) * side; return n > 0 ? 10000 + n : n < 0 ? -10000 + n : 0; }
      return -negamax(b, -side, depth - 1, -be, -a);
    }
    var best = -1e9;
    for (var i = 0; i < ms.length; i++) { var v = -negamax(put(b, ms[i], side), -side, depth - 1, -be, -a); if (v > best) best = v; if (v > a) a = v; if (a >= be) break; }
    return best;
  }
  function aiMove() {
    var level = opt("level"), ms = legal(B, -me), depth = { easy: 1, medium: 3, hard: 5 }[level];
    var empty = B.filter(function (v) { return !v; }).length; if (level === "hard" && empty <= 10) depth = 10;
    var best = null;
    ms.forEach(function (k) { var v = -negamax(put(B, k, -me), me, depth - 1, -1e9, 1e9) + Math.random() * (level === "easy" ? 60 : 2); if (!best || v > best.v) best = { k: k, v: v }; });
    return best.k;
  }
  function play(k) {
    if (!isAI() || turn === me) hist.push();
    flipped = flips(B, k, turn);
    B = put(B, k, turn); last = k; GK.sfx("place");
    turn = -turn;
    if (!legal(B, turn).length) {
      if (!legal(B, -turn).length) { over = true; draw(); return end(); }
      GK.toast((isAI() ? (turn === me ? "You have" : "The computer has") : turn === 1 ? "Black has" : "White has") + " no move and must pass");
      turn = -turn;
    }
    draw();
    reply();
  }
  function reply() { if (!over && isAI() && turn === -me) { busy = true; draw(); GK.later(function () { var k2 = aiMove(); busy = false; play(k2); }, 480); } }
  function end() {
    var b = B.filter(function (v) { return v === 1; }).length, w = B.filter(function (v) { return v === -1; }).length;
    var mine = me > 0 ? b - w : w - b, title = b === w ? "It's a draw" : isAI() ? (mine > 0 ? "You won" : "The computer won") : (b > w ? "Black wins" : "White wins"), rows = [["Black", b], ["White", w]];
    if (isAI()) {
      var rec = GK.store("rv:record") || {}, r = rec[opt("level")] = rec[opt("level")] || [0, 0]; if (mine) r[mine > 0 ? 0 : 1]++; GK.store("rv:record", rec); rows.push(["On " + opt("level"), r[0] + " won, " + r[1] + " lost"]);
      if (mine > 0) GK.best("score-biggest win, " + opt("level"), mine);
    }
    GK.sfx(isAI() && mine < 0 ? "lose" : "win");
    GK.later(function () { GK.overlay({ title: title, stats: rows, buttons: [{ label: "Play again", onClick: reset }, { label: "Look at the board" }] }); }, 700);
  }
  function draw() {
    var ms = over || busy || (isAI() && turn !== me) ? [] : legal(B, turn);
    for (var k = 0; k < 64; k++) {
      var s = sq[k];
      s.className = "rv-sq" + (ms.indexOf(k) >= 0 && opt("show") ? " can" : "") + (k === last ? " last" : "");
      s.tabIndex = ms.indexOf(k) >= 0 ? 0 : -1; s.setAttribute("aria-label", "Row " + ((k >> 3) + 1) + " column " + ((k & 7) + 1) + (B[k] ? (B[k] > 0 ? ", black" : ", white") : ms.indexOf(k) >= 0 ? ", you can play here" : ", empty"));
      s.innerHTML = B[k] ? '<i class="rv-d ' + (B[k] > 0 ? "blk" : "wht") + (flipped.indexOf(k) >= 0 ? " flip" : "") + '"></i>' : "";
    }
    flipped = [];
    var b = B.filter(function (v) { return v === 1; }).length, w = B.filter(function (v) { return v === -1; }).length;
    var sc = area.querySelector(".bd-score");
    sc.querySelector(".b b").textContent = b; sc.querySelector(".w b").textContent = w;
    sc.querySelector(".b").classList.toggle("turn", !over && turn === 1); sc.querySelector(".w").classList.toggle("turn", !over && turn === -1);
    statusEl.textContent = over ? "Game over" : busy ? "Computer is thinking…" : isAI() ? "Your move, you are " + (me > 0 ? "Black" : "White") : (turn > 0 ? "Black" : "White") + " to move";
    var o = { Black: b, White: w }; if (isAI()) o["Won on " + opt("level")] = ((GK.store("rv:record") || {})[opt("level")] || [0])[0]; GK.stats(o);
  }
  el.addEventListener("click", function (e) {
    var s = e.target.closest(".rv-sq"); if (!s || over || busy || (isAI() && turn !== me)) return;
    var k = +s.dataset.i; if (flips(B, k, turn).length) play(k); else GK.sfx("bad");
  });
  GK.onRestart(reset);
  window.__rv = { undo: hist.undo, redo: hist.redo, legal: function () { return legal(B, turn); }, play: play, state: function () { return { turn: turn, over: over, busy: busy, b: B.filter(function (v) { return v === 1; }).length, w: B.filter(function (v) { return v === -1; }).length }; } };
  reset();
})();
