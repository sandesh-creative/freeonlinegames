/* Sky Hopper — one-button flying game */
(function () {
  "use strict";
  var W = 400, H = 620, GROUND = 560;
  var area = GK.area;
  area.innerHTML = '<div class="arc"><canvas aria-label="Sky Hopper game"></canvas></div>';
  var canvas = area.querySelector("canvas"), ctx = canvas.getContext("2d");
  GK.fitCanvas(canvas, W, H, 640);

  var bird, cols, score, state, t, speed, shake, clouds = [], hills = [], last = 0, flash = 0;
  for (var i = 0; i < 6; i++) clouds.push({ x: Math.random() * W, y: 40 + Math.random() * 220, s: 0.6 + Math.random() * 0.8 });
  for (i = 0; i < 5; i++) hills.push({ x: i * 120, h: 50 + Math.random() * 60 });

  function reset() {
    bird = { x: 110, y: 280, vy: 0, r: 15, rot: 0 };
    cols = []; score = 0; state = "ready"; t = 0; speed = 2.6; shake = 0;
    stats();
  }
  function stats() { GK.stats({ Score: score, Best: Math.max(GK.best("score") || 0, score) }); }
  function flap() {
    if (state === "over") return;
    if (state === "ready") { state = "play"; GK.hideOverlay(); }
    bird.vy = -7.6; GK.sfx("flap");
  }
  function addCol() {
    var gap = Math.max(150, 185 - score * 1.2);
    var top = 70 + Math.random() * (GROUND - gap - 140);
    cols.push({ x: W + 40, top: top, gap: gap, w: 66, passed: false });
  }
  function die() {
    if (state !== "play") return;
    state = "over"; shake = 12; flash = 1; GK.sfx("hit");
    var b = GK.best("score", score); stats();
    setTimeout(function () {
      var medal = score >= 40 ? "🏆 Gold" : score >= 20 ? "🥈 Silver" : score >= 10 ? "🥉 Bronze" : "";
      GK.overlay({ title: "Game over", text: "Score " + score + (b.isNew && score ? " — new best!" : " · Best " + b.best) + (medal ? "<br>" + medal + " medal" : ""),
        buttons: [{ label: "Fly again", onClick: function () { reset(); } }] });
    }, 650);
  }
  function update(dt) {
    t += dt;
    clouds.forEach(function (c) { c.x -= 0.25 * c.s * dt; if (c.x < -80) { c.x = W + 60; c.y = 40 + Math.random() * 220; } });
    if (state !== "over") hills.forEach(function (h) { h.x -= 0.6 * dt; if (h.x < -140) h.x += 600; });
    if (state === "ready") { bird.y = 280 + Math.sin(t / 9) * 8; return; }
    bird.vy = Math.min(bird.vy + 0.42 * dt, 11);
    bird.y += bird.vy * dt;
    bird.rot = Math.max(-0.5, Math.min(1.3, bird.vy / 9));
    if (state === "play") {
      speed = 2.6 + Math.min(score * 0.04, 1.6);
      if (!cols.length || cols[cols.length - 1].x < W - 210) addCol();
      cols.forEach(function (c) {
        c.x -= speed * dt;
        if (!c.passed && c.x + c.w < bird.x) { c.passed = true; score++; GK.sfx("score"); stats(); }
        if (bird.x + bird.r - 4 > c.x && bird.x - bird.r + 4 < c.x + c.w && (bird.y - bird.r + 4 < c.top || bird.y + bird.r - 4 > c.top + c.gap)) die();
      });
      cols = cols.filter(function (c) { return c.x > -90; });
      if (bird.y - bird.r < -40) bird.y = -40 + bird.r;
    }
    if (bird.y + bird.r >= GROUND) { bird.y = GROUND - bird.r; die(); }
  }
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
  function draw() {
    ctx.save();
    if (shake > 0) { ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake); shake *= 0.85; }
    var sky = ctx.createLinearGradient(0, 0, 0, GROUND);
    sky.addColorStop(0, "#3a7bd5"); sky.addColorStop(0.6, "#7cc2f0"); sky.addColorStop(1, "#c8ecff");
    ctx.fillStyle = sky; ctx.fillRect(-20, -20, W + 40, H + 40);
    ctx.fillStyle = "rgba(255,244,200,.9)"; ctx.beginPath(); ctx.arc(320, 90, 34, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(255,244,200,.25)"; ctx.beginPath(); ctx.arc(320, 90, 52, 0, 7); ctx.fill();
    clouds.forEach(function (c) {
      ctx.fillStyle = "rgba(255,255,255," + (0.55 + c.s * 0.3) + ")";
      [[0, 0, 22], [22, -8, 26], [46, 0, 20], [22, 6, 22]].forEach(function (p) { ctx.beginPath(); ctx.arc(c.x + p[0] * c.s, c.y + p[1] * c.s, p[2] * c.s, 0, 7); ctx.fill(); });
    });
    // far mountains (slow parallax)
    var mo = (t * speed * 0.15) % 240;
    ctx.fillStyle = "rgba(120,160,210,.55)"; ctx.beginPath(); ctx.moveTo(-20, GROUND);
    for (var mx = -mo - 20; mx < W + 260; mx += 120) { ctx.lineTo(mx + 60, GROUND - 150 - ((mx / 120 | 0) % 2) * 40); ctx.lineTo(mx + 120, GROUND - 40); }
    ctx.lineTo(W + 40, GROUND); ctx.closePath(); ctx.fill();
    hills.forEach(function (h) {
      var hg = ctx.createLinearGradient(0, GROUND - h.h, 0, GROUND); hg.addColorStop(0, "#7cc576"); hg.addColorStop(1, "#3f8f4c");
      ctx.fillStyle = hg; ctx.beginPath(); ctx.ellipse(h.x + 60, GROUND, 100, h.h, 0, Math.PI, 0); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.12)"; ctx.beginPath(); ctx.ellipse(h.x + 40, GROUND - h.h * 0.7, 30, h.h * 0.15, -0.2, 0, 7); ctx.fill();
    });
    // tree-trunk pillars with leafy caps
    cols.forEach(function (c) {
      [[0, c.top, true], [c.top + c.gap, GROUND - c.top - c.gap, false]].forEach(function (p) {
        var y = p[0], h = p[1];
        var g = ctx.createLinearGradient(c.x, 0, c.x + c.w, 0);
        g.addColorStop(0, "#6b3f1d"); g.addColorStop(0.35, "#a8693a"); g.addColorStop(0.6, "#8a5229"); g.addColorStop(1, "#4e2c12");
        ctx.fillStyle = g; rr(c.x + 8, y, c.w - 16, h, 4); ctx.fill();
        ctx.strokeStyle = "rgba(40,20,5,.35)"; ctx.lineWidth = 1.5;
        for (var by = y + 14; by < y + h - 10; by += 22) { ctx.beginPath(); ctx.moveTo(c.x + 14, by); ctx.quadraticCurveTo(c.x + c.w / 2, by + 5, c.x + c.w - 14, by); ctx.stroke(); }
        ctx.fillStyle = "rgba(255,255,255,.12)"; ctx.fillRect(c.x + 16, y, 4, h);
        // leaves cluster at the gap edge
        var ly = p[2] ? y + h - 6 : y + 6;
        [[-6, 0, 20, "#2f9e44"], [c.w / 2, p[2] ? 6 : -6, 24, "#37b24d"], [c.w + 6, 0, 20, "#2b8a3e"], [c.w / 2 - 14, p[2] ? -4 : 4, 16, "#51cf66"], [c.w / 2 + 16, p[2] ? -2 : 2, 15, "#40c057"]].forEach(function (l) {
          ctx.fillStyle = l[3]; ctx.beginPath(); ctx.arc(c.x + l[0], ly + l[1], l[2], 0, 7); ctx.fill();
        });
        ctx.fillStyle = "rgba(255,255,255,.22)"; ctx.beginPath(); ctx.arc(c.x + c.w / 2 - 6, ly + (p[2] ? 0 : -8), 7, 0, 7); ctx.fill();
        if (!p[2]) { ctx.fillStyle = "#ff6b6b"; ctx.beginPath(); ctx.arc(c.x + c.w / 2 + 10, ly - 2, 3.2, 0, 7); ctx.arc(c.x + 4, ly + 4, 3, 0, 7); ctx.fill(); }
      });
    });
    // ground
    var gg = ctx.createLinearGradient(0, GROUND, 0, H);
    gg.addColorStop(0, "#7ccf5a"); gg.addColorStop(0.18, "#5aa83d"); gg.addColorStop(0.2, "#d9b77a"); gg.addColorStop(1, "#b88f52");
    ctx.fillStyle = gg; ctx.fillRect(-20, GROUND, W + 40, H - GROUND + 20);
    ctx.fillStyle = "rgba(0,0,0,.08)";
    var off = state === "over" ? 0 : (t * speed) % 28;
    for (var x = -off; x < W; x += 28) ctx.fillRect(x, GROUND + 18, 14, 4);
    ctx.fillStyle = "#8fd96b"; for (var gx2 = -off; gx2 < W; gx2 += 14) { ctx.beginPath(); ctx.moveTo(gx2, GROUND + 2); ctx.lineTo(gx2 + 4, GROUND - 6); ctx.lineTo(gx2 + 8, GROUND + 2); ctx.fill(); }
    // bird
    ctx.save(); ctx.translate(bird.x, bird.y); ctx.rotate(bird.rot);
    ctx.fillStyle = "rgba(0,0,0,.15)"; ctx.beginPath(); ctx.ellipse(2, 4, 17, 14, 0, 0, 7); ctx.fill();
    var bg = ctx.createRadialGradient(-5, -6, 2, 0, 0, 18); bg.addColorStop(0, "#ffe27a"); bg.addColorStop(1, "#f59f00");
    ctx.fillStyle = bg; ctx.beginPath(); ctx.ellipse(0, 0, 18, 15, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#fff4cf"; ctx.beginPath(); ctx.ellipse(2, 6, 10, 6, 0, 0, 7); ctx.fill();
    var wing = Math.sin(t / 2.2) * (state === "play" ? 6 : 3);
    ctx.fillStyle = "#f08c00"; ctx.beginPath(); ctx.ellipse(-7, 1 + wing * 0.4, 9, 5 + Math.abs(wing) * 0.3, -0.3, 0, 7); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(7, -5, 5.5, 0, 7); ctx.fill();
    ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(9, -5, 2.6, 0, 7); ctx.fill();
    ctx.fillStyle = "#e8590c"; ctx.beginPath(); ctx.moveTo(14, -1); ctx.lineTo(25, 2); ctx.lineTo(14, 6); ctx.closePath(); ctx.fill();
    ctx.restore();
    // score
    if (state !== "ready") {
      ctx.font = "800 54px 'Plus Jakarta Sans', system-ui, sans-serif"; ctx.textAlign = "center";
      ctx.lineWidth = 7; ctx.strokeStyle = "rgba(15,30,60,.55)"; ctx.strokeText(score, W / 2, 86);
      ctx.fillStyle = "#fff"; ctx.fillText(score, W / 2, 86);
    } else {
      ctx.fillStyle = "rgba(10,20,40,.55)"; rr(W / 2 - 130, 380, 260, 56, 16); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.font = "700 18px 'Plus Jakarta Sans', system-ui, sans-serif"; ctx.textAlign = "center";
      ctx.fillText("Tap or press Space to fly", W / 2, 414);
    }
    if (flash > 0) { ctx.fillStyle = "rgba(255,255,255," + flash + ")"; ctx.fillRect(-20, -20, W + 40, H + 40); flash -= 0.08; }
    ctx.restore();
  }
  function loop(now) {
    var dt = Math.min((now - (last || now)) / 16.67, 2.5); last = now;
    if (!document.hidden) update(dt);
    draw();
    requestAnimationFrame(loop);
  }
  canvas.addEventListener("pointerdown", function (e) { e.preventDefault(); flap(); });
  window.addEventListener("keydown", function (e) {
    if (GK.overlayOpen()) return;
    if ((e.key === " " || e.key === "ArrowUp" || e.key === "w") && GK.isPlaying()) { e.preventDefault(); flap(); }
  });
  GK.onRestart(reset);
  window.__sky = { tick: function (n) { for (var i = 0; i < n; i++) update(1); draw(); },  state: function () { var nx = cols.filter(function (c) { return c.x + c.w > bird.x - 15; })[0]; return { state: state, score: score, y: bird.y, vy: bird.vy, cols: cols.length, gap: nx ? nx.top + nx.gap / 2 : 280 }; }, flap: flap };
  reset();
  requestAnimationFrame(loop);
})();
