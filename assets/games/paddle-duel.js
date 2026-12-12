/* Paddle Duel — table-tennis style duel vs computer or a friend */
(function () {
  "use strict";
  var W = 720, H = 440, PH = 84, PW = 14, WIN = 7;
  var area = GK.area, level = GK.store("pd:level") || "medium", mode = GK.store("pd:mode") || "ai";
  area.innerHTML = '<div class="arc"><div class="arc-bar"><span class="seg2" data-g="mode"><button data-v="ai">vs Computer</button><button data-v="2p">2 Players</button></span>' +
    '<span class="seg2" data-g="level"><button data-v="easy">Easy</button><button data-v="medium">Medium</button><button data-v="hard">Hard</button></span></div><canvas aria-label="Paddle Duel game"></canvas></div>';
  var canvas = area.querySelector("canvas"), ctx = canvas.getContext("2d");
  GK.fitCanvas(canvas, W, H, 520);
  var aiOff = 0, L, Rp, ball, sL, sR, state, last = 0, keys = {}, serveT = 0, trail = [], touches = {};
  function paint() {
    area.querySelectorAll(".seg2").forEach(function (g) { var v = g.dataset.g === "mode" ? mode : level; g.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.v === v ? "true" : "false"); }); });
    area.querySelector('[data-g="level"]').style.display = mode === "ai" ? "" : "none";
  }
  function reset() { L = { y: H / 2 }; Rp = { y: H / 2 }; sL = 0; sR = 0; state = "ready"; serve(1); paint(); stats(); }
  function serve(dir) { ball = { x: W / 2, y: H / 2, vx: 0, vy: 0, dir: dir }; serveT = 50; trail = []; }
  function stats() { GK.stats(mode === "ai" ? { You: sL, Computer: sR, "First to": WIN, Wins: GK.store("pd:w") || 0 } : { Left: sL, Right: sR, "First to": WIN }); }
  function launch() { var a = (Math.random() - 0.5) * 0.7, sp = 6.2; ball.vx = Math.cos(a) * sp * ball.dir; ball.vy = Math.sin(a) * sp; }
  function hitPaddle(p, x, side) {
    if (Math.abs(ball.y - p.y) < PH / 2 + 8 && ((side < 0 && ball.x - 9 < x + PW && ball.x > x && ball.vx < 0) || (side > 0 && ball.x + 9 > x && ball.x < x + PW && ball.vx > 0))) {
      var off = (ball.y - p.y) / (PH / 2), sp = Math.min(Math.hypot(ball.vx, ball.vy) * 1.05, 15), a = off * 0.9;
      ball.vx = Math.cos(a) * sp * -side; ball.vy = Math.sin(a) * sp + (Math.random() - 0.5) * 1.2; GK.sfx("move"); aiOff = (Math.random() - 0.5) * PH * 0.8;
    }
  }
  function step(dt) {
    if (state !== "play") return;
    var sp = 8 * dt;
    if (mode === "2p") { if (keys.w) L.y -= sp; if (keys.s) L.y += sp; if (keys.ArrowUp) Rp.y -= sp; if (keys.ArrowDown) Rp.y += sp; }
    else {
      if (keys.ArrowUp || keys.w) L.y -= sp; if (keys.ArrowDown || keys.s) L.y += sp;
      var aiSp = { easy: 3.4, medium: 5.2, hard: 7.6 }[level] * dt, target = ball.vx > 0 ? ball.y - aiOff + (level === "easy" ? Math.sin(Date.now() / 300) * 40 : 0) : H / 2;
      if (level === "hard" && ball.vx > 0) { var t = (W - 30 - ball.x) / ball.vx, py = ball.y + ball.vy * t; while (py < 0 || py > H) py = py < 0 ? -py : 2 * H - py; target = py - aiOff; }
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
    GK.sfx(mode === "ai" && who > 0 ? "bad" : "score"); stats();
    if (sL >= WIN || sR >= WIN) {
      state = "over"; var youWin = sL > sR;
      if (mode === "ai" && youWin) GK.store("pd:w", (GK.store("pd:w") || 0) + 1);
      GK.sfx(mode === "ai" && !youWin ? "lose" : "win"); stats();
      GK.overlay({ title: mode === "ai" ? (youWin ? "You win! 🎉" : "Computer wins") : (youWin ? "Left player wins!" : "Right player wins!"), text: "Final score " + sL + " – " + sR + ".", buttons: [{ label: "Play again", onClick: function () { reset(); state = "play"; } }] });
      return;
    }
    serve(who > 0 ? -1 : 1);
  }
  function paddle(x, y, c1, c2) {
    var g = ctx.createLinearGradient(x, 0, x + PW, 0); g.addColorStop(0, c1); g.addColorStop(1, c2);
    ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.beginPath(); ctx.roundRect(x + 4, y - PH / 2 + 6, PW, PH, 7); ctx.fill();
    ctx.save(); ctx.shadowBlur = 16; ctx.shadowColor = c2;
    ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(x, y - PH / 2, PW, PH, 7); ctx.fill(); ctx.restore();
    ctx.fillStyle = "rgba(255,255,255,.45)"; ctx.beginPath(); ctx.roundRect(x + 3, y - PH / 2 + 4, 3, PH - 8, 2); ctx.fill();
  }
  function draw() {
    // table-tennis table: blue top with light falloff, white lines, net with shadow
    var bg = ctx.createRadialGradient(W / 2, H * 0.35, 40, W / 2, H / 2, W * 0.7); bg.addColorStop(0, "#1f6fb2"); bg.addColorStop(1, "#0c3a63");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    for (var gy = 0; gy < H; gy += 4) { ctx.fillStyle = "rgba(255,255,255," + (0.012 + (gy % 8 ? 0 : 0.01)) + ")"; ctx.fillRect(0, gy, W, 1); }
    ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 4; ctx.strokeRect(10, 10, W - 20, H - 20);
    ctx.lineWidth = 2; ctx.strokeStyle = "rgba(255,255,255,.4)"; ctx.beginPath(); ctx.moveTo(10, H / 2); ctx.lineTo(W - 10, H / 2); ctx.stroke();
    ctx.fillStyle = "rgba(0,0,0,.28)"; ctx.fillRect(W / 2 + 3, 10, 8, H - 20);
    var ng = ctx.createLinearGradient(W / 2 - 4, 0, W / 2 + 4, 0); ng.addColorStop(0, "#dee2e6"); ng.addColorStop(0.5, "#fff"); ng.addColorStop(1, "#adb5bd");
    ctx.fillStyle = ng; ctx.fillRect(W / 2 - 3, 6, 6, H - 12);
    ctx.fillStyle = "rgba(0,0,0,.18)"; for (var ny = 12; ny < H - 10; ny += 8) ctx.fillRect(W / 2 - 3, ny, 6, 1);
    ctx.fillStyle = "#343a40"; ctx.fillRect(W / 2 - 5, 2, 10, 8); ctx.fillRect(W / 2 - 5, H - 10, 10, 8);
    ctx.fillStyle = "rgba(255,255,255,.13)"; ctx.font = "800 96px 'Plus Jakarta Sans', sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(sL, W / 4, H / 2); ctx.fillText(sR, W * 3 / 4, H / 2);
    paddle(24, L.y, "#ffd43b", "#f59f00"); paddle(W - 24 - PW, Rp.y, "#ff8787", "#e03131");
    trail.forEach(function (t, i) { ctx.fillStyle = "rgba(255,240,200," + (i / trail.length * 0.3) + ")"; ctx.beginPath(); ctx.arc(t.x, t.y, 9 * i / trail.length, 0, 7); ctx.fill(); });
    ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.beginPath(); ctx.ellipse(ball.x + 5, ball.y + 8, 9, 6, 0, 0, 7); ctx.fill();
    var bgr = ctx.createRadialGradient(ball.x - 3, ball.y - 3, 1, ball.x, ball.y, 10); bgr.addColorStop(0, "#fff"); bgr.addColorStop(1, "#ffd8a8");
    ctx.fillStyle = bgr; ctx.beginPath(); ctx.arc(ball.x, ball.y, 9, 0, 7); ctx.fill();
    if (state === "ready") {
      ctx.fillStyle = "rgba(5,15,30,.72)"; ctx.beginPath(); ctx.roundRect(W / 2 - 190, H / 2 - 50, 380, 100, 18); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.font = "800 20px 'Plus Jakarta Sans', sans-serif"; ctx.fillText("Click, tap or press Space", W / 2, H / 2 - 14);
      ctx.font = "600 13px 'Plus Jakarta Sans', sans-serif"; ctx.fillStyle = "#b9d4ea";
      ctx.fillText(mode === "ai" ? "Move with the mouse, a finger or W / S" : "Left: W / S  ·  Right: ↑ / ↓  ·  or drag each side", W / 2, H / 2 + 18);
    }
  }
  function loop(now) { var dt = Math.min((now - (last || now)) / 16.67, 2.5); last = now; if (!document.hidden) step(dt); draw(); requestAnimationFrame(loop); }
  function start() { if (state === "ready") { state = "play"; GK.hideOverlay(); } }
  function toP(e) { var r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; }
  canvas.addEventListener("pointerdown", function (e) { start(); touches[e.pointerId] = 1; move(e); });
  canvas.addEventListener("pointermove", move);
  function move(e) { var p = toP(e); if (mode === "ai" || p.x < W / 2) L.y = p.y; else Rp.y = p.y; }
  window.addEventListener("keydown", function (e) { if (GK.overlayOpen()) return; keys[e.key] = true; if (e.key === " " && GK.isPlaying()) start(); });
  window.addEventListener("keyup", function (e) { keys[e.key] = false; });
  area.querySelector(".arc-bar").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return; var g = b.parentNode.dataset.g;
    if (g === "mode") { mode = b.dataset.v; GK.store("pd:mode", mode); reset(); } else { level = b.dataset.v; GK.store("pd:level", level); paint(); }
    b.blur();
  });
  GK.onRestart(reset);
  window.__pd = { start: start, tick: function (n) { for (var i = 0; i < n; i++) { L.y = ball.y + 20; step(1); } draw(); }, state: function () { return { state: state, sL: sL, sR: sR, ball: ball, serveT: serveT }; } };
  reset();
  requestAnimationFrame(loop);
})();
