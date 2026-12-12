/* Block Drop — falling blocks */
(function () {
  "use strict";
  var COLS = 10, ROWS = 20, CS = 30, PW = 150, W = COLS * CS + PW, H = ROWS * CS;
  var SHAPES = { I: [[0, 1], [1, 1], [2, 1], [3, 1]], O: [[1, 0], [2, 0], [1, 1], [2, 1]], T: [[1, 0], [0, 1], [1, 1], [2, 1]], S: [[1, 0], [2, 0], [0, 1], [1, 1]],
    Z: [[0, 0], [1, 0], [1, 1], [2, 1]], J: [[0, 0], [0, 1], [1, 1], [2, 1]], L: [[2, 0], [0, 1], [1, 1], [2, 1]] };
  var COLOR = { I: "#22b8cf", O: "#fcc419", T: "#be4bdb", S: "#40c057", Z: "#fa5252", J: "#4c6ef5", L: "#fd7e14" };
  var area = GK.area;
  area.innerHTML = '<div class="arc"><canvas aria-label="Block Drop game"></canvas><div class="bdp-pad"><button data-k="left">◀</button><button data-k="rot">⟳</button><button data-k="right">▶</button><button data-k="down">▼</button><button data-k="drop">⤓</button></div></div>';
  var canvas = area.querySelector("canvas"), ctx = canvas.getContext("2d");
  GK.fitCanvas(canvas, W, H, 640);
  var grid, cur, next, bag, score, lines, lvl, state, dropT, last = 0, clearing = null, holdKeys = {};
  function newBag() { return GK.shuffle(Object.keys(SHAPES)); }
  function take() { if (!bag.length) bag = newBag(); return bag.pop(); }
  function piece(t) { return { t: t, cells: SHAPES[t].map(function (p) { return p.slice(); }), x: 3, y: t === "I" ? -1 : 0 }; }
  function reset() {
    grid = []; for (var r = 0; r < ROWS; r++) grid.push(new Array(COLS).fill(null));
    bag = newBag(); cur = piece(take()); next = take(); score = 0; lines = 0; lvl = 1; state = "ready"; dropT = 0; clearing = null; stats();
  }
  function stats() { GK.stats({ Score: score, Lines: lines, Level: lvl, Best: Math.max(GK.best("score") || 0, score) }); }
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
    score += [0, 100, 300, 500, 800][n] * lvl; lines += n; lvl = 1 + Math.floor(lines / 10); clearing = null; stats(); spawn();
  }
  function spawn() { cur = piece(next); next = take(); if (!fits(cur.cells, cur.x, cur.y)) over(); stats(); }
  function over() {
    state = "over"; GK.sfx("lose"); var b = GK.best("score", score); stats();
    GK.overlay({ title: "Game over", text: score + " points, " + lines + " lines" + (b.isNew && score ? " — a new best!" : "."), buttons: [{ label: "Play again", onClick: function () { reset(); state = "play"; } }] });
  }
  function act(k) {
    if (state === "ready") { state = "play"; GK.hideOverlay(); }
    if (state !== "play" || clearing) return;
    if (k === "left") move(-1); else if (k === "right") move(1); else if (k === "rot") rotate(); else if (k === "down") soft(); else if (k === "drop") hard();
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
    var bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#1a1f3a"); bg.addColorStop(1, "#0b0d1a");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    var gl = ctx.createRadialGradient(COLS * CS / 2, H * 0.3, 10, COLS * CS / 2, H * 0.3, H * 0.7); gl.addColorStop(0, "rgba(92,124,250,.14)"); gl.addColorStop(1, "rgba(92,124,250,0)");
    ctx.fillStyle = gl; ctx.fillRect(0, 0, COLS * CS, H);
    for (var y = 0; y < ROWS; y++) for (var x = 0; x < COLS; x++) { ctx.fillStyle = "rgba(255,255,255,.035)"; ctx.beginPath(); ctx.roundRect(x * CS + 2, y * CS + 2, CS - 4, CS - 4, 4); ctx.fill(); }
    for (var r = 0; r < ROWS; r++) for (var c = 0; c < COLS; c++) if (grid[r][c]) cell(c * CS, r * CS, grid[r][c]);
    if (clearing) { clearing.rows.forEach(function (r) { ctx.fillStyle = "rgba(255,255,255," + (1 - clearing.t) + ")"; ctx.fillRect(0, r * CS, COLS * CS, CS); }); }
    if (state !== "over" && !clearing) {
      var gy = ghostY();
      cur.cells.forEach(function (p) { if (p[1] + gy >= 0) { ctx.strokeStyle = COLOR[cur.t]; ctx.fillStyle = COLOR[cur.t]; ctx.globalAlpha = 0.14; ctx.beginPath(); ctx.roundRect((p[0] + cur.x) * CS + 2, (p[1] + gy) * CS + 2, CS - 4, CS - 4, 5); ctx.fill(); ctx.globalAlpha = 0.6; ctx.lineWidth = 2; ctx.stroke(); ctx.globalAlpha = 1; } });
      cur.cells.forEach(function (p) { if (p[1] + cur.y >= 0) cell((p[0] + cur.x) * CS, (p[1] + cur.y) * CS, cur.t); });
    }
    var px = COLS * CS;
    var pgr = ctx.createLinearGradient(px, 0, px + PW, 0); pgr.addColorStop(0, "#1f2542"); pgr.addColorStop(1, "#171b31");
    ctx.fillStyle = pgr; ctx.fillRect(px, 0, PW, H);
    ctx.fillStyle = "rgba(255,255,255,.06)"; ctx.fillRect(px, 0, 1, H);
    ctx.fillStyle = "#8f97ab"; ctx.font = "700 12px 'Plus Jakarta Sans', sans-serif"; ctx.textAlign = "left";
    ctx.fillText("NEXT", px + 18, 30);
    ctx.fillStyle = "rgba(255,255,255,.05)"; ctx.beginPath(); ctx.roundRect(px + 14, 40, PW - 28, 90, 12); ctx.fill();
    var ns = SHAPES[next], w = Math.max.apply(null, ns.map(function (p) { return p[0]; })) + 1, h = Math.max.apply(null, ns.map(function (p) { return p[1]; })) + 1;
    ns.forEach(function (p) { cell(px + PW / 2 - w * CS * 0.8 / 2 + p[0] * CS * 0.8, 85 - h * CS * 0.8 / 2 + p[1] * CS * 0.8, next); });
    [["SCORE", score], ["LINES", lines], ["LEVEL", lvl]].forEach(function (s, i) {
      ctx.fillStyle = "#8f97ab"; ctx.font = "700 12px 'Plus Jakarta Sans', sans-serif"; ctx.fillText(s[0], px + 18, 175 + i * 64);
      ctx.fillStyle = "#fff"; ctx.font = "800 24px 'Plus Jakarta Sans', sans-serif"; ctx.fillText(s[1], px + 18, 203 + i * 64);
    });
    ctx.fillStyle = "#5c6580"; ctx.font = "600 11px 'Plus Jakarta Sans', sans-serif";
    ["← → move", "↑ rotate", "↓ soft drop", "Space hard drop"].forEach(function (t, i) { ctx.fillText(t, px + 18, 430 + i * 20); });
    if (state === "ready") {
      ctx.fillStyle = "rgba(10,14,30,.75)"; ctx.beginPath(); ctx.roundRect(30, H / 2 - 40, COLS * CS - 60, 80, 16); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = "800 18px 'Plus Jakarta Sans', sans-serif"; ctx.fillText("Press any key or tap", COLS * CS / 2, H / 2 - 4);
      ctx.font = "600 13px 'Plus Jakarta Sans', sans-serif"; ctx.fillStyle = "#c5cff5"; ctx.fillText("to start dropping blocks", COLS * CS / 2, H / 2 + 20);
    }
  }
  function step(dt) {
    if (state !== "play") return;
    if (clearing) { clearing.t += 0.06 * dt; if (clearing.t >= 1) finishClear(); return; }
    dropT += dt * 16.67;
    var speed = Math.max(80, 800 - (lvl - 1) * 70);
    if (dropT >= speed) { dropT = 0; if (fits(cur.cells, cur.x, cur.y + 1)) cur.y++; else lock(); }
  }
  function loop(now) { var dt = Math.min((now - (last || now)) / 16.67, 3); last = now; if (!document.hidden) step(dt); draw(); requestAnimationFrame(loop); }
  window.addEventListener("keydown", function (e) {
    if (GK.overlayOpen() || !GK.isPlaying() || e.target.tagName === "SELECT") return;
    var k = { ArrowLeft: "left", ArrowRight: "right", ArrowUp: "rot", ArrowDown: "down", " ": "drop", a: "left", d: "right", w: "rot", s: "down", x: "rot" }[e.key];
    if (k) { e.preventDefault(); act(k); } else if (state === "ready") act("none");
    if (e.key === "p" && (state === "play" || state === "pause")) state = state === "play" ? "pause" : "play";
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
    if (Math.abs(dx) < 10 && Math.abs(dy) < 10) { act("rot"); return; }
    if (dy > 60 && Math.abs(dy) > Math.abs(dx) && Date.now() - st < 300) { act("drop"); return; }
    if (Math.abs(dx) > Math.abs(dy)) { var n = Math.round(dx / cw); for (var i = 0; i < Math.abs(n); i++) act(n > 0 ? "right" : "left"); }
  });
  GK.onRestart(function () { reset(); });
  window.__bd = { act: act, tick: function (n) { for (var i = 0; i < n; i++) step(1); draw(); }, state: function () { return { state: state, score: score, lines: lines, lvl: lvl }; },
    fillRow: function () { for (var c = 0; c < COLS - 1; c++) grid[ROWS - 1][c] = "I"; } };
  reset();
  requestAnimationFrame(loop);
})();
