/* Stack Tower — stop the sliding block to build the tallest tower */
(function () {
  "use strict";
  var W = 420, H = 640, BH = 34, BASEW = 220;
  var area = GK.area;
  var opt = GK.options([
    { k: "speed", label: "Speed", o: [["slow", "Slow"], ["normal", "Normal"], ["fast", "Fast"]], d: "normal", restart: true },
    { k: "col", label: "Blocks", o: [["paint", "Painted", "#b56a6a"], ["brick", "Brick", "#a4553c"], ["wood", "Timber", "#b98a54"], ["stone", "Stone", "#9a958a"]], d: "paint" },
    { k: "sky", label: "Time of day", o: [["day", "Day", "#8fc1de"], ["evening", "Evening", "#d99a63"], ["night", "Night", "#1b2738"]], d: "evening" }
  ]);
  var SKY = { day: ["#5b9bc9", "#9ccbe2", "#e6f0ea", "#6d8592"], evening: ["#1a2b3d", "#3b5a72", "#cb9667", "#222c35"], night: ["#0b121d", "#182536", "#34485a", "#101820"] };
  area.innerHTML = '<div class="arc"><div class="bd-bar"><span class="seg2"></span></div><canvas aria-label="Stack Tower game"></canvas></div>';
  GK.quick(area.querySelector(".seg2"), "speed"); GK.realtime(function () { return state === "play"; });
  var canvas = area.querySelector("canvas"), ctx = canvas.getContext("2d");
  GK.fitCanvas(canvas, W, H, 680);
  var tower, mover, cut, score, state, cam, last = 0, perfect, flash = 0, hue0;
  function reset() {
    hue0 = Math.floor(Math.random() * 360);
    tower = [{ x: (W - BASEW) / 2, w: BASEW }]; cut = []; score = 0; perfect = 0; cam = 0; state = "ready"; flash = 0;
    newMover(); stats();
  }
  function key() { return "score-" + opt("speed"); }
  function stats() { GK.stats({ Height: score, Best: Math.max(GK.best(key()) || 0, score), Perfect: perfect }); }
  function tone(i, l) { // l: 0 darkest to 100 lightest
    var m = opt("col"), k = (i * 37 % 11) - 5; if (m === "brick") return "hsl(" + (13 + k * 0.7) + ",46%," + (l * 0.72 + k * 0.6) + "%)"; if (m === "wood") return "hsl(" + (33 + k * 0.6) + ",42%," + (l * 0.9 + k * 0.8) + "%)"; if (m === "stone") return "hsl(40,7%," + (l + k * 0.8) + "%)";
    return "hsl(" + ((hue0 + i * 9) % 360) + ",40%," + l + "%)";
  }
  function color(i) { return tone(i, 58); }
  function newMover() {
    var top = tower[tower.length - 1], fromLeft = tower.length % 2 === 0;
    mover = { x: fromLeft ? -top.w * 0.5 : W - top.w * 0.5, w: top.w, dir: fromLeft ? 1 : -1, sp: Math.min(2.6 + tower.length * 0.09, 7.5) * { slow: 0.72, normal: 1, fast: 1.4 }[opt("speed")] };
  }
  function drop() {
    if (state === "ready") { state = "play"; GK.hideOverlay(); return; }
    if (state !== "play") return;
    var top = tower[tower.length - 1], a = Math.max(mover.x, top.x), b = Math.min(mover.x + mover.w, top.x + top.w), w = b - a;
    var y = H - 120 - tower.length * BH;
    if (w <= 0) { cut.push({ x: mover.x, w: mover.w, y: y, vy: 0, vx: mover.dir * 2, c: color(tower.length) }); return over(); }
    if (Math.abs(mover.x - top.x) < 5) {
      a = top.x; w = top.w; perfect++; flash = 1; GK.sfx("score");
      if (perfect % 3 === 0 && w < BASEW) { w = Math.min(BASEW, w + 14); a = Math.max(0, a - 7); }
    } else {
      GK.sfx("place");
      var cx = mover.x < top.x ? mover.x : b, cw = mover.w - w;
      cut.push({ x: cx, w: cw, y: y, vy: 0, vx: mover.x < top.x ? -1.5 : 1.5, c: color(tower.length) });
    }
    tower.push({ x: a, w: w }); score++; stats(); newMover();
  }
  function over() {
    state = "over"; GK.sfx("lose"); var b = GK.best(key(), score); stats();
    setTimeout(function () { GK.overlay({ title: "The tower is finished", text: (b.isNew && score ? "That is your best so far." : ""), stats: [["Blocks", score], ["Perfect drops", perfect], ["Best", b.best]], buttons: [{ label: "Build again", onClick: function () { reset(); state = "play"; } }] }); }, 600);
  }
  function step(dt) {
    var target = Math.max(0, tower.length * BH - 300); cam += (target - cam) * Math.min(1, 0.08 * dt);
    cut.forEach(function (c) { c.vy += 0.5 * dt; c.y += c.vy * dt; c.x += c.vx * dt; }); cut = cut.filter(function (c) { return c.y - cam < H + 100 && c.y < H + 800; });
    if (flash > 0) flash -= 0.05 * dt;
    if (state !== "play") return;
    mover.x += mover.dir * mover.sp * dt;
    var top = tower[tower.length - 1];
    if (mover.x > W - mover.w * 0.5 && mover.dir > 0) mover.dir = -1;
    if (mover.x < -mover.w * 0.5 && mover.dir < 0) mover.dir = 1;
    void top;
  }
  var D = 14, starsBg = [], city = [];
  for (var si = 0; si < 60; si++) starsBg.push({ x: Math.random() * W, y: Math.random() * H * 0.7, r: Math.random() * 1.4 + 0.3 });
  for (var cx0 = -10; cx0 < W; ) { var bw = 26 + Math.random() * 40; city.push({ x: cx0, w: bw, h: 40 + Math.random() * 110 }); cx0 += bw + 2; }
  function block(x, y, w, i, c) {
    function hc(l) { return c ? c : tone(i, l); }
    // top face
    ctx.fillStyle = hc(72); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + D, y - D); ctx.lineTo(x + w + D, y - D); ctx.lineTo(x + w, y); ctx.closePath(); ctx.fill();
    // side face
    ctx.fillStyle = hc(42); ctx.beginPath(); ctx.moveTo(x + w, y); ctx.lineTo(x + w + D, y - D); ctx.lineTo(x + w + D, y + BH - D); ctx.lineTo(x + w, y + BH); ctx.closePath(); ctx.fill();
    // front face with soft vertical gradient
    var g = ctx.createLinearGradient(0, y, 0, y + BH); g.addColorStop(0, hc(62)); g.addColorStop(1, hc(52));
    ctx.fillStyle = g; ctx.fillRect(x, y, w, BH);
    var m = opt("col"); ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, BH); ctx.clip();
    if (m === "brick") { ctx.strokeStyle = "rgba(240,225,205,.45)"; ctx.lineWidth = 1.5; ctx.beginPath(); for (var ry = 0; ry < 3; ry++) { ctx.moveTo(x, y + ry * BH / 3); ctx.lineTo(x + w, y + ry * BH / 3); for (var bx = x - 12 + (ry % 2) * 13; bx < x + w; bx += 26) { ctx.moveTo(bx, y + ry * BH / 3); ctx.lineTo(bx, y + (ry + 1) * BH / 3); } } ctx.stroke(); }
    if (m === "wood") { ctx.strokeStyle = "rgba(70,35,10,.22)"; ctx.lineWidth = 1; ctx.beginPath(); for (var wl = 5; wl < BH; wl += 6) { ctx.moveTo(x, y + wl + (i * 5 + wl) % 3); ctx.lineTo(x + w, y + wl + (i * 3 + wl) % 4); } ctx.stroke(); }
    ctx.restore();
    if (c) { ctx.fillStyle = "rgba(0,0,0,.15)"; ctx.fillRect(x, y + BH * 0.5, w, BH * 0.5); }
    ctx.fillStyle = "rgba(255,255,255,.18)"; ctx.fillRect(x, y, w, 2);
    ctx.fillStyle = "rgba(0,0,0,.12)"; ctx.fillRect(x, y + BH - 2, w, 2);
  }
  function draw() {
    var hh = 208;
    var g = ctx.createLinearGradient(0, 0, 0, H); var S = SKY[opt("sky")], day = opt("sky") === "day"; g.addColorStop(0, S[0]); g.addColorStop(0.6, S[1]); g.addColorStop(1, S[2]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    var sf = Math.min(1, cam / 600 + 0.35);
    if (!day) starsBg.forEach(function (st) { ctx.fillStyle = "rgba(255,255,255," + (0.6 * sf) + ")"; ctx.beginPath(); ctx.arc(st.x, (st.y + cam * 0.05) % H, st.r, 0, 7); ctx.fill(); });
    var mg = ctx.createRadialGradient(W - 80, 120, 4, W - 80, 120, 70); mg.addColorStop(0, "rgba(255,248,220,.95)"); mg.addColorStop(0.35, "rgba(255,240,200,.5)"); mg.addColorStop(1, "rgba(255,240,200,0)");
    ctx.fillStyle = mg; ctx.beginPath(); ctx.arc(W - 80, 120 + cam * 0.08, 70, 0, 7); ctx.fill();
    // distant city silhouette (parallax)
    ctx.save(); ctx.translate(0, cam * 0.35);
    city.forEach(function (b, i) {
      ctx.fillStyle = S[3]; ctx.fillRect(b.x, H - 86 - b.h, b.w, b.h + 200);
      ctx.fillStyle = day ? "rgba(255,255,255,.22)" : "rgba(255,214,120,.4)";
      for (var wy = H - 80 - b.h; wy < H - 90; wy += 12) for (var wx = b.x + 5; wx < b.x + b.w - 6; wx += 9) if ((wx * 7 + wy * 3 + i) % 5 === 0) ctx.fillRect(wx, wy, 3, 5);
    });
    ctx.restore();
    ctx.save(); ctx.translate(0, cam);
    var pg = ctx.createLinearGradient(0, H - 120 + BH, 0, H + 300); pg.addColorStop(0, "hsl(" + hh + ",25%,18%)"); pg.addColorStop(1, "hsl(" + hh + ",25%,6%)");
    ctx.fillStyle = pg; ctx.fillRect(0, H - 120 + BH, W, 400);
    tower.forEach(function (t, i) { block(t.x, H - 120 - i * BH, t.w, i); });
    if (flash > 0) { var t = tower[tower.length - 1]; ctx.strokeStyle = "rgba(255,255,255," + flash + ")"; ctx.lineWidth = 3; ctx.strokeRect(t.x - 4, H - 120 - (tower.length - 1) * BH - 4, t.w + 8, BH + 8); }
    cut.forEach(function (c) { block(c.x, c.y, c.w, 0, c.c); });
    if (state !== "over") {
      var my = H - 120 - tower.length * BH;
      ctx.fillStyle = "rgba(0,0,0,.18)"; ctx.fillRect(mover.x + 6, my + BH, mover.w, 6);
      block(mover.x, my, mover.w, tower.length);
    }
    ctx.restore();
    ctx.save(); ctx.shadowBlur = 18; ctx.shadowColor = "rgba(0,0,0,.4)";
    ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = "800 68px 'Source Sans 3', sans-serif"; ctx.fillText(score, W / 2, 100); ctx.restore();
    if (flash > 0.3) { ctx.fillStyle = "rgba(255,236,153," + flash + ")"; ctx.font = "800 18px 'Source Sans 3', sans-serif"; ctx.textAlign = "center"; ctx.fillText("Perfect", W / 2, 132); }
    if (state === "ready") { ctx.fillStyle = "#fff"; ctx.font = "700 17px 'Source Sans 3', sans-serif"; ctx.textAlign = "center"; ctx.fillText("Tap or press Space to drop", W / 2, 140); }
  }
  function loop(now) { var dt = Math.min((now - (last || now)) / 16.67, 2.5); last = now; if (GK.running()) step(dt); draw(); requestAnimationFrame(loop); }
  canvas.addEventListener("pointerdown", function (e) { e.preventDefault(); drop(); });
  window.addEventListener("keydown", function (e) { if (GK.overlayOpen()) return; if ((e.key === " " || e.key === "Enter") && GK.isPlaying()) { e.preventDefault(); drop(); } });
  GK.onRestart(reset);
  window.__st = { drop: drop, align: function () { var t = tower[tower.length - 1]; mover.x = t.x; }, state: function () { return { state: state, score: score, w: tower[tower.length - 1].w }; }, tick: function (n) { for (var i = 0; i < n; i++) step(1); draw(); } };
  reset();
  requestAnimationFrame(loop);
})();
