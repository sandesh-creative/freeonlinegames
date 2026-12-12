/* Sliding Puzzle (15 puzzle) */
(function () {
  "use strict";
  var area = GK.area, size = GK.store("sp:size") || 4;
  area.innerHTML = '<div class="bd"><div class="bd-bar"><span class="seg2" data-g="size"><button data-v="3">3×3</button><button data-v="4">4×4</button><button data-v="5">5×5</button></span></div>' +
    '<div class="bd-frame"><div class="sp-board"></div></div></div>';
  var board = area.querySelector(".sp-board");
  var tiles, blank, moves, startT, timer, solved, started;
  function setup() {
    area.querySelectorAll(".seg2 button").forEach(function (b) { b.setAttribute("aria-pressed", +b.dataset.v === size ? "true" : "false"); });
    board.innerHTML = ""; board.style.setProperty("--n", size);
    tiles = [];
    for (var i = 0; i < size * size; i++) tiles.push(i < size * size - 1 ? i + 1 : 0);
    blank = size * size - 1;
    var last = -1;
    for (var k = 0; k < size * size * 40 || isSolved(); k++) {
      var nb = neigh(blank).filter(function (n) { return n !== last; }), pick = nb[Math.floor(Math.random() * nb.length)];
      last = blank; swap(pick);
    }
    moves = 0; solved = false; started = false; clearInterval(timer);
    for (i = 1; i < size * size; i++) {
      var t = document.createElement("button"); t.className = "sp-t"; t.textContent = i; t.dataset.v = i;
      var hue = 225 + (i - 1) / (size * size - 1) * 110;
      t.style.background = "linear-gradient(160deg, hsl(" + hue + ",80%,64%), hsl(" + (hue + 12) + ",70%,48%))";
      board.appendChild(t);
    }
    place(); stats();
  }
  function neigh(p) { var r = Math.floor(p / size), c = p % size, o = []; if (r > 0) o.push(p - size); if (r < size - 1) o.push(p + size); if (c > 0) o.push(p - 1); if (c < size - 1) o.push(p + 1); return o; }
  function swap(p) { tiles[blank] = tiles[p]; tiles[p] = 0; blank = p; }
  function isSolved() { for (var i = 0; i < tiles.length - 1; i++) if (tiles[i] !== i + 1) return false; return true; }
  function place() {
    board.querySelectorAll(".sp-t").forEach(function (t) {
      var p = tiles.indexOf(+t.dataset.v);
      t.style.transform = "translate(" + (p % size) * 100 + "%," + Math.floor(p / size) * 100 + "%)";
      t.classList.toggle("ok", p === +t.dataset.v - 1);
    });
  }
  function stats() { GK.stats({ Moves: moves, Time: GK.time(started ? (Date.now() - startT) / 1000 : 0), Best: GK.best("moves-" + size) || "–" }); }
  function tap(p) {
    if (solved) return;
    var r = Math.floor(p / size), c = p % size, br = Math.floor(blank / size), bc = blank % size;
    if (r !== br && c !== bc) { GK.sfx("bad"); return; }
    if (!started) { started = true; startT = Date.now(); timer = setInterval(stats, 1000); }
    var step = r === br ? (c > bc ? 1 : -1) : (r > br ? size : -size);
    while (blank !== p) { swap(blank + step); moves++; }
    GK.sfx("move"); place(); stats();
    if (isSolved()) {
      solved = true; clearInterval(timer); GK.sfx("win");
      var secs = Math.round((Date.now() - startT) / 1000), b = GK.best("moves-" + size, moves, true); GK.best("time-" + size, secs, true);
      board.classList.add("done");
      setTimeout(function () { board.classList.remove("done"); GK.overlay({ title: "Solved! 🎉", text: size + "×" + size + " in " + moves + " moves and " + GK.time(secs) + (b.isNew ? " — fewest moves yet!" : "."), buttons: [{ label: "Play again", onClick: setup }] }); }, 700);
    }
  }
  board.addEventListener("click", function (e) { var t = e.target.closest(".sp-t"); if (t) tap(tiles.indexOf(+t.dataset.v)); });
  window.addEventListener("keydown", function (e) {
    if (GK.overlayOpen() || !GK.isPlaying()) return;
    var r = Math.floor(blank / size), c = blank % size, m = { ArrowUp: r < size - 1 ? blank + size : -1, ArrowDown: r > 0 ? blank - size : -1, ArrowLeft: c < size - 1 ? blank + 1 : -1, ArrowRight: c > 0 ? blank - 1 : -1 }[e.key];
    if (m !== undefined && m >= 0) tap(m);
  });
  area.querySelector(".seg2").addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; size = +b.dataset.v; GK.store("sp:size", size); setup(); });
  GK.onRestart(setup);
  window.__sp = { tiles: function () { return tiles.slice(); }, tap: tap, size: function () { return size; }, solve: function () { tiles = []; for (var i = 0; i < size * size; i++) tiles.push(i < size * size - 1 ? i + 1 : 0); blank = size * size - 1; swap(blank - 1); place(); } };
  setup();
})();
