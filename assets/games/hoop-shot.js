/* Hoop Shot: pull back, let go, hit the basket */
(function () {
  "use strict";
  var W = 480, H = 640, FLOOR = 590, R = 17, G = 0.34, HX = 356, RIM = 31;
  var BALL = { orange: ["#e08a3c", "#a3541c", "#3a2314"], red: ["#c8473a", "#7f231b", "#f0dfca"], street: ["#3f6f9c", "#234566", "#f0dfca"] };
  var area = GK.area;
  var opt = GK.options([
    { k: "mode", label: "Game", o: [["time", "60 seconds"], ["lives", "Three misses"], ["free", "Practice"]], d: "time", restart: true },
    { k: "move", label: "The basket moves", t: "toggle", d: false, restart: true },
    { k: "guide", label: "Aiming guide", o: [["long", "Long"], ["short", "Short"], ["off", "Off"]], d: "short" },
    { k: "ball", label: "Ball", o: [["orange", "Classic", BALL.orange[0]], ["red", "Red", BALL.red[0]], ["street", "Blue", BALL.street[0]]], d: "orange" }
  ]);
  area.innerHTML = '<div class="arc"><div class="bd-bar"><span class="seg2"></span></div><canvas aria-label="Hoop Shot. Pull the ball back and let go to throw."></canvas></div>';
  GK.quick(area.querySelector(".seg2"), "mode"); GK.realtime(function () { return state === "play" && opt("mode") === "time"; });
  var canvas = area.querySelector("canvas"), ctx = canvas.getContext("2d"); GK.fitCanvas(canvas, W, H, 680);
  var ball, spot, hy, ht, score, run, bestRun, lives, left, state, pull, net, pops, touched, made, thrown, last = 0, shown = 0;
  function reset() { GK.cancelLater(); score = 0; run = 0; bestRun = 0; lives = 3; left = 60; state = "play"; net = 0; pops = []; hy = 250; ht = 0; made = 0; thrown = 0; spot = { x: 120, y: 480 }; rest(); stats(); }
  function rest() { ball = { x: spot.x, y: spot.y, vx: 0, vy: 0, a: 0, fly: false }; pull = null; touched = false; }
  function key() { return "score-" + { time: "60 seconds", lives: "three misses", free: "practice" }[opt("mode")] + (opt("move") ? ", moving" : ""); }
  function stats() { var o = { Score: score }, m = opt("mode"); if (m === "time") o["Time left"] = Math.ceil(left); if (m === "lives") o["Misses left"] = lives; if (run > 1) o["In a row"] = run; o.Best = Math.max(GK.best(key()) || 0, score); GK.stats(o); }
  function end() {
    state = "over"; var b = GK.best(key(), score); GK.sfx(b.isNew && score ? "win" : "lose"); stats();
    GK.later(function () { GK.overlay({ title: opt("mode") === "time" ? "Time is up" : "Three misses", text: b.isNew && score ? "That is your best so far." : "", stats: [["Points", score], ["Baskets", made + " of " + thrown], ["Longest run", bestRun], ["Best", b.best]], buttons: [{ label: "Play again", onClick: reset }] }); }, 500);
  }
  function throwAt(dx, dy) { var l = Math.hypot(dx, dy); if (l < 14) return false; var p = Math.min(l, 150) / 150 * 17.5; ball.vx = dx / l * p; ball.vy = dy / l * p; ball.fly = true; ball.top = false; thrown++; GK.sfx("flap"); return true; }
  function bounce(px, py, r) { var dx = ball.x - px, dy = ball.y - py, d = Math.hypot(dx, dy); if (d < R + r && d > 0) { var nx = dx / d, ny = dy / d, vn = ball.vx * nx + ball.vy * ny; ball.x = px + nx * (R + r); ball.y = py + ny * (R + r); if (vn < 0) { ball.vx -= 1.62 * vn * nx; ball.vy -= 1.62 * vn * ny; touched = true; if (vn < -1.5) GK.sfx("click"); } } }
  function next(hit) {
    if (!hit) { run = 0; if (opt("mode") === "lives") { lives--; GK.sfx("bad"); stats(); if (lives <= 0) return end(); } }
    if (hit && opt("mode") !== "free") spot = { x: 55 + Math.random() * 165, y: 420 + Math.random() * 130 };
    if (opt("mode") === "time" && left <= 0) return end(); rest(); stats();
  }
  function step(dt) {
    net *= Math.pow(0.93, dt); pops.forEach(function (p) { p.y -= 0.7 * dt; p.l -= 0.016 * dt; }); pops = pops.filter(function (p) { return p.l > 0; });
    if (state !== "play") return; if (opt("move")) { ht += dt * 0.018; hy = 250 + Math.sin(ht) * 75; }
    if (opt("mode") === "time" && left > 0) { left -= dt / 60; if (left <= 0 && !ball.fly) return end(); } if ((shown += dt) > 10) { shown = 0; stats(); }
    if (!ball.fly) return;
    for (var s = 0; s < 3; s++) {
      var h = dt / 3, py = ball.y; ball.vy += G * h; ball.x += ball.vx * h; ball.y += ball.vy * h; ball.a += ball.vx * 0.03 * h;
      bounce(HX - RIM, hy, 3); bounce(HX + RIM, hy, 3);
      var bx = HX + RIM + 14; if (ball.y > hy - 92 - R && ball.y < hy + 12 && ball.x + R > bx && ball.x < bx + 12) { if (ball.vx > 0 && ball.x < bx) { ball.x = bx - R; ball.vx *= -0.62; touched = true; GK.sfx("click"); } else if (ball.vx < 0 && ball.x > bx) { ball.x = bx + 10 + R; ball.vx *= -0.6; } }
      if (!ball.in && py < hy && ball.y >= hy && ball.vy > 0 && Math.abs(ball.x - HX) < RIM - 4) {
        ball.in = true; made++; run++; bestRun = Math.max(bestRun, run); var clean = !touched, pts = (clean ? 3 : 2) + Math.min(run - 1, 5); score += pts; net = 1; ball.vx *= 0.35; ball.vy *= 0.6; GK.sfx("score"); pops.push({ x: HX, y: hy - 60, l: 1, t: "+" + pts + (clean ? " clean" : "") + (run > 1 ? ", " + run + " in a row" : "") }); if (opt("mode") !== "time") GK.best(key(), score); stats();
      }
    }
    if (ball.y > FLOOR - R) { ball.y = FLOOR - R; if (ball.in) { next(true); return; } ball.vy *= -0.62; ball.vx *= 0.8; ball.b = (ball.b || 0) + 1; if (ball.b > 1) { next(false); return; } GK.sfx("click"); }
    if (ball.x < -60 || ball.x > W + 60) next(!!ball.in);
  }
  function drawBall(x, y, a) {
    var c = BALL[opt("ball")]; ctx.save(); ctx.translate(x, y); var g = ctx.createRadialGradient(-5, -6, 2, 0, 0, R); g.addColorStop(0, c[0]); g.addColorStop(1, c[1]); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.fill(); ctx.rotate(a); ctx.strokeStyle = c[2]; ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.moveTo(-R, 0); ctx.lineTo(R, 0); ctx.moveTo(0, -R); ctx.lineTo(0, R); ctx.stroke(); ctx.beginPath(); ctx.arc(-R * 1.25, 0, R * 0.95, -0.85, 0.85); ctx.stroke(); ctx.beginPath(); ctx.arc(R * 1.25, 0, R * 0.95, Math.PI - 0.85, Math.PI + 0.85); ctx.stroke(); ctx.restore();
  }
  function netLines(front) {
    ctx.strokeStyle = front ? "rgba(250,247,238,.95)" : "rgba(220,214,200,.55)"; ctx.lineWidth = 1.6; var d = 44 + net * 9, sw = Math.sin(performance.now() / 60) * net * 5, n = 6;
    for (var i = 0; i <= n; i++) { var u = i / n * 2 - 1; for (var k = -1; k < 2; k += 2) { ctx.beginPath(); ctx.moveTo(HX + u * RIM, hy + (front ? 4 : -2)); var v2 = Math.max(-1, Math.min(1, u + k / n * 2)); ctx.quadraticCurveTo(HX + (u + v2) / 2 * RIM * 0.85 + sw * 0.5, hy + d * 0.5, HX + v2 * RIM * 0.6 + sw, hy + d); ctx.stroke(); } }
  }
  function draw() {
    ctx.fillStyle = "#8c5a40"; ctx.fillRect(0, 0, W, H); // brick wall of a school yard
    for (var y = 0, row = 0; y < FLOOR - 40; y += 18, row++) for (var x = -(row % 2) * 22; x < W; x += 44) { ctx.fillStyle = ["#96614a", "#8f5b43", "#9c6850", "#8a563e"][((x + 22) * 7919 + row * row * 3571 + row * 131) % 13 % 4]; ctx.fillRect(x + 1, y + 1, 42, 16); }
    ctx.fillStyle = "rgba(40,20,10,.2)"; ctx.fillRect(0, 0, W, FLOOR - 40); ctx.fillStyle = "#5f6a66"; ctx.fillRect(0, FLOOR - 40, W, H); ctx.fillStyle = "#6b7671"; ctx.fillRect(0, FLOOR - 40, W, 6); ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 4; ctx.beginPath(); ctx.ellipse(HX, FLOOR + 6, 150, 26, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = "#3a3c3d"; ctx.fillRect(HX + RIM + 44, hy - 30, 12, FLOOR - hy + 24); ctx.fillRect(HX + RIM + 22, hy - 34, 30, 8); ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.ellipse(HX + RIM + 50, FLOOR - 4, 26, 6, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#f3efe4"; ctx.beginPath(); ctx.roundRect(HX + RIM + 14, hy - 92, 10, 106, 2); ctx.fill(); ctx.fillStyle = "#b8443a"; ctx.fillRect(HX + RIM + 14, hy - 46, 3, 34); ctx.fillRect(HX + RIM, hy - 3, 16, 6);
    netLines(false); ctx.strokeStyle = "#a53d22"; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(HX, hy, RIM, 7, 0, Math.PI, 2 * Math.PI); ctx.stroke();
    var front = !(ball.in && ball.y < hy + 60); ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.ellipse(ball.x, FLOOR - 2, R * (0.5 + 0.5 * ball.y / FLOOR), 4, 0, 0, 7); ctx.fill();
    if (!ball.fly && !pull) { ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 2; ctx.setLineDash([4, 5]); ctx.beginPath(); ctx.arc(ball.x, ball.y, R + 7 + Math.sin(performance.now() / 300) * 2, 0, 7); ctx.stroke(); ctx.setLineDash([]); }
    if (!front) drawBall(ball.x, ball.y, ball.a); netLines(true); ctx.strokeStyle = "#d4552f"; ctx.lineWidth = 5; ctx.beginPath(); ctx.ellipse(HX, hy, RIM, 7, 0, 0, Math.PI); ctx.stroke();
    if (pull) {
      var dx = pull.x0 - pull.x, dy = pull.y0 - pull.y, l = Math.hypot(dx, dy) || 1, p = Math.min(l, 150) / 150, vx = dx / l * p * 17.5, vy = dy / l * p * 17.5, qx = ball.x, qy = ball.y, n = { long: 46, short: 20, off: 0 }[opt("guide")];
      for (var i = 0; i < n; i++) { for (var q = 0; q < 3; q++) { vy += G / 3; qx += vx / 3; qy += vy / 3; } if (i % 2) { ctx.fillStyle = "rgba(255,250,235," + (0.85 - i / n * 0.6) + ")"; ctx.beginPath(); ctx.arc(qx, qy, 3.2, 0, 7); ctx.fill(); } }
      ctx.fillStyle = "rgba(20,16,12,.6)"; ctx.beginPath(); ctx.roundRect(16, 200, 14, 180, 4); ctx.fill(); ctx.fillStyle = p > 0.85 ? "#d4552f" : "#e3b04a"; ctx.fillRect(18, 378 - 176 * p, 10, 176 * p);
    }
    if (front) drawBall(ball.x - (pull ? Math.max(-14, Math.min(14, (pull.x0 - pull.x) * 0.1)) : 0), ball.y - (pull ? Math.max(-14, Math.min(14, (pull.y0 - pull.y) * 0.1)) : 0), ball.a);
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; pops.forEach(function (q) { ctx.globalAlpha = Math.min(1, q.l * 2); ctx.font = "700 20px 'Source Sans 3', sans-serif"; ctx.lineWidth = 4; ctx.strokeStyle = "rgba(30,15,5,.7)"; ctx.strokeText(q.t, Math.min(q.x, W - 90), q.y); ctx.fillStyle = "#ffe6a3"; ctx.fillText(q.t, Math.min(q.x, W - 90), q.y); }); ctx.globalAlpha = 1;
    if (!thrown && !pull) { ctx.fillStyle = "rgba(26,22,18,.86)"; ctx.beginPath(); ctx.roundRect(W / 2 - 180, 30, 360, 48, 8); ctx.fill(); ctx.fillStyle = "#fff"; ctx.font = "600 17px 'Source Sans 3', sans-serif"; ctx.fillText("Pull back anywhere, then let go to throw", W / 2, 55); }
  }
  function loop(now) { var dt = Math.min((now - (last || now)) / 16.67, 2.5); last = now; if (GK.running()) step(dt); draw(); requestAnimationFrame(loop); }
  function toP(e) { var r = canvas.getBoundingClientRect(), k = W / r.width; return [(e.clientX - r.left) * k, (e.clientY - r.top) * k]; }
  canvas.addEventListener("pointerdown", function (e) { if (state !== "play" || ball.fly || !GK.running()) return; e.preventDefault(); var p = toP(e); pull = { x0: p[0], y0: p[1], x: p[0], y: p[1] }; try { canvas.setPointerCapture(e.pointerId); } catch (err) {} });
  canvas.addEventListener("pointermove", function (e) { if (pull) { var p = toP(e); pull.x = p[0]; pull.y = p[1]; } });
  canvas.addEventListener("pointerup", function () { if (!pull) return; var dx = pull.x0 - pull.x, dy = pull.y0 - pull.y; pull = null; throwAt(dx, dy); });
  canvas.addEventListener("pointercancel", function () { pull = null; });
  var aimA = -1.1, aimP = 110; // keyboard: left/right turn the throw, up/down change its strength
  window.addEventListener("keydown", function (e) {
    if (GK.overlayOpen() || !GK.isPlaying() || state !== "play" || ball.fly) return; var k = e.key; if (!/^(Arrow(Left|Right|Up|Down)| |Enter)$/.test(k)) return; e.preventDefault();
    if (k === " " || k === "Enter") { pull = null; throwAt(Math.cos(aimA) * aimP, Math.sin(aimA) * aimP); return; }
    if (k === "ArrowLeft") aimA -= 0.03; if (k === "ArrowRight") aimA += 0.03; if (k === "ArrowUp") aimP = Math.min(150, aimP + 3); if (k === "ArrowDown") aimP = Math.max(30, aimP - 3);
    pull = { x0: ball.x, y0: ball.y, x: ball.x - Math.cos(aimA) * aimP, y: ball.y - Math.sin(aimA) * aimP };
  });
  GK.onRestart(reset);
  function solve() { for (var a = -1.35; a < -0.7; a += 0.01) for (var p = 60; p <= 150; p += 1) { var v = p / 150 * 17.5, vx = Math.cos(a) * v, vy = Math.sin(a) * v, x = ball.x, y = ball.y, i, py; for (i = 0; i < 200; i++) { py = y; for (var q = 0; q < 3; q++) { vy += G / 3; x += vx / 3; y += vy / 3; } if (py < hy && y >= hy && vy > 0) break; } var at = x - vx * (y - hy) / (vy || 1); if (i < 200 && Math.abs(at - HX) < 5 && vy > 5) return [Math.cos(a) * p, Math.sin(a) * p]; } return null; }
  window.__hs = { shoot: function () { var s = solve(); if (s) throwAt(s[0], s[1]); for (var i = 0; i < 400 && ball.fly; i++) step(1); draw(); return { aim: !!s, score: score, made: made, thrown: thrown, left: left, state: state }; }, demo: function () { var s = solve(); pull = { x0: ball.x, y0: ball.y, x: ball.x - s[0], y: ball.y - s[1] }; draw(); } };
  reset(); requestAnimationFrame(loop);
})();
