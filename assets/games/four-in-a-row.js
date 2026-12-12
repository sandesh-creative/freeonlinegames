/* Four in a Row — vs computer (minimax with alpha-beta) or 2 players */
(function () {
  "use strict";
  var COLS = 7, ROWS = 6;
  var area = GK.area;
  area.innerHTML = '<div class="c4-wrap"><div class="c4-bar"><label class="sr-only" for="c4-mode">Opponent</label><select id="c4-mode">' +
    '<option value="1">vs Computer – Easy</option><option value="2">vs Computer – Medium</option><option value="3">vs Computer – Hard</option>' +
    '<option value="0">2 Players</option></select><div class="c4-status" aria-live="polite"></div></div><div class="c4-board"></div></div>';
  var boardEl = area.querySelector(".c4-board"), statusEl = area.querySelector(".c4-status"), modeSel = area.querySelector("#c4-mode");
  modeSel.value = String(GK.store("c4:mode") != null ? GK.store("c4:mode") : 2);
  var grid, turn, over, busy, humanFirst = true, kbCol = 3, score = { you: 0, cpu: 0, draw: 0 };
  var cells = [];
  for (var c = 0; c < COLS; c++) {
    var col = document.createElement("div");
    col.className = "c4-col"; col.dataset.c = c;
    col.setAttribute("role", "button"); col.setAttribute("aria-label", "Drop in column " + (c + 1));
    cells[c] = [];
    for (var r = 0; r < ROWS; r++) {
      var cell = document.createElement("div"); cell.className = "c4-cell";
      var s = document.createElement("span"); cell.appendChild(s); col.appendChild(cell); cells[c][r] = s;
    }
    boardEl.appendChild(col);
  }
  function vsCPU() { return +modeSel.value !== 0; }

  function newGame() {
    grid = []; for (var c = 0; c < COLS; c++) { grid.push([0, 0, 0, 0, 0, 0]); }
    over = false; busy = false;
    turn = vsCPU() ? (humanFirst ? 1 : 2) : 1;
    size(); paint(); status();
    if (vsCPU() && turn === 2) cpuMove();
  }
  function size() {
    var full = !!document.fullscreenElement;
    var w = area.clientWidth - 60, h = (full ? area.clientHeight - 90 : Math.max(window.innerHeight - 280, 260));
    var cell = Math.floor(Math.min(w / 7, h / 6, 84));
    boardEl.style.setProperty("--cell", cell + "px");
  }
  function paint(win) {
    for (var c = 0; c < COLS; c++) for (var r = 0; r < ROWS; r++) {
      var v = grid[c][r], el = cells[c][ROWS - 1 - r];
      el.className = v === 1 ? "r" : v === 2 ? "y" : "";
    }
    if (win) win.forEach(function (p) { cells[p[0]][ROWS - 1 - p[1]].classList.add("win"); });
  }
  function status(text) {
    if (text) { statusEl.innerHTML = text; }
    else {
      var who = vsCPU() ? (turn === 1 ? "Your turn" : "Computer is thinking…") : (turn === 1 ? "Red's turn" : "Yellow's turn");
      statusEl.innerHTML = '<span class="disc ' + (turn === 1 ? "r" : "y") + '"></span>' + who;
    }
    GK.stats(vsCPU() ? { You: score.you, Computer: score.cpu, Draws: score.draw } : { Red: score.you, Yellow: score.cpu, Draws: score.draw });
  }
  function height(g, c) { for (var r = 0; r < ROWS; r++) if (!g[c][r]) return r; return ROWS; }
  function winLine(g, p) {
    var dirs = [[1, 0], [0, 1], [1, 1], [1, -1]];
    for (var c = 0; c < COLS; c++) for (var r = 0; r < ROWS; r++) {
      if (g[c][r] !== p) continue;
      for (var d = 0; d < 4; d++) {
        var line = [[c, r]], k;
        for (k = 1; k < 4; k++) {
          var cc = c + dirs[d][0] * k, rr = r + dirs[d][1] * k;
          if (cc < 0 || cc >= COLS || rr < 0 || rr >= ROWS || g[cc][rr] !== p) break;
          line.push([cc, rr]);
        }
        if (line.length === 4) return line;
      }
    }
    return null;
  }
  function full(g) { for (var c = 0; c < COLS; c++) if (height(g, c) < ROWS) return false; return true; }

  function drop(c) {
    if (over || busy) return false;
    var r = height(grid, c);
    if (r >= ROWS) { GK.sfx("bad"); return false; }
    grid[c][r] = turn;
    paint();
    var el = cells[c][ROWS - 1 - r];
    el.style.setProperty("--fall", (ROWS - r) * 100 + "%");
    el.classList.add("drop");
    GK.sfx("place");
    var w = winLine(grid, turn);
    if (w) {
      over = true; paint(w);
      var humanWon = !vsCPU() || turn === 1;
      if (turn === 1) score.you++; else score.cpu++;
      var msg = vsCPU() ? (turn === 1 ? "You win! 🎉" : "The computer wins") : (turn === 1 ? "Red wins! 🎉" : "Yellow wins! 🎉");
      status(msg); GK.sfx(humanWon ? "win" : "lose"); end(msg);
      return true;
    }
    if (full(grid)) { over = true; score.draw++; status("It's a draw"); end("It's a draw"); return true; }
    turn = 3 - turn; status();
    if (vsCPU() && turn === 2) cpuMove();
    return true;
  }
  function end(msg) {
    humanFirst = !humanFirst;
    setTimeout(function () {
      GK.overlay({ title: msg, text: vsCPU() ? (humanFirst ? "You start the next game." : "The computer starts the next game.") : "", buttons: [{ label: "Play again", onClick: newGame }, { label: "View board" }] });
    }, 700);
  }

  /* ---------- AI ---------- */
  var ORDER = [3, 2, 4, 1, 5, 0, 6];
  function scoreWindow(a, b, cc, d, p) {
    var mine = 0, theirs = 0, empty = 0, arr = [a, b, cc, d];
    for (var i = 0; i < 4; i++) { if (arr[i] === p) mine++; else if (arr[i] === 0) empty++; else theirs++; }
    if (mine === 4) return 1000;
    if (mine === 3 && empty === 1) return 6;
    if (mine === 2 && empty === 2) return 2;
    if (theirs === 3 && empty === 1) return -5;
    return 0;
  }
  function heuristic(g, p) {
    var s = 0, c, r;
    for (r = 0; r < ROWS; r++) if (g[3][r] === p) s += 3;
    for (c = 0; c < COLS; c++) for (r = 0; r < ROWS; r++) {
      if (c <= 3) s += scoreWindow(g[c][r], g[c + 1][r], g[c + 2][r], g[c + 3][r], p);
      if (r <= 2) s += scoreWindow(g[c][r], g[c][r + 1], g[c][r + 2], g[c][r + 3], p);
      if (c <= 3 && r <= 2) s += scoreWindow(g[c][r], g[c + 1][r + 1], g[c + 2][r + 2], g[c + 3][r + 3], p);
      if (c <= 3 && r >= 3) s += scoreWindow(g[c][r], g[c + 1][r - 1], g[c + 2][r - 2], g[c + 3][r - 3], p);
    }
    return s;
  }
  function winAt(g, c, r, p) {
    var dirs = [[1, 0], [0, 1], [1, 1], [1, -1]];
    for (var d = 0; d < 4; d++) {
      var n = 1, k, cc, rr;
      for (k = 1; k < 4; k++) { cc = c + dirs[d][0] * k; rr = r + dirs[d][1] * k; if (cc < 0 || cc >= COLS || rr < 0 || rr >= ROWS || g[cc][rr] !== p) break; n++; }
      for (k = 1; k < 4; k++) { cc = c - dirs[d][0] * k; rr = r - dirs[d][1] * k; if (cc < 0 || cc >= COLS || rr < 0 || rr >= ROWS || g[cc][rr] !== p) break; n++; }
      if (n >= 4) return true;
    }
    return false;
  }
  function minimax(g, depth, alpha, beta, p, me, lc, lr) {
    if (winAt(g, lc, lr, 3 - p)) return (3 - p === me ? 1 : -1) * (100000 + depth);
    if (depth === 0 || full(g)) return heuristic(g, me) - heuristic(g, 3 - me);
    var best = p === me ? -Infinity : Infinity;
    for (var i = 0; i < 7; i++) {
      var c = ORDER[i], r = height(g, c);
      if (r >= ROWS) continue;
      g[c][r] = p;
      var v = minimax(g, depth - 1, alpha, beta, 3 - p, me, c, r);
      g[c][r] = 0;
      if (p === me) { if (v > best) best = v; if (best > alpha) alpha = best; }
      else { if (v < best) best = v; if (best < beta) beta = best; }
      if (alpha >= beta) break;
    }
    return best;
  }
  function choose() {
    var level = +modeSel.value, depth = { 1: 2, 2: 4, 3: 7 }[level];
    var scored = [];
    ORDER.forEach(function (c) {
      var r = height(grid, c);
      if (r >= ROWS) return;
      grid[c][r] = 2;
      var v = minimax(grid, depth - 1, -Infinity, Infinity, 1, 2, c, r);
      grid[c][r] = 0;
      scored.push({ c: c, v: v });
    });
    if (level === 1) {
      // easy: takes wins, usually blocks, otherwise plays loosely
      if (Math.random() < 0.35) return scored[Math.floor(Math.random() * scored.length)].c;
      scored.forEach(function (x) { if (Math.abs(x.v) < 50000) x.v += (Math.random() - 0.5) * 40; });
    }
    scored.sort(function (a, b) { return b.v - a.v; });
    return scored[0].c;
  }
  function cpuMove() {
    busy = true;
    setTimeout(function () { var c = choose(); busy = false; drop(c); }, 380);
  }

  boardEl.addEventListener("click", function (e) {
    var col = e.target.closest(".c4-col");
    if (!col) return;
    if (vsCPU() && turn !== 1) return;
    drop(+col.dataset.c);
  });
  window.addEventListener("keydown", function (e) {
    if (e.target.tagName === "SELECT" || e.target.tagName === "INPUT") return;
    var n = parseInt(e.key, 10);
    if (n >= 1 && n <= 7) { if (!vsCPU() || turn === 1) drop(n - 1); return; }
    if (!GK.isPlaying()) return;
    var cols = boardEl.querySelectorAll(".c4-col");
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      kbCol = (kbCol + (e.key === "ArrowLeft" ? 6 : 1)) % 7;
      cols.forEach(function (el, i) { el.classList.toggle("kb", i === kbCol); });
    } else if ((e.key === "Enter" || e.key === " " || e.key === "ArrowDown") && cols[kbCol].classList.contains("kb")) {
      if (!vsCPU() || turn === 1) drop(kbCol);
    }
  });
  window.__c4 = { choose: function () { var t = Date.now(); var c = choose(); return [c, Date.now() - t]; } };
  modeSel.addEventListener("change", function () { GK.store("c4:mode", +modeSel.value); score = { you: 0, cpu: 0, draw: 0 }; humanFirst = true; newGame(); });
  window.addEventListener("resize", size);
  GK.onRestart(newGame);
  newGame();
})();
