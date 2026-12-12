/* Tic Tac Toe vs computer or 2 players */
(function () {
  "use strict";
  var area = GK.area;
  var level = GK.store("ttt:level") || "hard", mode = GK.store("ttt:mode") || "ai";
  area.innerHTML = '<div class="bd"><div class="bd-bar"><span class="seg2" data-g="mode"><button data-v="ai">vs Computer</button><button data-v="2p">2 Players</button></span>' +
    '<span class="seg2" data-g="level"><button data-v="easy">Easy</button><button data-v="medium">Medium</button><button data-v="hard">Unbeatable</button></span></div>' +
    '<div class="bd-score"><span class="x">✕ <b>0</b></span><span class="d">Draws <b>0</b></span><span class="o">◯ <b>0</b></span></div>' +
    '<div class="bd-status" aria-live="polite"></div><div class="bd-frame"><div class="ttt bd-grid"></div></div></div>';
  var el = area.querySelector(".ttt"), statusEl = area.querySelector(".bd-status");
  var cells = [];
  for (var i = 0; i < 9; i++) { var b = document.createElement("button"); b.className = "ttt-c"; b.dataset.i = i; b.setAttribute("aria-label", "Square " + (i + 1)); el.appendChild(b); cells.push(b); }
  var LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]];
  var B, turn, over, starter = "X", tally = GK.store("ttt:tally") || { X: 0, O: 0, D: 0 };
  function reset() {
    B = Array(9).fill(""); over = false; turn = starter; starter = starter === "X" ? "O" : "X";
    paintBar(); draw();
    if (mode === "ai" && turn === "O") setTimeout(ai, 400);
  }
  function paintBar() {
    area.querySelectorAll(".seg2").forEach(function (g) { var v = g.dataset.g === "mode" ? mode : level; g.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.v === v ? "true" : "false"); }); });
    area.querySelector('[data-g="level"]').style.display = mode === "ai" ? "" : "none";
  }
  function winner(b) { for (var i = 0; i < 8; i++) { var l = LINES[i]; if (b[l[0]] && b[l[0]] === b[l[1]] && b[l[1]] === b[l[2]]) return { p: b[l[0]], line: l }; } return b.every(Boolean) ? { p: "D" } : null; }
  function mm(b, p) {
    var w = winner(b); if (w) return w.p === "O" ? 10 : w.p === "X" ? -10 : 0;
    var best = p === "O" ? -99 : 99;
    for (var i = 0; i < 9; i++) if (!b[i]) { b[i] = p; var v = mm(b, p === "O" ? "X" : "O"); b[i] = ""; v += v > 0 ? -0.1 : v < 0 ? 0.1 : 0; best = p === "O" ? Math.max(best, v) : Math.min(best, v); }
    return best;
  }
  function ai() {
    if (over) return;
    var free = B.map(function (v, i) { return v ? -1 : i; }).filter(function (i) { return i >= 0; }), pick;
    var smart = level === "hard" || (level === "medium" && Math.random() < 0.7);
    if (!smart) pick = free[Math.floor(Math.random() * free.length)];
    else { var best = -99; free.forEach(function (i) { B[i] = "O"; var v = mm(B, "X") + Math.random() * 0.01; B[i] = ""; if (v > best) { best = v; pick = i; } }); }
    play(pick);
  }
  function play(i) {
    if (over || B[i]) return;
    B[i] = turn; GK.sfx("place");
    var w = winner(B);
    if (w) {
      over = true; tally[w.p]++; GK.store("ttt:tally", tally); draw(w.line);
      GK.sfx(w.p === "D" ? "click" : mode === "ai" && w.p === "O" ? "lose" : "win");
      setTimeout(function () {
        GK.overlay({ title: w.p === "D" ? "It's a draw" : mode === "ai" ? (w.p === "X" ? "You win! 🎉" : "Computer wins") : w.p + " wins!", text: "", buttons: [{ label: "Next round", onClick: reset }] });
      }, 700);
      return;
    }
    turn = turn === "X" ? "O" : "X"; draw();
    if (mode === "ai" && turn === "O") setTimeout(ai, 380);
  }
  function draw(line) {
    cells.forEach(function (c, i) { c.innerHTML = B[i] ? '<span class="m ' + B[i].toLowerCase() + '"></span>' : ""; c.classList.toggle("win", !!line && line.indexOf(i) >= 0); c.disabled = !!B[i] || over; });
    var sc = area.querySelector(".bd-score");
    sc.querySelector(".x b").textContent = tally.X; sc.querySelector(".o b").textContent = tally.O; sc.querySelector(".d b").textContent = tally.D;
    sc.querySelector(".x").classList.toggle("turn", !over && turn === "X"); sc.querySelector(".o").classList.toggle("turn", !over && turn === "O");
    statusEl.textContent = over ? "" : mode === "ai" ? (turn === "X" ? "Your turn (✕)" : "Computer is thinking…") : (turn === "X" ? "✕" : "◯") + " to move";
    GK.stats({ "You/✕": tally.X, Draws: tally.D, "◯": tally.O });
  }
  el.addEventListener("click", function (e) { var c = e.target.closest(".ttt-c"); if (!c) return; if (mode === "ai" && turn === "O") return; play(+c.dataset.i); });
  area.querySelector(".bd-bar").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    var g = b.parentNode.dataset.g;
    if (g === "mode") { mode = b.dataset.v; GK.store("ttt:mode", mode); tally = { X: 0, O: 0, D: 0 }; GK.store("ttt:tally", tally); starter = "X"; reset(); }
    if (g === "level") { level = b.dataset.v; GK.store("ttt:level", level); paintBar(); }
  });
  GK.onRestart(function () { GK.hideOverlay(); reset(); });
  window.__ttt = { play: play, state: function () { return { B: B.join(","), turn: turn, over: over, tally: tally }; } };
  reset();
})();
