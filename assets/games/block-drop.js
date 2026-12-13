/* Block Drop — falling blocks */
(function () {
  "use strict";
  var COLS = 10, ROWS = 20, CS = 30, PW = 150, W = COLS * CS + PW, H = ROWS * CS;
  var SHAPES = { I: [[0, 1], [1, 1], [2, 1], [3, 1]], O: [[1, 0], [2, 0], [1, 1], [2, 1]], T: [[1, 0], [0, 1], [1, 1], [2, 1]], S: [[1, 0], [2, 0], [0, 1], [1, 1]],
    Z: [[0, 0], [1, 0], [1, 1], [2, 1]], J: [[0, 0], [0, 1], [1, 1], [2, 1]], L: [[2, 0], [0, 1], [1, 1], [2, 1]] };
  var COLOR = { I: "#3aa0b5", O: "#e6b33a", T: "#8a5f8f", S: "#5c9e57", Z: "#cf4f43", J: "#4470b0", L: "#dd8236" };
  var area = GK.area;
  var opt = GK.options([
    { k: "mode", label: "Game", o: [["marathon", "Marathon"], ["sprint", "40 lines"], ["two", "2 minutes"]], d: "marathon", restart: true },
    { k: "from", label: "Start on level", t: "range", min: 1, max: 10, d: 1, restart: true },
    { k: "ghost", label: "Show where the piece will land", t: "toggle", d: true },
    { k: "hold", label: "Let me keep a piece for later", note: "Press C, or tap the Keep box", t: "toggle", d: true, restart: true }
  ]);
  area.innerHTML = '<div class="arc"><div class="bd-bar"><span class="seg2"></span></div><canvas aria-label="Block Drop game"></canvas><div class="bdp-pad"><button data-k="left" aria-label="Left">◀</button><button data-k="rot" aria-label="Turn">⟳</button><button data-k="right" aria-label="Right">▶</button><button data-k="down" aria-label="Down">▼</button><button data-k="drop" aria-label="Drop">⤓</button></div></div>';
  GK.quick(area.querySelector(".seg2"), "mode"); GK.realtime(function () { return state === "play"; });
  var canvas = area.querySelector("canvas"), ctx = canvas.getContext("2d");
  GK.fitCanvas(canvas, W, H, 640);
  var grid, cur, next, bag, score, lines, lvl, state, dropT, last = 0, clearing = null, holdKeys = {}, kept = null, swapped = false, clock = 0, shown = -1;
  function newBag() { return GK.shuffle(Object.keys(SHAPES)); }
  function take() { if (!bag.length) bag = newBag(); return bag.pop(); }
  function piece(t) { return { t: t, cells: SHAPES[t].map(function (p) { return p.slice(); }), x: 3, y: t === "I" ? -1 : 0 }; }
  function reset() {
    grid = []; for (var r = 0; r < ROWS; r++) grid.push(new Array(COLS).fill(null));
    bag = newBag(); cur = piece(take()); next = [take(), take(), take()]; kept = null; swapped = false; clock = 0; shown = -1; score = 0; lines = 0; lvl = opt("from"); state = "ready"; dropT = 0; clearing = null; stats();
  }
  function key() { return { marathon: "score-marathon", sprint: "time-40 lines", two: "score-2 minutes" }[opt("mode")]; }
  function stats() {
    var b = GK.best(key()), m = opt("mode"), o = m === "sprint" ? { "Lines left": Math.max(0, 40 - lines), Time: GK.time(clock) } : { Score: score, Lines: lines };
    if (m === "two") o["Time left"] = GK.time(Math.max(0, Math.ceil(120 - clock))); if (m === "marathon") o.Level = lvl;
    if (m === "sprint") { if (b) o.Best = GK.time(b); } else o.Best = Math.max(b || 0, score); GK.stats(o);
  }
  function keep() { if (!opt("hold") || swapped) return; var t = cur.t; if (kept) cur = piece(kept); else { cur = piece(next.shift()); next.push(take()); } kept = t; swapped = true; dropT = 0; GK.sfx("move"); }
  function fits(cells, x, y) { return cells.every(function (p) { var cx = p[0] + x, cy = p[1] + y; return cx >= 0 && cx < COLS && cy < ROWS && (cy < 0 || !grid[cy][cx]); }); }
  function rotate() {
    if (cur.t === "O") return;
    var size = cur.t === "I" ? 4 : 3, rc = cur.cells.map(function (p) { return [size - 1 - p[1], p[0]]; });
    var kicks = [0, -1, 1, -2, 2];
    for (var i = 0; i < kicks.length; i++) if (fits(rc, cur.x + kicks[i], cur.y)) { cur.cells = rc; cur.x += kicks[i]; GK.sfx("click"); return; }
  }
  function move(dx) { if (fits(cur.cells, cur.x + dx, cur.y)) { cur.x += dx; GK.sfx("click"); } }
  function soft() { if (fits(cur.cells, cur.x, cur.y + 1)) { cur.y++; score += 1; dropT = 0; } else lock(); }
  function hard() { var n = 0; while (fits(cur.cells, cur.x, cur.y + 1)) { cur.y++; n++; } score += n * 2; lock(); }
  function ghostY() { var y = cur.y; while (fits(cur.cells, cur.x, y + 1)) y++; return y; }
  function lock() {
    var top = false;
    cur.cells.forEach(function (p) { var cy = p[1] + cur.y; if (cy < 0) top = true; else grid[cy][p[0] + cur.x] = cur.t; });
    GK.sfx("place");
    if (top) return over();
    var full = []; for (var r = 0; r < ROWS; r++) if (grid[r].every(Boolean)) full.push(r);
    if (full.length) { clearing = { rows: full, t: 0 }; GK.sfx(full.length === 4 ? "win" : "score"); }
    else spawn();
  }
  function finishClear() {
    var n = clearing.rows.length;
    clearing.rows.forEach(function (r) { grid.splice(r, 1); grid.unshift(new Array(COLS).fill(null)); });
    score += [0, 100, 300, 500, 800][n] * lvl; lines += n; lvl = opt("from") + Math.floor(lines / 10); clearing = null; stats(); if (opt("mode") === "sprint" && lines >= 40) return over(true); spawn();
  }
  function spawn() { cur = piece(next.shift()); next.push(take()); swapped = false; if (!fits(cur.cells, cur.x, cur.y)) over(); stats(); }
  function over(done) {
    var m = opt("mode"), won = m === "marathon" ? false : done === true, b = m === "sprint" ? (won ? GK.best(key(), Math.round(clock), true) : {}) : GK.best(key(), score);
    state = "over"; GK.sfx(won ? "win" : "lose"); stats();
    GK.overlay({ title: won ? (m === "sprint" ? "40 lines cleared" : "Time is up") : "Game over", text: b.isNew && (score || won) ? "That is your best so far." : "",
      stats: m === "sprint" ? [["Lines", lines], ["Time", GK.time(clock)]] : [["Score", score], ["Lines", lines], ["Best", b.best]], buttons: [{ label: "Play again", onClick: function () { reset(); state = "play"; } }] });
  }
  function act(k) {
    if (state === "ready") { state = "play"; GK.hideOverlay(); }
    if (state !== "play" || clearing) return;
    if (k === "left") move(-1); else if (k === "right") move(1); else if (k === "rot") rotate(); else if (k === "down") soft(); else if (k === "drop") hard(); else if (k === "keep") keep();
  }
  function cell(x, y, t, alpha) {
    var c = COLOR[t]; ctx.globalAlpha = alpha || 1;
    var s0 = x + 1, s1 = y + 1, sz = CS - 2, b = Math.max(3, CS * 0.16);
    ctx.fillStyle = shade(c); ctx.beginPath(); ctx.roundRect(s0, s1, sz, sz, 5); ctx.fill();
    // light bevel (top + left)
    ctx.fillStyle = "rgba(255,255,255,.45)"; ctx.beginPath(); ctx.moveTo(s0 + 2, s1 + 2); ctx.lineTo(s0 + sz - 2, s1 + 2); ctx.lineTo(s0 + sz - b, s1 + b); ctx.lineTo(s0 + b, s1 + b); ctx.lineTo(s0 + b, s1 + sz - b); ctx.lineTo(s0 + 2, s1 + sz - 2); ctx.closePath(); ctx.fill();
    // face
    var g = ctx.createLinearGradient(x, y, x + CS, y + CS); g.addColorStop(0, c); g.addColorStop(1, shade(c, 0.82));
    ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(s0 + b, s1 + b, sz - 2 * b, sz - 2 * b, 3); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.22)"; ctx.beginPath(); ctx.roundRect(s0 + b + 2, s1 + b + 2, (sz - 2 * b) * 0.45, 3, 1.5); ctx.fill();
    ctx.globalAlpha = 1;
  }
  function shade(hex, k) { k = k || 0.62; var n = parseInt(hex.slice(1), 16); return "rgb(" + ((n >> 16) * k | 0) + "," + (((n >> 8) & 255) * k | 0) + "," + ((n & 255) * k | 0) + ")"; }
  function draw() {
    var bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#2b2824"); bg.addColorStop(1, "#1d1b18");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    var gl = ctx.createRadialGradient(COLS * CS / 2, H * 0.3, 10, COLS * CS / 2, H * 0.3, H * 0.7); gl.addColorStop(0, "rgba(255,240,210,.05)"); gl.addColorStop(1, "rgba(255,240,210,0)");
    ctx.fillStyle = gl; ctx.fillRect(0, 0, COLS * CS, H);
    for (var y = 0; y < ROWS; y++) for (var x = 0; x < COLS; x++) { ctx.fillStyle = "rgba(255,255,255,.035)"; ctx.beginPath(); ctx.roundRect(x * CS + 2, y * CS + 2, CS - 4, CS - 4, 4); ctx.fill(); }
    for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) if (grid[r][c]) cell(c * CS, r * CS, grid[r][c]);
    if (clearing) { clearing.rows.forEach(function (r) { ctx.fillStyle = "rgba(255,255,255," + (1 - clearing.t) + ")"; ctx.fillRect(0, r * CS, COLS * CS, CS); }); }
    if (state !== "over" && !clearing) {
      var gy = ghostY();
      if (opt("ghost")) cur.cells.forEach(function (p) { if (p[1] + gy >= 0) { ctx.strokeStyle = COLOR[cur.t]; ctx.fillStyle = COLOR[cur.t]; ctx.globalAlpha = 0.14; ctx.beginPath(); ctx.roundRect((p[0] + cur.x) * CS + 2, (p[1] + gy) * CS + 2, CS - 4, CS - 4, 5); ctx.fill(); ctx.globalAlpha = 0.6; ctx.lineWidth = 2; ctx.stroke(); ctx.globalAlpha = 1; } });
      cur.cells.forEach(function (p) { if (p[1] + cur.y >= 0) cell((p[0] + cur.x) * CS, (p[1] + cur.y) * CS, cur.t); });
    }
    var px = COLS * CS;
    var pgr = ctx.createLinearGradient(px, 0, px + PW, 0); pgr.addColorStop(0, "#35302a"); pgr.addColorStop(1, "#2e2a25");
    ctx.fillStyle = pgr; ctx.fillRect(px, 0, PW, H);
    ctx.fillStyle = "rgba(255,255,255,.06)"; ctx.fillRect(px, 0, 1, H);
    function label(t, y) { ctx.fillStyle = "#b3a996"; ctx.font = "600 14px 'Source Sans 3', sans-serif"; ctx.textAlign = "left"; ctx.fillText(t, px + 18, y); }
    function mini(t, y, k) {
      var ns = SHAPES[t], xs = ns.map(function (p) { return p[0]; }), ys = ns.map(function (p) { return p[1]; }), x0 = Math.min.apply(null, xs), y0 = Math.min.apply(null, ys), w = Math.max.apply(null, xs) - x0 + 1, h = Math.max.apply(null, ys) - y0 + 1;
      ctx.save(); ctx.translate(px + PW / 2 - w * CS * k / 2, y - h * CS * k / 2); ctx.scale(k, k); ns.forEach(function (p) { cell((p[0] - x0) * CS, (p[1] - y0) * CS, t); }); ctx.restore();
    }
    label("Next", 28); ctx.fillStyle = "rgba(255,255,255,.05)"; ctx.beginPath(); ctx.roundRect(px + 14, 38, PW - 28, 196, 6); ctx.fill();
    mini(next[0], 78, 0.8); mini(next[1], 143, 0.6); mini(next[2], 197, 0.6);
    if (opt("hold")) { label("Keep", 262); ctx.fillStyle = "rgba(255,255,255,.05)"; ctx.beginPath(); ctx.roundRect(px + 14, 272, PW - 28, 78, 6); ctx.fill(); if (kept) { ctx.globalAlpha = 1; mini(kept, 311, 0.7); } }
    [["Score", score], ["Lines", lines], ["Level", lvl]].forEach(function (s, i) {
      label(s[0], 386 + i * 58); ctx.fillStyle = "#fff"; ctx.font = "700 24px 'Source Sans 3', sans-serif"; ctx.fillText(s[1], px + 18, 412 + i * 58);
    });
    if (state === "ready") {
      ctx.fillStyle = "rgba(20,16,12,.82)"; ctx.beginPath(); ctx.roundRect(30, H / 2 - 40, COLS * CS - 60, 80, 16); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = "800 18px 'Source Sans 3', sans-serif"; ctx.fillText("Press any key or tap", COLS * CS / 2, H / 2 - 4);
      ctx.font = "600 13px 'Source Sans 3', sans-serif"; ctx.fillStyle = "#d8cfbe"; ctx.fillText("to start dropping blocks", COLS * CS / 2, H / 2 + 20);
    }
  }
  function step(dt) {
    if (state !== "play") return;
    clock += dt / 60; if (Math.floor(clock) !== shown) { shown = Math.floor(clock); stats(); } if (opt("mode") === "two" && clock >= 120) return over(true);
    if (clearing) { clearing.t += 0.06 * dt; if (clearing.t >= 1) finishClear(); return; }
    dropT += dt * 16.67;
    var speed = Math.max(80, 800 - (lvl - 1) * 70);
    if (dropT >= speed) { dropT = 0; if (fits(cur.cells, cur.x, cur.y + 1)) cur.y++; else lock(); }
  }
  function loop(now) { var dt = Math.min((now - (last || now)) / 16.67, 3); last = now; if (GK.running()) step(dt); draw(); requestAnimationFrame(loop); }
  window.addEventListener("keydown", function (e) {
    if (GK.overlayOpen() || !GK.isPlaying() || e.target.tagName === "SELECT") return;
    var k = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "rot", ArrowDown: "down", " ": "drop", a: "left", d: "right", w: "rot", s: "down", x: "rot", c: "keep", Shift: "keep" }[e.key];
    if (k) { e.preventDefault(); act(k); } else if (state === "ready") act("none");
  });
  area.querySelector(".bdp-pad").addEventListener("pointerdown", function (e) {
    var b = e.target.closest("button"); if (!b) return; e.preventDefault(); act(b.dataset.k);
    var k = b.dataset.k; if (k === "left" || k === "right" || k === "down") { clearInterval(holdKeys.t); holdKeys.t = setInterval(function () { act(k); }, 110); }
  });
  window.addEventListener("pointerup", function () { clearInterval(holdKeys.t); });
  var sx, sy, st;
  canvas.addEventListener("pointerdown", function (e) { sx = e.clientX; sy = e.clientY; st = Date.now(); if (state === "ready") act("none"); });
  canvas.addEventListener("pointerup", function (e) {
    var dx = e.clientX - sx, dy = e.clientY - sy, cw = canvas.getBoundingClientRect().width / W * CS;
    if (Math.abs(dx) < 10 && Math.abs(dy) < 10) { var bx = canvas.getBoundingClientRect(); act((e.clientX - bx.left) / bx.width * W > COLS * CS ? "keep" : "rot"); return; }
    if (dy > 60 && Math.abs(dy) > Math.abs(dx) && Date.now() - st < 300) { act("drop"); return; }
    if (Math.abs(dx) > Math.abs(dy)) { var n = Math.round(dx / cw); for (var i = 0; i < Math.abs(n); i++) act(n > 0 ? "right" : "left"); }
  });
  GK.onRestart(function () { reset(); });
  window.__bd = { act: act, tick: function (n) { for (var i = 0; i < n; i++) step(1); draw(); }, state: function () { return { state: state, score: score, lines: lines, lvl: lvl }; },
    fillRow: function () { for (var c = 0; c < COLS - 1; c++) grid[ROWS - 1][c] = "I"; } };
  reset();
  requestAnimationFrame(loop);
})();
