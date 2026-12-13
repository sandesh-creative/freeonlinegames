/* Sliding Puzzle (15 puzzle) */
(function () {
  "use strict";
  var area = GK.area, size = 4;
  function u(s) { return "url(\"data:image/svg+xml," + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400" preserveAspectRatio="none">' + s + "</svg>") + "\")"; }
  var PICS = {
    lake: u('<rect width="400" height="400" fill="#f3c98b"/><rect width="400" height="120" fill="#e8a56c"/><circle cx="290" cy="120" r="38" fill="#fff0c9"/><path d="M0 220 90 90l60 80 70-110 100 130 80-60v140H0z" fill="#6d7f8f"/><path d="m90 90-24 35 22 8 20-6zM220 60l-30 46 26 10 32-8z" fill="#f4efe4"/><path d="M0 235q100-35 200-8t200-12v60H0z" fill="#4d6b52"/><rect y="262" width="400" height="138" fill="#5f93a3"/><path d="M250 262h80l-20 138h-60z" fill="#f1d9a6" opacity=".55"/><path d="M30 300h90M180 330h110M60 365h130M280 372h90" stroke="#d9e8e6" stroke-width="5" stroke-linecap="round"/><path d="M60 262V150l-26 50h14l-20 34h18l-22 28zM60 262V150l26 50H72l20 34H74l22 28z" fill="#2f4a39"/><path d="m150 322 80 0-14 22h-54z" fill="#8a3b2a"/><path d="M190 322v-70l34 60z" fill="#faf3e2"/>'),
    balloons: u('<rect width="400" height="400" fill="#a9d0e0"/><g fill="#eef5f2"><ellipse cx="70" cy="80" rx="55" ry="18"/><ellipse cx="330" cy="200" rx="60" ry="20"/><ellipse cx="200" cy="40" rx="45" ry="13"/></g><path d="M0 330q90-60 190-20t210-30v120H0z" fill="#7f9d5c"/><path d="M0 365q120-40 220-5t180-15v55H0z" fill="#5c7c45"/><path d="M130 60c-60 0-84 46-76 88 6 32 42 60 60 82h32c18-22 54-50 60-82 8-42-16-88-76-88z" fill="#c8523f"/><path d="M130 60c-26 0-36 46-32 88 3 32 14 60 22 82h20c8-22 19-50 22-82 4-42-6-88-32-88z" fill="#f2e3c0"/><path d="M118 230v26M142 230v26" stroke="#5b4128" stroke-width="3"/><rect x="112" y="256" width="36" height="26" rx="4" fill="#8a5c36"/><path d="M300 110c-40 0-56 31-51 59 4 21 28 40 40 55h22c12-15 36-34 40-55 5-28-11-59-51-59z" fill="#e0a62b"/><path d="M300 110c-16 0-22 31-20 59 2 21 8 40 13 55h14c5-15 11-34 13-55 2-28-4-59-20-59z" fill="#3f7fb5"/><path d="M292 224v18M308 224v18" stroke="#5b4128" stroke-width="3"/><rect x="288" y="242" width="24" height="18" rx="3" fill="#8a5c36"/>'),
    harbour: u('<rect width="400" height="400" fill="#cfe0dc"/><g><rect y="110" width="70" height="170" fill="#d9793a"/><rect x="70" y="80" width="70" height="200" fill="#f0e4cb"/><rect x="140" y="120" width="60" height="160" fill="#5c8a8a"/><rect x="200" y="90" width="74" height="190" fill="#c8523f"/><rect x="274" y="125" width="60" height="155" fill="#e0b44c"/><rect x="334" y="100" width="66" height="180" fill="#8f9f7c"/></g><path d="M0 110 35 70l35 40zM70 80l35-42 35 42zM140 120l30-34 30 34zM200 90l37-44 37 44zM274 125l30-36 30 36zM334 100l33-40 33 40z" fill="#7a4632"/><g fill="#33424a"><path d="M14 130h16v24H14zM42 130h16v24H42zM14 180h16v24H14zM42 180h16v24H42zM86 104h14v26H86zM112 104h14v26h-14zM86 160h14v26H86zM112 160h14v26h-14zM154 144h14v22h-14zM178 144h12v22h-12zM216 114h14v26h-14zM244 114h14v26h-14zM216 170h14v26h-14zM244 170h14v26h-14zM288 148h12v22h-12zM312 148h12v22h-12zM348 126h14v24h-14zM374 126h14v24h-14zM348 180h14v24h-14zM374 180h14v24h-14z"/></g><rect y="270" width="400" height="18" fill="#9b8a72"/><rect y="288" width="400" height="112" fill="#3f7184"/><path d="M40 330h130l-22 34H62z" fill="#f4efe4"/><path d="M66 330v-26h52v26z" fill="#3f7fb5"/><path d="M230 340h120l-18 30h-84z" fill="#b5413a"/><path d="M290 340V232l46 98zM284 340V250l-34 80z" fill="#fbf4e4"/><path d="M20 385h60M190 388h70M330 384h50" stroke="#a8c8cc" stroke-width="5" stroke-linecap="round"/>')
  };
  var opt = GK.options([
    { k: "size", label: "Board", o: [[3, "3 × 3"], [4, "4 × 4"], [5, "5 × 5"], [6, "6 × 6"]], d: 4, restart: true },
    { k: "pic", label: "Tiles", o: [["none", "Wooden numbers"], ["lake", "Lake"], ["balloons", "Balloons"], ["harbour", "Harbour"]], d: "none", on: look, redraw: true },
    { k: "nums", label: "Numbers on the picture", t: "toggle", d: true, on: look, when: function () { return opt("pic") !== "none"; } }
  ]);
  area.innerHTML = '<div class="bd"><div class="bd-bar"><span class="seg2"></span>' + GK.tool("undo", "Undo") + GK.tool("redo", "Redo") + '</div><div class="bd-frame"><div class="sp-board"></div></div></div>';
  GK.quick(area.querySelector(".seg2"), "size");
  var board = area.querySelector(".sp-board");
  var tiles, blank, moves, startT, timer, solved, started;
  var hist = GK.history(function () { return { t: tiles.slice(), b: blank }; }, function (h) { tiles = h.t; blank = h.b; moves++; place(); stats(); },
    { undo: area.querySelector('[data-act="undo"]'), redo: area.querySelector('[data-act="redo"]'), ok: function () { return !solved; } });
  function look() {
    var pic = PICS[opt("pic")]; board.classList.toggle("pic", !!pic); board.classList.toggle("nonum", !!pic && !opt("nums"));
    board.querySelectorAll(".sp-t").forEach(function (t) {
      var v = +t.dataset.v - 1, c = v % size, r = Math.floor(v / size); t.style.backgroundImage = pic || ""; t.style.backgroundSize = pic ? size * 100 + "% " + size * 100 + "%" : "";
      t.style.backgroundPosition = pic ? c * 100 / (size - 1) + "% " + r * 100 / (size - 1) + "%" : -(v * 97 % 420) + "px " + -(v * 61 % 420) + "px";
    });
  }
  function setup() {
    GK.cancelLater(); size = opt("size"); hist.clear();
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
      var t = document.createElement("button"); t.className = "sp-t"; t.innerHTML = "<span>" + i + "</span>"; t.dataset.v = i;
      board.appendChild(t);
    }
    look(); place(); stats();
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
  function stats() { GK.stats({ Moves: moves, Time: GK.time(started ? (GK.now() - startT) / 1000 : 0), Best: GK.best("moves-" + size + " × " + size) || "–" }); }
  function tap(p) {
    if (solved) return;
    var r = Math.floor(p / size), c = p % size, br = Math.floor(blank / size), bc = blank % size;
    if (r !== br && c !== bc) { GK.sfx("bad"); return; }
    if (!started) { started = true; startT = GK.now(); timer = setInterval(stats, 1000); }
    hist.push();
    var step = r === br ? (c > bc ? 1 : -1) : (r > br ? size : -size);
    while (blank !== p) { swap(blank + step); moves++; }
    GK.sfx("move"); place(); stats();
    if (isSolved()) {
      solved = true; clearInterval(timer); GK.sfx("win");
      var secs = Math.round((GK.now() - startT) / 1000), b = GK.best("moves-" + size + " × " + size, moves, true); GK.best("time-" + size + " × " + size, secs, true);
      board.classList.add("done");
      GK.later(function () { board.classList.remove("done"); GK.overlay({ title: "Solved", text: b.isNew ? "Your fewest moves on this board." : "", stats: [["Board", size + " × " + size], ["Moves", moves], ["Time", GK.time(secs)]], buttons: [{ label: "Play again", onClick: setup }] }); }, 700);
    }
  }
  board.addEventListener("click", function (e) { var t = e.target.closest(".sp-t"); if (t) tap(tiles.indexOf(+t.dataset.v)); });
  window.addEventListener("keydown", function (e) {
    if (GK.overlayOpen() || !GK.isPlaying()) return;
    var r = Math.floor(blank / size), c = blank % size, m = { ArrowUp: r < size - 1 ? blank + size : -1, ArrowDown: r > 0 ? blank - size : -1, ArrowLeft: c < size - 1 ? blank + 1 : -1, ArrowRight: c > 0 ? blank - 1 : -1 }[e.key];
    if (m !== undefined && m >= 0) tap(m);
  });
  GK.onRestart(setup);
  window.__sp = { undo: hist.undo, redo: hist.redo, tiles: function () { return tiles.slice(); }, tap: tap, size: function () { return size; }, solve: function () { tiles = []; for (var i = 0; i < size * size; i++) tiles.push(i < size * size - 1 ? i + 1 : 0); blank = size * size - 1; swap(blank - 1); place(); } };
  setup();
})();
