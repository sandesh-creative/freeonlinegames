/* 2048 */
(function () {
  "use strict";
  var N = 4, area = GK.area;
  area.innerHTML = '<div class="g2-wrap"><div class="g2-bar"><button class="btn sm ghost" data-a="undo">Undo</button></div><div class="g2-board" aria-label="2048 board"></div></div>';
  var boardEl = area.querySelector(".g2-board");
  var tiles, nextId, score, best, prev, won, keepGoing, T = 80, G = 10, moving = false;
  for (var i = 0; i < 16; i++) { var c = document.createElement("div"); c.className = "g2-cell"; boardEl.appendChild(c); }

  function newGame() {
    tiles = []; nextId = 1; score = 0; prev = null; won = false; keepGoing = false;
    boardEl.querySelectorAll(".g2-tile").forEach(function (el) { el.remove(); });
    add(); add();
    size(); render(); stats();
  }
  function empty() {
    var out = [];
    for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) if (!at(r, c)) out.push([r, c]);
    return out;
  }
  function at(r, c) { for (var i = 0; i < tiles.length; i++) if (!tiles[i].dead && tiles[i].r === r && tiles[i].c === c) return tiles[i]; return null; }
  function add() {
    var e = empty(); if (!e.length) return;
    var p = e[Math.floor(Math.random() * e.length)];
    tiles.push({ id: nextId++, v: Math.random() < 0.9 ? 2 : 4, r: p[0], c: p[1], isNew: true });
  }
  function size() {
    var full = !!document.fullscreenElement;
    var b = Math.floor(Math.min(area.clientWidth - 28, full ? area.clientHeight - 70 : window.innerHeight - 250, 500));
    b = Math.max(b, 240);
    G = Math.round(b * 0.03); T = (b - G * 5) / 4;
    boardEl.style.setProperty("--b", b + "px"); boardEl.style.setProperty("--t", T + "px");
    boardEl.querySelectorAll(".g2-cell").forEach(function (el, i) { el.style.left = G + (i % 4) * (T + G) + "px"; el.style.top = G + Math.floor(i / 4) * (T + G) + "px"; });
    render();
  }
  function render() {
    var live = {};
    tiles.forEach(function (t) {
      live[t.id] = 1;
      var el = boardEl.querySelector('[data-id="' + t.id + '"]');
      if (!el) { el = document.createElement("div"); el.dataset.id = t.id; el.innerHTML = '<div class="in"></div>'; boardEl.appendChild(el); }
      el.className = "g2-tile " + (t.v > 2048 ? "big" : "v" + t.v) + (t.isNew ? " new" : "") + (t.merged ? " merged" : "");
      el.querySelector(".in").textContent = t.v;
      el.style.transform = "translate(" + (G + t.c * (T + G)) + "px," + (G + t.r * (T + G)) + "px)";
      el.style.zIndex = t.dead ? 1 : "";
    });
    boardEl.querySelectorAll(".g2-tile").forEach(function (el) { if (!live[el.dataset.id]) el.remove(); });
  }
  function stats() {
    best = GK.best("score") || 0;
    GK.stats({ Score: score, Best: Math.max(best, score) });
  }
  function move(dir) {
    if (moving || GK.overlayOpen()) return;
    var dr = dir === "up" ? -1 : dir === "down" ? 1 : 0, dc = dir === "left" ? -1 : dir === "right" ? 1 : 0;
    var snapshot = { tiles: tiles.filter(function (t) { return !t.dead; }).map(function (t) { return { v: t.v, r: t.r, c: t.c }; }), score: score };
    tiles = tiles.filter(function (t) { return !t.dead; });
    tiles.forEach(function (t) { t.isNew = false; t.merged = false; t.justMerged = false; });
    var order = [];
    for (var i = 0; i < N; i++) order.push(i);
    var rows = dr === 1 ? order.slice().reverse() : order, cols = dc === 1 ? order.slice().reverse() : order;
    var changed = false, gained = 0;
    rows.forEach(function (r) {
      cols.forEach(function (c) {
        var t = at(r, c); if (!t) return;
        var nr = r, nc = c;
        while (true) {
          var tr = nr + dr, tc = nc + dc;
          if (tr < 0 || tr >= N || tc < 0 || tc >= N) break;
          var o = at(tr, tc);
          if (!o) { nr = tr; nc = tc; continue; }
          if (o.v === t.v && !o.justMerged) {
            t.dead = true; o.v *= 2; o.justMerged = true; o.merged = true; gained += o.v;
            nr = tr; nc = tc;
          }
          break;
        }
        if (nr !== t.r || nc !== t.c) changed = true;
        t.r = nr; t.c = nc;
      });
    });
    if (!changed) return;
    prev = snapshot; score += gained;
    GK.sfx(gained ? "score" : "move");
    moving = true;
    render();
    setTimeout(function () {
      tiles = tiles.filter(function (t) { return !t.dead; });
      add(); render(); moving = false;
      var b = GK.best("score", score); stats();
      if (!won && tiles.some(function (t) { return t.v >= 2048; })) {
        won = true; GK.sfx("win");
        GK.overlay({ title: "You made 2048! 🎉", text: "Score " + score + ". Keep going for an even bigger tile?", buttons: [{ label: "Keep going" }, { label: "New game", onClick: newGame }] });
      } else if (!canMove()) {
        GK.sfx("lose");
        GK.overlay({ title: "Game over", text: "Final score: " + score + (b.isNew && score > 0 ? " — a new best!" : "."), buttons: [{ label: "Try again", onClick: newGame }, { label: "Undo last move", onClick: undo }] });
      }
    }, 120);
  }
  function canMove() {
    if (empty().length) return true;
    for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) {
      var t = at(r, c);
      if ((c < N - 1 && at(r, c + 1).v === t.v) || (r < N - 1 && at(r + 1, c).v === t.v)) return true;
    }
    return false;
  }
  function undo() {
    if (!prev || moving) return;
    tiles = prev.tiles.map(function (t) { return { id: nextId++, v: t.v, r: t.r, c: t.c }; });
    score = prev.score; prev = null;
    boardEl.querySelectorAll(".g2-tile").forEach(function (el) { el.remove(); });
    render(); stats(); GK.sfx("move");
  }

  window.addEventListener("keydown", function (e) {
    if (e.target.tagName === "INPUT" || e.ctrlKey || e.metaKey) return;
    var k = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right", W: "up", S: "down", A: "left", D: "right" }[e.key];
    if (k && (GK.isPlaying() || e.key.length === 1)) { e.preventDefault(); move(k); }
    if (e.key === "u" || e.key === "U") undo();
  });
  var sx = 0, sy = 0, swiping = false;
  boardEl.addEventListener("pointerdown", function (e) { sx = e.clientX; sy = e.clientY; swiping = true; });
  window.addEventListener("pointerup", function (e) {
    if (!swiping) return; swiping = false;
    var dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
    move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
  });
  area.querySelector('[data-a="undo"]').addEventListener("click", undo);
  window.addEventListener("resize", size);
  GK.onRestart(newGame);
  newGame();
})();
