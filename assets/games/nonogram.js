/* Nonogram (picture logic puzzle) */
(function () {
  "use strict";
  var area = GK.area, size = 10;
  var opt = GK.options([
    { k: "size", label: "Picture", o: [[5, "5 × 5"], [10, "10 × 10"], [15, "15 × 15"], [20, "20 × 20"]], d: 10, restart: true },
    { k: "strict", label: "Tell me about mistakes at once", note: "A wrong square is crossed out and counted", t: "toggle", d: false },
    { k: "auto", label: "Cross off the rest of a finished line", t: "toggle", d: true },
    { k: "ink", label: "Ink", o: [["black", "Black", "#39424e"], ["blue", "Blue", "#2d5d9a"], ["red", "Red", "#a43a30"]], d: "black", on: look }
  ]);
  function look() { root.dataset.ink = opt("ink"); }
  area.innerHTML = '<div class="bd"><div class="bd-bar"><span class="seg2"></span><span class="seg2" data-g="tool"><button data-v="fill">Fill</button><button data-v="mark">Cross</button></span>' + GK.tool("undo", "Undo") + GK.tool("redo", "Redo") +
    '<button type="button" class="bd-btn" data-act="check">Check</button></div><div class="ng-wrap"><div class="ng"></div></div></div>';
  GK.quick(area.querySelector(".seg2"), "size");
  var root = area.querySelector(".ng");
  var sol, cur, rows, cols, tool = "fill", startT, timer, done, mistakes, paintVal = null;
  var hist = GK.history(function () { return cur.map(function (r) { return r.slice(); }); }, function (h) { cur = h; paint(); }, { undo: area.querySelector('[data-act="undo"]'), redo: area.querySelector('[data-act="redo"]'), ok: function () { return !done; } });
  /* what one line's clues prove: 0 unknown, 1 filled, 2 empty */
  function prove(cl, line) {
    var n = line.length, k = cl[0] ? cl.length : 0, memo = {}, can1 = [], can0 = [];
    function go(i, b) {
      var key = i * 32 + b; if (key in memo) return memo[key];
      if (i >= n) return (memo[key] = b === k);
      var ok = false, j;
      if (line[i] !== 1 && go(i + 1, b)) { can0[i] = 1; ok = true; }
      if (b < k && i + cl[b] <= n) {
        for (j = i; j < i + cl[b] && line[j] !== 2; j++);
        if (j === i + cl[b] && line[j] !== 1 && go(j + 1 > n ? n : j + 1, b + 1)) { for (j = i; j < i + cl[b]; j++) can1[j] = 1; if (j < n) can0[j] = 1; ok = true; }
      }
      return (memo[key] = ok);
    }
    go(0, 0); return line.map(function (v, i) { return v || (can1[i] && !can0[i] ? 1 : can0[i] && !can1[i] ? 2 : 0); });
  }
  function reason(rs, cs) { // fill in everything that line logic alone can prove
    var g = rs.map(function () { return cs.map(function () { return 0; }); }), more = true;
    while (more) {
      more = false;
      rs.forEach(function (cl, r) { var l = prove(cl, g[r]); l.forEach(function (v, c) { if (v !== g[r][c]) { g[r][c] = v; more = true; } }); });
      cs.forEach(function (cl, c) { var l = prove(cl, g.map(function (row) { return row[c]; })); l.forEach(function (v, r) { if (v !== g[r][c]) { g[r][c] = v; more = true; } }); });
    }
    return g;
  }
  function clues() { rows = sol.map(clue); cols = sol[0].map(function (_, c) { return clue(sol.map(function (row) { return row[c]; })); }); }
  /* random picture, mirrored half the time; squares that cannot be proved are changed until no guessing is needed */
  function makePicture() {
    for (;;) {
      var mirror = Math.random() < 0.6, r, c; sol = [];
      for (r = 0; r < size; r++) { sol.push([]); for (c = 0; c < size; c++) sol[r].push(mirror && c >= size / 2 ? sol[r][size - 1 - c] : Math.random() < 0.56 ? 1 : 0); }
      for (var t = 0; t < 40; t++) {
        clues(); var g = reason(rows, cols), open = [];
        g.forEach(function (row, y) { row.forEach(function (v, x) { if (!v) open.push([y, x]); }); });
        if (!open.length) { if (sol.every(function (row) { return row.some(Boolean); })) return; break; }
        GK.shuffle(open).slice(0, Math.ceil(open.length / 4)).forEach(function (p) { sol[p[0]][p[1]] = 1; });
      }
    }
  }
  function clue(line) { var out = [], run = 0; line.forEach(function (v) { if (v) run++; else if (run) { out.push(run); run = 0; } }); if (run) out.push(run); return out.length ? out : [0]; }
  function setup() {
    GK.cancelLater(); size = opt("size"); hist.clear(); look(); paintTool(); makePicture();
    cur = sol.map(function (row) { return row.map(function () { return 0; }); });
    done = false; mistakes = 0; startT = GK.now(); clearInterval(timer); timer = setInterval(stats, 1000);
    render(); stats();
  }
  function paintTool() { area.querySelectorAll('[data-g="tool"] button').forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.v === tool ? "true" : "false"); }); }
  function render() {
    var maxC = Math.max.apply(null, cols.map(function (c) { return c.length; })), maxR = Math.max.apply(null, rows.map(function (r) { return r.length; }));
    root.style.setProperty("--n", size); root.style.setProperty("--cr", maxR); root.style.setProperty("--cc", maxC);
    var h = '<div class="ng-corner"></div><div class="ng-cols">';
    cols.forEach(function (c, i) { h += '<div class="ng-cl" data-c="' + i + '">' + c.map(function (n) { return "<b>" + n + "</b>"; }).join("") + "</div>"; });
    h += '</div><div class="ng-rows">';
    rows.forEach(function (r, i) { h += '<div class="ng-rl" data-r="' + i + '">' + r.map(function (n) { return "<b>" + n + "</b>"; }).join("") + "</div>"; });
    h += '</div><div class="ng-grid">';
    for (var r = 0; r < size; r++) for (var c = 0; c < size; c++) h += '<div class="ng-c' + (c % 5 === 4 && c < size - 1 ? " vr" : "") + (r % 5 === 4 && r < size - 1 ? " hr" : "") + '" data-r="' + r + '" data-c="' + c + '"></div>';
    root.innerHTML = h + "</div>";
    paint();
  }
  function paint() {
    root.querySelectorAll(".ng-c").forEach(function (el) { var v = cur[+el.dataset.r][+el.dataset.c]; el.className = el.className.replace(/ (f|x)\b/g, "") + (v === 1 ? " f" : v === 2 ? " x" : ""); });
    rows.forEach(function (cl, r) { root.querySelector('.ng-rl[data-r="' + r + '"]').classList.toggle("ok", same(clue(cur[r].map(function (v) { return v === 1 ? 1 : 0; })), cl)); });
    cols.forEach(function (cl, c) { root.querySelector('.ng-cl[data-c="' + c + '"]').classList.toggle("ok", same(clue(cur.map(function (row) { return row[c] === 1 ? 1 : 0; })), cl)); });
  }
  function same(a, b) { return a.length === b.length && a.every(function (v, i) { return v === b[i]; }); }
  function key() { return "time-" + size + " × " + size; }
  function stats() { var o = { Time: GK.time((done || GK.now() - startT) / 1000) }, b = GK.best(key()); if (opt("strict")) o.Mistakes = mistakes; if (b) o.Best = GK.time(b); GK.stats(o); }
  function set(el, v) {
    var r = +el.dataset.r, c = +el.dataset.c; if (cur[r][c] === v) return;
    if (v === 1 && opt("strict") && !sol[r][c]) { mistakes++; v = 2; GK.sfx("bad"); el.classList.add("err"); setTimeout(function () { el.classList.remove("err"); }, 700); paintVal = null; }
    cur[r][c] = v;
    if (opt("auto") && v === 1) {
      if (same(clue(cur[r].map(one)), rows[r])) cur[r] = cur[r].map(function (x) { return x || 2; });
      if (same(clue(cur.map(function (row) { return one(row[c]); })), cols[c])) cur.forEach(function (row) { row[c] = row[c] || 2; });
    }
    paint(); stats();
  }
  function one(v) { return v === 1 ? 1 : 0; }
  function checkWin() {
    if (done) return;
    var ok = rows.every(function (cl, r) { return same(clue(cur[r].map(function (v) { return v === 1 ? 1 : 0; })), cl); }) &&
      cols.every(function (cl, c) { return same(clue(cur.map(function (row) { return row[c] === 1 ? 1 : 0; })), cl); });
    if (ok) {
      done = GK.now() - startT; clearInterval(timer); GK.sfx("win");
      var secs = Math.round(done / 1000), b = GK.best(key(), secs, true);
      root.classList.add("won"); stats();
      GK.later(function () { root.classList.remove("won"); GK.overlay({ title: "Picture complete", text: b.isNew ? "Your fastest time at this size." : "", stats: [["Size", size + " × " + size], ["Time", GK.time(secs)]].concat(opt("strict") ? [["Mistakes", mistakes]] : []), buttons: [{ label: "New puzzle", onClick: setup }] }); }, 700);
    }
  }
  root.addEventListener("contextmenu", function (e) { if (e.target.closest(".ng-c")) e.preventDefault(); });
  root.addEventListener("pointerdown", function (e) {
    var el = e.target.closest(".ng-c"); if (!el || done) return;
    e.preventDefault(); root.setPointerCapture(e.pointerId);
    var mode = e.button === 2 ? "mark" : tool, want = mode === "fill" ? 1 : 2, v = cur[+el.dataset.r][+el.dataset.c];
    hist.push(); paintVal = v === want ? 0 : want; set(el, paintVal); GK.sfx("click");
  });
  root.addEventListener("pointermove", function (e) {
    if (paintVal === null) return;
    var el = document.elementFromPoint(e.clientX, e.clientY); el = el && el.closest(".ng-c"); if (el) set(el, paintVal);
  });
  function up() { paintVal = null; checkWin(); }
  root.addEventListener("pointerup", up); root.addEventListener("pointercancel", up);
  area.querySelector(".bd-bar").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return; var g = b.parentNode.dataset.g;
    if (g === "tool") { tool = b.dataset.v; paintTool(); }
    else if (b.dataset.act === "check") {
      var bad = 0; root.querySelectorAll(".ng-c").forEach(function (el) { var r = +el.dataset.r, c = +el.dataset.c; if (cur[r][c] === 1 && !sol[r][c]) { bad++; el.classList.add("err"); setTimeout(function () { el.classList.remove("err"); }, 1500); } });
      GK.toast(bad ? bad + " square" + (bad > 1 ? "s don't" : " doesn't") + " match the picture" : "No mistakes so far");
    }
  });
  GK.onRestart(setup);
  window.__ng = { undo: hist.undo, set: function (r, c, v) { hist.push(); set(root.querySelector('.ng-c[data-r="' + r + '"][data-c="' + c + '"]'), v); checkWin(); }, sol: function () { return sol; }, solve: function () { cur = sol.map(function (row) { return row.slice(); }); paint(); checkWin(); }, state: function () { return { size: size, done: !!done }; } };
  setup();
})();
