/* Nonogram (picture logic puzzle) */
(function () {
  "use strict";
  var area = GK.area, size = GK.store("ng:size") || 10;
  area.innerHTML = '<div class="bd"><div class="bd-bar"><span class="seg2" data-g="size"><button data-v="5">5×5</button><button data-v="10">10×10</button><button data-v="15">15×15</button></span>' +
    '<span class="seg2" data-g="tool"><button data-v="fill">■ Fill</button><button data-v="mark">✕ Mark</button></span><button class="bd-btn" data-act="check">Check</button></div>' +
    '<div class="ng-wrap"><div class="ng"></div></div></div>';
  var root = area.querySelector(".ng");
  var sol, cur, rows, cols, tool = "fill", startT, timer, done, mistakes, paintVal = null;
  function clue(line) { var out = [], run = 0; line.forEach(function (v) { if (v) run++; else if (run) { out.push(run); run = 0; } }); if (run) out.push(run); return out.length ? out : [0]; }
  function setup() {
    area.querySelectorAll('[data-g="size"] button').forEach(function (b) { b.setAttribute("aria-pressed", +b.dataset.v === size ? "true" : "false"); });
    paintTool();
    var dens = size === 5 ? 0.6 : 0.58;
    do {
      sol = []; for (var r = 0; r < size; r++) { var row = []; for (var c = 0; c < size; c++) row.push(Math.random() < dens ? 1 : 0); sol.push(row); }
    } while (sol.some(function (row) { return !row.some(Boolean); }));
    rows = sol.map(clue); cols = sol[0].map(function (_, c) { return clue(sol.map(function (row) { return row[c]; })); });
    cur = sol.map(function (row) { return row.map(function () { return 0; }); });
    done = false; mistakes = 0; startT = Date.now(); clearInterval(timer); timer = setInterval(stats, 1000);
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
  function stats() { GK.stats({ Size: size + "×" + size, Time: GK.time((done || Date.now() - startT) / 1000), Best: GK.best("time-" + size) ? GK.time(GK.best("time-" + size)) : "–" }); }
  function set(el, v) { var r = +el.dataset.r, c = +el.dataset.c; if (cur[r][c] === v) return; cur[r][c] = v; paint(); }
  function checkWin() {
    if (done) return;
    var ok = rows.every(function (cl, r) { return same(clue(cur[r].map(function (v) { return v === 1 ? 1 : 0; })), cl); }) &&
      cols.every(function (cl, c) { return same(clue(cur.map(function (row) { return row[c] === 1 ? 1 : 0; })), cl); });
    if (ok) {
      done = Date.now() - startT; clearInterval(timer); GK.sfx("win");
      var secs = Math.round(done / 1000), b = GK.best("time-" + size, secs, true);
      root.classList.add("won"); stats();
      setTimeout(function () { root.classList.remove("won"); GK.overlay({ title: "Picture complete! 🎉", text: size + "×" + size + " solved in " + GK.time(secs) + (b.isNew ? " — your best time!" : "."), buttons: [{ label: "New puzzle", onClick: setup }] }); }, 700);
    }
  }
  root.addEventListener("contextmenu", function (e) { if (e.target.closest(".ng-c")) e.preventDefault(); });
  root.addEventListener("pointerdown", function (e) {
    var el = e.target.closest(".ng-c"); if (!el || done) return;
    e.preventDefault(); root.setPointerCapture(e.pointerId);
    var mode = e.button === 2 ? "mark" : tool, want = mode === "fill" ? 1 : 2, v = cur[+el.dataset.r][+el.dataset.c];
    paintVal = v === want ? 0 : want; set(el, paintVal); GK.sfx("click");
  });
  root.addEventListener("pointermove", function (e) {
    if (paintVal === null) return;
    var el = document.elementFromPoint(e.clientX, e.clientY); el = el && el.closest(".ng-c"); if (el) set(el, paintVal);
  });
  function up() { if (paintVal !== null) { paintVal = null; checkWin(); } }
  root.addEventListener("pointerup", up); root.addEventListener("pointercancel", up);
  area.querySelector(".bd-bar").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return; var g = b.parentNode.dataset.g;
    if (g === "size") { size = +b.dataset.v; GK.store("ng:size", size); setup(); }
    else if (g === "tool") { tool = b.dataset.v; paintTool(); }
    else if (b.dataset.act === "check") {
      var bad = 0; root.querySelectorAll(".ng-c").forEach(function (el) { var r = +el.dataset.r, c = +el.dataset.c; if (cur[r][c] === 1 && !sol[r][c]) { bad++; el.classList.add("err"); setTimeout(function () { el.classList.remove("err"); }, 1500); } });
      GK.toast(bad ? bad + " square" + (bad > 1 ? "s don't" : " doesn't") + " match the picture" : "Looking good so far!");
    }
  });
  GK.onRestart(setup);
  window.__ng = { solve: function () { cur = sol.map(function (row) { return row.slice(); }); paint(); checkWin(); }, state: function () { return { size: size, done: !!done }; } };
  setup();
})();
