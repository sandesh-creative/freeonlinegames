/* Tic Tac Toe: 3×3, 4×4 (four in a line) and 5×5 (four in a line) */
(function () {
  "use strict";
  var area = GK.area;
  function isAI() { return opt("mode") === "ai"; }
  var opt = GK.options([
    { k: "mode", label: "Opponent", o: [["ai", "Computer"], ["2p", "Two players"]], d: "ai", restart: true, redraw: true, on: clear },
    { k: "level", label: "Level", o: [["easy", "Easy"], ["medium", "Medium"], ["hard", "Hard"]], d: "medium", when: isAI, on: clear, note: "On the 3 × 3 board, Hard cannot be beaten. You can draw." },
    { k: "size", label: "Board", o: [[3, "3 × 3"], [4, "4 × 4"], [5, "5 × 5"]], d: 3, restart: true, note: "The bigger boards need four in a line" },
    { k: "mark", label: "You play", o: [["X", "Crosses"], ["O", "Noughts"]], d: "X", restart: true, when: isAI },
    { k: "first", label: "Who starts", o: [["alt", "Take turns"], ["X", "Crosses"], ["O", "Noughts"]], d: "alt", restart: true }
  ]);
  area.innerHTML = '<div class="bd"><div class="bd-bar"><span class="seg2"></span><span class="seg2"></span></div>' +
    '<div class="bd-score"><span class="x"><i class="m x"></i><b>0</b></span><span class="d">Draws <b>0</b></span><span class="o"><i class="m o"></i><b>0</b></span></div>' +
    '<div class="bd-status" aria-live="polite"></div><div class="bd-frame"><div class="ttt bd-grid"></div></div></div>';
  GK.quick(area.querySelectorAll(".seg2")[0], "mode"); GK.quick(area.querySelectorAll(".seg2")[1], "size");
  var el = area.querySelector(".ttt"), statusEl = area.querySelector(".bd-status"), cells = [], N = 3, LINES = [], B = null, turn, over, rounds = 0, tally = { X: 0, O: 0, D: 0 };
  function clear() { tally = { X: 0, O: 0, D: 0 }; rounds = 0; if (B) draw(); }
  function build() {
    N = opt("size"); var need = N === 3 ? 3 : 4; el.innerHTML = ""; el.style.setProperty("--n", N); cells = []; LINES = [];
    for (var i = 0; i < N * N; i++) { var b = document.createElement("button"); b.type = "button"; b.className = "ttt-c"; b.dataset.i = i; el.appendChild(b); cells.push(b); }
    for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) [[0, 1], [1, 0], [1, 1], [1, -1]].forEach(function (d) {
      var l = []; for (var k = 0; k < need; k++) { var rr = r + d[0] * k, cc = c + d[1] * k; if (rr < N && cc >= 0 && cc < N) l.push(rr * N + cc); }
      if (l.length === need) LINES.push(l);
    });
  }
  function reset() {
    GK.cancelLater(); if (N !== opt("size") || !cells.length) build();
    B = Array(N * N).fill(""); over = false; turn = opt("first") === "alt" ? (rounds % 2 ? "O" : "X") : opt("first"); rounds++;
    draw(); reply();
  }
  function other(p) { return p === "X" ? "O" : "X"; }
  function winner(b) {
    for (var i = 0; i < LINES.length; i++) { var l = LINES[i], p = b[l[0]], k = 1; if (!p) continue; while (k < l.length && b[l[k]] === p) k++; if (k === l.length) return { p: p, line: l }; }
    return b.every(Boolean) ? { p: "D" } : null;
  }
  function rate(b, p) { // lines still open to one side
    var s = 0; LINES.forEach(function (l) { var m = 0, t = 0; l.forEach(function (i) { if (b[i] === p) m++; else if (b[i]) t++; }); if (!t) s += [0, 1, 6, 30][m] || 0; else if (!m) s -= [0, 1, 6, 34][t] || 0; }); return s;
  }
  function search(b, me, p, depth, a, be) {
    var w = winner(b); if (w) return w.p === "D" ? 0 : w.p === me ? 1000 + depth : -1000 - depth;
    if (!depth) return rate(b, me);
    var mine = p === me, best = mine ? -1e9 : 1e9;
    for (var i = 0; i < b.length; i++) if (!b[i] && near(b, i)) {
      b[i] = p; var v = search(b, me, other(p), depth - 1, a, be); b[i] = "";
      if (mine) { best = Math.max(best, v); a = Math.max(a, v); } else { best = Math.min(best, v); be = Math.min(be, v); }
      if (a >= be) break;
    }
    return best === 1e9 || best === -1e9 ? 0 : best;
  }
  function near(b, i) { // on the bigger boards only squares next to a mark matter
    if (N === 3) return true;
    for (var r = -1; r < 2; r++) for (var c = -1; c < 2; c++) { var y = Math.floor(i / N) + r, x = i % N + c; if (y >= 0 && y < N && x >= 0 && x < N && b[y * N + x]) return true; }
    return false;
  }
  function choose() {
    var free = B.map(function (v, i) { return v ? -1 : i; }).filter(function (i) { return i >= 0; }), level = opt("level"), me = turn;
    if (Math.random() < { easy: 0.6, medium: 0.18, hard: 0 }[level]) return free[Math.floor(Math.random() * free.length)];
    if (free.length === N * N) return N === 3 ? [0, 2, 4, 6, 8][Math.floor(Math.random() * 5)] : N === 4 ? 5 : 12;
    var depth = N === 3 ? 9 : N === 4 ? 4 : 3, best = -1e9, pick = free[0];
    if (level === "easy") depth = 1;
    free.forEach(function (i) { if (!near(B, i)) return; B[i] = me; var v = search(B, me, other(me), depth, -1e9, 1e9) + Math.random() * 0.5; B[i] = ""; if (v > best) { best = v; pick = i; } });
    return pick;
  }
  function reply() { if (!over && isAI() && turn !== opt("mark")) GK.later(function () { play(choose()); }, 420); }
  function play(i) {
    if (over || B[i]) return;
    B[i] = turn; GK.sfx("place");
    var w = winner(B);
    if (!w) { turn = other(turn); draw(); reply(); return; }
    over = true; tally[w.p]++; draw(w.line);
    var lost = isAI() && w.p !== "D" && w.p !== opt("mark");
    if (isAI() && w.p === opt("mark")) { var s = (GK.store("ttt:run") || 0) + 1; GK.store("ttt:run", s); GK.best("streak-" + opt("level") + ", " + N + "×" + N, s); } else if (lost) GK.store("ttt:run", 0);
    GK.sfx(w.p === "D" ? "click" : lost ? "lose" : "win");
    GK.later(function () {
      GK.overlay({ title: w.p === "D" ? "It's a draw" : isAI() ? (lost ? "The computer won" : "You won") : (w.p === "X" ? "Crosses win" : "Noughts win"),
        stats: [["Crosses", tally.X], ["Noughts", tally.O], ["Draws", tally.D]], buttons: [{ label: "Next round", onClick: reset }] });
    }, 800);
  }
  function draw(line) {
    cells.forEach(function (c, i) {
      c.innerHTML = B[i] ? '<i class="m ' + B[i].toLowerCase() + '"></i>' : ""; c.classList.toggle("win", !!line && line.indexOf(i) >= 0); c.disabled = !!B[i] || over;
      c.setAttribute("aria-label", "Row " + (Math.floor(i / N) + 1) + " column " + (i % N + 1) + ", " + (B[i] ? (B[i] === "X" ? "cross" : "nought") : "empty"));
    });
    var sc = area.querySelector(".bd-score");
    [["x", "X"], ["o", "O"], ["d", "D"]].forEach(function (a) { sc.querySelector("." + a[0] + " b").textContent = tally[a[1]]; if (a[0] !== "d") sc.querySelector("span." + a[0]).classList.toggle("turn", !over && turn === a[1]); });
    statusEl.textContent = over ? "" : isAI() ? (turn === opt("mark") ? "Your turn" : "Computer is thinking…") : (turn === "X" ? "Crosses" : "Noughts") + " to play";
    GK.stats({ Round: rounds });
  }
  el.addEventListener("click", function (e) { var c = e.target.closest(".ttt-c"); if (c && (!isAI() || turn === opt("mark"))) play(+c.dataset.i); });
  window.addEventListener("keydown", function (e) { var n = +e.key; if (N === 3 && n >= 1 && n <= 9 && (!isAI() || turn === opt("mark"))) play([6, 7, 8, 3, 4, 5, 0, 1, 2][n - 1]); });
  GK.onRestart(reset);
  window.__ttt = { play: play, state: function () { return { B: B.join(","), turn: turn, over: over, tally: tally, n: N }; } };
  reset();
})();
