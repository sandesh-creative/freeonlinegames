/* Mini Golf: nine holes for one or two players */
(function () {
  "use strict";
  var W = 480, H = 680, R = 7, CUP = 12;
  /* g: edge of the green, b: blocks [x, y, w, h], s: sand [x, y, rx, ry], w: water [x, y, w, h], m: sliding blocks [x, y, w, h, dx, dy, speed] */
  var HOLES = [
    { par: 2, tee: [240, 600], cup: [240, 130], g: [[160, 70], [320, 70], [320, 640], [160, 640]], b: [[214, 330, 52, 18]] },
    { par: 2, tee: [110, 600], cup: [380, 140], g: [[50, 70], [430, 70], [430, 210], [180, 210], [180, 640], [50, 640]], s: [[270, 150, 34, 24]] },
    { par: 3, tee: [90, 600], cup: [390, 600], g: [[40, 100], [120, 50], [360, 50], [440, 100], [440, 640], [340, 640], [340, 180], [140, 180], [140, 640], [40, 640]], b: [[224, 100, 18, 80]] },
    { par: 3, tee: [240, 610], cup: [240, 110], g: [[70, 50], [410, 50], [410, 650], [70, 650]], w: [[70, 300, 130, 70], [280, 300, 130, 70]], b: [[180, 180, 120, 16]] },
    { par: 3, tee: [240, 610], cup: [240, 100], g: [[110, 50], [370, 50], [370, 650], [110, 650]], m: [[110, 400, 100, 18, 160, 0, 0.022], [270, 250, 100, 18, -160, 0, 0.028]] },
    { par: 3, tee: [90, 600], cup: [400, 110], g: [[40, 420], [160, 420], [160, 300], [280, 300], [280, 180], [340, 180], [340, 50], [440, 50], [440, 290], [390, 290], [390, 410], [270, 410], [270, 530], [150, 530], [150, 650], [40, 650]], s: [[215, 360, 30, 22]] },
    { par: 4, tee: [100, 610], cup: [100, 110], g: [[40, 50], [440, 50], [440, 650], [40, 650]], b: [[40, 480, 290, 16], [150, 330, 290, 16], [40, 190, 290, 16]], s: [[390, 560, 34, 40], [84, 400, 28, 34]] },
    { par: 3, tee: [240, 620], cup: [240, 300], g: [[60, 120], [140, 50], [340, 50], [420, 120], [420, 560], [340, 650], [140, 650], [60, 560]], w: [[180, 360, 120, 46]], b: [[170, 220, 16, 190], [294, 220, 16, 190]], m: [[186, 232, 40, 14, 68, 0, 0.03]] },
    { par: 4, tee: [90, 610], cup: [240, 340], g: [[40, 50], [440, 50], [440, 650], [40, 650]], b: [[140, 170, 16, 480], [140, 170, 200, 16], [324, 170, 16, 340], [200, 494, 140, 16]], s: [[390, 120, 36, 40]], m: [[340, 420, 40, 14, 60, 0, 0.026]] }
  ];
  var COL = { white: "#f8f5ec", red: "#cf4438", blue: "#3c78b4", yellow: "#e8b93a" }, area = GK.area;
  var opt = GK.options([
    { k: "players", label: "Players", o: [[1, "One"], [2, "Two, taking turns"]], d: 1, restart: true },
    { k: "guide", label: "Aiming guide", o: [["long", "Long"], ["short", "Short"], ["off", "Off"]], d: "long" },
    { k: "ball", label: "Your ball", o: Object.keys(COL).map(function (k) { return [k, k[0].toUpperCase() + k.slice(1), COL[k]]; }), d: "white" },
    { k: "felt", label: "Green", o: [["green", "Green", "#4f8f52"], ["blue", "Blue", "#3f7590"], ["rust", "Rust", "#a0643f"]], d: "green" }
  ]);
  var FELT = { green: ["#4f8f52", "#478549"], blue: ["#43799a", "#3b6f8f"], rust: ["#a86c46", "#9e633e"] };
  area.innerHTML = '<div class="arc"><div class="bd-bar"><span class="seg2"></span><button type="button" class="bd-btn" data-act="again">Hole again</button></div><canvas aria-label="Mini Golf. Pull back from the ball and let go to putt."></canvas></div>';
  GK.quick(area.querySelector(".seg2"), "players"); GK.realtime(function () { return moving; });
  var canvas = area.querySelector("canvas"), ctx = canvas.getContext("2d"); GK.fitCanvas(canvas, W, H, 720);
  var hole, card, who, balls, pull, moving, clock = 0, segs, msg, state, last = 0, sink, replay;
  function reset() { GK.cancelLater(); hole = 0; card = [[], []]; state = "play"; replay = false; load(); }
  function load() {
    var h = HOLES[hole]; who = opt("players") === 2 ? hole % 2 : 0; balls = []; for (var i = 0; i < opt("players"); i++) balls.push({ x: h.tee[0], y: h.tee[1], vx: 0, vy: 0, n: 0, r: 1 }); if (balls.length > 1) balls[1 - who].off = true;
    moving = false; pull = null; sink = 0; msg = { t: "Hole " + (hole + 1) + ", par " + h.par, l: 1.6 }; segs = []; loopSegs(h.g); (h.b || []).forEach(function (b) { box(segs, b[0], b[1], b[2], b[3]); }); stats();
  }
  function loopSegs(p) { p.forEach(function (a, i) { var b = p[(i + 1) % p.length]; segs.push([a[0], a[1], b[0], b[1]]); }); }
  function box(to, x, y, w, h) { to.push([x, y, x + w, y], [x + w, y, x + w, y + h], [x + w, y + h, x, y + h], [x, y + h, x, y]); }
  function mover(m) { var u = (1 - Math.cos(clock * m[6])) / 2; return [m[0] + m[4] * u, m[1] + m[5] * u, m[2], m[3]]; }
  function sum(p) { return card[p].reduce(function (a, b) { return a + b; }, 0); }
  function toPar(p) { var d = sum(p) - card[p].reduce(function (a, b, i) { return a + HOLES[i].par; }, 0); return d === 0 ? "par" : (d > 0 ? "+" : "−") + Math.abs(d); }
  function stats() {
    var o = { Hole: hole + 1 + " of 9", Par: HOLES[hole].par }; if (opt("players") === 1) { o.Shots = balls[0].n; o.Total = sum(0) + balls[0].n; var b = GK.best("shots-nine holes"); if (b) o.Best = b; } else { o["Player 1"] = sum(0) + balls[0].n; o["Player 2"] = sum(1) + balls[1].n; } GK.stats(o);
  }
  function putt(dx, dy) { var l = Math.hypot(dx, dy); if (l < 10 || moving || state !== "play") return false; var b = balls[who], p = Math.min(l, 170) / 170 * 12.5; b.px = b.x; b.py = b.y; b.vx = dx / l * p; b.vy = dy / l * p; b.n++; b.off = false; moving = true; GK.sfx("place"); stats(); return true; }
  function hit(b, s) {
    var ax = s[0], ay = s[1], dx = s[2] - ax, dy = s[3] - ay, u = Math.max(0, Math.min(1, ((b.x - ax) * dx + (b.y - ay) * dy) / (dx * dx + dy * dy))), qx = ax + dx * u, qy = ay + dy * u, nx = b.x - qx, ny = b.y - qy, d = Math.hypot(nx, ny);
    if (d < R + 1 && d > 0) { nx /= d; ny /= d; b.x = qx + nx * (R + 1); b.y = qy + ny * (R + 1); var vn = b.vx * nx + b.vy * ny; if (vn < 0) { b.vx -= 1.78 * vn * nx; b.vy -= 1.78 * vn * ny; if (vn < -0.8) GK.sfx("click"); } }
  }
  function step(dt) {
    clock += dt; if (msg) { msg.l -= 0.012 * dt; if (msg.l <= 0) msg = null; } var h = HOLES[hole], b = balls[who]; if (sink > 0) { sink -= dt; b.r = Math.max(0, sink / 18); if (sink <= 0) holed(); return; }
    var mv = []; (h.m || []).forEach(function (m) { var q = mover(m); box(mv, q[0], q[1], q[2], q[3]); if (b.x > q[0] - R && b.x < q[0] + q[2] + R && b.y > q[1] - R && b.y < q[1] + q[3] + R && !moving) { moving = true; b.vy += b.y > q[1] + q[3] / 2 ? 1 : -1; b.px = b.px || h.tee[0]; b.py = b.py || h.tee[1]; } });
    if (!moving) return;
    var sp = Math.hypot(b.vx, b.vy), n = Math.max(1, Math.ceil(sp * dt / 3)), all = mv.length ? segs.concat(mv) : segs;
    for (var i = 0; i < n; i++) {
      b.x += b.vx * dt / n; b.y += b.vy * dt / n; all.forEach(function (s) { hit(b, s); }); var dx = h.cup[0] - b.x, dy = h.cup[1] - b.y, d = Math.hypot(dx, dy), v = Math.hypot(b.vx, b.vy);
      if (d < CUP && v < 6.5) { b.x = h.cup[0]; b.y = h.cup[1]; b.vx = b.vy = 0; moving = false; sink = 18; GK.sfx("score"); return; } if (d < CUP + 5 && v < 3) { b.vx += dx / d * 0.1; b.vy += dy / d * 0.1; }
    }
    var sand = (h.s || []).some(function (s) { return Math.pow((b.x - s[0]) / s[2], 2) + Math.pow((b.y - s[1]) / s[3], 2) < 1; }), f = Math.pow(sand ? 0.9 : 0.982, dt); b.vx *= f; b.vy *= f;
    if ((h.w || []).some(function (w) { return b.x > w[0] && b.x < w[0] + w[2] && b.y > w[1] && b.y < w[1] + w[3]; })) { b.x = b.px; b.y = b.py; b.vx = b.vy = 0; b.n++; msg = { t: "In the water, one extra shot", l: 1.3 }; GK.sfx("bad"); moving = false; after(); return; }
    if (b.x < -20 || b.y < -20 || b.x > W + 20 || b.y > H + 20) { b.x = b.px; b.y = b.py; b.vx = b.vy = 0; moving = false; }
    if (Math.hypot(b.vx, b.vy) < 0.07) { b.vx = b.vy = 0; moving = false; after(); }
  }
  function after() { // a player who needs more than ten shots moves on
    var b = balls[who]; stats(); if (b.n >= 10) { msg = { t: "Ten shots, on to the next one", l: 1.5 }; b.done = true; } if (b.done && balls.every(function (q) { return q.done; })) return endHole(); if (balls.length > 1 && !balls[1 - who].done) { who = 1 - who; balls[who].off = false; } else if (b.done && balls.length > 1) who = 1 - who;
  }
  function holed() { var b = balls[who], d = b.n - HOLES[hole].par; b.done = true; msg = { t: b.n === 1 ? "Hole in one" : d < -1 ? "Eagle" : d === -1 ? "Birdie" : d === 0 ? "Par" : d + " over par", l: 1.6 }; if (b.n === 1) GK.confetti(); after(); }
  function endHole() {
    balls.forEach(function (b, i) { card[i].push(b.n); }); state = "wait";
    GK.later(function () { if (hole < 8) { hole++; state = "play"; load(); return; } state = "over"; var two = balls.length > 1, a = sum(0), c = two ? sum(1) : 0, b = two ? {} : GK.best("shots-nine holes", a, true); GK.sfx("win");
      GK.overlay({ title: two ? (a === c ? "It's a draw" : "Player " + (a < c ? 1 : 2) + " wins") : "Nine holes done", text: b.isNew ? "That is your lowest round so far." : "", stats: two ? [["Player 1", a + " (" + toPar(0) + ")"], ["Player 2", c + " (" + toPar(1) + ")"]] : [["Shots", a], ["Against par", toPar(0)], ["Each hole", card[0].join("  ")], ["Best", b.best]], buttons: [{ label: "Play again", onClick: reset }] }); }, 1300);
  }
  function path(p) { ctx.beginPath(); p.forEach(function (q, i) { if (i) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]); }); ctx.closePath(); }
  function wood(x, y, w, h) { ctx.fillStyle = "rgba(0,0,0,.28)"; ctx.fillRect(x + 4, y + 5, w, h); ctx.fillStyle = "#9a6a3f"; ctx.fillRect(x, y, w, h); ctx.fillStyle = "#b98552"; ctx.fillRect(x + 2, y + 2, w - 4, h - 4); ctx.strokeStyle = "rgba(80,45,15,.25)"; ctx.lineWidth = 1; ctx.beginPath(); if (w > h) for (var i = 5; i < h - 2; i += 4) { ctx.moveTo(x + 3, y + i); ctx.lineTo(x + w - 3, y + i); } else for (i = 5; i < w - 2; i += 4) { ctx.moveTo(x + i, y + 3); ctx.lineTo(x + i, y + h - 3); } ctx.stroke(); }
  function drawBall(b, i) { if (b.off && !b.done) return; if (b.done && sink <= 0) return; var c = i === 0 ? COL[opt("ball")] : opt("ball") === "red" ? COL.blue : COL.red; ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.beginPath(); ctx.arc(b.x + 2, b.y + 3, R * b.r, 0, 7); ctx.fill(); ctx.fillStyle = c; ctx.beginPath(); ctx.arc(b.x, b.y, R * b.r, 0, 7); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,.6)"; ctx.beginPath(); ctx.arc(b.x - 2, b.y - 2.5, 2.2 * b.r, 0, 7); ctx.fill(); }
  function draw() {
    var h = HOLES[hole], F = FELT[opt("felt")], i; ctx.fillStyle = "#6f7f52"; ctx.fillRect(0, 0, W, H); for (i = 0; i < 90; i++) { ctx.fillStyle = i % 2 ? "rgba(255,255,255,.05)" : "rgba(0,0,0,.07)"; ctx.beginPath(); ctx.arc(i * 97 % W, i * 61 % H, 5 + i % 7, 0, 7); ctx.fill(); }
    ctx.lineJoin = "round"; path(h.g); ctx.strokeStyle = "rgba(0,0,0,.28)"; ctx.lineWidth = 26; ctx.stroke(); ctx.strokeStyle = "#8f6038"; ctx.lineWidth = 20; ctx.stroke(); ctx.strokeStyle = "#b98552"; ctx.lineWidth = 14; ctx.stroke(); ctx.save(); path(h.g); ctx.clip(); for (i = 0; i < 18; i++) { ctx.fillStyle = F[i % 2]; ctx.fillRect(0, i * 40, W, 40); } path(h.g); ctx.strokeStyle = "rgba(0,0,0,.25)"; ctx.lineWidth = 7; ctx.stroke();
    (h.s || []).forEach(function (s) { ctx.fillStyle = "#c9ad72"; ctx.beginPath(); ctx.ellipse(s[0], s[1], s[2], s[3], 0, 0, 7); ctx.fill(); ctx.fillStyle = "#dcc48d"; ctx.beginPath(); ctx.ellipse(s[0], s[1] + 2, s[2] - 4, s[3] - 4, 0, 0, 7); ctx.fill(); });
    (h.w || []).forEach(function (w) { ctx.fillStyle = "#3b7690"; ctx.beginPath(); ctx.roundRect(w[0], w[1], w[2], w[3], 10); ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,.3)"; ctx.lineWidth = 2; for (var k = 0; k < 3; k++) { ctx.beginPath(); var wx = w[0] + 16 + k * 34, wy = w[1] + 16 + (k * 17) % 34; ctx.moveTo(wx, wy); ctx.quadraticCurveTo(wx + 8, wy - 5 + Math.sin(clock / 20 + k) * 3, wx + 18, wy); ctx.stroke(); } }); ctx.restore();
    ctx.fillStyle = "rgba(255,255,255,.35)"; ctx.beginPath(); ctx.arc(h.tee[0], h.tee[1], 4, 0, 7); ctx.fill(); ctx.fillStyle = "#17120d"; ctx.beginPath(); ctx.arc(h.cup[0], h.cup[1], CUP, 0, 7); ctx.fill(); ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 2; ctx.stroke();
    (h.b || []).forEach(function (b) { wood(b[0], b[1], b[2], b[3]); }); (h.m || []).forEach(function (m) { var q = mover(m); wood(q[0], q[1], q[2], q[3]); ctx.fillStyle = "#b8443a"; ctx.fillRect(q[0] + q[2] / 2 - 8, q[1] + 3, 16, q[3] - 6); });
    var near = Math.hypot(balls[who].x - h.cup[0], balls[who].y - h.cup[1]) < 46; ctx.globalAlpha = near ? 0.35 : 1; ctx.strokeStyle = "#efe9db"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(h.cup[0], h.cup[1]); ctx.lineTo(h.cup[0], h.cup[1] - 52); ctx.stroke(); ctx.fillStyle = "#c23a31"; ctx.beginPath(); ctx.moveTo(h.cup[0], h.cup[1] - 52); ctx.lineTo(h.cup[0] + 28, h.cup[1] - 43); ctx.lineTo(h.cup[0], h.cup[1] - 33); ctx.fill(); ctx.globalAlpha = 1;
    if (pull) { var b = balls[who], dx = pull.x0 - pull.x, dy = pull.y0 - pull.y, l = Math.hypot(dx, dy) || 1, p = Math.min(l, 170) / 170, n = { long: 14, short: 5, off: 0 }[opt("guide")]; for (i = 1; i <= n; i++) { ctx.fillStyle = "rgba(255,252,240," + (0.95 - i / n * 0.7) + ")"; ctx.beginPath(); ctx.arc(b.x + dx / l * (8 + i * 17 * p), b.y + dy / l * (8 + i * 17 * p), 3, 0, 7); ctx.fill(); } ctx.fillStyle = "rgba(20,16,12,.7)"; ctx.beginPath(); ctx.roundRect(10, 250, 14, 180, 4); ctx.fill(); ctx.fillStyle = p > 0.8 ? "#d4552f" : "#e3b04a"; ctx.fillRect(12, 428 - 176 * p, 10, 176 * p); }
    balls.forEach(drawBall); if (!moving && !pull && state === "play" && !balls[who].done) { ctx.strokeStyle = "rgba(255,255,255," + (0.5 + Math.sin(performance.now() / 250) * 0.25) + ")"; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(balls[who].x, balls[who].y, 14, 0, 7); ctx.stroke(); }
    var t = msg ? msg.t : balls.length > 1 && !moving ? "Player " + (who + 1) + " to putt" : hole === 0 && !balls[0].n ? "Pull back, then let go" : ""; if (t) { ctx.font = "600 17px 'Source Sans 3', sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; var tw = ctx.measureText(t).width; ctx.globalAlpha = msg ? Math.min(1, msg.l * 3) : 1; ctx.fillStyle = "rgba(26,22,18,.86)"; ctx.beginPath(); ctx.roundRect(W / 2 - tw / 2 - 16, 8, tw + 32, 34, 7); ctx.fill(); ctx.fillStyle = "#fff"; ctx.fillText(t, W / 2, 26); ctx.globalAlpha = 1; }
  }
  function loop(now) { var dt = Math.min((now - (last || now)) / 16.67, 2.5); last = now; if (GK.running()) step(dt); draw(); requestAnimationFrame(loop); }
  function toP(e) { var r = canvas.getBoundingClientRect(), k = W / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; }
  canvas.addEventListener("pointerdown", function (e) { if (moving || state !== "play" || sink > 0 || !GK.running()) return; e.preventDefault(); var p = toP(e); pull = { x0: p[0], y0: p[1], x: p[0], y: p[1] }; try { canvas.setPointerCapture(e.pointerId); } catch (err) {} });
  canvas.addEventListener("pointermove", function (e) { if (pull && !pull.key) { var p = toP(e); pull.x = p[0]; pull.y = p[1]; } });
  canvas.addEventListener("pointerup", function () { if (!pull) return; var q = pull; pull = null; putt(q.x0 - q.x, q.y0 - q.y); }); canvas.addEventListener("pointercancel", function () { pull = null; });
  var aimA = -Math.PI / 2, aimP = 70;
  window.addEventListener("keydown", function (e) {
    if (GK.overlayOpen() || !GK.isPlaying() || moving || state !== "play" || sink > 0) return; var k = e.key; if (!/^(Arrow(Left|Right|Up|Down)| |Enter)$/.test(k) || (e.target.tagName === "BUTTON" && !/Arrow/.test(k))) return; e.preventDefault();
    if (k === " " || k === "Enter") { pull = null; putt(Math.cos(aimA) * aimP, Math.sin(aimA) * aimP); return; } if (k === "ArrowLeft") aimA -= 0.03; if (k === "ArrowRight") aimA += 0.03; if (k === "ArrowUp") aimP = Math.min(170, aimP + 4); if (k === "ArrowDown") aimP = Math.max(14, aimP - 4); var b = balls[who]; pull = { key: 1, x0: b.x, y0: b.y, x: b.x - Math.cos(aimA) * aimP, y: b.y - Math.sin(aimA) * aimP };
  });
  area.querySelector('[data-act="again"]').addEventListener("click", function () { if (state !== "play" || sink > 0) return; if (balls.every(function (b) { return !b.n; })) return GK.toast("You have not played this hole yet"); var n = balls.map(function (b) { return b.n; }); load(); balls.forEach(function (b, i) { b.n = n[i]; }); msg = { t: "Back to the tee, shots still count", l: 1.6 }; stats(); this.blur(); });
  GK.onRestart(reset);
  window.__mg = { putt: putt, tick: function (n) { for (var i = 0; i < n; i++) step(1); draw(); }, hole: function (n) { hole = n; load(); draw(); }, state: function () { return { hole: hole, state: state, moving: moving, who: who, n: balls.map(function (b) { return b.n; }), done: balls.map(function (b) { return !!b.done; }), card: card, at: balls.map(function (b) { return [Math.round(b.x), Math.round(b.y)]; }) }; },
    /* tries many putts on a copy to check that a hole can be finished */
    can: function (n) { hole = n; load(); var open = [[balls[0].x, balls[0].y]], seen = {}, c0 = clock, shots; for (shots = 1; shots <= 5; shots++) { var nextUp = []; for (var o = 0; o < open.length; o++) for (var a = 0; a < 48; a++) for (var p = 40; p <= 170; p += 43) { var b = balls[0]; b.x = open[o][0]; b.y = open[o][1]; b.r = 1; b.done = false; b.n = 0; b.off = false; state = "play"; sink = 0; moving = false; putt(Math.cos(a * 0.1309) * p, Math.sin(a * 0.1309) * p); for (var i = 0; i < 900 && moving && b.n < 2; i++) step(1); if (sink > 0) { load(); clock = c0; return shots; } var k = Math.round(b.x / 22) + "," + Math.round(b.y / 22); if (!seen[k]) { seen[k] = 1; nextUp.push([b.x, b.y]); } } open = nextUp; } load(); return 0; } };
  reset(); requestAnimationFrame(loop);
})();
