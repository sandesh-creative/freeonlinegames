/* Gem Match — swap gems to line up three or more */
(function () {
  "use strict";
  var N = 8, CS = 60, W = N * CS, H = N * CS, MOVES = 30, SECS = 90, KINDS = 6;
  var COL = [["#e8685c", "#a32420"], ["#f2c557", "#b5760f"], ["#6fbd72", "#2a6f38"], ["#6fb0dc", "#1d5f96"], ["#b98ac4", "#6f3d7c"], ["#fbf6ea", "#b3aa9a"], ["#e8935a", "#a34e1a"]];
  var area = GK.area;
  var opt = GK.options([
    { k: "mode", label: "Game", o: [["moves", "30 moves"], ["timed", "90 seconds"], ["endless", "Endless"]], d: "moves", restart: true },
    { k: "kinds", label: "Kinds of gem", note: "Fewer kinds make longer chains", o: [[5, "Five"], [6, "Six"], [7, "Seven"]], d: 6, restart: true },
    { k: "idle", label: "Show a move when I am stuck", note: "After eight seconds without a swap", t: "toggle", d: true }
  ]);
  area.innerHTML = '<div class="arc"><div class="bd-bar"><span class="seg2"></span>' + GK.tool("hint", "Hint") + '</div><canvas aria-label="Gem Match board, swap two neighbouring gems to line up three"></canvas></div>';
  GK.quick(area.querySelector(".seg2"), "mode");
  var canvas = area.querySelector("canvas"), ctx = canvas.getContext("2d");
  GK.fitCanvas(canvas, W, H, 600);
  var B, score, moves, busy, sel, drag, fx = [], last = 0, combo, pops = [], left = 0, over = false, swaps = 0, best = 0, idle = 0, tip = null, run = 0;
  function rnd() { return Math.floor(Math.random() * KINDS); }
  function later(fn, ms) { var g = run; setTimeout(function () { if (g === run) fn(); }, ms); }
  function reset() {
    run++; KINDS = opt("kinds"); B = [];
    for (var r = 0; r < N; r++) { B.push([]); for (var c = 0; c < N; c++) { var k; do { k = rnd(); } while ((c > 1 && B[r][c - 1].k === k && B[r][c - 2].k === k) || (r > 1 && B[r - 1][c].k === k && B[r - 2][c].k === k)); B[r].push({ k: k, y: r - N - 2 + Math.random(), x: c, s: 1 }); } }
    if (!hasMove()) return reset();
    score = 0; moves = MOVES; left = SECS; over = false; swaps = 0; best = 0; idle = 0; tip = null; busy = false; sel = null; stats();
  }
  function key() { return "score-" + { moves: "30 moves", timed: "90 seconds", endless: "endless" }[opt("mode")] + ", " + opt("kinds") + " kinds"; }
  function stats() { var o = { Score: score }; if (opt("mode") === "moves") o["Moves left"] = moves; else if (opt("mode") === "timed") o["Time left"] = GK.time(Math.ceil(left)); else o.Swaps = swaps; o.Best = Math.max(GK.best(key()) || 0, score); GK.stats(o); }
  function matches() {
    var hit = {};
    for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) {
      var k = B[r][c] && B[r][c].k; if (k === undefined || k < 0) continue;
      if (c < N - 2 && B[r][c + 1].k === k && B[r][c + 2].k === k) { var e = c; while (e < N && B[r][e].k === k) { hit[r * N + e] = 1; e++; } }
      if (r < N - 2 && B[r + 1][c].k === k && B[r + 2][c].k === k) { e = r; while (e < N && B[e][c].k === k) { hit[e * N + c] = 1; e++; } }
    }
    return Object.keys(hit).map(Number);
  }
  function swapCells(a, b) { var t = B[a[0]][a[1]]; B[a[0]][a[1]] = B[b[0]][b[1]]; B[b[0]][b[1]] = t; }
  function hasMove() {
    for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) for (var d = 0; d < 2; d++) {
      var r2 = r + d, c2 = c + 1 - d; if (r2 >= N || c2 >= N) continue;
      swapCells([r, c], [r2, c2]); var m = matches().length; swapCells([r, c], [r2, c2]); if (m) return [[r, c], [r2, c2]];
    }
    return null;
  }
  function trySwap(a, b) {
    if (busy || over) return;
    busy = true; sel = null; tip = null; idle = 0;
    swapCells(a, b); GK.sfx("move");
    if (!matches().length) { later(function () { swapCells(a, b); GK.sfx("bad"); busy = false; }, 220); return; }
    if (opt("mode") === "moves") moves--; swaps++; combo = 0; stats();
    later(resolve, 200);
  }
  function resolve() {
    var m = matches();
    if (!m.length) {
      busy = false;
      if (over) return; if (opt("mode") === "endless") GK.best(key(), score);
      if (moves <= 0 || (opt("mode") === "timed" && left <= 0)) return end();
      if (!hasMove()) { GK.toast("No moves left, shuffling"); shuffle(); }
      return;
    }
    combo++;
    var gain = m.length * 10 * combo + (m.length >= 5 ? 100 : m.length === 4 ? 40 : 0);
    score += gain; best = Math.max(best, combo); stats();
    var cx = 0, cy = 0;
    m.forEach(function (i) { var r = Math.floor(i / N), c = i % N; cx += c; cy += r; for (var p = 0; p < 6; p++) fx.push({ x: c * CS + CS / 2, y: r * CS + CS / 2, vx: (Math.random() - 0.5) * 7, vy: (Math.random() - 0.7) * 7, l: 1, col: COL[B[r][c].k][0] }); B[r][c] = null; });
    pops.push({ x: cx / m.length * CS + CS / 2, y: cy / m.length * CS + CS / 2, t: "+" + gain + (combo > 1 ? " ×" + combo : ""), l: 1 });
    GK.sfx("score");
    for (var c = 0; c < N; c++) {
      var col = []; for (var r = N - 1; r >= 0; r--) if (B[r][c]) col.push(B[r][c]);
      var miss = N - col.length;
      for (var k = 0; k < miss; k++) col.push({ k: rnd(), y: -1 - k, x: c, s: 1 });
      for (r = N - 1, k = 0; r >= 0; r--, k++) B[r][c] = col[k];
    }
    later(resolve, 330);
  }
  function shuffle() {
    var all = []; B.forEach(function (row) { row.forEach(function (g) { all.push(g.k); }); });
    do { GK.shuffle(all); for (var i = 0; i < all.length; i++) B[Math.floor(i / N)][i % N].k = all[i]; } while (matches().length || !hasMove());
  }
  function end() {
    over = true; var b = GK.best(key(), score); GK.sfx("win"); stats();
    GK.overlay({ title: opt("mode") === "timed" ? "Time is up" : "No moves left", text: b.isNew && score ? "Your best score in this game." : "", stats: [["Score", score], ["Longest chain", best], ["Best score", b.best]], buttons: [{ label: "Play again", onClick: reset }] });
  }
  function gem(k, x, y, s) {
    var r = CS * 0.38 * s, c = COL[k];
    ctx.save(); ctx.translate(x, y);
    ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.ellipse(0, r * 0.95, r * 0.8, r * 0.22, 0, 0, 7); ctx.fill();
    var sides = [6, 4, 8, 5, 3, 0, 7][k], pts = [], inner = [];
    if (!sides) { // round gem (pearl-cut)
      var pg = ctx.createRadialGradient(-r * 0.35, -r * 0.4, r * 0.1, 0, 0, r); pg.addColorStop(0, "#fff"); pg.addColorStop(0.25, c[0]); pg.addColorStop(1, c[1]);
      ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill();
      ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 1.5; ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.75)"; ctx.beginPath(); ctx.ellipse(-r * 0.32, -r * 0.38, r * 0.26, r * 0.13, -0.6, 0, 7); ctx.fill();
      ctx.restore(); return;
    }
    for (var i = 0; i < sides; i++) {
      var a = -Math.PI / 2 + i * Math.PI * 2 / sides + (sides === 4 ? Math.PI / 4 : 0), ro = sides === 4 ? r * 1.05 : r;
      pts.push([Math.cos(a) * ro, Math.sin(a) * ro]); inner.push([Math.cos(a) * ro * 0.52, Math.sin(a) * ro * 0.52 - r * 0.04]);
    }
    // facets: each side gets a quad between outer and inner ring, shaded by its facing direction
    for (i = 0; i < sides; i++) {
      var j = (i + 1) % sides, mx = (pts[i][0] + pts[j][0]) / 2, my = (pts[i][1] + pts[j][1]) / 2;
      var light = 0.5 - (mx * -0.6 + my * -0.8) / r * 0.5; // light from top-left
      var fg = ctx.createLinearGradient(pts[i][0], pts[i][1], inner[j][0], inner[j][1]);
      fg.addColorStop(0, c[1]); fg.addColorStop(1, c[0]);
      ctx.fillStyle = fg; ctx.beginPath(); ctx.moveTo(pts[i][0], pts[i][1]); ctx.lineTo(pts[j][0], pts[j][1]); ctx.lineTo(inner[j][0], inner[j][1]); ctx.lineTo(inner[i][0], inner[i][1]); ctx.closePath(); ctx.fill();
      ctx.fillStyle = light < 0.5 ? "rgba(255,255,255," + ((0.5 - light) * 0.9) + ")" : "rgba(0,0,0," + ((light - 0.5) * 0.55) + ")"; ctx.fill();
    }
    // table (top facet)
    var tg = ctx.createLinearGradient(-r * 0.5, -r * 0.5, r * 0.5, r * 0.5); tg.addColorStop(0, "#fff"); tg.addColorStop(0.35, c[0]); tg.addColorStop(1, c[1]);
    ctx.fillStyle = tg; ctx.beginPath(); inner.forEach(function (p, n) { n ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 1; ctx.stroke();
    ctx.beginPath(); pts.forEach(function (p, n) { n ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]); }); ctx.closePath();
    ctx.strokeStyle = "rgba(255,255,255,.6)"; ctx.lineWidth = 1.6; ctx.stroke();
    // sparkle
    var tw = (Math.sin(performance.now() / 400 + x * 0.05 + y * 0.03) + 1) / 2;
    if (tw > 0.8) { ctx.fillStyle = "rgba(255,255,255," + (tw - 0.8) * 5 + ")"; ctx.beginPath(); ctx.moveTo(-r * 0.3, -r * 0.62); ctx.lineTo(-r * 0.25, -r * 0.35); ctx.lineTo(-r * 0.3, -r * 0.08); ctx.lineTo(-r * 0.35, -r * 0.35); ctx.closePath(); ctx.fill(); }
    ctx.restore();
  }
  function draw(dt) {
    var bg = ctx.createRadialGradient(W / 2, H * 0.4, 20, W / 2, H / 2, W * 0.8); bg.addColorStop(0, "#4a3a2c"); bg.addColorStop(1, "#2a2018");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) { ctx.fillStyle = (r + c) % 2 ? "rgba(255,255,255,.05)" : "rgba(255,255,255,.09)"; ctx.beginPath(); ctx.roundRect(c * CS + 2, r * CS + 2, CS - 4, CS - 4, 10); ctx.fill(); }
    if (sel) { ctx.strokeStyle = "#fff"; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(sel[1] * CS + 3, sel[0] * CS + 3, CS - 6, CS - 6, 10); ctx.stroke(); }
    if (tip) { ctx.strokeStyle = "rgba(255,236,170," + (0.55 + Math.sin(performance.now() / 160) * 0.4) + ")"; ctx.lineWidth = 4; tip.forEach(function (p) { ctx.beginPath(); ctx.roundRect(p[1] * CS + 4, p[0] * CS + 4, CS - 8, CS - 8, 8); ctx.stroke(); }); }
    for (r = 0; r < N; r++) for (c = 0; c < N; c++) {
      var g = B[r][c]; if (!g) continue;
      g.y += (r - g.y) * Math.min(1, 0.28 * dt); if (Math.abs(r - g.y) < 0.01) g.y = r;
      g.x += (c - g.x) * Math.min(1, 0.3 * dt); if (Math.abs(c - g.x) < 0.01) g.x = c;
      if (g.y > -1) gem(g.k, g.x * CS + CS / 2, g.y * CS + CS / 2, sel && sel[0] === r && sel[1] === c ? 1.08 + Math.sin(performance.now() / 120) * 0.04 : 1);
    }
    fx.forEach(function (p) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 0.3 * dt; p.l -= 0.035 * dt; ctx.globalAlpha = Math.max(p.l, 0); ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, 3.5, 0, 7); ctx.fill(); });
    fx = fx.filter(function (p) { return p.l > 0; });
    pops.forEach(function (p) { p.y -= 0.8 * dt; p.l -= 0.02 * dt; ctx.globalAlpha = Math.max(p.l, 0); ctx.font = "800 26px 'Source Sans 3', sans-serif"; ctx.textAlign = "center"; ctx.lineWidth = 5; ctx.strokeStyle = "rgba(0,0,0,.5)"; ctx.strokeText(p.t, p.x, p.y); ctx.fillStyle = "#fff"; ctx.fillText(p.t, p.x, p.y); });
    pops = pops.filter(function (p) { return p.l > 0; });
    ctx.globalAlpha = 1;
  }
  function loop(now) { var dt = Math.min((now - (last || now)) / 16.67, 3); last = now; if (GK.running() && !over) tickDown(dt / 60); draw(dt); requestAnimationFrame(loop); }
  function tickDown(s) {
    if (!busy) { idle += s; if (opt("idle") && idle > 8 && !tip) tip = hasMove(); }
    if (opt("mode") !== "timed" || left <= 0) return;
    var was = Math.ceil(left); left -= s; if (Math.ceil(left) !== was) { stats(); if (left < 6 && left > 0) GK.sfx("click"); }
    if (left <= 0 && !busy) end();
  }
  area.querySelector('[data-act="hint"]').addEventListener("click", function () { if (!busy && !over) { tip = hasMove(); GK.sfx("click"); } });
  function cell(e) { var rc = canvas.getBoundingClientRect(); var c = Math.floor((e.clientX - rc.left) / rc.width * N), r = Math.floor((e.clientY - rc.top) / rc.height * N); return r >= 0 && r < N && c >= 0 && c < N ? [r, c] : null; }
  canvas.addEventListener("pointerdown", function (e) {
    var p = cell(e); if (!p || busy || over) return;
    if (sel && Math.abs(sel[0] - p[0]) + Math.abs(sel[1] - p[1]) === 1) { trySwap(sel, p); return; }
    sel = p; drag = { p: p, x: e.clientX, y: e.clientY }; GK.sfx("click");
  });
  canvas.addEventListener("pointermove", function (e) {
    if (!drag || busy) return;
    var dx = e.clientX - drag.x, dy = e.clientY - drag.y, th = canvas.getBoundingClientRect().width / N * 0.35;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < th) return;
    var p = drag.p, q = Math.abs(dx) > Math.abs(dy) ? [p[0], p[1] + (dx > 0 ? 1 : -1)] : [p[0] + (dy > 0 ? 1 : -1), p[1]];
    drag = null;
    if (q[0] >= 0 && q[0] < N && q[1] >= 0 && q[1] < N) trySwap(p, q);
  });
  window.addEventListener("pointerup", function () { drag = null; });
  GK.onRestart(reset);
  window.__gm = { hint: hasMove, swap: trySwap, state: function () { return { score: score, moves: moves, busy: busy, left: left, over: over }; } };
  reset();
  requestAnimationFrame(loop);
})();
