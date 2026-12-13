/* 2048 */
(function () {
  "use strict";
  var area = GK.area, N, tiles, nextId, score, undosLeft, done, keepGoing, T = 80, G = 10, moving = false;
  var opt = GK.options([
    { k: "size", label: "Board", o: [[3, "3 × 3"], [4, "4 × 4"], [5, "5 × 5"], [6, "6 × 6"]], d: 4, restart: true },
    { k: "goal", label: "Tile to reach", o: [[512, "512"], [1024, "1024"], [2048, "2048"], [4096, "4096"], [8192, "8192"]], d: 2048, restart: true },
    { k: "undo", label: "Undo", o: [["all", "No limit"], ["3", "3 times"], ["off", "Off"]], d: "all", restart: true },
    { k: "look", label: "Tile colours", o: [["warm", "Warm", "#ef7d42"], ["cool", "Cool", "#3f7f93"]], d: "warm", on: function () { area.dataset.look = opt("look"); } }
  ]);
  area.dataset.look = opt("look");
  area.innerHTML = '<div class="g2-wrap"><div class="bd-bar"><span class="seg2"></span>' + GK.tool("undo", "Undo") + GK.tool("redo", "Redo") + '</div><div class="g2-board" role="img" aria-label="2048 board"></div><p class="sr-only" aria-live="polite"></p></div>';
  var boardEl = area.querySelector(".g2-board"), live = area.querySelector(".sr-only"), undoBtn = area.querySelector('[data-act="undo"]');
  GK.quick(area.querySelector(".seg2"), "size");
  var hist = GK.history(snap, restore, { undo: undoBtn, redo: area.querySelector('[data-act="redo"]'), ok: function () { return !moving; },
    limit: function () { return opt("undo") === "off" ? 0 : undosLeft; }, onUndo: function () { undosLeft--; label(); } });

  function bestKey() { return "score" + (N === 4 ? "" : "-" + N + "×" + N); }
  function saveKey() { return "2048:" + N; }
  function label() { undoBtn.querySelector("span").textContent = opt("undo") === "3" ? "Undo (" + undosLeft + ")" : "Undo"; undoBtn.hidden = undoBtn.nextElementSibling.hidden = opt("undo") === "off"; }
  function board() {
    N = opt("size"); boardEl.innerHTML = ""; nextId = 1; moving = false; done = keepGoing = false; score = 0; tiles = [];
    undosLeft = opt("undo") === "3" ? 3 : 1e9;
    for (var i = 0; i < N * N; i++) { var c = document.createElement("div"); c.className = "g2-cell"; boardEl.appendChild(c); }
    hist.clear(); label();
  }
  function newGame() { board(); add(); add(); size(); stats(); keep(); }
  function load() {
    board(); var s = GK.store(saveKey());
    if (!s || !s.tiles || s.tiles.length < 2 || s.goal !== opt("goal")) return newGame();
    keepGoing = s.keepGoing; undosLeft = Math.min(undosLeft, s.undos); size(); restore(s); label();
    if (!canMove()) newGame(); else if (s.score) GK.toast("Carrying on from " + s.score.toLocaleString("en"));
  }
  function keep() { GK.store(saveKey(), { tiles: snap().tiles, score: score, goal: opt("goal"), keepGoing: keepGoing, undos: undosLeft }); }
  function snap() { return { tiles: tiles.filter(function (t) { return !t.dead; }).map(function (t) { return { v: t.v, r: t.r, c: t.c }; }), score: score }; }
  function restore(s) {
    tiles = s.tiles.map(function (t) { return { id: nextId++, v: t.v, r: t.r, c: t.c }; }); score = s.score;
    boardEl.querySelectorAll(".g2-tile").forEach(function (el) { el.remove(); });
    render(); stats(); keep();
  }
  function at(r, c) { for (var i = 0; i < tiles.length; i++) if (!tiles[i].dead && tiles[i].r === r && tiles[i].c === c) return tiles[i]; return null; }
  function empty() { var out = []; for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) if (!at(r, c)) out.push([r, c]); return out; }
  function add() {
    var e = empty(); if (!e.length) return;
    var p = e[Math.floor(Math.random() * e.length)];
    tiles.push({ id: nextId++, v: Math.random() < 0.9 ? 2 : 4, r: p[0], c: p[1], isNew: true });
  }
  function size() {
    var full = !!document.fullscreenElement, b = Math.floor(Math.min(area.clientWidth - 16, full ? area.clientHeight - 90 : window.innerHeight - 270, 520));
    b = Math.max(b, 250); G = Math.round(b * (N > 4 ? 0.02 : 0.026)); T = (b - G * (N + 1)) / N;
    boardEl.style.setProperty("--b", b + "px"); boardEl.style.setProperty("--t", T + "px");
    boardEl.querySelectorAll(".g2-cell").forEach(function (el, i) { el.style.left = G + (i % N) * (T + G) + "px"; el.style.top = G + Math.floor(i / N) * (T + G) + "px"; });
    render();
  }
  function render() {
    var on = {};
    tiles.forEach(function (t) {
      on[t.id] = 1;
      var el = boardEl.querySelector('[data-id="' + t.id + '"]');
      if (!el) { el = document.createElement("div"); el.dataset.id = t.id; el.innerHTML = '<div class="in"></div>'; boardEl.appendChild(el); }
      el.className = "g2-tile n" + String(t.v).length + " " + (t.v > 2048 ? "big" : "v" + t.v) + (t.isNew ? " new" : "") + (t.merged ? " merged" : "");
      el.firstChild.textContent = t.v;
      el.style.transform = "translate(" + (G + t.c * (T + G)) + "px," + (G + t.r * (T + G)) + "px)";
      el.style.zIndex = t.dead ? 1 : "";
    });
    boardEl.querySelectorAll(".g2-tile").forEach(function (el) { if (!on[el.dataset.id]) el.remove(); });
  }
  function stats() { GK.stats({ Score: score.toLocaleString("en"), Best: Math.max(GK.best(bestKey()) || 0, score).toLocaleString("en"), Goal: opt("goal") }); }
  function top() { return tiles.reduce(function (m, t) { return Math.max(m, t.v); }, 0); }
  function move(dir) {
    if (moving || GK.overlayOpen() || GK.paused()) return;
    var dr = dir === "up" ? -1 : dir === "down" ? 1 : 0, dc = dir === "left" ? -1 : dir === "right" ? 1 : 0, order = [], changed = false, gained = 0;
    var before = snap();
    tiles = tiles.filter(function (t) { return !t.dead; });
    tiles.forEach(function (t) { t.isNew = t.merged = t.used = false; });
    for (var i = 0; i < N; i++) order.push(i);
    var rows = dr === 1 ? order.slice().reverse() : order, cols = dc === 1 ? order.slice().reverse() : order;
    rows.forEach(function (r) {
      cols.forEach(function (c) {
        var t = at(r, c); if (!t) return;
        var nr = r, nc = c;
        while (true) {
          var tr = nr + dr, tc = nc + dc; if (tr < 0 || tr >= N || tc < 0 || tc >= N) break;
          var o = at(tr, tc); if (!o) { nr = tr; nc = tc; continue; }
          if (o.v === t.v && !o.used) { t.dead = true; o.v *= 2; o.used = o.merged = true; gained += o.v; nr = tr; nc = tc; }
          break;
        }
        if (nr !== t.r || nc !== t.c) changed = true;
        t.r = nr; t.c = nc;
      });
    });
    if (!changed) return;
    var after = { tiles: tiles, score: score };
    tiles = before.tiles; hist.push(); tiles = after.tiles; // remember the board as it was
    score += gained; GK.sfx(gained ? "score" : "move"); moving = true; render();
    if (gained && top() >= 128 && tiles.some(function (t) { return t.merged && t.v === top(); }) && navigator.vibrate) navigator.vibrate(12);
    setTimeout(function () {
      if (!moving) return;
      tiles = tiles.filter(function (t) { return !t.dead; }); add(); render(); moving = false;
      var b = GK.best(bestKey(), score); stats(); keep(); live.textContent = "Score " + score;
      if (!keepGoing && top() >= opt("goal")) {
        keepGoing = true; keep(); GK.sfx("win");
        GK.overlay({ title: "You made " + opt("goal"), stats: [["Score", score.toLocaleString("en")], ["Board", N + " × " + N]], text: "The board is still yours. How far can you take it?", buttons: [{ label: "Keep going" }, { label: "New game", onClick: newGame }] });
      } else if (!canMove()) over(b);
    }, 120);
  }
  function over(b) {
    GK.sfx("lose"); GK.store(saveKey(), null);
    var buttons = [{ label: "Try again", onClick: newGame }]; if (hist.canUndo() && opt("undo") !== "off") buttons.push({ label: "Undo last move", onClick: hist.undo });
    GK.overlay({ title: "No moves left", stats: [["Score", score.toLocaleString("en") + (b.isNew && score ? " (best yet)" : "")], ["Best", (b.best || score).toLocaleString("en")], ["Biggest tile", top()]], buttons: buttons });
  }
  function canMove() {
    if (empty().length) return true;
    for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) { var t = at(r, c); if ((c < N - 1 && at(r, c + 1).v === t.v) || (r < N - 1 && at(r + 1, c).v === t.v)) return true; }
    return false;
  }

  window.addEventListener("keydown", function (e) {
    if (e.target.tagName === "INPUT" || e.ctrlKey || e.metaKey) return;
    var k = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right" }[e.key.length === 1 ? e.key.toLowerCase() : e.key];
    if (k && (GK.isPlaying() || e.key.length === 1)) { e.preventDefault(); move(k); }
    if (e.key.toLowerCase() === "u") hist.undo();
  });
  var sx = 0, sy = 0, swiping = false;
  boardEl.addEventListener("pointerdown", function (e) { sx = e.clientX; sy = e.clientY; swiping = true; });
  window.addEventListener("pointermove", function (e) { // act during the swipe, not after it
    if (!swiping) return;
    var dx = e.clientX - sx, dy = e.clientY - sy; if (Math.max(Math.abs(dx), Math.abs(dy)) < 26) return;
    swiping = false; move(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : (dy > 0 ? "down" : "up"));
  });
  window.addEventListener("pointerup", function () { swiping = false; });
  window.addEventListener("resize", size);
  GK.onRestart(function () { GK.store("2048:" + opt("size"), null); newGame(); });
  window.__g2 = { move: move, undo: hist.undo, redo: hist.redo, state: function () { return { n: N, score: score, tiles: tiles.length, top: top(), moving: moving, undos: undosLeft }; }, set: function (list) { restore({ tiles: list, score: 0 }); } };
  load();
})();
