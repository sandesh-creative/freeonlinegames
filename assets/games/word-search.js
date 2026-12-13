/* Word Search */
(function () {
  "use strict";
  var area = GK.area, THEMES = Object.keys(window.WORDS);
  var LV = { easy: { n: 10, w: 8, dirs: [[0, 1], [1, 0]] }, medium: { n: 12, w: 10, dirs: [[0, 1], [1, 0], [1, 1], [-1, 1]] },
    hard: { n: 14, w: 13, dirs: [[0, 1], [1, 0], [1, 1], [-1, 1], [0, -1], [-1, 0], [-1, -1], [1, -1]] } };
  var COLORS = ["#e58a7a", "#e9b04f", "#a9c36a", "#7fb8c9", "#d79bb5", "#c9a06d", "#8fb08a", "#d9c04e", "#9fb3d1", "#e09a5f", "#b7a98c", "#86bfae", "#d18a94"];
  var theme, hints = 0;
  var opt = GK.options([
    { k: "level", label: "Grid", note: "8, 10 or 13 words", o: [["easy", "Small"], ["medium", "Medium"], ["hard", "Large"]], d: "easy", restart: true },
    { k: "theme", label: "Theme", t: "select", o: [["", "A different one each time"]].concat(THEMES.map(function (t) { return [t, t]; })), d: "", restart: true, on: function (v) { sel.value = v; } },
    { k: "rev", label: "Words written backwards", o: [["big", "In the large grid"], ["on", "Always"], ["off", "Never"]], d: "big", restart: true },
    { k: "list", label: "Show the word list", note: "Switch it off to search with only the theme as a clue", t: "toggle", d: true, on: function () { area.classList.toggle("nolist", !opt("list")); } }
  ]);
  area.innerHTML = '<div class="bd"><div class="bd-bar"><span class="seg2"></span>' +
    '<label class="sr-only" for="ws-theme">Theme</label><select id="ws-theme" class="bd-btn"></select>' + GK.tool("hint", "Hint") + '</div>' +
    '<div class="ws-wrap"><div class="ws-board"><div class="ws-grid bd-grid"></div><svg class="ws-lines" preserveAspectRatio="none"></svg></div><div class="ws-side"><h3 class="ws-theme"></h3><ul class="ws-words"></ul></div></div></div>';
  GK.quick(area.querySelector(".seg2"), "level"); area.classList.toggle("nolist", !opt("list"));
  var gridEl = area.querySelector(".ws-grid"), svg = area.querySelector(".ws-lines"), list = area.querySelector(".ws-words"), sel = area.querySelector("#ws-theme");
  sel.innerHTML = '<option value="">Any theme</option>' + THEMES.map(function (t) { return "<option>" + t + "</option>"; }).join(""); sel.value = opt("theme");
  var N, G, words, found, cells, startT, timer, drag = null, done;

  function build(themeName) {
    var lv = LV[opt("level")], back = opt("rev") === "on" || (opt("rev") === "big" && opt("level") === "hard"); N = lv.n; hints = 0;
    var dirs = lv.dirs.filter(function (d) { return d[1] > 0 || (d[1] === 0 && d[0] > 0); }); if (back) dirs = dirs.concat(dirs.map(function (d) { return [-d[0], -d[1]]; }));
    theme = themeName || THEMES[Math.floor(Math.random() * THEMES.length)];
    for (var attempt = 0; attempt < 30; attempt++) {
      G = []; for (var r = 0; r < N; r++) G.push(new Array(N).fill(""));
      var pool = GK.shuffle(window.WORDS[theme].filter(function (w) { return w.length <= N; }).slice());
      words = [];
      for (var i = 0; i < pool.length && words.length < lv.w; i++) {
        var w = pool[i], placed = false;
        for (var t = 0; t < 120 && !placed; t++) {
          var d = dirs[Math.floor(Math.random() * dirs.length)], r0 = Math.floor(Math.random() * N), c0 = Math.floor(Math.random() * N);
          var r1 = r0 + d[0] * (w.length - 1), c1 = c0 + d[1] * (w.length - 1);
          if (r1 < 0 || r1 >= N || c1 < 0 || c1 >= N) continue;
          var ok = true;
          for (var k = 0; k < w.length; k++) { var ch = G[r0 + d[0] * k][c0 + d[1] * k]; if (ch && ch !== w[k]) { ok = false; break; } }
          if (!ok) continue;
          for (k = 0; k < w.length; k++) G[r0 + d[0] * k][c0 + d[1] * k] = w[k];
          words.push({ w: w, r0: r0, c0: c0, r1: r1, c1: c1 }); placed = true;
        }
      }
      if (words.length >= lv.w) break;
    }
    var AL = "ABCDEFGHIJKLMNOPRSTUWY";
    for (r = 0; r < N; r++) for (var c = 0; c < N; c++) if (!G[r][c]) G[r][c] = AL[Math.floor(Math.random() * AL.length)];
    words.sort(function (a, b) { return a.w < b.w ? -1 : 1; });
    found = []; done = false;
    paint(); startT = GK.now(); clearInterval(timer); timer = setInterval(stats, 1000); stats();
  }
  function paint() {
    gridEl.style.gridTemplateColumns = "repeat(" + N + ", 1fr)";
    gridEl.innerHTML = ""; cells = [];
    for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) { var d = document.createElement("div"); d.className = "ws-c"; d.textContent = G[r][c]; d.dataset.r = r; d.dataset.c = c; gridEl.appendChild(d); cells.push(d); }
    svg.setAttribute("viewBox", "0 0 " + N + " " + N);
    area.querySelector(".ws-theme").textContent = theme;
    list.innerHTML = words.map(function (w, i) { return '<li data-i="' + i + '">' + w.w + "</li>"; }).join("");
    lines();
  }
  function lines() {
    var h = "";
    found.forEach(function (i, k) { var w = words[i]; h += line(w.r0, w.c0, w.r1, w.c1, COLORS[k % COLORS.length], 0.55); });
    if (drag && drag.end) h += line(drag.r0, drag.c0, drag.end[0], drag.end[1], "#ffffff", 0.35);
    svg.innerHTML = h;
  }
  function line(r0, c0, r1, c1, col, op) {
    return '<line x1="' + (c0 + 0.5) + '" y1="' + (r0 + 0.5) + '" x2="' + (c1 + 0.5) + '" y2="' + (r1 + 0.5) + '" stroke="' + col + '" stroke-opacity="' + op + '" stroke-width="0.78" stroke-linecap="round"/>';
  }
  function key() { return "time-" + { easy: "small", medium: "medium", hard: "large" }[opt("level")] + " grid"; }
  function stats() { var o = { Found: found.length + " of " + words.length, Time: GK.time((done ? done : GK.now() - startT) / 1000) }, b = GK.best(key()); if (b) o.Best = GK.time(b); GK.stats(o); }
  function hint() {
    if (done) return; var rest = words.map(function (w, i) { return i; }).filter(function (i) { return found.indexOf(i) < 0; }), w = words[rest[Math.floor(Math.random() * rest.length)]], c = cells[w.r0 * N + w.c0];
    hints++; c.classList.remove("ping"); void c.offsetWidth; c.classList.add("ping"); GK.sfx("click"); GK.toast(w.w + " starts here");
  }
  function cellAt(e) { var el = document.elementFromPoint(e.clientX, e.clientY); return el && el.classList.contains("ws-c") ? [+el.dataset.r, +el.dataset.c] : null; }
  function snap(r0, c0, r, c) {
    var dr = r - r0, dc = c - c0, len = Math.max(Math.abs(dr), Math.abs(dc));
    if (!len) return [r0, c0];
    var ang = Math.round(Math.atan2(dr, dc) / (Math.PI / 4)) * (Math.PI / 4);
    var sr = Math.round(Math.sin(ang)), sc = Math.round(Math.cos(ang));
    var L = sr && sc ? Math.min(Math.abs(dr), Math.abs(dc)) || len : len;
    var er = r0 + sr * L, ec = c0 + sc * L;
    return [Math.max(0, Math.min(N - 1, er)), Math.max(0, Math.min(N - 1, ec))];
  }
  gridEl.addEventListener("pointerdown", function (e) {
    if (done) return; var p = cellAt(e); if (!p) return;
    drag = { r0: p[0], c0: p[1], end: p }; gridEl.setPointerCapture(e.pointerId); lines(); e.preventDefault();
  });
  gridEl.addEventListener("pointermove", function (e) { if (!drag) return; var p = cellAt(e); if (p) { drag.end = snap(drag.r0, drag.c0, p[0], p[1]); lines(); } });
  function finish() {
    if (!drag) return;
    var d = drag; drag = null;
    var hit = -1;
    words.forEach(function (w, i) {
      if (found.indexOf(i) >= 0) return;
      if ((w.r0 === d.r0 && w.c0 === d.c0 && w.r1 === d.end[0] && w.c1 === d.end[1]) || (w.r1 === d.r0 && w.c1 === d.c0 && w.r0 === d.end[0] && w.c0 === d.end[1])) hit = i;
    });
    if (hit >= 0) {
      found.push(hit); GK.sfx("score");
      var li = list.querySelector('[data-i="' + hit + '"]'); li.classList.add("got"); li.style.setProperty("--wc", COLORS[(found.length - 1) % COLORS.length]);
      if (found.length === words.length) win();
    } else if (d.end[0] !== d.r0 || d.end[1] !== d.c0) GK.sfx("bad");
    lines(); stats();
  }
  gridEl.addEventListener("pointerup", finish);
  gridEl.addEventListener("pointercancel", function () { drag = null; lines(); });
  function win() {
    done = GK.now() - startT; clearInterval(timer);
    var secs = Math.round(done / 1000), b = GK.best(key(), secs, true); GK.sfx("win");
    GK.later(function () { GK.overlay({ title: "Every word found", text: b.isNew ? "Your fastest time on this grid." : "", stats: [["Theme", theme], ["Time", GK.time(secs)], ["Hints", hints]], buttons: [{ label: "New puzzle", onClick: function () { build(opt("theme")); } }] }); }, 600);
  }
  area.querySelector('[data-act="hint"]').addEventListener("click", hint);
  sel.addEventListener("change", function () { GK.setOpt("theme", sel.value); });
  GK.onRestart(function () { build(opt("theme")); });
  window.__ws = { words: function () { return words; }, find: function (i) { var w = words[i]; drag = { r0: w.r0, c0: w.c0, end: [w.r1, w.c1] }; finish(); }, state: function () { return { found: found.length, total: words.length, N: N }; } };
  build(opt("theme"));
})();
