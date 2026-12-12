/* Minesweeper — safe first click, flags, chording, long-press and flag mode for touch */
(function () {
  "use strict";
  var LEVELS = { beginner: { r: 9, c: 9, m: 10, name: "Beginner" }, intermediate: { r: 16, c: 16, m: 40, name: "Intermediate" }, expert: { r: 16, c: 30, m: 99, name: "Expert" } };
  var area = GK.area;
  area.innerHTML = '<div class="ms-wrap"><div class="ms-bar"><label class="sr-only" for="ms-level">Level</label><select id="ms-level">' +
    '<option value="beginner">Beginner 9×9</option><option value="intermediate">Intermediate 16×16</option><option value="expert">Expert 16×30</option></select>' +
    '<button class="btn sm ghost" data-a="flag" aria-pressed="false">🚩 Flag mode</button></div><div class="ms-scroll"><div class="ms-grid"></div></div></div>';
  var gridEl = area.querySelector(".ms-grid"), levelSel = area.querySelector("#ms-level"), flagBtn = area.querySelector('[data-a="flag"]');
  levelSel.value = GK.store("ms:level") || "beginner";
  var R, C, M, cells, els, started, over, opened, flags, t0, timer = 0, elapsed, flagMode = false;

  function newGame() {
    var L = LEVELS[levelSel.value];
    R = L.r; C = L.c; M = L.m;
    var narrow = area.clientWidth < 640;
    if (narrow && C > R) { var tmp = R; R = C; C = tmp; } // tall board on phones
    cells = []; els = [];
    gridEl.innerHTML = "";
    gridEl.style.setProperty("--cols", C);
    for (var i = 0; i < R * C; i++) {
      cells.push({ mine: false, n: 0, open: false, flag: false });
      var b = document.createElement("button"); b.type = "button"; b.className = "ms-c"; b.dataset.i = i;
      b.setAttribute("aria-label", "Closed");
      gridEl.appendChild(b); els.push(b);
    }
    started = false; over = false; opened = 0; flags = 0; elapsed = 0; clearInterval(timer);
    size(); stats();
  }
  function size() {
    var full = !!document.fullscreenElement;
    var w = area.clientWidth - 50, h = (full ? area.clientHeight - 80 : window.innerHeight - 260);
    var s = Math.floor(Math.min((w - C * 2) / C, (h - R * 2) / R, 40));
    gridEl.style.setProperty("--s", Math.max(s, 26) + "px");
  }
  function nb(i) {
    var r = Math.floor(i / C), c = i % C, out = [];
    for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      var rr = r + dr, cc = c + dc;
      if (rr >= 0 && rr < R && cc >= 0 && cc < C) out.push(rr * C + cc);
    }
    return out;
  }
  function plant(safe) {
    var banned = {}; banned[safe] = 1; nb(safe).forEach(function (j) { banned[j] = 1; });
    var pool = []; for (var i = 0; i < R * C; i++) if (!banned[i]) pool.push(i);
    GK.shuffle(pool).slice(0, M).forEach(function (i) { cells[i].mine = true; });
    for (i = 0; i < R * C; i++) cells[i].n = nb(i).filter(function (j) { return cells[j].mine; }).length;
  }
  function stats() {
    var b = GK.best("time-" + levelSel.value);
    GK.stats({ Mines: M - flags, Time: GK.time(elapsed), Best: b ? GK.time(b) : "–" });
  }
  function paint(i) {
    var c = cells[i], el = els[i];
    if (c.open) {
      el.className = "ms-c o" + (c.n ? " n" + c.n : "");
      el.textContent = c.n || "";
      el.setAttribute("aria-label", c.n ? c.n + " mines nearby" : "Empty");
    } else {
      el.className = "ms-c";
      el.innerHTML = c.flag ? '<span class="flag">🚩</span>' : "";
      el.setAttribute("aria-label", c.flag ? "Flagged" : "Closed");
    }
  }
  function open(i) {
    var c = cells[i];
    if (c.open || c.flag) return;
    if (!started) { plant(i); started = true; t0 = Date.now(); timer = setInterval(function () { elapsed = Math.floor((Date.now() - t0) / 1000); stats(); }, 1000); }
    if (c.mine) { lose(i); return; }
    var stack = [i];
    while (stack.length) {
      var k = stack.pop(), cell = cells[k];
      if (cell.open || cell.flag) continue;
      cell.open = true; opened++; paint(k);
      if (cell.n === 0) nb(k).forEach(function (j) { if (!cells[j].open) stack.push(j); });
    }
    GK.sfx("click");
    if (opened === R * C - M) win();
  }
  function chord(i) {
    var c = cells[i];
    if (!c.open || !c.n) return;
    var around = nb(i), f = around.filter(function (j) { return cells[j].flag; }).length;
    if (f !== c.n) return;
    around.forEach(function (j) { if (!over) open(j); });
  }
  function toggleFlag(i) {
    var c = cells[i];
    if (c.open || over) return;
    c.flag = !c.flag; flags += c.flag ? 1 : -1;
    GK.sfx("move"); paint(i); stats();
  }
  function reveal(boomAt) {
    cells.forEach(function (c, i) {
      if (c.mine && !c.flag) { els[i].className = "ms-c o" + (i === boomAt ? " boom" : ""); els[i].innerHTML = '<span class="mine"></span>'; }
      if (!c.mine && c.flag) els[i].classList.add("wrong");
    });
  }
  function lose(i) {
    over = true; clearInterval(timer); reveal(i); GK.sfx("boom");
    setTimeout(function () { GK.overlay({ title: "Boom!", text: "You hit a mine. Have another go?", buttons: [{ label: "New game", onClick: newGame }, { label: "View board" }] }); }, 600);
  }
  function win() {
    over = true; clearInterval(timer);
    elapsed = Math.floor((Date.now() - t0) / 1000);
    cells.forEach(function (c, i) { if (c.mine && !c.flag) { c.flag = true; paint(i); } });
    flags = M;
    var b = GK.best("time-" + levelSel.value, elapsed, true);
    stats(); GK.sfx("win");
    GK.overlay({ title: "You cleared the field! 🎉", text: LEVELS[levelSel.value].name + " in " + GK.time(elapsed) + "." + (b.isNew ? " New best time!" : ""),
      buttons: [{ label: "Play again", onClick: newGame }] });
  }

  var pressT = 0, longFired = false;
  gridEl.addEventListener("pointerdown", function (e) {
    var el = e.target.closest(".ms-c"); if (!el || over || e.button > 0) return;
    longFired = false;
    if (e.pointerType !== "mouse") pressT = setTimeout(function () { longFired = true; toggleFlag(+el.dataset.i); if (navigator.vibrate) navigator.vibrate(30); }, 420);
  });
  ["pointerup", "pointerleave", "pointercancel"].forEach(function (ev) { gridEl.addEventListener(ev, function () { clearTimeout(pressT); }); });
  gridEl.addEventListener("click", function (e) {
    var el = e.target.closest(".ms-c"); if (!el || over) return;
    if (longFired) { longFired = false; return; }
    var i = +el.dataset.i;
    if (cells[i].open) { chord(i); return; }
    if (flagMode) toggleFlag(i); else open(i);
  });
  gridEl.addEventListener("contextmenu", function (e) {
    var el = e.target.closest(".ms-c"); if (!el) return;
    e.preventDefault();
    if (longFired) return;
    var i = +el.dataset.i;
    if (cells[i].open) chord(i); else toggleFlag(i);
  });
  flagBtn.addEventListener("click", function () { flagMode = !flagMode; flagBtn.setAttribute("aria-pressed", flagMode ? "true" : "false"); });
  levelSel.addEventListener("change", function () { GK.store("ms:level", levelSel.value); newGame(); });
  window.addEventListener("resize", size);
  GK.onRestart(newGame);
  window.__ms = { cells: function () { return cells; } };
  newGame();
})();
