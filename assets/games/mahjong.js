/* Mahjong Solitaire — every deal is generated from a real removal order, so it can always be solved. */
(function () {
  "use strict";
  var area = GK.area;
  var opt = GK.options([
    { k: "shape", label: "Layout", o: [["turtle", "Turtle, 144 tiles"], ["pyramid", "Pyramid, 104"], ["towers", "Four towers, 86"]], d: "turtle", restart: true },
    { k: "dim", label: "Darken tiles that are stuck", t: "toggle", d: true, on: look },
    { k: "table", label: "Table", o: [["green", "Green", "#256b4a"], ["red", "Red", "#7c2f31"], ["blue", "Blue", "#2c4f6c"]], d: "green", on: look },
    { k: "time", label: "Show the timer", t: "toggle", d: true, on: function () { stats(); } }
  ]);
  function look() { area.dataset.table = opt("table"); area.classList.toggle("nodim", !opt("dim")); }
  area.innerHTML = '<div class="bd-bar"><span class="seg2"></span>' + GK.tool("undo", "Undo") + GK.tool("redo", "Redo") + GK.tool("hint", "Hint") + GK.tool("shuffle", "Shuffle", "swap") + '</div><div class="mj-board"></div>';
  GK.quick(area.querySelector(".seg2"), "shape"); look();
  var board = area.querySelector(".mj-board");

  /* ---------- layout: 144 positions {x, y, z} in tile units ---------- */
  var SHAPES = { turtle: [], pyramid: [], towers: [] }, POS = SHAPES.turtle;
  [12, 8, 10, 12, 12, 10, 8, 12].forEach(function (w, y) {
    var x0 = (12 - w) / 2;
    for (var i = 0; i < w; i++) POS.push({ x: x0 + i, y: y, z: 0 });
  });
  POS.push({ x: -1, y: 3.5, z: 0 }, { x: 12, y: 3.5, z: 0 }, { x: 13, y: 3.5, z: 0 });
  [[3, 1, 6], [4, 2, 4], [5, 3, 2]].forEach(function (L, k) {
    for (var yy = 0; yy < L[2]; yy++) for (var xx = 0; xx < L[2]; xx++) POS.push({ x: L[0] + xx, y: L[1] + yy, z: k + 1 });
  });
  POS.push({ x: 5.5, y: 3.5, z: 4 });
  function block(to, x, y, z, w, h) { for (var r = 0; r < h; r++) for (var c = 0; c < w; c++) to.push({ x: x + c, y: y + r, z: z }); }
  block(SHAPES.pyramid, 1.5, 1, 0, 10, 6); block(SHAPES.pyramid, 2.5, 2, 1, 8, 4); block(SHAPES.pyramid, 3.5, 3, 2, 6, 2);
  [[0.5, 0], [8.5, 0], [0.5, 5], [8.5, 5]].forEach(function (p) { block(SHAPES.towers, p[0], p[1], 0, 4, 3); block(SHAPES.towers, p[0] + 1, p[1], 1, 2, 3); block(SHAPES.towers, p[0] + 1, p[1] + 1, 2, 2, 1); });
  block(SHAPES.towers, 5, 3, 0, 3, 2);

  /* ---------- tile faces: 34 kinds x4 + 4 flowers + 4 seasons ---------- */
  var KINDS = [];
  ["d", "b", "c"].forEach(function (s) {
    for (var n = 1; n <= 9; n++) KINDS.push({ k: s + n, html: '<b class="k-' + s + '">' + n + '</b><i class="k-' + s + '">' + { d: "●", b: "‖", c: "萬" }[s] + "</i>" });
  });
  [["E", "East"], ["S", "South"], ["W", "West"], ["N", "North"]].forEach(function (w) {
    KINDS.push({ k: "w" + w[0], html: '<b class="k-w">' + w[0] + '</b><i class="k-w">wind</i>' });
  });
  KINDS.push({ k: "rd", html: '<b class="k-r">中</b>' }, { k: "gd", html: '<b class="k-g">發</b>' }, { k: "wd", html: '<b class="k-wh">□</b>' });
  var FLOWERS = ["✿", "❀", "❁", "✾"].map(function (f, i) { return { k: "fl", html: '<b class="k-f">' + f + '</b><i class="k-f">' + (i + 1) + "</i>" }; });
  var SEASONS = ["☀", "☂", "❄", "☘"].map(function (f, i) { return { k: "se", html: '<b class="k-s">' + f + '</b><i class="k-s">' + (i + 1) + "</i>" }; });
  function pairList() {
    var pairs = [];
    KINDS.forEach(function (k) { pairs.push([k, k], [k, k]); });
    pairs.push([FLOWERS[0], FLOWERS[1]], [FLOWERS[2], FLOWERS[3]], [SEASONS[0], SEASONS[1]], [SEASONS[2], SEASONS[3]]);
    return GK.shuffle(pairs);
  }

  var tiles = [], sel = null, hints = 0, startTime = 0, elapsed = 0, timer = 0, won = false, TW = 40, TH = 52, D = 4;

  var hist = GK.history(function () { return tiles.map(function (t) { return t.gone; }); }, function (h) { tiles.forEach(function (t, i) { t.gone = h[i]; }); sel = null; GK.cancelLater(); GK.hideOverlay(); refresh(); },
    { undo: area.querySelector('[data-act="undo"]'), redo: area.querySelector('[data-act="redo"]'), ok: function () { return !won; } });
  function undo() { hist.undo(); }
  function overlaps(a, b) { return Math.abs(a.x - b.x) < 1 && Math.abs(a.y - b.y) < 1; }
  function isFree(t, list) {
    var left = false, right = false;
    for (var i = 0; i < list.length; i++) {
      var o = list[i];
      if (o === t || o.gone) continue;
      if (o.z === t.z + 1 && overlaps(o, t)) return false;
      if (o.z === t.z && Math.abs(o.y - t.y) < 1) {
        if (o.x === t.x - 1) left = true;
        if (o.x === t.x + 1) right = true;
      }
    }
    return !(left && right);
  }
  /* assign faces to the given tiles by simulating a full removal order */
  function assignFaces(list, pairs) {
    for (var attempt = 0; attempt < 200; attempt++) {
      var rest = list.slice(), order = [], ok = true;
      rest.forEach(function (t) { t.gone = false; });
      while (rest.length) {
        var free = rest.filter(function (t) { return isFree(t, rest); });
        if (free.length < 2) { ok = false; break; }
        GK.shuffle(free);
        var a = free[0], b = free[1];
        order.push([a, b]);
        rest.splice(rest.indexOf(a), 1); rest.splice(rest.indexOf(b), 1);
      }
      if (ok) { order.forEach(function (p, i) { p[0].face = pairs[i][0]; p[1].face = pairs[i][1]; }); return true; }
    }
    return false;
  }

  function newGame() {
    clearInterval(timer);
    board.innerHTML = ""; GK.cancelLater(); hist.clear(); hints = 0; POS = SHAPES[opt("shape")];
    tiles = POS.map(function (p, i) { return { id: i, x: p.x, y: p.y, z: p.z, gone: false }; });
    assignFaces(tiles, pairList());
    tiles.forEach(function (t) {
      t.el = document.createElement("div");
      t.el.className = "mj";
      t.el.dataset.id = t.id;
      board.appendChild(t.el);
    });
    paintFaces();
    sel = null; won = false; elapsed = 0; startTime = 0;
    layout(); refresh();
  }
  function paintFaces() { tiles.forEach(function (t) { t.el.innerHTML = t.face.html; }); }
  function same(a, b) { return a.face.k === b.face.k && (a.face.k !== "fl" && a.face.k !== "se" ? a.face === b.face : true); }

  function layout() {
    var full = !!document.fullscreenElement;
    var availW = Math.min(area.clientWidth - 24, 1000);
    var availH = full ? area.clientHeight - 70 : Math.max(window.innerHeight - 310, 320);
    TW = Math.floor(Math.min(availW / 15.6, availH / (8 * 1.32 + 0.6)));
    TW = Math.max(TW, 18);
    TH = Math.round(TW * 1.32);
    D = Math.max(3, Math.round(TW * 0.15));
    board.style.setProperty("--tw", TW + "px");
    board.style.width = 15 * TW + D * 5 + "px";
    board.style.height = 8 * TH + D * 6 + "px";
    tiles.forEach(function (t) {
      t.el.style.width = TW - 1 + "px"; t.el.style.height = TH - 1 + "px";
      t.el.style.left = (t.x + 1) * TW - t.z * D + D * 4 + "px";
      t.el.style.top = t.y * TH - t.z * D + D * 4 + "px";
      t.el.style.zIndex = t.z * 1000 + Math.round(t.y * 2) * 30 + (30 - Math.round(t.x * 2));
    });
  }

  function left() { return tiles.filter(function (t) { return !t.gone; }); }
  function freePairs() {
    var free = left().filter(function (t) { return isFree(t, tiles); }), out = [];
    for (var i = 0; i < free.length; i++) for (var j = i + 1; j < free.length; j++) if (same(free[i], free[j])) out.push([free[i], free[j]]);
    return out;
  }
  function refresh() {
    tiles.forEach(function (t) {
      t.el.classList.toggle("gone", t.gone);
      t.el.classList.toggle("blocked", !t.gone && !isFree(t, tiles));
      t.el.classList.toggle("sel", t === sel);
    });
    stats();
  }
  function stats() {
    var b = GK.best(key()), o = { Tiles: left().length, "Pairs open": freePairs().length };
    if (opt("time")) { o.Time = GK.time(elapsed); if (b) o.Best = GK.time(b); } GK.stats(o);
  }
  function key() { return "time-" + opt("shape"); }
  function tick() { if (!won && startTime) { elapsed = Math.floor((GK.now() - startTime) / 1000); stats(); } }
  function shake(t) { t.el.classList.remove("shake"); void t.el.offsetWidth; t.el.classList.add("shake"); GK.sfx("bad"); }

  board.addEventListener("click", function (e) {
    var el = e.target.closest(".mj");
    if (!el || won) return;
    var t = tiles[+el.dataset.id];
    if (t.gone) return;
    clearHint();
    if (!isFree(t, tiles)) { shake(t); return; }
    if (!startTime) { startTime = GK.now(); timer = setInterval(tick, 1000); }
    if (sel === t) { sel = null; refresh(); return; }
    if (sel && same(sel, t)) {
      hist.push(); sel.gone = t.gone = true;
      sel = null; GK.sfx("score"); refresh(); check();
      return;
    }
    sel = t; GK.sfx("click"); refresh();
  });

  function check() {
    if (!left().length) {
      won = true; clearInterval(timer);
      var b = GK.best(key(), elapsed, true);
      GK.sfx("win"); stats();
      GK.later(function () { GK.overlay({ title: "Table cleared", text: b.isNew ? "Your fastest time on this layout." : "", stats: [["Tiles", tiles.length], ["Time", GK.time(elapsed)], ["Hints", hints]], buttons: [{ label: "Play again", onClick: newGame }] }); }, 400);
    } else if (!freePairs().length) {
      GK.overlay({ title: "No pairs left", text: "None of the open tiles match. Shuffle what is left, or take moves back.",
        buttons: [{ label: "Shuffle", onClick: shuffle }, { label: "Undo", onClick: undo }] });
    }
  }
  function clearHint() { tiles.forEach(function (t) { t.el.classList.remove("hint"); }); }
  function hint() {
    clearHint();
    var p = freePairs();
    if (!p.length) { check(); return; }
    hints++; var pick = p[Math.floor(Math.random() * p.length)];
    pick[0].el.classList.add("hint"); pick[1].el.classList.add("hint");
    setTimeout(clearHint, 1800);
  }
  function shuffle() {
    var rest = left();
    var faces = rest.map(function (t) { return t.face; });
    // regroup the remaining faces into pairs, then deal them along a fresh removal order
    var pairs = [], used = new Array(faces.length);
    for (var i = 0; i < faces.length; i++) {
      if (used[i]) continue;
      for (var j = i + 1; j < faces.length; j++) {
        if (!used[j] && faces[i].k === faces[j].k && (faces[i].k === "fl" || faces[i].k === "se" || faces[i] === faces[j])) {
          used[i] = used[j] = true; pairs.push([faces[i], faces[j]]); break;
        }
      }
    }
    var before = tiles.map(function (t) { return t.gone; });
    assignFaces(rest, GK.shuffle(pairs));
    tiles.forEach(function (t, k) { t.gone = before[k]; });
    hist.clear(); sel = null; paintFaces(); refresh(); GK.toast("Tiles shuffled");
  }

  area.querySelector('[data-act="hint"]').addEventListener("click", hint);
  area.querySelector('[data-act="shuffle"]').addEventListener("click", function () { if (!won) shuffle(); });
  window.addEventListener("keydown", function (e) { if (e.key.toLowerCase() === "h" && !e.ctrlKey && GK.isPlaying()) hint(); });
  window.addEventListener("resize", layout);
  GK.onRestart(newGame);
  window.__mj = { pair: function () { var p = freePairs()[0]; if (p) { p[0].el.click(); p[1].el.click(); } return left().length; }, left: function () { return left().length; }, undo: undo, redo: hist.redo, shuffle: shuffle };
  newGame();
})();
