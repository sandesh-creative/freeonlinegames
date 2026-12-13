/* Paddle Duel — table-tennis style duel vs computer or a friend */
(function () {
  "use strict";
  var W = 720, H = 440, PH = 84, PW = 14, WIN = 7;
  var area = GK.area;
  function isAI() { return opt("mode") === "ai"; }
  var opt = GK.options([
    { k: "mode", label: "Opponent", o: [["ai", "Computer"], ["2p", "Two players"]], d: "ai", restart: true, redraw: true },
    { k: "level", label: "Level", o: [["easy", "Easy"], ["medium", "Medium"], ["hard", "Hard"]], d: "medium", when: isAI, restart: true },
    { k: "win", label: "Points to win", o: [[5, "5"], [7, "7"], [11, "11"]], d: 7, restart: true },
    { k: "speed", label: "Ball speed", o: [[0.8, "Slow"], [1, "Normal"], [1.3, "Fast"]], d: 1 },
    { k: "table", label: "Table", o: [["green", "Green", "#2c6b62"], ["blue", "Blue", "#2b5f93"], ["clay", "Clay", "#9c5636"]], d: "green" }
  ]);
  var TABLE = { green: ["#2c6b62", "#1e4c47"], blue: ["#2f6499", "#1f466d"], clay: ["#a85f3c", "#7c4229"] };
  area.innerHTML = '<div class="arc"><div class="bd-bar"><span class="seg2"></span><span class="seg2"></span></div><canvas aria-label="Paddle Duel game"></canvas></div>';
  GK.quick(area.querySelectorAll(".seg2")[0], "mode"); GK.quick(area.querySelectorAll(".seg2")[1], "level"); GK.realtime(function () { return state === "play"; });
  var canvas = area.querySelector("canvas"), ctx = canvas.getContext("2d");
  GK.fitCanvas(canvas, W, H, 520);
  var aiOff = 0, L, Rp, ball, sL, sR, state, last = 0, keys = {}, serveT = 0, trail = [], touches = {};
  function reset() { WIN = opt("win"); area.querySelectorAll(".seg2")[1].hidden = !isAI(); L = { y: H / 2 }; Rp = { y: H / 2 }; sL = 0; sR = 0; state = "ready"; serve(1); stats(); }
  function serve(dir) { ball = { x: W / 2, y: H / 2, vx: 0, vy: 0, dir: dir }; serveT = 50; trail = []; }
  function stats() { GK.stats(isAI() ? { You: sL, Computer: sR, "First to": WIN } : { Left: sL, Right: sR, "First to": WIN }); }
  function launch() { var a = (Math.random() - 0.5) * 0.7, sp = 6.2 * opt("speed"); ball.vx = Math.cos(a) * sp * ball.dir; ball.vy = Math.sin(a) * sp; }
  function hitPaddle(p, x, side) {
    if (Math.abs(ball.y - p.y) < PH / 2 + 8 && ((side < 0 && ball.x - 9 < x + PW && ball.x > x && ball.vx < 0) || (side > 0 && ball.x + 9 > x && ball.x < x + PW && ball.vx > 0))) {
      var off = (ball.y - p.y) / (PH / 2), sp = Math.min(Math.hypot(ball.vx, ball.vy) * 1.05, 15 * opt("speed")), a = off * 0.9;
      ball.vx = Math.cos(a) * sp * -side; ball.vy = Math.sin(a) * sp + (Math.random() - 0.5) * 1.2; GK.sfx("move"); aiOff = (Math.random() - 0.5) * PH * 0.8;
    }
  }
  function step(dt) {
    if (state !== "play") return;
    var sp = 8 * dt;
    if (!isAI()) { if (keys.w) L.y -= sp; if (keys.s) L.y += sp; if (keys.ArrowUp) Rp.y -= sp; if (keys.ArrowDown) Rp.y += sp; }
    else {
      if (keys.ArrowUp || keys.w) L.y -= sp; if (keys.ArrowDown || keys.s) L.y += sp;
      var aiSp = { easy: 3.4, medium: 5.2, hard: 7.6 }[opt("level")] * dt, target = ball.vx > 0 ? ball.y - aiOff + (opt("level") === "easy" ? Math.sin(Date.now() / 300) * 40 : 0) : H / 2;
      if (opt("level") === "hard" && ball.vx > 0) { var t = (W - 30 - ball.x) / ball.vx, py = ball.y + ball.vy * t; while (py < 0 || py > H) py = py < 0 ? -py : 2 * H - py; target = py - aiOff; }
      Rp.y += Math.max(-aiSp, Math.min(aiSp, target - Rp.y));
    }
    [L, Rp].forEach(function (p) { p.y = Math.max(PH / 2, Math.min(H - PH / 2, p.y)); });
    if (serveT > 0) { serveT -= dt; if (serveT <= 0) launch(); return; }
    ball.x += ball.vx * dt; ball.y += ball.vy * dt;
    if (ball.y < 9) { ball.y = 9; ball.vy = Math.abs(ball.vy); GK.sfx("click"); }
    if (ball.y > H - 9) { ball.y = H - 9; ball.vy = -Math.abs(ball.vy); GK.sfx("click"); }
    hitPaddle(L, 24, -1); hitPaddle(Rp, W - 24 - PW, 1);
    trail.push({ x: ball.x, y: ball.y }); if (trail.length > 10) trail.shift();
    if (ball.x < -20) point(1); else if (ball.x > W + 20) point(-1);
  }
  function point(who) {
    if (who > 0) sR++; else sL++;
    GK.sfx(isAI() && who > 0 ? "bad" : "score"); stats();
    if (sL >= WIN || sR >= WIN) {
      state = "over"; var youWin = sL > sR;
      var run = GK.store("pd:run") || {}, k = opt("level"); if (isAI()) { run[k] = youWin ? (run[k] || 0) + 1 : 0; GK.store("pd:run", run); if (youWin) GK.best("streak-" + k, run[k]); }
      GK.sfx(isAI() && !youWin ? "lose" : "win"); stats();
      GK.overlay({ title: isAI() ? (youWin ? "You won" : "The computer won") : (youWin ? "Left player wins" : "Right player wins"), stats: [[isAI() ? "You" : "Left", sL], [isAI() ? "Computer" : "Right", sR]].concat(isAI() ? [["Wins in a row", run[k]]] : []), buttons: [{ label: "Play again", onClick: function () { reset(); state = "play"; } }] });
      return;
    }
    serve(who > 0 ? -1 : 1);
  }
  function paddle(x, y, c1, c2) {
    var g = ctx.createLinearGradient(x, 0, x + PW, 0); g.addColorStop(0, c1); g.addColorStop(1, c2);
    ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.beginPath(); ctx.roundRect(x + 4, y - PH / 2 + 6, PW, PH, 7); ctx.fill();
    ctx.save();
    ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x, y - PH / 2, PW, PH, 7); ctx.fill(); ctx.restore();
    ctx.fillStyle = "rgba(255,255,255,.45)"; ctx.beginPath(); ctx.roundRect(x + 3, y - PH / 2 + 4, 3, PH - 8, 2); ctx.fill();
  }
  function draw() {
    // table-tennis table: blue top with light falloff, white lines, net with shadow
    var bg = ctx.createRadialGradient(W / 2, H * 0.35, 40, W / 2, H / 2, W * 0.7); bg.addColorStop(0, TABLE[opt("table")][0]); bg.addColorStop(1, TABLE[opt("table")][1]);
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    for (var gy = 0; gy < H; gy += 4) { ctx.fillStyle = "rgba(255,255,255," + (0.012 + (gy % 8 ? 0 : 0.01)) + ")"; ctx.fillRect(0, gy, W, 1); }
    ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 4; ctx.strokeRect(10, 10, W - 20, H - 20);
    ctx.lineWidth = 2; ctx.strokeStyle = "rgba(255,255,255,.4)"; ctx.beginPath(); ctx.moveTo(10, H / 2); ctx.lineTo(W - 10, H / 2); ctx.stroke();
    ctx.fillStyle = "rgba(0,0,0,.28)"; ctx.fillRect(W / 2 + 3, 10, 8, H - 20);
    var ng = ctx.createLinearGradient(W / 2 - 4, 0, W / 2 + 4, 0); ng.addColorStop(0, "#dee2e6"); ng.addColorStop(0.5, "#fff"); ng.addColorStop(1, "#adb5bd");
    ctx.fillStyle = ng; ctx.fillRect(W / 2 - 3, 6, 6, H - 12);
    ctx.fillStyle = "rgba(0,0,0,.18)"; for (var ny = 12; ny < H - 10; ny += 8) ctx.fillRect(W / 2 - 3, ny, 6, 1);
    ctx.fillStyle = "#343a40"; ctx.fillRect(W / 2 - 5, 2, 10, 8); ctx.fillRect(W / 2 - 5, H - 10, 10, 8);
    ctx.fillStyle = "rgba(255,255,255,.13)"; ctx.font = "800 96px 'Source Sans 3', sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(sL, W / 4, H / 2); ctx.fillText(sR, W * 3 / 4, H / 2);
    paddle(24, L.y, "#e9c25c", "#b98415"); paddle(W - 24 - PW, Rp.y, "#d56a5d", "#98302a");
    trail.forEach(function (t, i) { ctx.fillStyle = "rgba(255,240,200," + (i / trail.length * 0.3) + ")"; ctx.beginPath(); ctx.arc(t.x, t.y, 9 * i / trail.length, 0, 7); ctx.fill(); });
    ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.beginPath(); ctx.ellipse(ball.x + 5, ball.y + 8, 9, 6, 0, 0, 7); ctx.fill();
    var bgr = ctx.createRadialGradient(ball.x - 3, ball.y - 3, 1, ball.x, ball.y, 10); bgr.addColorStop(0, "#fff"); bgr.addColorStop(1, "#ffd8a8");
    ctx.fillStyle = bgr; ctx.beginPath(); ctx.arc(ball.x, ball.y, 9, 0, 7); ctx.fill();
    if (state === "ready") {
      ctx.fillStyle = "rgba(12,24,22,.8)"; ctx.beginPath(); ctx.roundRect(W / 2 - 190, H / 2 - 50, 380, 100, 18); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.font = (canvas.clientWidth < 480 ? "800 30px" : "800 20px") + " 'Source Sans 3', sans-serif"; ctx.fillText(canvas.clientWidth < 480 ? "Tap to start" : "Click, tap or press Space", W / 2, H / 2 - 14);
      ctx.font = (canvas.clientWidth < 480 ? "600 22px" : "600 13px") + " 'Source Sans 3', sans-serif"; ctx.fillStyle = "#cfdcd6";
      ctx.fillText(canvas.clientWidth < 480 ? (isAI() ? "Drag to move your paddle" : "Drag on your own side") : isAI() ? "Move with the mouse, a finger or W / S" : "Left: W and S. Right: arrow keys. Or drag on your own side.", W / 2, H / 2 + 18);
    }
  }
  function loop(now) { var dt = Math.min((now - (last || now)) / 16.67, 2.5); last = now; if (GK.running()) step(dt); draw(); requestAnimationFrame(loop); }
  function start() { if (state === "ready") { state = "play"; GK.hideOverlay(); } }
  function toP(e) { var r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; }
  canvas.addEventListener("pointerdown", function (e) { start(); touches[e.pointerId] = 1; move(e); });
  canvas.addEventListener("pointermove", move);
  function move(e) { var p = toP(e); if (isAI() || p.x < W / 2) L.y = p.y; else Rp.y = p.y; }
  window.addEventListener("keydown", function (e) { if (GK.overlayOpen()) return; keys[e.key] = true; if (/Arrow| /.test(e.key) && GK.isPlaying()) e.preventDefault(); if (e.key === " " && GK.isPlaying()) start(); });
  window.addEventListener("keyup", function (e) { keys[e.key] = false; });
  GK.onRestart(reset);
  window.__pd = { start: start, tick: function (n) { for (var i = 0; i < n; i++) { L.y = ball.y + 20; step(1); } draw(); }, state: function () { return { state: state, sL: sL, sR: sR, ball: ball, serveT: serveT }; } };
  reset();
  requestAnimationFrame(loop);
})();
