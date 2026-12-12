/* Brick Breaker */
(function () {
  "use strict";
  var W = 480, H = 620, COLS = 10, BW = 42, BH = 18, BX = 30, BY = 80;
  var COLORS = ["#ff6b6b", "#ff922b", "#fcc419", "#51cf66", "#22b8cf", "#5c7cfa", "#cc5de8"];
  var LEVELS = [
    ["..........", "1111111111", "2222222222", "3333333333", "4444444444", "5555555555"],
    ["1........1", "21......12", "321....123", "4321..1234", "5432112345", "6666666666"],
    ["..SSSSSS..", ".S666666S.", "S55555555S", "S44444444S", ".S333333S.", "..222222.."],
    ["1.2.3.4.5.", ".1.2.3.4.5", "6.6.6.6.6.", ".S.S.S.S.S", "5555555555", "4444444444", "3333333333"],
    ["SSSSSSSSSS", "6........6", "6.555555.6", "6.4....4.6", "6.4.33.4.6", "6.4....4.6", "6.555555.6", "6666666666"]
  ];
  var area = GK.area;
  area.innerHTML = '<div class="arc"><canvas aria-label="Brick Breaker game"></canvas></div>';
  var canvas = area.querySelector("canvas"), ctx = canvas.getContext("2d");
  GK.fitCanvas(canvas, W, H, 660);

  var pad, balls, bricks, drops, parts, score, lives, level, state, last = 0, keys = {}, wideT = 0;
  function reset() { score = 0; lives = 3; level = 0; loadLevel(); }
  function loadLevel() {
    bricks = [];
    LEVELS[level % LEVELS.length].forEach(function (row, r) {
      row.split("").forEach(function (ch, c) {
        if (ch === ".") return;
        var hp = ch === "S" ? 3 : 1, col = ch === "S" ? "#adb5bd" : COLORS[(+ch - 1) % COLORS.length];
        bricks.push({ x: BX + c * BW, y: BY + r * (BH + 4), w: BW - 4, h: BH, hp: hp, max: hp, col: col, steel: ch === "S" });
      });
    });
    pad = { x: W / 2, w: 96, y: H - 46 }; drops = []; parts = []; wideT = 0;
    serve(); stats();
  }
  function serve() { balls = [{ x: pad.x, y: pad.y - 12, vx: 0, vy: 0, r: 8, stuck: true }]; state = "ready"; }
  function launch() {
    if (state !== "ready") return;
    var sp = 6.2 + Math.min(level, 6) * 0.35;
    balls.forEach(function (b) { if (b.stuck) { b.stuck = false; var a = -Math.PI / 2 + (Math.random() - 0.5) * 0.6; b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; } });
    state = "play"; GK.hideOverlay();
  }
  function stats() { GK.stats({ Level: level + 1, Score: score, Lives: "❤".repeat(Math.max(lives, 0)) || "0", Best: Math.max(GK.best("score") || 0, score) }); }
  function burst(x, y, col, n) { for (var i = 0; i < n; i++) parts.push({ x: x, y: y, vx: (Math.random() - 0.5) * 6, vy: (Math.random() - 0.7) * 6, life: 1, col: col }); }
  function hitBrick(b, br) {
    br.hp--;
    if (br.hp <= 0) {
      score += br.steel ? 50 : 10 + level * 2; GK.sfx("score"); burst(br.x + br.w / 2, br.y + br.h / 2, br.col, 12);
      if (Math.random() < 0.14) drops.push({ x: br.x + br.w / 2, y: br.y, t: ["wide", "multi", "life", "slow"][Math.floor(Math.random() * 4)] });
    } else GK.sfx("click");
    stats();
  }
  function step(dt) {
    var kx = (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0);
    if (kx) pad.x += kx * 9 * dt;
    if (wideT > 0) { wideT -= dt; pad.w = 150; } else pad.w = 96;
    pad.x = Math.max(pad.w / 2, Math.min(W - pad.w / 2, pad.x));
    parts.forEach(function (p) { p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 0.25 * dt; p.life -= 0.03 * dt; });
    parts = parts.filter(function (p) { return p.life > 0; });
    if (state === "ready") { balls[0].x = pad.x; balls[0].y = pad.y - 12; return; }
    if (state !== "play") return;
    var sub = 3;
    for (var s = 0; s < sub; s++) balls.forEach(function (b) {
      b.x += b.vx * dt / sub; b.y += b.vy * dt / sub;
      if (b.x < b.r) { b.x = b.r; b.vx = Math.abs(b.vx); }
      if (b.x > W - b.r) { b.x = W - b.r; b.vx = -Math.abs(b.vx); }
      if (b.y < b.r + 40) { b.y = b.r + 40; b.vy = Math.abs(b.vy); }
      if (b.vy > 0 && b.y + b.r >= pad.y && b.y + b.r <= pad.y + 16 && Math.abs(b.x - pad.x) < pad.w / 2 + b.r) {
        var sp = Math.hypot(b.vx, b.vy), off = (b.x - pad.x) / (pad.w / 2), a = -Math.PI / 2 + off * 1.05;
        b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; b.y = pad.y - b.r; GK.sfx("move");
      }
      for (var i = 0; i < bricks.length; i++) {
        var br = bricks[i];
        if (br.hp <= 0) continue;
        var nx = Math.max(br.x, Math.min(b.x, br.x + br.w)), ny = Math.max(br.y, Math.min(b.y, br.y + br.h));
        var dx = b.x - nx, dy = b.y - ny;
        if (dx * dx + dy * dy < b.r * b.r) {
          if (Math.abs(dx) > Math.abs(dy)) { b.vx = dx > 0 ? Math.abs(b.vx) : -Math.abs(b.vx); }
          else { b.vy = dy > 0 ? Math.abs(b.vy) : -Math.abs(b.vy); }
          hitBrick(b, br); break;
        }
      }
    });
    bricks = bricks.filter(function (br) { return br.hp > 0; });
    balls = balls.filter(function (b) { return b.y < H + 20; });
    drops.forEach(function (d) {
      d.y += 2.6 * dt;
      if (d.y > pad.y - 8 && d.y < pad.y + 16 && Math.abs(d.x - pad.x) < pad.w / 2 + 10) {
        d.got = true; GK.sfx("score");
        if (d.t === "wide") wideT = 900;
        if (d.t === "life") lives = Math.min(lives + 1, 5);
        if (d.t === "slow") balls.forEach(function (b) { b.vx *= 0.75; b.vy *= 0.75; });
        if (d.t === "multi" && balls.length) { var b0 = balls[0]; [-0.5, 0.5].forEach(function (a) { var c = Math.cos(a), s = Math.sin(a); balls.push({ x: b0.x, y: b0.y, r: 8, vx: b0.vx * c - b0.vy * s, vy: b0.vx * s + b0.vy * c }); }); }
        stats();
      }
    });
    drops = drops.filter(function (d) { return !d.got && d.y < H; });
    if (!balls.length) {
      lives--; GK.sfx("bad"); stats();
      if (lives <= 0) return over();
      serve();
    }
    if (!bricks.some(function (b) { return !b.steel; })) {
      state = "won"; GK.sfx("win"); score += 100; stats();
      GK.overlay({ title: "Level " + (level + 1) + " cleared!", text: "Score " + score + ". Ready for the next wall?", buttons: [{ label: "Next level", onClick: function () { level++; loadLevel(); } }] });
    }
  }
  function over() {
    state = "over"; var b = GK.best("score", score); stats(); GK.sfx("lose");
    GK.overlay({ title: "Game over", text: "You reached level " + (level + 1) + " with " + score + " points" + (b.isNew && score ? " — a new best!" : "."),
      buttons: [{ label: "Play again", onClick: reset }] });
  }
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
  function draw() {
    var bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#1b1f45"); bg.addColorStop(0.6, "#11142e"); bg.addColorStop(1, "#080a18");
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    var glow = ctx.createRadialGradient(W / 2, 120, 10, W / 2, 120, W * 0.8); glow.addColorStop(0, "rgba(132,94,247,.22)"); glow.addColorStop(1, "rgba(132,94,247,0)");
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    // perspective floor grid
    ctx.strokeStyle = "rgba(116,143,252,.12)"; ctx.lineWidth = 1;
    var hz = H * 0.55;
    for (var gx = -6; gx <= 6; gx++) { ctx.beginPath(); ctx.moveTo(W / 2 + gx * 18, hz); ctx.lineTo(W / 2 + gx * 120, H); ctx.stroke(); }
    for (var gi = 0; gi < 9; gi++) { var gy = hz + Math.pow(gi / 8, 2) * (H - hz); ctx.beginPath(); ctx.moveTo(0, gy); ctx.lineTo(W, gy); ctx.stroke(); }
    var hb = ctx.createLinearGradient(0, 0, 0, 40); hb.addColorStop(0, "rgba(255,255,255,.09)"); hb.addColorStop(1, "rgba(255,255,255,.03)");
    ctx.fillStyle = hb; ctx.fillRect(0, 0, W, 40); ctx.fillStyle = "rgba(255,255,255,.08)"; ctx.fillRect(0, 40, W, 1);
    ctx.font = "700 14px 'Plus Jakarta Sans', system-ui, sans-serif"; ctx.textBaseline = "middle";
    ctx.fillStyle = "#c9d1ff"; ctx.textAlign = "left"; ctx.fillText("LEVEL " + (level + 1), 14, 20);
    ctx.textAlign = "center"; ctx.fillText(score, W / 2, 20);
    ctx.textAlign = "right"; ctx.fillStyle = "#ff6b8b"; ctx.fillText("❤".repeat(Math.max(lives, 0)), W - 14, 20);
    bricks.forEach(function (br) {
      var g = ctx.createLinearGradient(0, br.y, 0, br.y + br.h);
      g.addColorStop(0, br.col); g.addColorStop(1, shade(br.col));
      ctx.fillStyle = "rgba(0,0,0,.35)"; rr(br.x + 2, br.y + 4, br.w, br.h, 5); ctx.fill();
      ctx.fillStyle = g; rr(br.x, br.y, br.w, br.h, 5); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.4)"; rr(br.x + 3, br.y + 2, br.w - 6, 4, 2); ctx.fill();
      ctx.fillStyle = "rgba(0,0,0,.18)"; rr(br.x + 3, br.y + br.h - 4, br.w - 6, 2.5, 1.2); ctx.fill();
      if (br.steel) { ctx.fillStyle = "rgba(255,255,255,.5)"; [6, br.w - 6].forEach(function (ox) { ctx.beginPath(); ctx.arc(br.x + ox, br.y + br.h / 2, 1.6, 0, 7); ctx.fill(); }); }
      if (br.steel && br.hp < br.max) { ctx.strokeStyle = "rgba(0,0,0,.45)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(br.x + 10, br.y + 3); ctx.lineTo(br.x + 18, br.y + 10); ctx.lineTo(br.x + 14, br.y + 16); if (br.hp < 2) { ctx.moveTo(br.x + 28, br.y + 2); ctx.lineTo(br.x + 24, br.y + 12); } ctx.stroke(); }
    });
    drops.forEach(function (d) {
      var col = { wide: "#5c7cfa", multi: "#cc5de8", life: "#ff6b6b", slow: "#20c997" }[d.t];
      ctx.save(); ctx.shadowBlur = 14; ctx.shadowColor = col; ctx.fillStyle = col; rr(d.x - 16, d.y - 9, 32, 18, 9); ctx.fill(); ctx.restore();
      ctx.fillStyle = "rgba(255,255,255,.35)"; rr(d.x - 12, d.y - 7, 24, 5, 2.5); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.font = "800 11px 'Plus Jakarta Sans', sans-serif"; ctx.textAlign = "center";
      ctx.fillText({ wide: "↔", multi: "×3", life: "❤", slow: "◷" }[d.t], d.x, d.y + 1);
    });
    parts.forEach(function (p) { ctx.globalAlpha = Math.max(p.life, 0); ctx.fillStyle = p.col; ctx.fillRect(p.x - 2, p.y - 2, 4, 4); });
    ctx.globalAlpha = 1;
    var pg = ctx.createLinearGradient(0, pad.y, 0, pad.y + 14); pg.addColorStop(0, "#e7ecff"); pg.addColorStop(1, "#8da2fb");
    ctx.save(); ctx.shadowBlur = 22; ctx.shadowColor = "rgba(116,143,252,.9)";
    ctx.fillStyle = pg; rr(pad.x - pad.w / 2, pad.y, pad.w, 14, 7); ctx.fill(); ctx.restore();
    ctx.fillStyle = "#4263eb"; rr(pad.x - pad.w / 2 + 6, pad.y + 9, pad.w - 12, 3, 1.5); ctx.fill();
    ctx.fillStyle = "#ffd43b"; rr(pad.x - pad.w / 2 + 2, pad.y + 3, 6, 8, 3); ctx.fill(); rr(pad.x + pad.w / 2 - 8, pad.y + 3, 6, 8, 3); ctx.fill();
    balls.forEach(function (b) {
      var g = ctx.createRadialGradient(b.x - 3, b.y - 3, 1, b.x, b.y, b.r);
      g.addColorStop(0, "#ffffff"); g.addColorStop(1, "#c5d0ff");
      if (b.vx || b.vy) { var sp = Math.hypot(b.vx, b.vy) || 1; for (var t = 1; t <= 5; t++) { ctx.fillStyle = "rgba(197,208,255," + (0.18 - t * 0.03) + ")"; ctx.beginPath(); ctx.arc(b.x - b.vx / sp * t * 5, b.y - b.vy / sp * t * 5, b.r * (1 - t * 0.12), 0, 7); ctx.fill(); } }
      ctx.save(); ctx.shadowBlur = 16; ctx.shadowColor = "#fff"; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, 7); ctx.fill(); ctx.restore();
    });
    if (state === "ready") {
      ctx.fillStyle = "rgba(255,255,255,.85)"; ctx.font = "700 16px 'Plus Jakarta Sans', sans-serif"; ctx.textAlign = "center";
      ctx.fillText("Click, tap or press Space to launch", W / 2, H - 100);
    }
  }
  function shade(hex) { var n = parseInt(hex.slice(1), 16); var r = (n >> 16) * 0.7, g = ((n >> 8) & 255) * 0.7, b = (n & 255) * 0.7; return "rgb(" + (r | 0) + "," + (g | 0) + "," + (b | 0) + ")"; }
  function loop(now) { var dt = Math.min((now - (last || now)) / 16.67, 2.5); last = now; if (!document.hidden) step(dt); draw(); requestAnimationFrame(loop); }
  function toX(e) { var r = canvas.getBoundingClientRect(); return (e.clientX - r.left) / r.width * W; }
  canvas.addEventListener("pointermove", function (e) { if (state === "play" || state === "ready") pad.x = toX(e); });
  canvas.addEventListener("pointerdown", function (e) { pad.x = toX(e); launch(); });
  window.addEventListener("keydown", function (e) { if (GK.overlayOpen()) return; keys[e.key] = true; if (e.key === " " && GK.isPlaying()) launch(); });
  window.addEventListener("keyup", function (e) { keys[e.key] = false; });
  GK.onRestart(reset);
  window.__bb = { tick: function (n) { for (var i = 0; i < n; i++) step(1); draw(); },  state: function () { return { state: state, bricks: bricks.length, score: score, lives: lives, level: level, balls: balls.length }; },
    clear: function () { bricks = bricks.filter(function (b) { return b.steel; }); }, launch: launch };
  reset();
  requestAnimationFrame(loop);
})();
