/* Mahjong Solitaire — every deal is generated from a real removal order, so it can always be solved. */
(function () {
  "use strict";
  var area = GK.area;
  area.innerHTML = '<div class="mj-bar"><button class="btn sm" data-a="undo">Undo</button><button class="btn sm" data-a="hint">Hint</button>' +
    '<button class="btn sm" data-a="shuffle">Shuffle</button></div><div class="mj-board"></div>';
  var board = area.querySelector(".mj-board");

  /* ---------- layout: 144 positions {x, y, z} in tile units ---------- */
  var POS = [];
  [12, 8, 10, 12, 12, 10, 8, 12].forEach(function (w, y) {
    var x0 = (12 - w) / 2;
    for (var i = 0; i < w; i++) POS.push({ x: x0 + i, y: y, z: 0 });
  });
  POS.push({ x: -1, y: 3.5, z: 0 }, { x: 12, y: 3.5, z: 0 }, { x: 13, y: 3.5, z: 0 });
  [[3, 1, 6], [4, 2, 4], [5, 3, 2]].forEach(function (L, k) {
    for (var yy = 0; yy < L[2]; yy++) for (var xx = 0; xx < L[2]; xx++) POS.push({ x: L[0] + xx, y: L[1] + yy, z: k + 1 });
  });
  POS.push({ x: 5.5, y: 3.5, z: 4 });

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

  var tiles = [], sel = null, history = [], startTime = 0, elapsed = 0, timer = 0, won = false, TW = 40, TH = 52, D = 4;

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
    board.innerHTML = "";
    tiles = POS.map(function (p, i) { return { id: i, x: p.x, y: p.y, z: p.z, gone: false }; });
    assignFaces(tiles, pairList());
    tiles.forEach(function (t) {
      t.el = document.createElement("div");
      t.el.className = "mj";
      t.el.dataset.id = t.id;
      board.appendChild(t.el);
    });
    paintFaces();
    sel = null; history = []; won = false; elapsed = 0; startTime = 0;
    layout(); refresh();
  }
  function paintFaces() { tiles.forEach(function (t) { t.el.innerHTML = t.face.html; }); }
  function same(a, b) { return a.face.k === b.face.k && (a.face.k !== "fl" && a.face.k !== "se" ? a.face === b.face : true); }

  function layout() {
    var full = !!document.fullscreenElement;
    var availW = Math.min(area.clientWidth - 24, 1000);
    var availH = full ? area.clientHeight - 70 : Math.max(window.innerHeight - 270, 320);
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
    var b = GK.best("time");
    GK.stats({ Tiles: left().length, Matches: freePairs().length, Time: GK.time(elapsed), Best: b ? GK.time(b) : "–" });
  }
  function tick() { if (!won && startTime) { elapsed = Math.floor((Date.now() - startTime) / 1000); stats(); } }
  function shake(t) { t.el.classList.remove("shake"); void t.el.offsetWidth; t.el.classList.add("shake"); GK.sfx("bad"); }

  board.addEventListener("click", function (e) {
    var el = e.target.closest(".mj");
    if (!el || won) return;
    var t = tiles[+el.dataset.id];
    if (t.gone) return;
    clearHint();
    if (!isFree(t, tiles)) { shake(t); return; }
    if (!startTime) { startTime = Date.now(); timer = setInterval(tick, 1000); }
    if (sel === t) { sel = null; refresh(); return; }
    if (sel && same(sel, t)) {
      sel.gone = t.gone = true;
      history.push([sel, t]);
      sel = null; GK.sfx("score"); refresh(); check();
      return;
    }
    sel = t; GK.sfx("click"); refresh();
  });

  function check() {
    if (!left().length) {
      won = true; clearInterval(timer);
      var b = GK.best("time", elapsed, true);
      GK.sfx("win"); stats();
      GK.overlay({ title: "Board cleared! 🎉", text: "You matched all 144 tiles in " + GK.time(elapsed) + "." + (b.isNew ? " New best time!" : ""),
        buttons: [{ label: "Play again", onClick: newGame }] });
    } else if (!freePairs().length) {
      GK.overlay({ title: "No more matches", text: "There are no free pairs left. Shuffle the remaining tiles or undo a move.",
        buttons: [{ label: "Shuffle", onClick: shuffle }, { label: "Undo", onClick: undo }] });
    }
  }
  function undo() {
    if (!history.length || won) return;
    var p = history.pop();
    p[0].gone = p[1].gone = false; sel = null; GK.sfx("move"); refresh();
  }
  function clearHint() { tiles.forEach(function (t) { t.el.classList.remove("hint"); }); }
  function hint() {
    clearHint();
    var p = freePairs();
    if (!p.length) { check(); return; }
    var pick = p[Math.floor(Math.random() * p.length)];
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
    history = []; sel = null; paintFaces(); refresh(); GK.toast("Tiles shuffled");
  }

  area.querySelector(".mj-bar").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.dataset.a === "undo") undo(); else if (b.dataset.a === "hint") hint(); else shuffle();
  });
  window.addEventListener("keydown", function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") { e.preventDefault(); undo(); }
    else if (e.key.toLowerCase() === "h" && !e.ctrlKey && e.target.tagName !== "INPUT") hint();
  });
  window.addEventListener("resize", layout);
  GK.onRestart(newGame);
  newGame();
})();
