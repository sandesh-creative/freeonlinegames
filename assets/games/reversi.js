/* Reversi vs computer or 2 players */
(function () {
  "use strict";
  var area = GK.area;
  var level = GK.store("rv:level") || "medium", mode = GK.store("rv:mode") || "ai";
  area.innerHTML = '<div class="bd"><div class="bd-bar"><span class="seg2" data-g="mode"><button data-v="ai">vs Computer</button><button data-v="2p">2 Players</button></span>' +
    '<span class="seg2" data-g="level"><button data-v="easy">Easy</button><button data-v="medium">Medium</button><button data-v="hard">Hard</button></span>' +
    '<button class="bd-btn" data-act="undo">Undo</button></div><div class="bd-score"><span class="b"><i class="rv-d blk"></i><b>2</b></span><span class="w"><i class="rv-d wht"></i><b>2</b></span></div>' +
    '<div class="bd-status" aria-live="polite"></div><div class="bd-frame"><div class="rv-board bd-grid"></div></div></div>';
  var el = area.querySelector(".rv-board"), statusEl = area.querySelector(".bd-status");
  var sq = [];
  for (var i = 0; i < 64; i++) { var d = document.createElement("div"); d.className = "rv-sq"; d.dataset.i = i; el.appendChild(d); sq.push(d); }
  var W8 = [120, -20, 20, 5, 5, 20, -20, 120, -20, -40, -5, -5, -5, -5, -40, -20, 20, -5, 15, 3, 3, 15, -5, 20, 5, -5, 3, 3, 3, 3, -5, 5,
    5, -5, 3, 3, 3, 3, -5, 5, 20, -5, 15, 3, 3, 15, -5, 20, -20, -40, -5, -5, -5, -5, -40, -20, 120, -20, 20, 5, 5, 20, -20, 120];
  var B, turn, hist, last, over, busy, flipped = [];
  var D = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
  function reset() { B = new Array(64).fill(0); B[27] = B[36] = -1; B[28] = B[35] = 1; turn = 1; hist = []; last = -1; over = false; busy = false; flipped = []; paintBar(); draw(); }
  function paintBar() {
    area.querySelectorAll(".seg2").forEach(function (g) { var v = g.dataset.g === "mode" ? mode : level; g.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.v === v ? "true" : "false"); }); });
    area.querySelector('[data-g="level"]').style.display = mode === "ai" ? "" : "none";
  }
  /* 1 = black (you), -1 = white */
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
    var ms = legal(B, -1), depth = { easy: 1, medium: 3, hard: 5 }[level];
    var empty = B.filter(function (v) { return !v; }).length; if (level === "hard" && empty <= 10) depth = 10;
    var best = null;
    ms.forEach(function (k) { var v = -negamax(put(B, k, -1), 1, depth - 1, -1e9, 1e9) + Math.random() * (level === "easy" ? 60 : 2); if (!best || v > best.v) best = { k: k, v: v }; });
    return best.k;
  }
  function play(k) {
    hist.push({ B: B.slice(), turn: turn, last: last });
    flipped = flips(B, k, turn);
    B = put(B, k, turn); last = k; GK.sfx("place");
    turn = -turn;
    if (!legal(B, turn).length) {
      if (!legal(B, -turn).length) { over = true; draw(); return end(); }
      GK.toast((turn === 1 ? (mode === "ai" ? "You have" : "Black has") : (mode === "ai" ? "Computer has" : "White has")) + " no move — pass");
      turn = -turn;
    }
    draw();
    if (mode === "ai" && turn === -1) { busy = true; draw(); setTimeout(function () { var k2 = aiMove(); busy = false; play(k2); }, 450); }
  }
  function end() {
    var b = B.filter(function (v) { return v === 1; }).length, w = B.filter(function (v) { return v === -1; }).length;
    var title = b === w ? "It's a draw" : mode === "ai" ? (b > w ? "You win! 🎉" : "Computer wins") : (b > w ? "Black wins!" : "White wins!");
    if (mode === "ai" && b > w) GK.store("rv:w", (GK.store("rv:w") || 0) + 1);
    GK.sfx(mode === "ai" && w > b ? "lose" : "win");
    GK.overlay({ title: title, text: "Final score " + b + " – " + w + ".", buttons: [{ label: "Play again", onClick: reset }] });
  }
  function draw() {
    var ms = over || busy || (mode === "ai" && turn === -1) ? [] : legal(B, turn);
    for (var k = 0; k < 64; k++) {
      var s = sq[k];
      s.className = "rv-sq" + (ms.indexOf(k) >= 0 ? " can" : "") + (k === last ? " last" : "");
      s.innerHTML = B[k] ? '<i class="rv-d ' + (B[k] > 0 ? "blk" : "wht") + (flipped.indexOf(k) >= 0 ? " flip" : "") + '"></i>' : "";
    }
    flipped = [];
    var b = B.filter(function (v) { return v === 1; }).length, w = B.filter(function (v) { return v === -1; }).length;
    var sc = area.querySelector(".bd-score");
    sc.querySelector(".b b").textContent = b; sc.querySelector(".w b").textContent = w;
    sc.querySelector(".b").classList.toggle("turn", !over && turn === 1); sc.querySelector(".w").classList.toggle("turn", !over && turn === -1);
    statusEl.textContent = over ? "Game over" : busy ? "Computer is thinking…" : mode === "ai" ? "Your move — you are Black" : (turn > 0 ? "Black" : "White") + " to move";
    var o = { Black: b, White: w }; if (mode === "ai") o.Wins = GK.store("rv:w") || 0; GK.stats(o);
  }
  el.addEventListener("click", function (e) {
    var s = e.target.closest(".rv-sq"); if (!s || over || busy || (mode === "ai" && turn === -1)) return;
    var k = +s.dataset.i; if (flips(B, k, turn).length) play(k); else GK.sfx("bad");
  });
  area.querySelector(".bd-bar").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    var g = b.parentNode.dataset.g;
    if (g === "mode") { mode = b.dataset.v; GK.store("rv:mode", mode); reset(); }
    else if (g === "level") { level = b.dataset.v; GK.store("rv:level", level); paintBar(); }
    else if (b.dataset.act === "undo" && hist.length && !busy) {
      var h = hist.pop(); while (mode === "ai" && h.turn === -1 && hist.length) h = hist.pop();
      B = h.B; turn = h.turn; last = h.last; over = false; GK.hideOverlay(); draw();
    }
  });
  GK.onRestart(reset);
  window.__rv = { legal: function () { return legal(B, turn); }, play: play, state: function () { return { turn: turn, over: over, busy: busy, b: B.filter(function (v) { return v === 1; }).length, w: B.filter(function (v) { return v === -1; }).length }; } };
  reset();
})();
