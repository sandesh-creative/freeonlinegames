/* Playing cards: drawing, dragging, looks and saved games. Used by Solitaire, Spider and FreeCell. */
(function () {
  "use strict";
  var SUITS = ["♠", "♥", "♣", "♦"], RANKS = ["", "A", "2", "3", "4", "5", "6", "7", "8", "9", "10", "J", "Q", "K"];
  var NAMES = ["spades", "hearts", "clubs", "diamonds"];
  var PIPS = {
    2: [[50, 16], [50, 84]], 3: [[50, 16], [50, 50], [50, 84]],
    4: [[30, 16], [70, 16], [30, 84], [70, 84]], 5: [[30, 16], [70, 16], [50, 50], [30, 84], [70, 84]],
    6: [[30, 16], [70, 16], [30, 50], [70, 50], [30, 84], [70, 84]],
    7: [[30, 16], [70, 16], [50, 33], [30, 50], [70, 50], [30, 84], [70, 84]],
    8: [[30, 16], [70, 16], [50, 33], [30, 50], [70, 50], [50, 67], [30, 84], [70, 84]],
    9: [[30, 16], [70, 16], [30, 38], [70, 38], [50, 50], [30, 62], [70, 62], [30, 84], [70, 84]],
    10: [[30, 16], [70, 16], [50, 27], [30, 38], [70, 38], [30, 62], [70, 62], [50, 73], [30, 84], [70, 84]]
  };
  function faceHTML(r, s) {
    var sym = SUITS[s], ix = '<span class="ix">' + RANKS[r] + "<i>" + sym + "</i></span>", body;
    if (r === 1) body = '<div class="ace">' + sym + "</div>";
    else if (r > 10) body = '<div class="court"><b>' + RANKS[r] + "</b><i>" + sym + "</i><em>" + ["Jack", "Queen", "King"][r - 11] + "</em></div>";
    else body = '<div class="pips">' + PIPS[r].map(function (p) {
      return '<i style="left:' + p[0] + "%;top:" + p[1] + "%" + (p[1] > 55 ? ";transform:translate(-50%,-50%) rotate(180deg)" : "") + '">' + sym + "</i>";
    }).join("") + "</div>";
    return ix + body + '<span class="ix br">' + RANKS[r] + "<i>" + sym + "</i></span><span class=\"mini\">" + sym + "</span>";
  }
  function make(id, r, s) {
    var el = document.createElement("div");
    el.className = "c " + (s % 2 ? "red" : "blk");
    el.innerHTML = faceHTML(r, s);
    el.dataset.id = id; el.dataset.s = s;
    el.dataset.label = RANKS[r] + " of " + NAMES[s];
    return { id: id, r: r, s: s, red: s % 2 === 1, up: true, el: el };
  }
  function pos(c, x, y, z) { c.el.style.left = x + "px"; c.el.style.top = y + "px"; c.el.style.zIndex = z; c.x = x; c.y = y; }
  /* simple pointer drag for a stack of card elements. opts: {start(card)->stack|null, drop(stack, x, y), tap(card)} */
  function drag(board, find, opts) {
    var st = null, sx, sy, moved = false, base = [];
    board.addEventListener("pointerdown", function (e) {
      var el = e.target.closest(".c"); if (!el || e.button > 0) return;
      var c = find(+el.dataset.id); if (!c) return;
      var stack = opts.start(c); st = { c: c, stack: stack }; sx = e.clientX; sy = e.clientY; moved = false;
      base = (stack || []).map(function (k) { return { k: k, x: k.x, y: k.y }; });
      try { board.setPointerCapture(e.pointerId); } catch (x) {}
    });
    board.addEventListener("pointermove", function (e) {
      if (!st || !st.stack) return;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (!moved && Math.abs(dx) + Math.abs(dy) < 6) return;
      moved = true;
      base.forEach(function (b, i) { b.k.el.classList.add("drag"); b.k.el.style.zIndex = 2000 + i; b.k.el.style.left = b.x + dx + "px"; b.k.el.style.top = b.y + dy + "px"; });
    });
    function end(e) {
      if (!st) return;
      var s = st; st = null;
      base.forEach(function (b) { b.k.el.classList.remove("drag"); });
      if (moved && s.stack) {
        var r = board.getBoundingClientRect();
        var first = base[0];
        var cx = first.x + (e.clientX - sx) + s.c.el.offsetWidth / 2, cy = first.y + (e.clientY - sy) + 20;
        if (!opts.drop(s.stack, cx, cy, r)) opts.cancel();
      } else if (!moved) opts.tap(s.c);
    }
    board.addEventListener("pointerup", end);
    board.addEventListener("pointercancel", function () { if (st) { base.forEach(function (b) { b.k.el.classList.remove("drag"); }); st = null; opts.cancel(); } });
  }
  /* settings every card game has; pass the game's own ones first */
  function options(own, stats) {
    var area = GK.area;
    function look() { area.dataset.back = GK.opt("back"); area.dataset.table = GK.opt("table"); area.classList.toggle("four", GK.opt("four")); }
    var opt = GK.options(own.concat([
      { k: "back", label: "Card back", o: [["burgundy", "Burgundy", "#8b1e2d"], ["navy", "Navy", "#27446b"], ["forest", "Forest", "#2d5a3c"], ["kraft", "Kraft", "#b58a5a"]], d: "burgundy", on: look },
      { k: "table", label: "Table", o: [["green", "Green", "#1f6242"], ["red", "Red", "#6d2630"], ["blue", "Blue", "#244a6b"], ["charcoal", "Grey", "#43403b"]], d: GK.slug === "spider-solitaire" ? "red" : GK.slug === "freecell" ? "blue" : "green", on: look },
      { k: "four", label: "Four suit colours", note: "Clubs green, diamonds blue", t: "toggle", d: false, on: look },
      { k: "timer", label: "Show the timer", t: "toggle", d: true, on: function () { stats(); } }
    ]));
    look();
    return opt;
  }
  /* a snapshot holds card objects; on disk it holds their numbers */
  function pack(x) { return Array.isArray(x) ? x.map(pack) : x && x.el ? { c: x.id } : x && typeof x === "object" ? Object.keys(x).reduce(function (o, k) { o[k] = pack(x[k]); return o; }, {}) : x; }
  function unpack(x, cards) { return Array.isArray(x) ? x.map(function (y) { return unpack(y, cards); }) : x && typeof x === "object" ? ("c" in x ? cards[x.c] : Object.keys(x).reduce(function (o, k) { o[k] = unpack(x[k], cards); return o; }, {})) : x; }
  function saved(v) { return v === undefined ? GK.store("save:" + GK.slug) : GK.store("save:" + GK.slug, v); }
  window.Cards = { SUITS: SUITS, RANKS: RANKS, make: make, pos: pos, drag: drag, options: options, pack: pack, unpack: unpack, saved: saved };
})();
