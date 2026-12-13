/* Block Puzzle — 9x9 board, clear rows, columns and 3x3 squares */
(function () {
  "use strict";
  var PAL = { paint: ["#e0a62b", "#3f7fb5", "#5c9a57", "#c8523f", "#d9793a", "#3d9a8d", "#8f6a4a", "#b8577a"],
    wood: ["#c99a63", "#b27b46", "#dcb684", "#9c6538", "#c08552", "#e2c397", "#8b5730", "#cf9f6c"], stone: ["#a8a49a", "#8d8a82", "#bdb8ab", "#77756f", "#9a9c98", "#c9c2b2", "#868072", "#b1aca2"] };
  var POOL = { easy: [0, 1, 1, 2, 2, 3, 4, 3, 4, 9, 11, 12, 13, 14, 15, 16, 17, 18, 19], normal: null, hard: [2, 5, 6, 7, 8, 7, 8, 9, 10, 10, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 23, 24] };
  var SHAPES = [
    [[0, 0]], [[0, 0], [0, 1]], [[0, 0], [1, 0]], [[0, 0], [0, 1], [0, 2]], [[0, 0], [1, 0], [2, 0]],
    [[0, 0], [0, 1], [0, 2], [0, 3]], [[0, 0], [1, 0], [2, 0], [3, 0]], [[0, 0], [0, 1], [0, 2], [0, 3], [0, 4]], [[0, 0], [1, 0], [2, 0], [3, 0], [4, 0]],
    [[0, 0], [0, 1], [1, 0], [1, 1]], [[0, 0], [0, 1], [0, 2], [1, 0], [1, 1], [1, 2], [2, 0], [2, 1], [2, 2]],
    [[0, 0], [1, 0], [1, 1]], [[0, 1], [1, 0], [1, 1]], [[0, 0], [0, 1], [1, 0]], [[0, 0], [0, 1], [1, 1]],
    [[0, 0], [1, 0], [2, 0], [2, 1]], [[0, 1], [1, 1], [2, 1], [2, 0]], [[0, 0], [0, 1], [0, 2], [1, 0]], [[0, 0], [0, 1], [0, 2], [1, 2]],
    [[0, 0], [0, 1], [0, 2], [1, 1]], [[0, 1], [1, 0], [1, 1], [1, 2]], [[0, 0], [0, 1], [1, 1], [1, 2]], [[0, 1], [0, 2], [1, 0], [1, 1]],
    [[0, 0], [1, 0], [2, 0], [0, 1], [0, 2]], [[0, 0], [0, 1], [0, 2], [1, 2], [2, 2]]
  ];
  var area = GK.area;
  var opt = GK.options([
    { k: "level", label: "Pieces", note: "Easy deals small pieces, Hard deals long and wide ones", o: [["easy", "Easy"], ["normal", "Normal"], ["hard", "Hard"]], d: "normal", restart: true },
    { k: "turn", label: "Pieces can be turned", note: "Tap a piece to turn it, or press 1, 2 or 3", t: "toggle", d: false, on: function () { drawTray(); } },
    { k: "mat", label: "Blocks", o: [["paint", "Painted", "#c8523f"], ["wood", "Wood", "#c08552"], ["stone", "Stone", "#9a9c98"]], d: "paint", on: function () { look(); paint(); drawTray(); } }
  ]);
  function look() { area.dataset.mat = opt("mat"); }
  function col(v) { return PAL[opt("mat")][v - 1]; }
  area.innerHTML = '<div class="bp-wrap"><div class="bd-bar"><span class="seg2"></span>' + GK.tool("undo", "Undo") + GK.tool("redo", "Redo") + '</div><div class="bp-board"></div><div class="bp-tray"><div class="bp-slot"></div><div class="bp-slot"></div><div class="bp-slot"></div></div></div>';
  GK.quick(area.querySelector(".seg2"), "level"); look();
  var boardEl = area.querySelector(".bp-board"), slots = area.querySelectorAll(".bp-slot");
  var cellEls = [];
  for (var i = 0; i < 81; i++) {
    var d = document.createElement("div"), r = Math.floor(i / 9), c = i % 9;
    d.className = "bp-cell" + ((Math.floor(r / 3) + Math.floor(c / 3)) % 2 ? " alt" : "");
    boardEl.appendChild(d); cellEls.push(d);
  }
  var board, tray, score, combo, S = 40, over, clearing = false;
  var hist = GK.history(function () { return { b: board.slice(), t: tray.slice(), s: score, c: combo }; }, function (h) { board = h.b; tray = h.t; score = h.s; combo = h.c; over = false; GK.cancelLater(); GK.hideOverlay(); paint(); drawTray(); stats(); },
    { undo: area.querySelector('[data-act="undo"]'), redo: area.querySelector('[data-act="redo"]'), ok: function () { return !clearing; } });

  function newGame() {
    board = new Array(81).fill(null); score = 0; combo = 0; over = false; clearing = false; GK.cancelLater(); hist.clear();
    deal(); size(); paint(); stats();
  }
  function piece(s, color) { return { cells: s, color: color, h: Math.max.apply(null, s.map(function (p) { return p[0]; })) + 1, w: Math.max.apply(null, s.map(function (p) { return p[1]; })) + 1 }; }
  function rndPiece() { var pool = POOL[opt("level")]; return piece(SHAPES[pool ? pool[Math.floor(Math.random() * pool.length)] : Math.floor(Math.random() * SHAPES.length)], 1 + Math.floor(Math.random() * 8)); }
  function turned(p) { return piece(p.cells.map(function (q) { return [q[1], p.h - 1 - q[0]]; }), p.color); }
  function turn(k) { if (!opt("turn") || over || !tray[k]) return; tray[k] = turned(tray[k]); GK.sfx("move"); drawTray(); }
  function deal() {
    for (var tries = 0; tries < 12; tries++) {
      tray = [rndPiece(), rndPiece(), rndPiece()];
      if (tray.some(function (p) { return fitsAnywhere(p); })) break;
    }
    drawTray();
  }
  function fits(p, r0, c0) {
    for (var k = 0; k < p.cells.length; k++) {
      var r = r0 + p.cells[k][0], c = c0 + p.cells[k][1];
      if (r < 0 || r > 8 || c < 0 || c > 8 || board[r * 9 + c]) return false;
    }
    return true;
  }
  function fitsAnywhere(p) {
    for (var t = 0; t < (opt("turn") ? 4 : 1); t++) { for (var r = 0; r < 9; r++) for (var c = 0; c < 9; c++) if (fits(p, r, c)) return true; p = turned(p); }
    return false;
  }
  function size() {
    var full = !!document.fullscreenElement;
    var w = area.clientWidth - 60, h = (full ? area.clientHeight - 40 : window.innerHeight - 325);
    S = Math.floor(Math.min(w / 9.4, h / 13, 50));
    S = Math.max(S, 26);
    area.querySelector(".bp-wrap").style.setProperty("--s", S + "px");
    drawTray();
  }
  function pieceGrid(p, cell, gap, cls) {
    var el = document.createElement("div");
    el.className = cls;
    el.style.gridTemplateColumns = "repeat(" + p.w + "," + cell + "px)";
    el.style.gap = gap + "px";
    var set = {};
    p.cells.forEach(function (q) { set[q[0] + "," + q[1]] = 1; });
    for (var r = 0; r < p.h; r++) for (var c = 0; c < p.w; c++) {
      var b = document.createElement("i");
      b.style.width = b.style.height = cell + "px";
      if (set[r + "," + c]) b.style.backgroundColor = col(p.color); else b.className = "e";
      el.appendChild(b);
    }
    return el;
  }
  function drawTray() {
    if (!tray) return;
    slots.forEach(function (slot, k) {
      slot.innerHTML = "";
      var p = tray[k];
      if (!p) return;
      var cell = Math.floor(S * 0.52);
      var el = pieceGrid(p, cell, 2, "bp-piece" + (fitsAnywhere(p) ? "" : " no"));
      el.dataset.k = k;
      slot.appendChild(el);
    });
  }
  function paint(ghost) {
    for (var i = 0; i < 81; i++) {
      var el = cellEls[i], v = board[i];
      el.classList.remove("ghost", "clear");
      el.classList.toggle("f", !!v);
      el.style.backgroundColor = v ? col(v) : "";
    }
    if (ghost) ghost.cells.forEach(function (q) {
      var k = (ghost.r + q[0]) * 9 + ghost.c + q[1];
      cellEls[k].style.backgroundColor = col(ghost.p.color); cellEls[k].classList.add("ghost");
    });
  }
  function stats() { var b = GK.best("score-" + opt("level")) || 0; GK.stats({ Score: score, Best: Math.max(b, score) }); }

  function place(p, r0, c0, k) {
    hist.push();
    p.cells.forEach(function (q) { board[(r0 + q[0]) * 9 + c0 + q[1]] = p.color; });
    score += p.cells.length;
    tray[k] = null;
    // find full lines
    var clear = {}, lines = 0, r, c, b;
    for (r = 0; r < 9; r++) { var full = true; for (c = 0; c < 9; c++) if (!board[r * 9 + c]) full = false; if (full) { lines++; for (c = 0; c < 9; c++) clear[r * 9 + c] = 1; } }
    for (c = 0; c < 9; c++) { full = true; for (r = 0; r < 9; r++) if (!board[r * 9 + c]) full = false; if (full) { lines++; for (r = 0; r < 9; r++) clear[r * 9 + c] = 1; } }
    for (b = 0; b < 9; b++) {
      var br = Math.floor(b / 3) * 3, bc = (b % 3) * 3; full = true;
      for (r = br; r < br + 3; r++) for (c = bc; c < bc + 3; c++) if (!board[r * 9 + c]) full = false;
      if (full) { lines++; for (r = br; r < br + 3; r++) for (c = bc; c < bc + 3; c++) clear[r * 9 + c] = 1; }
    }
    paint();
    if (lines) {
      combo++; clearing = true;
      var pts = lines * 18 * lines + (combo > 1 ? combo * 10 : 0);
      score += pts;
      Object.keys(clear).forEach(function (i) { cellEls[i].classList.add("clear"); });
      setTimeout(function () { clearing = false; Object.keys(clear).forEach(function (i) { board[i] = null; }); paint(); after(); }, 330);
      GK.sfx("score");
      var tag = document.createElement("div"); tag.className = "bp-combo";
      tag.textContent = "+" + pts + (lines > 1 ? ", " + lines + " lines" : "") + (combo > 1 ? ", " + combo + " in a row" : "");
      boardEl.appendChild(tag); setTimeout(function () { tag.remove(); }, 900);
    } else { combo = 0; GK.sfx("place"); after(); }
    stats();
  }
  function after() {
    if (!tray.some(Boolean)) deal(); else drawTray();
    if (!tray.some(function (p) { return p && fitsAnywhere(p); })) {
      over = true;
      var b = GK.best("score-" + opt("level"), score); stats(); GK.sfx("lose");
      GK.later(function () {
        GK.overlay({ title: "No piece fits", text: b.isNew && score ? "That is your best score on " + opt("level") + "." : "", stats: [["Score", score], ["Best", b.best]], buttons: [{ label: "Play again", onClick: newGame }, { label: "Undo the last piece", onClick: hist.undo }] });
      }, 500);
    } else GK.best("score-" + opt("level"), score);
  }

  /* ---------- dragging ---------- */
  var drag = null;
  area.querySelector(".bp-tray").addEventListener("pointerdown", function (e) {
    var el = e.target.closest(".bp-piece"); if (!el || over || clearing) return;
    e.preventDefault();
    var k = +el.dataset.k, p = tray[k];
    var fl = pieceGrid(p, S, 3, "bp-float");
    document.body.appendChild(fl);
    var lift = e.pointerType === "touch" ? S * 1.6 : S * 0.4;
    drag = { k: k, p: p, el: fl, lift: lift, w: p.w * (S + 3), h: p.h * (S + 3), target: null, x: e.clientX, y: e.clientY, moved: false };
    moveDrag(e);
    GK.sfx("click");
  });
  function moveDrag(e) {
    if (!drag) return;
    if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 8) drag.moved = true;
    var x = e.clientX - drag.w / 2, y = e.clientY - drag.h - drag.lift + S * 0.5;
    drag.el.style.left = x + "px"; drag.el.style.top = y + "px";
    var rect = cellEls[0].getBoundingClientRect(), step = S + 3;
    var c0 = Math.round((x - rect.left) / step), r0 = Math.round((y - rect.top) / step);
    if (fits(drag.p, r0, c0)) { drag.target = [r0, c0]; paint({ p: drag.p, cells: drag.p.cells, r: r0, c: c0 }); }
    else if (drag.target) { drag.target = null; paint(); }
  }
  window.addEventListener("pointermove", moveDrag);
  window.addEventListener("pointerup", function () {
    if (!drag) return;
    var d = drag; drag = null; d.el.remove();
    if (d.target) place(d.p, d.target[0], d.target[1], d.k);
    else { paint(); if (!d.moved) turn(d.k); }
  });
  window.addEventListener("keydown", function (e) { if (/^[123]$/.test(e.key) && GK.isPlaying()) turn(+e.key - 1); });
  window.addEventListener("pointercancel", function () { if (drag) { drag.el.remove(); drag = null; paint(); } });
  window.addEventListener("resize", size);
  GK.onRestart(newGame);
  window.__bp = { undo: hist.undo, redo: hist.redo, turn: turn, state: function () { return JSON.stringify([board, tray, score]); }, place: function (k, r, c) { if (tray[k] && fits(tray[k], r, c)) { place(tray[k], r, c, k); return true; } return false; }, tray: function () { return tray; } };
  newGame();
})();
