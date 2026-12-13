/* Space Shooter */
(function () {
  "use strict";
  var W = 480, H = 640;
  var area = GK.area;
  var opt = GK.options([
    { k: "level", label: "Difficulty", o: [["easy", "Easy"], ["normal", "Normal"], ["hard", "Hard"]], d: "normal", restart: true },
    { k: "fire", label: "Firing", o: [["auto", "Automatic"], ["hand", "Hold Space or the button"]], d: "auto" },
    { k: "ship", label: "Ship", o: [["blue", "Blue", "#3f6fa8"], ["red", "Red", "#b5413a"], ["green", "Green", "#4d8a57"]], d: "blue" },
    { k: "shake", label: "Screen shake", t: "toggle", d: true }
  ]);
  var LV = { easy: [5, 0.75, 1.5], normal: [3, 1, 1], hard: [2, 1.25, 0.65] }, shake = 0, held = false;
  var SHIP = { blue: ["#3f6fa8", "#dfe8f2", "#1d3557"], red: ["#a83a34", "#f2e2da", "#4f1a17"], green: ["#467f50", "#e2eede", "#1c3b24"] };
  area.innerHTML = '<div class="arc"><div class="bd-bar"><span class="seg2"></span></div><canvas aria-label="Space Shooter game"></canvas></div>';
  GK.quick(area.querySelector(".seg2"), "level"); GK.realtime(function () { return state === "play"; });
  var canvas = area.querySelector("canvas"), ctx = canvas.getContext("2d");
  GK.fitCanvas(canvas, W, H, 680);

  var stars = [], planetY = 0;
  for (var i = 0; i < 90; i++) stars.push({ x: Math.random() * W, y: Math.random() * H, z: 0.3 + Math.random() * 1.4 });
  var ship, shots, foes, bombs, parts, drops, score, lives, wave, state, last = 0, keys = {}, fireT = 0, spawnQ = [], inv = 0, power = 0, shield = 0, pointer = null;

  function reset() {
    ship = { x: W / 2, y: H - 80 }; shots = []; foes = []; bombs = []; parts = []; drops = [];
    spawnQ = []; shake = 0; score = 0; lives = LV[opt("level")][0]; wave = 0; inv = 0; power = 0; shield = 0; state = "ready"; stats();
  }
  function key() { return "score-" + opt("level"); }
  function stats() { GK.stats({ Wave: wave || 1, Score: score, Lives: lives, Best: Math.max(GK.best(key()) || 0, score) }); }
  function start() { if (state === "ready") { state = "play"; GK.hideOverlay(); nextWave(); } }
  function nextWave() {
    wave++; stats();
    var n = 6 + wave * 2, kinds = wave < 3 ? ["a"] : wave < 5 ? ["a", "b"] : ["a", "b", "c"];
    for (var i = 0; i < n; i++) spawnQ.push({ t: i * Math.max(18, 40 - wave * 2), k: kinds[i % kinds.length] });
    if (wave % 4 === 0) spawnQ.push({ t: n * 30, k: "boss" });
  }
  function spawn(k) {
    var x = 40 + Math.random() * (W - 80);
    var f = { k: k, x: x, y: -30, t: 0, hp: 1, r: 16, base: x, cd: 60 + Math.random() * 90 };
    if (k === "b") { f.hp = 2; f.r = 18; }
    if (k === "c") { f.hp = 3; f.r = 20; }
    if (k === "boss") { f.hp = 30 + wave * 4; f.max = f.hp; f.r = 44; f.x = W / 2; f.base = W / 2; }
    if (opt("level") === "hard") f.hp = Math.ceil(f.hp * 1.4); if (f.max) f.max = f.hp; f.cd *= LV[opt("level")][2];
    foes.push(f);
  }
  function boom(x, y, col, n) { for (var i = 0; i < n; i++) { var a = Math.random() * 7, s = Math.random() * 4 + 1; parts.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 1, col: col }); } }
  function hurt() {
    if (inv > 0) return;
    if (shield > 0) { shield = 0; inv = 60; GK.sfx("bad"); return; }
    lives--; inv = 120; power = 0; GK.sfx("boom"); if (opt("shake") && !GK.calm()) shake = 12; boom(ship.x, ship.y, "#8ab4ff", 30); stats();
    if (lives <= 0) over();
  }
  function over() {
    state = "over"; var b = GK.best(key(), score); stats(); GK.sfx("lose");
    setTimeout(function () {
      GK.overlay({ title: "Your ship is lost", text: (b.isNew && score ? "That is your best so far." : ""), stats: [["Score", score], ["Wave", wave], ["Best", b.best]], buttons: [{ label: "Play again", onClick: function () { reset(); start(); } }] });
    }, 700);
  }
  function step(dt) {
    stars.forEach(function (s) { s.y += s.z * (state === "play" ? 2 : 0.6) * dt; if (s.y > H) { s.y = 0; s.x = Math.random() * W; } });
    parts.forEach(function (p) { p.x += p.vx * dt; p.y += p.vy * dt; p.life -= 0.025 * dt; });
    parts = parts.filter(function (p) { return p.life > 0; });
    if (state !== "play") return;
    var kx = (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0), ky = (keys.ArrowDown || keys.s ? 1 : 0) - (keys.ArrowUp || keys.w ? 1 : 0);
    ship.x += kx * 6 * dt; ship.y += ky * 6 * dt;
    if (pointer) { ship.x += (pointer.x - ship.x) * Math.min(0.3 * dt, 1); ship.y += (pointer.y - 50 - ship.y) * Math.min(0.3 * dt, 1); }
    ship.x = Math.max(20, Math.min(W - 20, ship.x)); ship.y = Math.max(H * 0.45, Math.min(H - 30, ship.y));
    if (inv > 0) inv -= dt;
    if (power > 0) power -= dt;
    fireT -= dt;
    if (fireT <= 0 && (opt("fire") === "auto" || held || keys[" "])) {
      fireT = 11;
      if (power > 0) { shots.push({ x: ship.x - 10, y: ship.y - 14, vx: -0.6 }, { x: ship.x, y: ship.y - 20, vx: 0 }, { x: ship.x + 10, y: ship.y - 14, vx: 0.6 }); }
      else shots.push({ x: ship.x, y: ship.y - 20, vx: 0 });
      GK.sfx("shoot");
    }
    shots.forEach(function (s) { s.y -= 11 * dt; s.x += s.vx * dt; });
    shots = shots.filter(function (s) { return s.y > -20 && !s.dead; });
    spawnQ.forEach(function (q) { q.t -= dt; if (q.t <= 0 && !q.done) { q.done = true; spawn(q.k); } });
    spawnQ = spawnQ.filter(function (q) { return !q.done; });
    foes.forEach(function (f) {
      f.t += dt;
      if (f.k === "a") { f.y += 1.6 * dt; f.x = f.base + Math.sin(f.t / 30) * 40; }
      else if (f.k === "b") { f.y += 1.2 * dt; f.x = f.base + Math.sin(f.t / 20) * 90; }
      else if (f.k === "c") { f.y += f.y < 160 ? 1.5 * dt : 0.35 * dt; f.x += (ship.x - f.x) * 0.006 * dt; }
      else { if (f.y < 110) f.y += 1 * dt; f.x = W / 2 + Math.sin(f.t / 60) * 150; }
      f.x = Math.max(f.r, Math.min(W - f.r, f.x));
      f.cd -= dt;
      if (f.cd <= 0 && f.y > 0 && f.k !== "a") {
        f.cd = (f.k === "boss" ? 28 : 110 + Math.random() * 80) * LV[opt("level")][2];
        var a = Math.atan2(ship.y - f.y, ship.x - f.x), sp = (3.4 + wave * 0.1) * LV[opt("level")][1];
        if (f.k === "boss") [-0.35, 0, 0.35].forEach(function (o) { bombs.push({ x: f.x, y: f.y + 30, vx: Math.cos(a + o) * sp, vy: Math.sin(a + o) * sp }); });
        else bombs.push({ x: f.x, y: f.y + 10, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp });
      }
      shots.forEach(function (s) {
        if (!s.dead && Math.abs(s.x - f.x) < f.r && Math.abs(s.y - f.y) < f.r) {
          s.dead = true; f.hp--; boom(s.x, s.y, "#ffd43b", 3);
          if (f.hp <= 0) {
            f.dead = true; score += f.k === "boss" ? 500 : f.k === "c" ? 60 : f.k === "b" ? 30 : 15; stats();
            GK.sfx("boom"); boom(f.x, f.y, f.k === "boss" ? "#ff6b6b" : "#ffa94d", f.k === "boss" ? 70 : 20);
            if (Math.random() < (f.k === "boss" ? 1 : 0.08)) drops.push({ x: f.x, y: f.y, t: Math.random() < 0.5 ? "power" : "shield" });
          }
        }
      });
      if (!f.dead && Math.hypot(f.x - ship.x, f.y - ship.y) < f.r + 14) { if (f.k !== "boss") { f.dead = true; boom(f.x, f.y, "#ffa94d", 20); } hurt(); }
      if (f.y > H + 40) f.dead = true;
    });
    foes = foes.filter(function (f) { return !f.dead; });
    bombs.forEach(function (b) { b.x += b.vx * dt; b.y += b.vy * dt; if (Math.hypot(b.x - ship.x, b.y - ship.y) < 13) { b.dead = true; hurt(); } });
    bombs = bombs.filter(function (b) { return !b.dead && b.y < H + 10 && b.y > -10 && b.x > -10 && b.x < W + 10; });
    drops.forEach(function (d) { d.y += 2 * dt; if (Math.hypot(d.x - ship.x, d.y - ship.y) < 26) { d.got = true; GK.sfx("score"); if (d.t === "power") power = 600; else shield = 1; } });
    drops = drops.filter(function (d) { return !d.got && d.y < H + 20; });
    if (state === "play" && !foes.length && !spawnQ.length) { score += wave * 50; nextWave(); GK.toast("Wave " + wave); }
  }
  function drawShip(x, y) {
    ctx.save(); ctx.translate(x, y);
    var fl = 8 + Math.random() * 8;
    var g = ctx.createLinearGradient(0, 10, 0, 18 + fl); g.addColorStop(0, "#ffd43b"); g.addColorStop(1, "rgba(255,107,107,0)");
    ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(-6, 12); ctx.lineTo(0, 16 + fl); ctx.lineTo(6, 12); ctx.fill();
    var body = ctx.createLinearGradient(-18, 0, 18, 0); var sc = SHIP[opt("ship")]; body.addColorStop(0, sc[0]); body.addColorStop(0.5, sc[1]); body.addColorStop(1, sc[0]);
    ctx.fillStyle = body; ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(8, -4); ctx.lineTo(20, 10); ctx.lineTo(8, 12); ctx.lineTo(-8, 12); ctx.lineTo(-20, 10); ctx.lineTo(-8, -4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = sc[2]; ctx.beginPath(); ctx.ellipse(0, -4, 4, 8, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "#74c0fc"; ctx.beginPath(); ctx.ellipse(-1, -6, 1.6, 4, 0, 0, 7); ctx.fill();
    ctx.restore();
  }
  function drawFoe(f) {
    ctx.save(); ctx.translate(f.x, f.y);
    if (f.k === "boss") {
      var g = ctx.createRadialGradient(0, -10, 5, 0, 0, 50); g.addColorStop(0, "#d98a6a"); g.addColorStop(1, "#5e2f2a");
      ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 50, 26, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#ffe066"; for (var i = -2; i <= 2; i++) { ctx.beginPath(); ctx.arc(i * 18, 6, 4, 0, 7); ctx.fill(); }
      ctx.fillStyle = "rgba(255,255,255,.7)"; ctx.beginPath(); ctx.ellipse(0, -12, 18, 10, 0, Math.PI, 0); ctx.fill();
      ctx.restore();
      ctx.fillStyle = "rgba(255,255,255,.15)"; ctx.fillRect(W / 2 - 100, 50, 200, 6);
      ctx.fillStyle = "#ff6b6b"; ctx.fillRect(W / 2 - 100, 50, 200 * f.hp / f.max, 6);
      return;
    }
    var col = { a: ["#d97a6c", "#8f2f27", "#f9e3de"], b: ["#e0b070", "#a05a1c", "#fbf0df"], c: ["#9db7a5", "#3f6650", "#eef5ee"] }[f.k];
    var r = f.r, wob = Math.sin(f.t * 0.12) * 0.12;
    ctx.rotate(wob);
    // engine glow (they fly downward: engines at the top)
    var eg = ctx.createRadialGradient(0, -r * 0.9, 1, 0, -r * 0.9, r * 0.9); eg.addColorStop(0, "rgba(255,255,255,.55)"); eg.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = eg; ctx.beginPath(); ctx.arc(0, -r * 0.9, r * 0.9, 0, 7); ctx.fill();
    // wings
    var wg = ctx.createLinearGradient(-r * 1.3, 0, r * 1.3, 0); wg.addColorStop(0, col[1]); wg.addColorStop(0.5, col[0]); wg.addColorStop(1, col[1]);
    ctx.fillStyle = wg; ctx.beginPath();
    ctx.moveTo(-r * 1.25, -r * 0.55); ctx.lineTo(-r * 0.35, -r * 0.2); ctx.lineTo(-r * 0.3, r * 0.45); ctx.lineTo(-r * 1.0, r * 0.25); ctx.closePath();
    ctx.moveTo(r * 1.25, -r * 0.55); ctx.lineTo(r * 0.35, -r * 0.2); ctx.lineTo(r * 0.3, r * 0.45); ctx.lineTo(r * 1.0, r * 0.25); ctx.closePath(); ctx.fill();
    // hull
    var hg = ctx.createLinearGradient(0, -r, 0, r); hg.addColorStop(0, col[1]); hg.addColorStop(0.55, col[0]); hg.addColorStop(1, col[1]);
    ctx.fillStyle = hg; ctx.beginPath(); ctx.moveTo(0, r * 1.05); ctx.bezierCurveTo(r * 0.55, r * 0.6, r * 0.6, -r * 0.6, 0, -r * 0.85);
    ctx.bezierCurveTo(-r * 0.6, -r * 0.6, -r * 0.55, r * 0.6, 0, r * 1.05); ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,.25)"; ctx.lineWidth = 1.2; ctx.stroke();
    // cockpit
    var cg = ctx.createRadialGradient(-2, r * 0.05, 1, 0, r * 0.2, r * 0.42); cg.addColorStop(0, col[2]); cg.addColorStop(0.5, "#22b8cf"); cg.addColorStop(1, "#0b3d4f");
    ctx.fillStyle = cg; ctx.beginPath(); ctx.ellipse(0, r * 0.2, r * 0.26, r * 0.4, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.75)"; ctx.beginPath(); ctx.ellipse(-r * 0.08, r * 0.05, r * 0.06, r * 0.14, 0, 0, 7); ctx.fill();
    // wing lights
    ctx.fillStyle = (Math.floor(f.t / 12) % 2) ? "#fff" : col[2];
    ctx.beginPath(); ctx.arc(-r * 1.05, -r * 0.35, 1.8, 0, 7); ctx.arc(r * 1.05, -r * 0.35, 1.8, 0, 7); ctx.fill();
    if (f.hp > 1) { ctx.strokeStyle = "rgba(255,255,255,.35)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(0, 0, r * 1.35, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke(); }
    ctx.restore();
  }
  function draw() {
    ctx.save(); if (shake > 0.3) { ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake); shake *= 0.9; }
    var bg = ctx.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, "#07090f"); bg.addColorStop(1, "#141b26");
    ctx.fillStyle = bg; ctx.fillRect(-10, -10, W + 20, H + 20);
    var neb = ctx.createRadialGradient(110, 210, 10, 110, 210, 260); neb.addColorStop(0, "rgba(90,130,150,.16)"); neb.addColorStop(1, "rgba(90,130,150,0)");
    ctx.fillStyle = neb; ctx.fillRect(0, 0, W, H);
    var py = 120 + ((planetY += 0.02) % (H + 260)) - 130;
    var pg = ctx.createRadialGradient(W - 90, py - 14, 6, W - 70, py, 58); pg.addColorStop(0, "#e9cfa6"); pg.addColorStop(0.5, "#b0744a"); pg.addColorStop(1, "#3c2217");
    ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(W - 70, py, 50, 0, 7); ctx.fill();
    ctx.strokeStyle = "rgba(255,216,168,.45)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.ellipse(W - 70, py, 84, 15, -0.35, 0, 7); ctx.stroke();
    stars.forEach(function (s) { ctx.fillStyle = "rgba(255,255,255," + (0.25 + s.z * 0.45) + ")"; ctx.fillRect(s.x, s.y, s.z * 1.6, s.z * 1.6); });
    ctx.save(); ctx.shadowBlur = 12; ctx.shadowColor = "#ffd43b";
    shots.forEach(function (s) { var sg = ctx.createLinearGradient(0, s.y - 10, 0, s.y + 8); sg.addColorStop(0, "#fff"); sg.addColorStop(1, "rgba(255,212,59,.2)");
      ctx.fillStyle = sg; ctx.beginPath(); ctx.roundRect(s.x - 2.2, s.y - 10, 4.4, 18, 2.2); ctx.fill(); });
    ctx.shadowColor = "#ff6b6b";
    bombs.forEach(function (b) { var bg2 = ctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, 7); bg2.addColorStop(0, "#fff"); bg2.addColorStop(0.4, "#ff8787"); bg2.addColorStop(1, "rgba(255,107,107,0)");
      ctx.fillStyle = bg2; ctx.beginPath(); ctx.arc(b.x, b.y, 7, 0, 7); ctx.fill(); });
    ctx.restore();
    foes.forEach(drawFoe);
    drops.forEach(function (d) {
      var dc = d.t === "power" ? ["#fff3bf", "#f59f00"] : ["#d0ebff", "#1c7ed6"];
      var dg = ctx.createRadialGradient(d.x - 4, d.y - 5, 1, d.x, d.y, 14); dg.addColorStop(0, dc[0]); dg.addColorStop(1, dc[1]);
      ctx.save(); ctx.fillStyle = dg; ctx.beginPath(); ctx.arc(d.x, d.y, 13, 0, 7); ctx.fill(); ctx.restore();
      ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.arc(d.x, d.y, 13, 0, 7); ctx.stroke();
      ctx.fillStyle = "#1b1b1b"; ctx.font = "800 12px 'Source Sans 3', sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(d.t === "power" ? "P" : "S", d.x, d.y + 1);
    });
    parts.forEach(function (p) { ctx.globalAlpha = Math.max(p.life, 0); ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, 2.4, 0, 7); ctx.fill(); });
    ctx.globalAlpha = 1;
    if (state !== "over" && !(inv > 0 && Math.floor(inv / 6) % 2)) drawShip(ship.x, ship.y);
    if (shield > 0 && state === "play") { ctx.strokeStyle = "rgba(77,171,247,.8)"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(ship.x, ship.y, 28, 0, 7); ctx.stroke(); }
    ctx.font = "700 14px 'Source Sans 3', sans-serif"; ctx.textBaseline = "middle"; ctx.fillStyle = "#dbe4ff";
    ctx.textAlign = "left"; ctx.fillText("Wave " + (wave || 1), 14, 22);
    ctx.textAlign = "right"; ctx.fillText(score, W - 14, 22);
    ctx.textAlign = "left"; for (var i = 0; i < lives; i++) { ctx.save(); ctx.translate(20 + i * 22, H - 18); ctx.scale(0.4, 0.4); drawShipStatic(); ctx.restore(); }
    ctx.restore();
    if (state === "ready") {
      ctx.fillStyle = "rgba(12,15,22,.8)"; ctx.beginPath(); ctx.roundRect(W / 2 - 150, H / 2 - 44, 300, 88, 18); ctx.fill();
      ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = "800 22px 'Source Sans 3', sans-serif"; ctx.fillText("Space Shooter", W / 2, H / 2 - 12);
      ctx.font = "600 14px 'Source Sans 3', sans-serif"; ctx.fillStyle = "#cfd3da"; ctx.fillText("Tap, click or press Space to start", W / 2, H / 2 + 18);
    }
  }
  function drawShipStatic() { ctx.fillStyle = "#c5d0ff"; ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(8, -4); ctx.lineTo(20, 10); ctx.lineTo(8, 12); ctx.lineTo(-8, 12); ctx.lineTo(-20, 10); ctx.lineTo(-8, -4); ctx.closePath(); ctx.fill(); }
  function loop(now) { var dt = Math.min((now - (last || now)) / 16.67, 2.5); last = now; if (GK.running()) step(dt); draw(); requestAnimationFrame(loop); }
  function toP(e) { var r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; }
  canvas.addEventListener("pointerdown", function (e) { start(); held = true; pointer = toP(e); });
  window.addEventListener("pointerup", function () { held = false; }); window.addEventListener("blur", function () { held = false; keys = {}; });
  canvas.addEventListener("pointermove", function (e) { if (e.pointerType !== "mouse" || e.buttons || state === "play") pointer = toP(e); });
  canvas.addEventListener("pointerleave", function () { pointer = null; });
  window.addEventListener("keydown", function (e) { if (GK.overlayOpen()) return; keys[e.key] = true; if (e.key !== " ") pointer = null; if (/Arrow| /.test(e.key) && GK.isPlaying()) e.preventDefault(); if (e.key === " " && GK.isPlaying()) start(); });
  window.addEventListener("keyup", function (e) { keys[e.key] = false; });
  GK.onRestart(function () { reset(); });
  window.__ss = { tick: function (n) { for (var i = 0; i < n; i++) step(1); draw(); },  state: function () { return { state: state, wave: wave, score: score, lives: lives, foes: foes.length }; }, start: start };
  reset();
  requestAnimationFrame(loop);
})();
