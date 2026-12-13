/* Ski Slalom: carve through the gates, or ski on for as long as you stay up */
(function () {
  "use strict";
  var W = 440, H = 640, SY = 190;
  var SLOPE = { blue: ["Blue", 18, 1, 118, 250], red: ["Red", 24, 1.22, 104, 235], black: ["Black", 30, 1.45, 94, 225] }; // gates, speed, gate width, distance between gates
  var SUIT = { red: "#b8382f", blue: "#2d64a0", green: "#3d7d4d", yellow: "#dba52b" };
  var area = GK.area;
  var opt = GK.options([
    { k: "mode", label: "Run", o: [["gates", "Slalom gates"], ["free", "Free run"]], d: "gates", restart: true },
    { k: "slope", label: "Slope", o: [["blue", "Blue, gentle"], ["red", "Red, quick"], ["black", "Black, steep"]], d: "blue", restart: true },
    { k: "suit", label: "Suit", o: Object.keys(SUIT).map(function (k) { return [k, k[0].toUpperCase() + k.slice(1), SUIT[k]]; }), d: "red" }
  ]);
  area.innerHTML = '<div class="arc"><div class="bd-bar"><span class="seg2"></span><span class="seg2"></span></div><canvas aria-label="Ski Slalom"></canvas><div class="bdp-pad"><button data-k="left" aria-label="Turn left">◀</button><button data-k="right" aria-label="Turn right">▶</button></div></div>';
  GK.quick(area.querySelectorAll(".seg2")[0], "mode"); GK.quick(area.querySelectorAll(".seg2")[1], "slope"); GK.realtime(function () { return state === "ski"; });
  var canvas = area.querySelector("canvas"), ctx = canvas.getContext("2d"); GK.fitCanvas(canvas, W, H, 680);
  var x, y, a, v, t, gates, trees, trail, snow, state, missed, falls, fall, keys = {}, pad = {}, end, made, last = 0, shown = 0, flash;
  function S() { return SLOPE[opt("slope")]; }
  function reset() {
    GK.cancelLater(); x = W / 2; y = 0; a = 0; v = 0; t = 0; gates = []; trees = []; trail = []; snow = []; missed = 0; falls = 0; fall = 0; made = 0; keys = {}; pad = {}; flash = null; state = "ready";
    if (opt("mode") === "gates") { var gx = W / 2, side = 1; for (var i = 0; i < S()[1]; i++) { side = -side; gx = W / 2 + side * (34 + Math.random() * 74); gates.push({ x: gx, y: 330 + i * S()[4], col: i % 2 ? "#2d64a0" : "#c2362c", hit: 0 }); } end = 330 + S()[1] * S()[4] + 60; } else end = Infinity;
    grow(1400); stats();
  }
  function grow(to) { // trees: along the edges in a slalom, anywhere on a free run
    while (made < to) {
      made += opt("mode") === "gates" ? 46 : Math.max(38, 92 - made / 260);
      var tx = opt("mode") === "gates" ? (Math.random() < 0.5 ? 4 + Math.random() * 26 : W - 4 - Math.random() * 26) : 14 + Math.random() * (W - 28);
      if (made > 260) trees.push({ x: tx, y: made, r: 13 + Math.random() * 7, rock: opt("mode") === "free" && Math.random() < 0.22 });
    }
  }
  function go() { if (state === "ready") { state = "ski"; GK.sfx("click"); } }
  function key() { return opt("mode") === "gates" ? "time-" + S()[0] + " slope" : "score-free run, " + S()[0]; }
  function metres() { return Math.floor(y / 12); }
  function total() { return t / 60 + missed * 3; }
  function stats() {
    var b = GK.best(key()), o = opt("mode") === "gates" ? { Gates: gates.filter(function (g) { return g.hit; }).length + " of " + gates.length, Time: total().toFixed(1) + " s", Missed: missed } : { Distance: metres() + " m", Falls: falls + " of 3" };
    if (b) o.Best = opt("mode") === "gates" ? b.toFixed(1) + " s" : b + " m"; GK.stats(o);
  }
  function over(win) {
    state = "over"; var g = opt("mode") === "gates", val = g ? Math.round(total() * 10) / 10 : metres(), b = GK.best(key(), val, g); stats(); GK.sfx(win ? "win" : "lose");
    GK.later(function () { GK.overlay({ title: g ? "Down the " + S()[0].toLowerCase() + " slope" : "Three falls", text: b.isNew ? "That is your best run here." : "", stats: g ? [["Time", (t / 60).toFixed(1) + " s"], ["Missed gates", missed + (missed ? " (+" + missed * 3 + " s)" : "")], ["Result", val.toFixed(1) + " s"], ["Best", b.best.toFixed(1) + " s"]] : [["Distance", val + " m"], ["Best", b.best + " m"]], buttons: [{ label: "Ski again", onClick: function () { reset(); go(); } }] }); }, 800);
  }
  function step(dt) {
    snow.forEach(function (s) { s.x += s.vx * dt; s.y += s.vy * dt; s.l -= 0.045 * dt; }); snow = snow.filter(function (s) { return s.l > 0; }); if (flash) { flash.l -= 0.02 * dt; if (flash.l <= 0) flash = null; }
    if (state === "over") { v *= Math.pow(0.95, dt); y += v * dt; return; } if (state !== "ski") return; t += dt;
    if (fall > 0) { fall -= dt; if (fall <= 0) { v = 1; a = 0; } } else {
      var st = (keys.ArrowRight || keys.d || pad.right ? 1 : 0) - (keys.ArrowLeft || keys.a || pad.left ? 1 : 0), tuck = keys.ArrowDown || keys.s;
      a += (st * 1.05 - a) * 0.085 * dt; var top = (4.3 + (opt("mode") === "free" ? Math.min(y / 9000, 1.6) : 0)) * S()[2] * (tuck ? 1.14 : 1) * (0.62 + 0.38 * Math.cos(a));
      v += (top - v) * 0.02 * dt; var px = x; x += Math.sin(a) * v * dt; y += Math.cos(a) * v * dt;
      if (x < 12 || x > W - 12) { x = Math.max(12, Math.min(W - 12, x)); a *= 0.5; v *= 0.96; }
      trail.push([x, y, a]); if (trail.length > 170) trail.shift(); if (Math.abs(a) > 0.5) snow.push({ x: x - Math.sign(a) * 6, y: y + 4, vx: -Math.sign(a) * (1 + Math.random() * 2), vy: -Math.random() * 1.5, l: 1 });
      gates.forEach(function (g) { if (!g.done && y >= g.y) { g.done = 1; if (Math.abs((x + px) / 2 - g.x) < S()[3] / 2) { g.hit = 1; GK.sfx("score"); } else { missed++; flash = { t: "Missed, +3 s", l: 1 }; GK.sfx("bad"); } stats(); } });
      trees.forEach(function (o) { if (!o.hit && Math.abs(o.x - x) < (o.rock ? 13 : 11) && Math.abs(o.y - y) < 10) { o.hit = 1; falls++; fall = 70; v = 0; GK.sfx("hit"); for (var i = 0; i < 24; i++) snow.push({ x: x, y: y, vx: (Math.random() - 0.5) * 6, vy: (Math.random() - 0.6) * 5, l: 1.4 }); if (opt("mode") === "free" && falls >= 3) over(false); } });
    }
    grow(y + 900); trees = trees.filter(function (o) { return o.y > y - 300; });
    if (y >= end && state === "ski") over(true); if ((shown += dt) > 7) { shown = 0; stats(); }
  }
  function tree(o, sy) {
    if (o.rock) { ctx.fillStyle = "rgba(60,80,95,.2)"; ctx.beginPath(); ctx.ellipse(o.x + 3, sy + 4, 14, 7, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#7d7b76"; ctx.beginPath(); ctx.moveTo(o.x - 13, sy + 5); ctx.lineTo(o.x - 8, sy - 8); ctx.lineTo(o.x + 4, sy - 11); ctx.lineTo(o.x + 13, sy + 5); ctx.fill(); ctx.fillStyle = "#f5f8f9"; ctx.beginPath(); ctx.moveTo(o.x - 8, sy - 8); ctx.lineTo(o.x + 4, sy - 11); ctx.lineTo(o.x + 8, sy - 4); ctx.lineTo(o.x - 2, sy - 3); ctx.fill(); return; }
    var r = o.r; ctx.fillStyle = "rgba(60,80,95,.2)"; ctx.beginPath(); ctx.ellipse(o.x + 9, sy + 2, r, 6, 0, 0, 7); ctx.fill(); ctx.fillStyle = "#5b4128"; ctx.fillRect(o.x - 2.5, sy - 5, 5, 9);
    for (var i = 0; i < 3; i++) { var w = r * (1 - i * 0.25), ty = sy - 3 - i * r * 0.75; ctx.fillStyle = ["#2c5140", "#356049", "#3f7055"][i]; ctx.beginPath(); ctx.moveTo(o.x - w, ty); ctx.lineTo(o.x, ty - r * 1.25); ctx.lineTo(o.x + w, ty); ctx.fill(); ctx.fillStyle = "rgba(248,251,252,.85)"; ctx.beginPath(); ctx.moveTo(o.x - w * 0.45, ty - r * 0.7); ctx.lineTo(o.x, ty - r * 1.25); ctx.lineTo(o.x + w * 0.3, ty - r * 0.85); ctx.fill(); }
  }
  function flag(g, side, sy) {
    var px = g.x + side * S()[3] / 2; ctx.strokeStyle = "rgba(60,80,95,.25)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(px, sy); ctx.lineTo(px + 18, sy + 5); ctx.stroke();
    ctx.globalAlpha = g.done ? 0.45 : 1; ctx.strokeStyle = g.col; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(px, sy); ctx.lineTo(px, sy - 34); ctx.stroke(); ctx.fillStyle = g.col; ctx.beginPath(); ctx.moveTo(px, sy - 34); ctx.lineTo(px - side * 24, sy - 30); ctx.lineTo(px - side * 22, sy - 14); ctx.lineTo(px, sy - 17); ctx.fill(); ctx.globalAlpha = 1;
  }
  function skier(sx, sy) {
    ctx.save(); ctx.translate(sx, sy);
    if (fall > 0 || (state === "over" && opt("mode") === "free")) { ctx.rotate(1.3); }
    ctx.fillStyle = "rgba(60,80,95,.25)"; ctx.beginPath(); ctx.ellipse(6, 4, 12, 6, 0, 0, 7); ctx.fill();
    ctx.save(); ctx.rotate(-a * 0.95); ctx.fillStyle = "#33302c"; ctx.beginPath(); ctx.roundRect(-8, -15, 4, 34, 2); ctx.roundRect(4, -15, 4, 34, 2); ctx.fill(); ctx.restore();
    ctx.rotate(a * 0.35); ctx.strokeStyle = "#26323c"; ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(-5, 1); ctx.lineTo(-4, -8); ctx.moveTo(5, 1); ctx.lineTo(4, -8); ctx.stroke();
    ctx.fillStyle = SUIT[opt("suit")]; ctx.beginPath(); ctx.roundRect(-8, -24, 16, 18, 6); ctx.fill(); ctx.strokeStyle = SUIT[opt("suit")]; ctx.lineWidth = 4.5; ctx.beginPath(); ctx.moveTo(-7, -20); ctx.lineTo(-14, -11); ctx.moveTo(7, -20); ctx.lineTo(14, -11); ctx.stroke();
    ctx.strokeStyle = "#6b6760"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(-14, -11); ctx.lineTo(-18, 6); ctx.moveTo(14, -11); ctx.lineTo(18, 6); ctx.stroke();
    ctx.fillStyle = "#e9e4d8"; ctx.beginPath(); ctx.arc(0, -29, 6.5, 0, 7); ctx.fill(); ctx.fillStyle = "#2b2622"; ctx.fillRect(-5, -29, 10, 3.5); ctx.restore();
  }
  function draw() {
    var top = y - SY; ctx.fillStyle = "#eef3f5"; ctx.fillRect(0, 0, W, H);
    for (var b = Math.floor(top / 90) - 1; b < top / 90 + 9; b++) { ctx.strokeStyle = "rgba(150,175,190,.22)"; ctx.lineWidth = 9; ctx.beginPath(); var by = b * 90 - top, s = (b * 53 % 7) - 3; ctx.moveTo(-10, by + s * 4); ctx.quadraticCurveTo(W * 0.4, by + 26 + s * 3, W + 10, by - s * 5); ctx.stroke(); }
    ctx.strokeStyle = "rgba(120,150,170,.5)"; ctx.lineWidth = 2; ctx.lineCap = "round"; [-5, 5].forEach(function (o) { ctx.beginPath(); trail.forEach(function (p, i) { var qx = p[0] + Math.cos(p[2]) * o, qy = p[1] - top; if (i) ctx.lineTo(qx, qy); else ctx.moveTo(qx, qy); }); ctx.stroke(); });
    if (end < Infinity) { var fy = end - top; if (fy < H + 40) { for (var i = 0; i < W / 14; i++) { ctx.fillStyle = i % 2 ? "#2b2622" : "#f7f4ec"; ctx.fillRect(i * 14, fy, 14, 7); ctx.fillStyle = i % 2 ? "#f7f4ec" : "#2b2622"; ctx.fillRect(i * 14, fy + 7, 14, 7); } } }
    var things = trees.map(function (o) { return [o.y, function () { tree(o, o.y - top); }]; }).concat(gates.map(function (g) { return [g.y, function () { flag(g, -1, g.y - top); flag(g, 1, g.y - top); }]; })); things.push([y, function () { skier(x, SY); }]);
    things.filter(function (q) { return q[0] > top - 30 && q[0] < top + H + 60; }).sort(function (p, q) { return p[0] - q[0]; }).forEach(function (q) { q[1](); });
    snow.forEach(function (s) { ctx.fillStyle = "rgba(255,255,255," + Math.min(1, s.l) + ")"; ctx.strokeStyle = "rgba(150,175,190," + Math.min(1, s.l) * 0.6 + ")"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(s.x, s.y - top, 3, 0, 7); ctx.fill(); ctx.stroke(); });
    ctx.textAlign = "center"; ctx.textBaseline = "middle"; if (flash) { ctx.globalAlpha = Math.min(1, flash.l * 2); ctx.font = "700 22px 'Source Sans 3', sans-serif"; ctx.fillStyle = "#b8382f"; ctx.fillText(flash.t, W / 2, 90); ctx.globalAlpha = 1; }
    if (state === "ready") { ctx.fillStyle = "rgba(26,22,18,.86)"; ctx.beginPath(); ctx.roundRect(W / 2 - 165, H / 2 + 10, 330, 76, 8); ctx.fill(); ctx.fillStyle = "#fff"; ctx.font = "700 18px 'Source Sans 3', sans-serif"; ctx.fillText("Tap or press an arrow key", W / 2, H / 2 + 36); ctx.font = "500 15px 'Source Sans 3', sans-serif"; ctx.fillStyle = "#d8cfbe"; ctx.fillText(opt("mode") === "gates" ? "Ski between the two flags of every gate" : "Stay clear of trees and rocks", W / 2, H / 2 + 62); }
  }
  function loop(now) { var dt = Math.min((now - (last || now)) / 16.67, 2.5); last = now; if (GK.running()) step(dt); draw(); requestAnimationFrame(loop); }
  canvas.addEventListener("pointerdown", function (e) { if (state === "ready") return go(); var r = canvas.getBoundingClientRect(); pad[e.clientX < r.left + r.width / 2 ? "left" : "right"] = true; });
  area.querySelector(".bdp-pad").addEventListener("pointerdown", function (e) { var b = e.target.closest("button"); if (b) { e.preventDefault(); go(); pad[b.dataset.k] = true; } });
  ["pointerup", "pointercancel"].forEach(function (n) { window.addEventListener(n, function () { pad = {}; }); });
  window.addEventListener("keydown", function (e) { if (GK.overlayOpen() || !GK.isPlaying()) return; var k = e.key.length === 1 ? e.key.toLowerCase() : e.key; keys[k] = true; if (/Arrow| /.test(e.key)) e.preventDefault(); if (/Arrow| |^[ads]$/.test(k)) go(); });
  window.addEventListener("keyup", function (e) { keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = false; });
  window.addEventListener("blur", function () { keys = {}; pad = {}; });
  GK.onRestart(reset);
  window.__sk = { go: go, auto: function (n) { go(); for (var i = 0; i < n && state === "ski"; i++) { var g = gates.filter(function (q) { return !q.done; })[0], want = g ? Math.atan2(g.x - x, Math.max(30, g.y - y)) : 0; pad = { left: want < a - 0.06, right: want > a + 0.06 }; step(1); } pad = {}; draw(); return this.state(); }, state: function () { return { state: state, t: +(t / 60).toFixed(1), missed: missed, falls: falls, m: metres() }; } };
  reset(); requestAnimationFrame(loop);
})();
