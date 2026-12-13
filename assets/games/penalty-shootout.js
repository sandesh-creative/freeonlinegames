/* Penalty Shootout: place it, time it, then go in goal yourself */
(function () {
  "use strict";
  var W = 720, H = 480, GL = 130, GR = 590, GT = 92, GB = 300, BX = 360, BY = 428;
  var KIT = { red: "#b8382f", blue: "#2d64a0", green: "#3d7d4d", yellow: "#dba52b" }, KEEP = { easy: [0.34, 46], medium: [0.55, 56], hard: [0.72, 64] }; // how often the keeper reads the shot, reach
  var area = GK.area;
  function isAI() { return opt("mode") === "ai"; }
  var opt = GK.options([
    { k: "mode", label: "Opponent", o: [["ai", "Computer"], ["2p", "Two players"]], d: "ai", restart: true, redraw: true },
    { k: "level", label: "Level", o: [["easy", "Easy"], ["medium", "Medium"], ["hard", "Hard"]], d: "medium", restart: true, when: isAI },
    { k: "shots", label: "Shots each", o: [[3, "3"], [5, "5"], [10, "10"]], d: 5, restart: true },
    { k: "kit", label: "Your kit", o: Object.keys(KIT).map(function (k) { return [k, k[0].toUpperCase() + k.slice(1), KIT[k]]; }), d: "red" }
  ]);
  area.innerHTML = '<div class="arc"><div class="bd-bar"><span class="seg2"></span><span class="seg2"></span></div><canvas aria-label="Penalty Shootout"></canvas></div>';
  GK.quick(area.querySelectorAll(".seg2")[0], "mode"); GK.quick(area.querySelectorAll(".seg2")[1], "level"); GK.realtime(function () { return state === "power" || state === "fly"; });
  var canvas = area.querySelector("canvas"), ctx = canvas.getContext("2d"); GK.fitCanvas(canvas, W, H, 560);
  var res, turn, state, aim, needle, nd, ball, from, to, ft, fdur, keep, kt, msg, net, hover, crowd = [], last = 0, waitT, human, streak;
  var rnd = GK.rng(11); for (var i = 0; i < 300; i++) crowd.push([(i % 60) * 12.2 + (Math.floor(i / 60) % 2) * 6 + rnd() * 4, 8 + Math.floor(i / 60) * 16 + rnd() * 3, ["#c7a98a", "#8d6a4c", "#e0c4a2", "#6b4b34"][Math.floor(rnd() * 4)], ["#b8382f", "#d9d3c4", "#2d64a0", "#8a5a3a", "#4f6f52", "#3a3f45"][Math.floor(rnd() * 6)]]);
  function reset() { GK.cancelLater(); area.querySelectorAll(".seg2")[1].hidden = !isAI(); res = [[], []]; turn = 0; streak = 0; msg = ""; prepare(); stats(); }
  function shooterHuman() { return !isAI() || turn === 0; }
  function prepare() { ball = { x: BX, y: BY, s: 1 }; keep = { x: BX, y: 236, tx: BX, ty: 236, dive: 0 }; kt = 0; net = 0; aim = null; needle = 0; nd = 1; waitT = 0; state = shooterHuman() ? "aim" : "wait"; hover = { x: BX, y: 190 }; stats(); }
  function goals(p) { return res[p].filter(Boolean).length; }
  function names() { return isAI() ? ["You", "Computer"] : ["Player 1", "Player 2"]; }
  function stats() { var o = {}, n = names(); o[n[0]] = goals(0) + " of " + res[0].length; o[n[1]] = goals(1) + " of " + res[1].length; o.Round = Math.min(res[turn].length + 1, 99); GK.stats(o); }
  function strike(x, y, q) { // q: 0 perfect timing, 1 poor
    var miss = q > 0.55 ? (q - 0.55) * 150 : 0, a = Math.random() * 6.28; to = { x: x + Math.cos(a) * miss, y: Math.min(GB - 12, y - Math.abs(Math.sin(a)) * miss) }; from = { x: BX, y: BY }; ft = 0; fdur = 26 + q * 12; state = "fly"; GK.sfx("hit");
    human = isAI() ? turn === 1 : true; if (human) fdur += isAI() ? { easy: 34, medium: 24, hard: 15 }[opt("level")] : 30;
    if (!human) { var K = KEEP[opt("level")]; if (Math.random() < K[0] + q * 0.2) { keep.tx = to.x + (Math.random() - 0.5) * 40; keep.ty = to.y + (Math.random() - 0.5) * 30; } else { keep.tx = GL + 40 + Math.random() * (GR - GL - 80); keep.ty = GT + 50 + Math.random() * 130; } }
  }
  function land() {
    var inside = to.x > GL + 8 && to.x < GR - 8 && to.y > GT + 8, post = !inside && to.x > GL - 12 && to.x < GR + 12 && to.y > GT - 12, reach = human ? (isAI() ? 52 : 50) : KEEP[opt("level")][1], saved = inside && Math.hypot(keep.x - to.x, (keep.y - to.y) * 0.8) < reach, goal = inside && !saved;
    res[turn].push(goal); msg = goal ? "Goal" : saved ? "Saved" : post ? "Off the post" : "Wide"; if (goal) net = 1; var good = isAI() ? (turn === 0) === goal : goal; GK.sfx(good ? "score" : "bad"); state = "after"; ball.out = !goal; ball.vx = goal ? 0 : saved ? (to.x - keep.x) * 0.12 || 2 : (to.x - BX) * 0.02; ball.vy = goal ? 0 : 2; stats();
    GK.later(function () { var w = decided(); if (w !== null) return finish(w); turn = 1 - turn; msg = ""; prepare(); }, 1500);
  }
  function decided() { // same rule as in a real shootout: stop as soon as one side cannot catch up, then sudden death
    var n = opt("shots"), a = goals(0), b = goals(1), la = Math.max(0, n - res[0].length), lb = Math.max(0, n - res[1].length);
    if (res[0].length <= n && res[1].length <= n) { if (a > b + lb) return 0; if (b > a + la) return 1; if (la || lb) return null; }
    return res[0].length === res[1].length && a !== b ? (a > b ? 0 : 1) : null;
  }
  function finish(w) {
    state = "over"; var won = isAI() ? w === 0 : true, k = opt("level"), run = GK.store("pk:run") || {}; if (isAI()) { run[k] = won ? (run[k] || 0) + 1 : 0; GK.store("pk:run", run); if (won) GK.best("streak-" + k, run[k]); } GK.sfx(won ? "win" : "lose");
    GK.overlay({ title: isAI() ? (won ? "You won the shootout" : "The computer won") : names()[w] + " wins", stats: [[names()[0], goals(0)], [names()[1], goals(1)]].concat(isAI() ? [["Wins in a row", run[k]]] : []), buttons: [{ label: "Play again", onClick: reset }] });
  }
  function click(p) {
    if (state === "aim") { aim = { x: Math.max(GL + 14, Math.min(GR - 14, p.x)), y: Math.max(GT + 14, Math.min(GB - 16, p.y)) }; needle = -1; nd = 1; state = "power"; GK.sfx("click"); }
    else if (state === "power") { var corner = Math.abs(aim.x - BX) / 230 * 0.14; strike(aim.x, aim.y, Math.min(1, Math.abs(needle) + corner)); }
    else if (state === "fly" && human) { keep.tx = p.x; keep.ty = p.y; }
  }
  function step(dt) {
    net *= Math.pow(0.94, dt); kt += dt;
    if (state === "wait") { waitT += dt; if (waitT > 55) { var sx = Math.random() < 0.5 ? -1 : 1; strike(BX + sx * (60 + Math.random() * 145), GT + 30 + Math.random() * 160, Math.random() * { easy: 0.75, medium: 0.6, hard: 0.5 }[opt("level")]); } }
    if (state === "power") { needle += nd * 0.034 * dt; if (Math.abs(needle) > 1) { needle = Math.sign(needle); nd = -nd; } }
    if (state === "fly") {
      ft += dt; var u = Math.min(1, ft / fdur), e = u; ball.x = from.x + (to.x - from.x) * e; ball.y = from.y + (to.y - from.y) * e - Math.sin(u * Math.PI) * 26; ball.s = 1 - 0.52 * e; ball.a = ft * 0.2;
      if (human) { var kx = (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0), ky = (keys.ArrowDown || keys.s ? 1 : 0) - (keys.ArrowUp || keys.w ? 1 : 0); if (kx || ky) { keep.tx = keep.x + kx * 60; keep.ty = keep.y + ky * 60; } }
      if (ft > (human ? 3 : 9)) { var dx = keep.tx - keep.x, dy = keep.ty - keep.y, d = Math.hypot(dx, dy) || 1, sp = (human ? 7.2 : 11) * dt, m = Math.min(sp, d); keep.x = Math.max(GL + 22, Math.min(GR - 22, keep.x + dx / d * m)); keep.y = Math.max(GT + 22, Math.min(GB - 40, keep.y + dy / d * m)); }
      if (u >= 1) land();
    }
    if (state === "after") { if (ball.out) { ball.x += ball.vx * dt; ball.y += ball.vy * dt; ball.vy += 0.1 * dt; if (ball.y > GB + 30) { ball.y = GB + 30; ball.vy = 0; ball.vx *= 0.95; } } else if (ball.y < GB - 10) ball.y += 3 * dt; }
    if (state === "aim" || state === "power" || state === "wait") { keep.x = BX + Math.sin(kt / 34) * 24; }
  }
  function drawKeeper() {
    var lean = Math.max(-1.15, Math.min(1.15, (keep.x - BX) / 130)), moving = state === "fly" || state === "after", col = isAI() ? (turn === 1 ? KIT[opt("kit")] : "#3a3a38") : turn === 1 ? KIT[opt("kit")] : "#3a3a38"; ctx.save(); ctx.translate(keep.x, keep.y); if (moving) ctx.rotate(lean);
    ctx.lineCap = "round"; ctx.strokeStyle = "#2a2724"; ctx.lineWidth = 12; ctx.beginPath(); ctx.moveTo(-8, 24); ctx.lineTo(-12, 56); ctx.moveTo(8, 24); ctx.lineTo(12, 56); ctx.stroke(); ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(-19, -16, 38, 44, 10); ctx.fill();
    var up = moving ? 36 : 6; ctx.strokeStyle = col; ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(-15, -8); ctx.lineTo(-30, -8 - up); ctx.moveTo(15, -8); ctx.lineTo(30, -8 - up); ctx.stroke(); ctx.fillStyle = "#f0ede2"; [-1, 1].forEach(function (s) { ctx.beginPath(); ctx.arc(s * 31, -12 - up, 9, 0, 7); ctx.fill(); });
    ctx.fillStyle = "#c99a74"; ctx.beginPath(); ctx.arc(0, -28, 12, 0, 7); ctx.fill(); ctx.fillStyle = "#3b2a1d"; ctx.beginPath(); ctx.arc(0, -31, 12, Math.PI, 0); ctx.fill(); ctx.restore();
  }
  function draw() {
    ctx.fillStyle = "#39322b"; ctx.fillRect(0, 0, W, 190); crowd.forEach(function (c, i) { var b = state === "after" && msg === "Goal" ? Math.abs(Math.sin(kt / 6 + i)) * 5 : 0; ctx.fillStyle = c[3]; ctx.fillRect(c[0] - 5, c[1] + 7 - b, 11, 12); ctx.fillStyle = c[2]; ctx.beginPath(); ctx.arc(c[0], c[1] + 3 - b, 4.5, 0, 7); ctx.fill(); });
    ctx.fillStyle = "rgba(25,20,15,.35)"; ctx.fillRect(0, 0, W, 96); ctx.fillStyle = "#e9e3d4"; ctx.fillRect(0, 96, W, 30); ctx.fillStyle = "#4b6a52"; ctx.fillRect(0, 126, W, 4);
    for (var s = 0; s < 8; s++) { ctx.fillStyle = s % 2 ? "#5d9248" : "#669c50"; ctx.fillRect(0, 130 + s * s * 5.6, W, 130 + s * 14); } ctx.fillStyle = "#669c50";
    ctx.strokeStyle = "rgba(255,255,255,.85)"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(0, GB + 2); ctx.lineTo(W, GB + 2); ctx.moveTo(84, GB + 2); ctx.lineTo(36, 368); ctx.lineTo(684, 368); ctx.lineTo(636, GB + 2); ctx.stroke(); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(BX, BY + 13, 9, 4, 0, 0, 7); ctx.fill();
    ctx.fillStyle = "rgba(20,30,20,.25)"; ctx.fillRect(GL, GT, GR - GL, GB - GT); ctx.strokeStyle = "rgba(245,245,240,.5)"; ctx.lineWidth = 1.2; // net
    var bx = ball.x, by = ball.y; function bulge(x, y) { var d = Math.hypot(x - bx, y - by); return net * Math.max(0, 1 - d / 90) * 12; }
    for (var gx = GL; gx <= GR; gx += 18) { ctx.beginPath(); for (var gy = GT; gy <= GB; gy += 12) { ctx.lineTo(gx + (gx - BX) * -0.06, gy - bulge(gx, gy)); } ctx.stroke(); } for (gy = GT; gy <= GB; gy += 16) { ctx.beginPath(); for (gx = GL; gx <= GR; gx += 18) ctx.lineTo(gx + (gx - BX) * -0.06, gy - bulge(gx, gy)); ctx.stroke(); }
    ctx.strokeStyle = "#f7f5ee"; ctx.lineWidth = 9; ctx.lineJoin = "round"; ctx.beginPath(); ctx.moveTo(GL, GB + 4); ctx.lineTo(GL, GT); ctx.lineTo(GR, GT); ctx.lineTo(GR, GB + 4); ctx.stroke(); ctx.strokeStyle = "rgba(0,0,0,.15)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(GL + 4, GB + 4); ctx.lineTo(GL + 4, GT + 4); ctx.lineTo(GR - 4, GT + 4); ctx.stroke();
    var behind = state === "after" && msg === "Goal"; if (behind) drawB(); drawKeeper(); if (!behind) drawB();
    var tgt = state === "aim" ? hover : state === "power" ? aim : null; if (tgt) { ctx.strokeStyle = "#f2c94c"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(tgt.x, tgt.y, 15, 0, 7); ctx.moveTo(tgt.x - 22, tgt.y); ctx.lineTo(tgt.x - 8, tgt.y); ctx.moveTo(tgt.x + 8, tgt.y); ctx.lineTo(tgt.x + 22, tgt.y); ctx.moveTo(tgt.x, tgt.y - 22); ctx.lineTo(tgt.x, tgt.y - 8); ctx.moveTo(tgt.x, tgt.y + 8); ctx.lineTo(tgt.x, tgt.y + 22); ctx.stroke(); }
    if (state === "power") { var mx = BX - 130; ctx.fillStyle = "#26211b"; ctx.beginPath(); ctx.roundRect(mx - 5, 452, 270, 20, 5); ctx.fill(); [["#b8443a", 0, 260], ["#dba52b", 50, 160], ["#4c8a56", 92, 76]].forEach(function (z) { ctx.fillStyle = z[0]; ctx.fillRect(mx + z[1], 456, z[2], 12); }); ctx.fillStyle = "#fff"; ctx.fillRect(mx + 130 + needle * 127 - 2, 449, 5, 26); }
    var z = canvas.clientWidth < 480 ? 1.55 : 1; for (var p = 0; p < 2; p++) { ctx.save(); ctx.scale(z, z); var n = Math.max(opt("shots"), res[p].length), x0 = p ? W / z - 14 - Math.max(n * 17, 70) : 14; ctx.fillStyle = "rgba(26,22,18,.82)"; ctx.beginPath(); ctx.roundRect(x0 - 6, 8, Math.max(n * 17 + 8, 78), 44, 5); ctx.fill(); ctx.fillStyle = turn === p && state !== "over" ? "#f2c94c" : "#e8e1d2"; ctx.font = "600 14px 'Source Sans 3', sans-serif"; ctx.textAlign = "left"; ctx.textBaseline = "middle"; ctx.fillText(names()[p], x0, 22); for (var k = 0; k < n; k++) { ctx.fillStyle = k < res[p].length ? (res[p][k] ? "#57a862" : "#c24a3c") : "#5b544a"; ctx.beginPath(); ctx.arc(x0 + 6 + k * 17, 40, 5.5, 0, 7); ctx.fill(); } ctx.restore(); }
    var tip = msg || (state === "aim" ? (isAI() ? "Pick a spot in the goal" : names()[turn] + " shoots. " + names()[1 - turn] + " is in goal.") : state === "power" ? "Tap again when the marker is on green" : state === "wait" ? "Your turn in goal. Dive to the ball." : state === "fly" && human ? "Dive!" : "");
    if (tip) { var big = canvas.clientWidth < 480, fs = msg ? (big ? 42 : 30) : big ? 28 : 17, bh = fs + 20; ctx.font = (msg ? "700 " : "600 ") + fs + "px" + " 'Source Sans 3', sans-serif"; var tw = ctx.measureText(tip).width; ctx.fillStyle = "rgba(26,22,18,.82)"; ctx.beginPath(); ctx.roundRect(BX - tw / 2 - 18, 360 - bh / 2, tw + 36, bh, 7); ctx.fill(); ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.fillText(tip, BX, 361); }
  }
  function drawB() {
    var r = 15 * ball.s; ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.ellipse(ball.x, Math.max(ball.y + r, GB + 4 + (BY + 12 - GB) * Math.max(0, (ball.s - 0.48) / 0.52)), r, r * 0.3, 0, 0, 7); ctx.fill(); ctx.save(); ctx.translate(ball.x, ball.y); ctx.fillStyle = "#f8f6f0"; ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fill(); ctx.clip(); ctx.rotate(ball.a || 0); ctx.fillStyle = "#2b2826"; for (var i = 0; i < 6; i++) { var a = i * 1.2566; ctx.beginPath(); if (i === 5) ctx.arc(0, 0, r * 0.34, 0, 7); else ctx.arc(Math.cos(a) * r * 0.95, Math.sin(a) * r * 0.95, r * 0.3, 0, 7); ctx.fill(); } ctx.restore(); ctx.strokeStyle = "rgba(0,0,0,.35)"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(ball.x, ball.y, r, 0, 7); ctx.stroke();
  }
  function loop(now) { var dt = Math.min((now - (last || now)) / 16.67, 2.5); last = now; if (GK.running()) step(dt); draw(); requestAnimationFrame(loop); }
  var keys = {};
  function toP(e) { var r = canvas.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * W, y: (e.clientY - r.top) / r.height * H }; }
  function inGoal(p) { return { x: Math.max(GL + 14, Math.min(GR - 14, p.x)), y: Math.max(GT + 14, Math.min(GB - 16, p.y)) }; }
  canvas.addEventListener("pointerdown", function (e) { if (GK.running()) { e.preventDefault(); click(toP(e)); } });
  canvas.addEventListener("pointermove", function (e) { var p = toP(e); if (state === "aim") hover = inGoal(p); else if (state === "fly" && human) { keep.tx = p.x; keep.ty = p.y; } });
  window.addEventListener("keydown", function (e) {
    if (GK.overlayOpen() || !GK.isPlaying()) return; var k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (!/^(Arrow\w+| |Enter|[wasd])$/.test(k)) return; e.preventDefault(); keys[k] = true;
    if (state === "aim") { var d = { ArrowLeft: [-16, 0], a: [-16, 0], ArrowRight: [16, 0], d: [16, 0], ArrowUp: [0, -14], w: [0, -14], ArrowDown: [0, 14], s: [0, 14] }[k]; if (d) hover = inGoal({ x: hover.x + d[0], y: hover.y + d[1] }); else click(hover); } else if (state === "power" && (k === " " || k === "Enter")) click(aim);
  });
  window.addEventListener("keyup", function (e) { keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = false; });
  GK.onRestart(reset);
  window.__pk = { click: click, perfect: function (x, y) { click({ x: x, y: y }); needle = 0; click(aim); }, tick: function (n) { for (var i = 0; i < n; i++) step(1); draw(); }, save: function () { keep.tx = to.x; keep.ty = to.y; }, state: function () { return { state: state, turn: turn, res: res, msg: msg }; } };
  reset(); requestAnimationFrame(loop);
})();
