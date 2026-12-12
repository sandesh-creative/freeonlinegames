/* Memory Match */
(function () {
  "use strict";
  var SIZES = { s: { cols: 4, rows: 3, label: "Small (6 pairs)" }, m: { cols: 4, rows: 4, label: "Medium (8 pairs)" }, l: { cols: 6, rows: 4, label: "Large (12 pairs)" } };
  var PICS = ["🍎", "🐶", "🚀", "🌻", "🎈", "🐢", "🍕", "⚽", "🦋", "🎸", "🐳", "🍩", "🌈", "🦊", "🍉", "⭐", "🐼", "🚲"];
  var area = GK.area;
  area.innerHTML = '<div class="mm-wrap"><div class="mm-sizes"><button class="btn sm ghost" data-s="s">Small</button><button class="btn sm ghost" data-s="m">Medium</button>' +
    '<button class="btn sm ghost" data-s="l">Large</button></div><div class="mm-grid"></div></div>';
  var gridEl = area.querySelector(".mm-grid");
  var size = GK.store("mm:size") || "m", cards, open, moves, found, lock, t0, timer = 0, elapsed;

  function newGame() {
    var S = SIZES[size], pairs = S.cols * S.rows / 2;
    var pics = GK.shuffle(PICS.slice()).slice(0, pairs);
    cards = GK.shuffle(pics.concat(pics)).map(function (p) { return { p: p, done: false }; });
    open = []; moves = 0; found = 0; lock = false; elapsed = 0; t0 = 0; clearInterval(timer);
    area.querySelectorAll("[data-s]").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.s === size ? "true" : "false"); });
    gridEl.innerHTML = "";
    cards.forEach(function (c, i) {
      var b = document.createElement("button");
      b.type = "button"; b.className = "mm-card"; b.dataset.i = i;
      b.setAttribute("aria-label", "Hidden card");
      b.innerHTML = '<span class="b">?</span><span class="f">' + c.p + "</span>";
      gridEl.appendChild(b); c.el = b;
    });
    fit(); stats();
  }
  function fit() {
    var S = SIZES[size], full = !!document.fullscreenElement;
    var w = area.clientWidth - 40, h = (full ? area.clientHeight - 70 : window.innerHeight - 250);
    var cw = Math.floor(Math.min((w - (S.cols - 1) * 10) / S.cols, (h - (S.rows - 1) * 10) / S.rows / 1.25, 120));
    gridEl.style.setProperty("--cols", S.cols); gridEl.style.setProperty("--w", Math.max(cw, 44) + "px");
  }
  function stats() {
    var b = GK.best("moves-" + size);
    GK.stats({ Moves: moves, Pairs: found + "/" + cards.length / 2, Time: GK.time(elapsed), Best: b ? b + " moves" : "–" });
  }
  gridEl.addEventListener("click", function (e) {
    var el = e.target.closest(".mm-card"); if (!el || lock) return;
    var c = cards[+el.dataset.i];
    if (c.done || open.indexOf(c) > -1) return;
    if (!t0) { t0 = Date.now(); timer = setInterval(function () { elapsed = Math.floor((Date.now() - t0) / 1000); stats(); }, 1000); }
    el.classList.add("up"); el.setAttribute("aria-label", "Card " + c.p);
    open.push(c); GK.sfx("click");
    if (open.length < 2) return;
    moves++;
    var a = open[0], b = open[1];
    if (a.p === b.p) {
      a.done = b.done = true; found++;
      a.el.classList.add("done"); b.el.classList.add("done"); open = [];
      GK.sfx("score");
      if (found === cards.length / 2) finish();
    } else {
      lock = true;
      a.el.classList.add("miss"); b.el.classList.add("miss");
      setTimeout(function () {
        [a, b].forEach(function (x) { x.el.classList.remove("up", "miss"); x.el.setAttribute("aria-label", "Hidden card"); });
        open = []; lock = false;
      }, 850);
    }
    stats();
  });
  function finish() {
    clearInterval(timer);
    var best = GK.best("moves-" + size, moves, true);
    stats(); GK.sfx("win");
    setTimeout(function () {
      GK.overlay({ title: "All pairs found! 🎉", text: moves + " moves in " + GK.time(elapsed) + "." + (best.isNew ? " That's your best on this board!" : ""),
        buttons: [{ label: "Play again", onClick: newGame }] });
    }, 500);
  }
  area.querySelector(".mm-sizes").addEventListener("click", function (e) {
    var b = e.target.closest("[data-s]"); if (!b) return;
    size = b.dataset.s; GK.store("mm:size", size); newGame();
  });
  window.addEventListener("resize", fit);
  GK.onRestart(newGame);
  newGame();
})();
