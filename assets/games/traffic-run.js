/* Traffic Run: drive as far as you can through motorway traffic */
(function () {
  "use strict";
  var W = 440, H = 640, RX = 52, LW = 84, LANES = 4, CY = H - 130;
  var COL = { red: "#c23a31", blue: "#2f6ca8", yellow: "#e2ab2d", green: "#3f8550", white: "#ece7dc" }, OTHER = ["#8a8f94", "#2f5f86", "#a24a36", "#d9d3c4", "#4f6f52", "#3a3a3c", "#b98a3c"];
  var LV = { easy: [0.75, 4.2, 8.2], normal: [1, 5, 10], hard: [1.3, 6, 12] };
  var SKY = { day: ["#7f9f5a", "#76964f", "#56565a"], sunset: ["#a08a52", "#957f49", "#57504c"], night: ["#2c3b34", "#28362f", "#35363b"] };
  var area = GK.area;
  var opt = GK.options([
    { k: "level", label: "Traffic", o: [["easy", "Easy"], ["normal", "Normal"], ["hard", "Hard"]], d: "normal", restart: true },
    { k: "steer", label: "Steering on a touch screen", o: [["drag", "Drag the car"], ["pad", "Two buttons"]], d: "drag", on: pads },
    { k: "sky", label: "Time of day", o: [["day", "Day", "#7f9f5a"], ["sunset", "Sunset", "#d08a4c"], ["night", "Night", "#24303a"]], d: "day" },
    { k: "car", label: "Your car", o: Object.keys(COL).map(function (k) { return [k, k[0].toUpperCase() + k.slice(1), COL[k]]; }), d: "red" }
  ]);
  area.innerHTML = '<div class="arc"><div class="bd-bar"><span class="seg2"></span></div><canvas aria-label="Traffic Run"></canvas><div class="bdp-pad"><button data-k="left" aria-label="Steer left">◀</button><button data-k="brake" aria-label="Brake">Brake</button><button data-k="right" aria-label="Steer right">▶</button></div></div>';
  GK.quick(area.querySelector(".seg2"), "level"); GK.realtime(function () { return state === "drive"; }); pads();
  function pads() { area.querySelector(".bdp-pad").style.display = opt("steer") === "pad" ? "" : "none"; }
  var canvas = area.querySelector("canvas"), ctx = canvas.getContext("2d"); GK.fitCanvas(canvas, W, H, 680);
  var x, v, road, dist, score, close, cars, state, keys = {}, pad = {}, drag = null, gap, pops, tilt, smoke, last = 0, shown = 0, trees = [];
  for (var i = 0; i < 12; i++) trees.push({ s: i % 2, y: i * 62, r: 12 + (i * 7 % 9), x: (i * 13) % 18 });
  function lane(n) { return RX + LW * n + LW / 2; }
  function reset() { x = lane(1); v = 3; road = 0; dist = 0; score = 0; close = 0; cars = []; gap = 60; pops = []; tilt = 0; smoke = []; state = "ready"; keys = {}; pad = {}; drag = null; stats(); }
  function go() { if (state === "ready") { state = "drive"; GK.sfx("click"); } }
  function key() { return "score-" + opt("level"); }
  function stats() { GK.stats({ Score: score, Distance: Math.floor(dist) + " m", Speed: Math.round(v * 14) + " km/h", Best: Math.max(GK.best(key()) || 0, score) }); }
  function spawn() {
    var L = LV[opt("level")], open = [0, 1, 2, 3].filter(function (n) { return !cars.some(function (c) { return c.n === n && c.y < 130; }); });
    var busy = cars.filter(function (c) { return c.y < 190; }).length; if (!open.length || busy >= 3) return; // always leaves a lane free
    var n = open[Math.floor(Math.random() * open.length)], truck = Math.random() < 0.22;
    cars.push({ n: n, x: lane(n), y: -90, w: truck ? 46 : 38, h: truck ? 118 : 72, truck: truck, v: (truck ? 1.7 : 2.1) + Math.random() * 1.1, col: OTHER[Math.floor(Math.random() * OTHER.length)], to: n, wait: 60 + Math.random() * 260, L: L });
  }
  function crash(c) {
    state = "over"; GK.sfx("boom"); for (var i = 0; i < 26; i++) smoke.push({ x: (x + c.x) / 2, y: CY - 10, vx: (Math.random() - 0.5) * 4, vy: (Math.random() - 0.6) * 4, l: 1 });
    var b = GK.best(key(), score); stats();
    GK.later(function () { GK.overlay({ title: "You hit the car in front", text: b.isNew && score ? "That is your best drive so far." : "", stats: [["Score", score], ["Distance", Math.floor(dist) + " m"], ["Close passes", close], ["Best", b.best]], buttons: [{ label: "Drive again", onClick: function () { reset(); go(); } }] }); }, 900);
  }
  function step(dt) {
    smoke.forEach(function (s) { s.x += s.vx * dt; s.y += s.vy * dt; s.l -= 0.014 * dt; }); smoke = smoke.filter(function (s) { return s.l > 0; });
    pops.forEach(function (p) { p.y -= 0.8 * dt; p.l -= 0.02 * dt; }); pops = pops.filter(function (p) { return p.l > 0; });
    if (state === "over") { v *= Math.pow(0.95, dt); road += v * dt; return; } if (state !== "drive") return;
    var L = LV[opt("level")], brake = keys.ArrowDown || keys.s || pad.brake, top = Math.min(L[1] + dist / 420, L[2]);
    v += ((brake ? 3 : top) - v) * (brake ? 0.06 : 0.015) * dt;
    var st = (keys.ArrowRight || keys.d || pad.right ? 1 : 0) - (keys.ArrowLeft || keys.a || pad.left ? 1 : 0), dx = st * (3.4 + v * 0.18) * dt;
    if (!st && drag !== null) { dx = Math.max(-9 * dt, Math.min(9 * dt, (drag - x) * 0.28 * dt)); }
    x = Math.max(RX + 22, Math.min(RX + LW * LANES - 22, x + dx)); tilt += (dx / (dt || 1) * 0.035 - tilt) * 0.2;
    road += v * dt; dist += v * dt * 0.09; score = Math.floor(dist) + close * 25;
    gap -= v * L[0] * dt * 0.42; if (gap <= 0) { gap = 46 + Math.random() * 46; spawn(); }
    cars.forEach(function (c) {
      c.y += (v - c.v) * dt; c.wait -= dt;
      if (c.wait < 0 && c.y > 60 && c.y < CY - 190 && opt("level") !== "easy" && c.to === c.n) { // changes lane, signals first
        var to = c.n + (Math.random() < 0.5 ? -1 : 1); if (to >= 0 && to < LANES && !cars.some(function (o) { return o !== c && (o.n === to || o.to === to) && Math.abs(o.y - c.y) < 170; })) { c.to = to; c.sig = 45; } c.wait = 200 + Math.random() * 200;
      }
      if (c.to !== c.n) { if (c.sig > 0) c.sig -= dt; else { var d = lane(c.to) - c.x; c.x += Math.sign(d) * Math.min(Math.abs(d), 1.15 * dt); if (Math.abs(d) < 1) c.n = c.to; } }
      cars.forEach(function (o) { if (o !== c && Math.abs(o.x - c.x) < 44 && o.y < c.y && c.y - o.y < (o.h + c.h) / 2 + 26) { var m = Math.min(c.v, o.v); c.v = m; } });
      var ox = Math.abs(c.x - x) - (c.w + 36) / 2, oy = Math.abs(c.y - CY) - (c.h + 70) / 2;
      if (ox < -4 && oy < -4 && state === "drive") crash(c);
      if (!c.passed && c.y > CY + 20) { c.passed = true; if (ox < 13) { close++; pops.push({ x: x, y: CY - 60, l: 1, t: "+25 close pass" }); GK.sfx("score"); } }
    });
    cars = cars.filter(function (c) { return c.y < H + 120 && c.y > -260; });
    if ((shown += dt) > 8) { shown = 0; stats(); }
  }
  function vehicle(cx, cy, w, h, col, truck, me, c) {
    ctx.fillStyle = "rgba(0,0,0,.28)"; ctx.beginPath(); ctx.roundRect(cx - w / 2 + 5, cy - h / 2 + 6, w, h, 8); ctx.fill();
    ctx.fillStyle = "#1b1917"; [[-1, -0.32], [1, -0.32], [-1, 0.3], [1, 0.3]].forEach(function (q) { ctx.fillRect(cx + q[0] * w / 2 - 3, cy + q[1] * h - 8, 6, 16); });
    ctx.fillStyle = col; ctx.beginPath(); ctx.roundRect(cx - w / 2, cy - h / 2, w, h, truck ? 4 : 10); ctx.fill();
    if (truck) {
      ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.fillRect(cx - w / 2, cy - h / 2 + 28, w, 4); ctx.fillStyle = "#ded7c8"; ctx.beginPath(); ctx.roundRect(cx - w / 2 - 1, cy - h / 2 + 32, w + 2, h - 32, 3); ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,.13)"; ctx.lineWidth = 1; for (var r = 44; r < h - 4; r += 12) { ctx.beginPath(); ctx.moveTo(cx - w / 2 + 3, cy - h / 2 + r); ctx.lineTo(cx + w / 2 - 3, cy - h / 2 + r); ctx.stroke(); }
      ctx.fillStyle = "#25313a"; ctx.beginPath(); ctx.roundRect(cx - w / 2 + 5, cy - h / 2 + 6, w - 10, 10, 3); ctx.fill();
    } else {
      ctx.fillStyle = "rgba(255,255,255,.14)"; ctx.beginPath(); ctx.roundRect(cx - w / 2 + 3, cy - h / 2 + 3, w - 6, h * 0.2, 7); ctx.fill();
      ctx.fillStyle = "#25313a"; ctx.beginPath(); ctx.roundRect(cx - w / 2 + 5, cy - h * 0.24, w - 10, h * 0.16, 4); ctx.fill(); ctx.beginPath(); ctx.roundRect(cx - w / 2 + 6, cy + h * 0.2, w - 12, h * 0.11, 4); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.1)"; ctx.fillRect(cx - w / 2 + 6, cy - h * 0.06, w - 12, h * 0.24); if (me) { ctx.fillStyle = "rgba(255,255,255,.75)"; ctx.fillRect(cx - 5, cy - h / 2 + 2, 3, h * 0.24); ctx.fillRect(cx + 2, cy - h / 2 + 2, 3, h * 0.24); }
    }
    ctx.fillStyle = "#b8281f"; ctx.fillRect(cx - w / 2 + 3, cy + h / 2 - 4, 8, 4); ctx.fillRect(cx + w / 2 - 11, cy + h / 2 - 4, 8, 4);
    if (c && c.to !== c.n && Math.floor(performance.now() / 160) % 2) { ctx.fillStyle = "#ffb52e"; var s = c.to > c.n ? 1 : -1; ctx.fillRect(cx + s * (w / 2 - 3) - 3, cy + h / 2 - 8, 7, 7); ctx.fillRect(cx + s * (w / 2 - 3) - 3, cy - h / 2 + 2, 7, 7); }
  }
  function draw() {
    var P = SKY[opt("sky")], night = opt("sky") === "night", y, k;
    for (y = -80 + (road % 80); y < H; y += 40) { ctx.fillStyle = Math.round((y - road % 80) / 40) % 2 ? P[0] : P[1]; ctx.fillRect(0, y, W, 41); }
    ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.fillRect(RX - 12, 0, LW * 4 + 24, H); ctx.fillStyle = P[2]; ctx.fillRect(RX - 9, 0, LW * 4 + 18, H); ctx.fillStyle = "rgba(255,255,255,.75)"; ctx.fillRect(RX - 3, 0, 3, H); ctx.fillRect(RX + LW * 4, 0, 3, H);
    ctx.fillStyle = "rgba(255,255,255,.6)"; for (k = 1; k < 4; k++) for (y = -70 + (road % 70); y < H; y += 70) ctx.fillRect(RX + LW * k - 2, y, 4, 34);
    trees.forEach(function (t) { var ty = (t.y + road) % (H + 110) - 50, tx = t.s ? W - 8 - t.x : 8 + t.x; ctx.fillStyle = "rgba(0,0,0,.2)"; ctx.beginPath(); ctx.arc(tx + 4, ty + 5, t.r, 0, 7); ctx.fill(); ctx.fillStyle = night ? "#24402f" : "#44753d"; ctx.beginPath(); ctx.arc(tx, ty, t.r, 0, 7); ctx.fill(); ctx.fillStyle = night ? "#2d4d39" : "#5d934f"; ctx.beginPath(); ctx.arc(tx - 3, ty - 3, t.r * 0.6, 0, 7); ctx.fill(); });
    cars.forEach(function (c) { vehicle(c.x, c.y, c.w, c.h, c.col, c.truck, false, c); });
    ctx.save(); ctx.translate(x, CY); ctx.rotate(state === "over" ? 0.25 : tilt); vehicle(0, 0, 38, 74, COL[opt("car")], false, true); ctx.restore();
    if (opt("sky") === "sunset") { ctx.fillStyle = "rgba(222,120,50,.16)"; ctx.fillRect(0, 0, W, H); }
    if (night) {
      ctx.fillStyle = "rgba(8,14,26,.5)"; ctx.fillRect(0, 0, W, H); ctx.globalCompositeOperation = "lighter";
      [[x, CY - 34, 250]].concat(cars.map(function (c) { return [c.x, c.y - c.h / 2, 110]; })).forEach(function (l) { [-11, 11].forEach(function (o) { var g = ctx.createLinearGradient(0, l[1], 0, l[1] - l[2]); g.addColorStop(0, "rgba(255,236,180,.28)"); g.addColorStop(1, "rgba(255,236,180,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(l[0] + o - 5, l[1]); ctx.lineTo(l[0] + o - 28, l[1] - l[2]); ctx.lineTo(l[0] + o + 28, l[1] - l[2]); ctx.lineTo(l[0] + o + 5, l[1]); ctx.fill(); }); });
      ctx.globalCompositeOperation = "source-over";
    }
    smoke.forEach(function (s) { ctx.fillStyle = "rgba(70,66,62," + s.l * 0.6 + ")"; ctx.beginPath(); ctx.arc(s.x, s.y, 16 * (1.5 - s.l), 0, 7); ctx.fill(); });
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; pops.forEach(function (p) { ctx.globalAlpha = Math.min(1, p.l * 1.6); ctx.font = "700 18px 'Source Sans 3', sans-serif"; ctx.lineWidth = 4; ctx.strokeStyle = "rgba(0,0,0,.6)"; ctx.strokeText(p.t, p.x, p.y); ctx.fillStyle = "#ffe08a"; ctx.fillText(p.t, p.x, p.y); }); ctx.globalAlpha = 1;
    if (state === "ready") { ctx.fillStyle = "rgba(26,22,18,.86)"; ctx.beginPath(); ctx.roundRect(W / 2 - 160, H / 2 - 60, 320, 76, 8); ctx.fill(); ctx.fillStyle = "#fff"; ctx.font = "700 18px 'Source Sans 3', sans-serif"; ctx.fillText("Tap or press an arrow key", W / 2, H / 2 - 34); ctx.font = "500 15px 'Source Sans 3', sans-serif"; ctx.fillStyle = "#d8cfbe"; ctx.fillText("Close passes earn extra points", W / 2, H / 2 - 8); }
  }
  function loop(now) { var dt = Math.min((now - (last || now)) / 16.67, 2.5); last = now; if (GK.running()) step(dt); draw(); requestAnimationFrame(loop); }
  function toX(e) { var r = canvas.getBoundingClientRect(); return (e.clientX - r.left) / r.width * W; }
  canvas.addEventListener("pointerdown", function (e) { go(); if (opt("steer") === "drag" || e.pointerType === "mouse") drag = toX(e); });
  canvas.addEventListener("pointermove", function (e) { if (drag !== null || (e.pointerType === "mouse" && state === "drive")) drag = toX(e); });
  canvas.addEventListener("pointerleave", function () { drag = null; });
  area.querySelector(".bdp-pad").addEventListener("pointerdown", function (e) { var b = e.target.closest("button"); if (b) { e.preventDefault(); go(); pad[b.dataset.k] = true; } });
  ["pointerup", "pointercancel"].forEach(function (n) { window.addEventListener(n, function (e) { pad = {}; if (e.pointerType !== "mouse") drag = null; }); });
  window.addEventListener("keydown", function (e) { if (GK.overlayOpen() || !GK.isPlaying()) return; var k = e.key.length === 1 ? e.key.toLowerCase() : e.key; keys[k] = true; drag = null; if (/Arrow| /.test(e.key)) e.preventDefault(); if (/Arrow| |^[adws]$/.test(k)) go(); });
  window.addEventListener("keyup", function (e) { keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = false; });
  window.addEventListener("blur", function () { keys = {}; pad = {}; });
  GK.onRestart(reset);
  window.__tr = { go: go, auto: function (n) { go(); for (var i = 0; i < n && state === "drive"; i++) { var bestL = 0, bs = -1e9; for (var l = 0; l < 4; l++) { var near = 900; cars.forEach(function (c) { if ((c.n === l || c.to === l) && c.y < CY + 90) near = Math.min(near, CY - c.y); }); var s = near - Math.abs(lane(l) - x) * 0.9; if (s > bs) { bs = s; bestL = l; } } drag = lane(bestL); step(1); } drag = null; draw(); return this.state(); }, state: function () { return { state: state, score: score, dist: Math.floor(dist), close: close, v: +v.toFixed(1) }; } };
  reset(); requestAnimationFrame(loop);
})();
