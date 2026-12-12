/* Bubble Pop — aim, shoot and pop groups of three */
(function () {
  "use strict";
  var R = 18, COLS = 12, W = COLS * R * 2 + R, H = 640, ROWH = R * 1.732, LOSE = H - 110;
  var COL = [["#ff8787", "#e03131"], ["#ffd43b", "#f08c00"], ["#69db7c", "#2f9e44"], ["#74c0fc", "#1c7ed6"], ["#da77f2", "#ae3ec9"], ["#ffa94d", "#e8590c"]];
  var area = GK.area;
  area.innerHTML = '<div class="arc"><canvas aria-label="Bubble Pop game"></canvas></div>';
  var canvas = area.querySelector("canvas"), ctx = canvas.getContext("2d");
  GK.fitCanvas(canvas, W, H, 680);
  var grid, shot, cur, nxt, aim, score, shots, state, offset, colors, fall = [], pops = [], last = 0, sx = W / 2, sy = H - 50;
  function key(r, c) { return r + "," + c; }
  function pos(r, c) { return { x: R + c * R * 2 + ((r + offset) % 2 ? R : 0), y: R + r * ROWH }; }
  function maxC(r) { return (r + offset) % 2 ? COLS - 1 : COLS; }
  function reset() {
    grid = {}; offset = 0; colors = 4; score = 0; shots = 0; state = "ready"; aim = -Math.PI / 2; fall = []; pops = [];
    for (var r = 0; r < 6; r++) for (var c = 0; c < maxC(r); c++) grid[key(r, c)] = Math.floor(Math.random() * colors);
    cur = pickColor(); nxt = pickColor(); shot = null; stats();
  }
  function present() { var s = {}; for (var k in grid) s[grid[k]] = 1; return Object.keys(s).map(Number); }
  function pickColor() { var p = present(); return p.length ? p[Math.floor(Math.random() * p.length)] : Math.floor(Math.random() * colors); }
  function stats() { GK.stats({ Score: score, Best: Math.max(GK.best("score") || 0, score), "Next row": 6 - (shots % 6) }); }
  function neighbors(r, c) {
    var odd = (r + offset) % 2, d = odd ? [[0, -1], [0, 1], [-1, 0], [-1, 1], [1, 0], [1, 1]] : [[0, -1], [0, 1], [-1, -1], [-1, 0], [1, -1], [1, 0]];
    return d.map(function (v) { return [r + v[0], c + v[1]]; }).filter(function (p) { return p[0] >= 0 && p[1] >= 0 && p[1] < maxC(p[0]); });
  }
  function fire() {
    if (state === "ready") { state = "play"; GK.hideOverlay(); }
    if (state !== "play" || shot) return;
    shot = { x: sx, y: sy, vx: Math.cos(aim) * 14, vy: Math.sin(aim) * 14, k: cur };
    cur = nxt; nxt = pickColor(); GK.sfx("shoot");
  }
  function snap() {
    var best = null;
    for (var r = 0; r < 30; r++) for (var c = 0; c < maxC(r); c++) {
      if (grid[key(r, c)] !== undefined) continue;
      var p = pos(r, c), d = Math.hypot(p.x - shot.x, p.y - shot.y);
      var attached = r === 0 || neighbors(r, c).some(function (n) { return grid[key(n[0], n[1])] !== undefined; });
      if (attached && (!best || d < best.d)) best = { r: r, c: c, d: d };
    }
    grid[key(best.r, best.c)] = shot.k; var k = shot.k; shot = null; shots++;
    var group = flood(best.r, best.c, function (v) { return v === k; });
    if (group.length >= 3) {
      group.forEach(function (g) { var p = pos(g[0], g[1]); burst(p.x, p.y, grid[key(g[0], g[1])]); delete grid[key(g[0], g[1])]; });
      var conn = {}; for (var c2 = 0; c2 < maxC(0); c2++) if (grid[key(0, c2)] !== undefined) flood(0, c2, function () { return true; }).forEach(function (g) { conn[key(g[0], g[1])] = 1; });
      var dropped = 0;
      Object.keys(grid).forEach(function (kk) { if (!conn[kk]) { var rc = kk.split(",").map(Number), p = pos(rc[0], rc[1]); fall.push({ x: p.x, y: p.y, vy: -2, k: grid[kk] }); delete grid[kk]; dropped++; } });
      var gain = group.length * 10 + dropped * 20; score += gain; GK.sfx("score");
      if (!Object.keys(grid).length) { score += 500; GK.toast("Board cleared! +500"); refill(); }
    } else GK.sfx("place");
    if (shots % 6 === 0) addRow();
    if (score > 600 && colors < 5) colors = 5; if (score > 1800 && colors < 6) colors = 6;
    stats();
    for (var kk in grid) { var rc2 = kk.split(",").map(Number); if (pos(rc2[0], rc2[1]).y + R > LOSE) return over(); }
  }
  function refill() { for (var r = 0; r < 5; r++) for (var c = 0; c < maxC(r); c++) grid[key(r, c)] = Math.floor(Math.random() * colors); }
  function addRow() {
    var ng = {};
    for (var k in grid) { var rc = k.split(",").map(Number); ng[key(rc[0] + 1, rc[1])] = grid[k]; }
    offset = (offset + 1) % 2; grid = ng;
    for (var c = 0; c < maxC(0); c++) grid[key(0, c)] = Math.floor(Math.random() * colors);
    for (k in grid) { rc = k.split(",").map(Number); if (rc[1] >= maxC(rc[0])) delete grid[k]; }
    GK.sfx("bad");
  }
  function flood(r, c, test) {
    var seen = {}, out = [], stack = [[r, c]];
    while (stack.length) {
      var p = stack.pop(), k = key(p[0], p[1]);
      if (seen[k] || grid[k] === undefined || !test(grid[k])) continue;
      seen[k] = 1; out.push(p);
      neighbors(p[0], p[1]).forEach(function (n) { stack.push(n); });
    }
    return out;
  }
  function burst(x, y, k) { for (var i = 0; i < 8; i++) { var a = Math.random() * 7; pops.push({ x: x, y: y, vx: Math.cos(a) * 3, vy: Math.sin(a) * 3, l: 1, col: COL[k][0] }); } }
  function over() { state = "over"; GK.sfx("lose"); var b = GK.best("score", score); stats(); GK.overlay({ title: "Game over", text: "The bubbles reached the line. Score " + score + (b.isNew && score ? " — a new best!" : "."), buttons: [{ label: "Play again", onClick: reset }] }); }
  function bubble(x, y, k, s) {
    var g = ctx.createRadialGradient(x - R * 0.35, y - R * 0.4, 2, x, y, R * (s || 1));
    g.addColorStop(0, "#fff"); g.addColorStop(0.18, COL[k][0]); g.addColorStop(1, COL[k][1]);
    var rr = R * (s || 1) - 1;
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, rr, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,.22)"; ctx.lineWidth = 1.2; ctx.stroke();
    ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(x, y, rr * 0.78, Math.PI * 0.15, Math.PI * 0.75); ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.beginPath(); ctx.ellipse(x - rr * 0.38, y - rr * 0.42, rr * 0.22, rr * 0.12, -0.7, 0, 7); ctx.fill();
  }
  function step(dt) {
    if (shot) {
      for (var i = 0; i < 4 && shot; i++) {
        shot.x += shot.vx * dt / 4; shot.y += shot.vy * dt / 4;
        if (shot.x < R) { shot.x = R; shot.vx *= -1; } if (shot.x > W - R) { shot.x = W - R; shot.vx *= -1; }
        if (shot.y < R) { snap(); break; }
        for (var k in grid) { var rc = k.split(",").map(Number), p = pos(rc[0], rc[1]); if (Math.hypot(p.x - shot.x, p.y - shot.y) < R * 1.75) { snap(); break; } }
      }
    }
    fall.forEach(function (f) { f.vy += 0.5 * dt; f.y += f.vy * dt; }); fall = fall.filter(function (f) { return f.y < H + 30; });
    pops.forEach(function (p) { p.x += p.vx * dt; p.y += p.vy * dt; p.l -= 0.04 * dt; }); pops = pops.filter(function (p) { return p.l > 0; });
  }
  function draw() {
    var bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#22306a"); bg.addColorStop(0.55, "#152052"); bg.addColorStop(1, "#0a0f2c");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    var tt = performance.now() / 4000;
    for (var ray = 0; ray < 4; ray++) {
      var rx = W * (0.15 + ray * 0.25) + Math.sin(tt + ray) * 20, rg = ctx.createLinearGradient(0, 0, 0, H * 0.8);
      rg.addColorStop(0, "rgba(140,170,255,.10)"); rg.addColorStop(1, "rgba(140,170,255,0)");
      ctx.fillStyle = rg; ctx.beginPath(); ctx.moveTo(rx - 18, 0); ctx.lineTo(rx + 18, 0); ctx.lineTo(rx + 70, H * 0.8); ctx.lineTo(rx - 20, H * 0.8); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = "rgba(255,255,255,.05)"; for (var dd = 0; dd < 24; dd++) { ctx.beginPath(); ctx.arc((dd * 97) % W, (dd * 151 + performance.now() / 60) % H, 1 + (dd % 3), 0, 7); ctx.fill(); }
    ctx.strokeStyle = "rgba(255,120,120,.35)"; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(0, LOSE); ctx.lineTo(W, LOSE); ctx.stroke(); ctx.setLineDash([]);
    for (var k in grid) { var rc = k.split(",").map(Number), p = pos(rc[0], rc[1]); bubble(p.x, p.y, grid[k]); }
    fall.forEach(function (f) { bubble(f.x, f.y, f.k); });
    pops.forEach(function (p) { ctx.globalAlpha = Math.max(p.l, 0); ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, 3, 0, 7); ctx.fill(); }); ctx.globalAlpha = 1;
    if (state !== "over") {
      // aim guide with one wall bounce
      ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.setLineDash([2, 10]); ctx.lineWidth = 3; ctx.lineCap = "round"; ctx.beginPath();
      var x = sx, y = sy, vx = Math.cos(aim), vy = Math.sin(aim); ctx.moveTo(x, y);
      for (var i = 0; i < 70; i++) { x += vx * 8; y += vy * 8; if (x < R || x > W - R) { vx *= -1; } ctx.lineTo(x, y); if (y < 20) break; }
      ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 1;
    }
    if (shot) bubble(shot.x, shot.y, shot.k);
    // launcher
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(aim + Math.PI / 2);
    var cg = ctx.createLinearGradient(-9, 0, 9, 0); cg.addColorStop(0, "#5c6ac4"); cg.addColorStop(0.5, "#dbe4ff"); cg.addColorStop(1, "#5c6ac4");
    ctx.fillStyle = cg; ctx.beginPath(); ctx.roundRect(-9, -R - 26, 18, 30, 5); ctx.fill(); ctx.restore();
    var lg = ctx.createRadialGradient(sx, sy - 6, 4, sx, sy, R + 14); lg.addColorStop(0, "#3b4a8f"); lg.addColorStop(1, "#1c2450");
    ctx.fillStyle = lg; ctx.beginPath(); ctx.arc(sx, sy, R + 12, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(255,255,255,.25)"; ctx.lineWidth = 2; ctx.stroke();
    if (!shot && state !== "over") bubble(sx, sy, cur);
    ctx.fillStyle = "#aab4e6"; ctx.font = "700 12px 'Plus Jakarta Sans', sans-serif"; ctx.textAlign = "center"; ctx.fillText("NEXT", sx + 80, sy - 22);
    bubble(sx + 80, sy, nxt, 0.75);
    ctx.textAlign = "left"; ctx.fillStyle = "#fff"; ctx.font = "800 20px 'Plus Jakarta Sans', sans-serif"; ctx.fillText(score, 14, H - 22);
    if (state === "ready") { ctx.fillStyle = "rgba(10,14,40,.75)"; ctx.beginPath(); ctx.roundRect(W / 2 - 150, H / 2 - 10, 300, 60, 16); ctx.fill(); ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = "700 16px 'Plus Jakarta Sans', sans-serif"; ctx.fillText("Aim and click or tap to shoot", W / 2, H / 2 + 26); }
  }
  function loop(now) { var dt = Math.min((now - (last || now)) / 16.67, 2.5); last = now; if (!document.hidden) step(dt); draw(); requestAnimationFrame(loop); }
  function setAim(e) { var r = canvas.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H; aim = Math.atan2(Math.min(y - sy, -15), x - sx); aim = Math.max(-Math.PI + 0.12, Math.min(-0.12, aim)); }
  canvas.addEventListener("pointermove", setAim);
  canvas.addEventListener("pointerdown", function (e) { setAim(e); if (e.pointerType === "mouse") fire(); });
  canvas.addEventListener("pointerup", function (e) { if (e.pointerType !== "mouse") fire(); });
  window.addEventListener("keydown", function (e) {
    if (GK.overlayOpen() || !GK.isPlaying()) return;
    if (e.key === "ArrowLeft") aim = Math.max(-Math.PI + 0.12, aim - 0.06); if (e.key === "ArrowRight") aim = Math.min(-0.12, aim + 0.06);
    if (e.key === " " || e.key === "ArrowUp") fire();
  });
  GK.onRestart(reset);
  window.__bp2 = { fire: function (a) { if (a !== undefined) aim = a; fire(); }, tick: function (n) { for (var i = 0; i < n; i++) step(1); draw(); }, state: function () { return { state: state, score: score, bubbles: Object.keys(grid).length, shots: shots }; } };
  reset();
  requestAnimationFrame(loop);
})();
