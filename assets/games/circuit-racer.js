/* Circuit Racer: top-down racing on four closed tracks */
(function () {
  "use strict";
  var W = 900, H = 560, NEAR = Math.min(window.innerWidth, 900) < 620, VW = NEAR ? 400 : W, VH = NEAR ? 440 : H, cam = null, TW = 66, N = 420;
  var TRACKS = {
    meadow: { name: "Meadow", pts: [[180, 110], [430, 80], [700, 100], [815, 210], [770, 350], [600, 375], [520, 300], [400, 300], [350, 410], [190, 460], [95, 350], [100, 200]], g: ["#7fa650", "#779d49"], tree: ["#3f7a3c", "#56944a"] },
    harbour: { name: "Harbour", pts: [[130, 90], [360, 80], [455, 170], [560, 90], [780, 90], [820, 220], [690, 285], [800, 390], [740, 480], [500, 470], [410, 380], [300, 470], [120, 460], [85, 280]], g: ["#b9b39f", "#b1ab96"], tree: ["#5c7f55", "#759a68"] },
    desert: { name: "Desert", pts: [[110, 250], [160, 110], [330, 100], [420, 220], [560, 235], [620, 110], [780, 110], [825, 270], [740, 440], [560, 465], [460, 380], [340, 385], [270, 470], [130, 430]], g: ["#d9b878", "#d2b06f"], tree: ["#6f8a4a", "#8aa35e"] },
    snow: { name: "Snow", pts: [[120, 130], [300, 80], [480, 120], [520, 230], [640, 250], [680, 120], [800, 120], [820, 300], [720, 420], [560, 380], [470, 470], [300, 470], [270, 340], [130, 360]], g: ["#e6ebec", "#dde4e6"], tree: ["#4c6e5c", "#7c9c8c"] }
  };
  var CARS = { red: "#c23a31", blue: "#2f6ca8", yellow: "#e2ab2d", green: "#3f8550", white: "#e9e4d8" }, OTHERS = ["#2f6ca8", "#e2ab2d", "#3f8550", "#e9e4d8", "#7a4f86", "#d9793a", "#c23a31"];
  var area = GK.area;
  var opt = GK.options([
    { k: "track", label: "Track", o: Object.keys(TRACKS).map(function (k) { return [k, TRACKS[k].name]; }), d: "meadow", restart: true },
    { k: "laps", label: "Laps", o: [[3, "3"], [5, "5"], [10, "10"]], d: 3, restart: true },
    { k: "rivals", label: "Rivals", o: [[0, "None"], [1, "1"], [3, "3"], [5, "5"]], d: 3, restart: true, redraw: true },
    { k: "level", label: "How fast they drive", o: [["easy", "Easy"], ["medium", "Medium"], ["hard", "Hard"]], d: "medium", restart: true, when: function () { return opt("rivals") > 0; } },
    { k: "gas", label: "Throttle", o: [["auto", "Automatic"], ["hand", "I press it"]], d: "auto", on: pads },
    { k: "car", label: "Your car", o: [["red", "Red", CARS.red], ["blue", "Blue", CARS.blue], ["yellow", "Yellow", CARS.yellow], ["green", "Green", CARS.green], ["white", "White", CARS.white]], d: "red", on: function (v) { if (cars) cars[0].col = CARS[v]; } }
  ]);
  area.innerHTML = '<div class="arc"><div class="bd-bar"><span class="seg2"></span></div><canvas aria-label="Circuit Racer"></canvas><div class="bdp-pad"><button data-k="left" aria-label="Steer left">◀</button><button data-k="brake" aria-label="Brake">Brake</button><button data-k="gas" aria-label="Accelerate">Go</button><button data-k="right" aria-label="Steer right">▶</button></div></div>';
  function pads() { area.querySelector('[data-k="gas"]').style.display = opt("gas") === "hand" ? "" : "none"; }
  GK.quick(area.querySelector(".seg2"), "track"); pads(); GK.realtime(function () { return state === "race"; });
  var canvas = area.querySelector("canvas"), ctx = canvas.getContext("2d"); GK.fitCanvas(canvas, VW, VH, 640);
  var line, map, cars = null, state, t, lights, keys = {}, pad = {}, shownAt = 0, best, skids, last = 0;

  function spline(p) { // closed Catmull-Rom, then evenly spaced points
    var raw = [], n = p.length, i, k;
    for (i = 0; i < n; i++) for (k = 0; k < 40; k++) {
      var a = p[(i + n - 1) % n], b = p[i], c = p[(i + 1) % n], d = p[(i + 2) % n], u = k / 40;
      raw.push([0, 1].map(function (j) { return 0.5 * (2 * b[j] + (c[j] - a[j]) * u + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * u * u + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * u * u * u); }));
    }
    var len = [0]; raw.push(raw[0]); for (i = 1; i < raw.length; i++) len.push(len[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
    var out = [], j = 0; for (i = 0; i < N; i++) { var at = len[len.length - 1] * i / N; while (len[j + 1] < at) j++; var f = (at - len[j]) / (len[j + 1] - len[j] || 1); out.push([raw[j][0] + (raw[j + 1][0] - raw[j][0]) * f, raw[j][1] + (raw[j + 1][1] - raw[j][1]) * f]); }
    return out;
  }
  function pt(i) { return line[((i % N) + N) % N]; }
  function dir(i) { var a = pt(i - 2), b = pt(i + 2); return Math.atan2(b[1] - a[1], b[0] - a[0]); }
  function turn(a) { while (a > Math.PI) a -= 2 * Math.PI; while (a < -Math.PI) a += 2 * Math.PI; return a; }
  function build() {
    var T = TRACKS[opt("track")], r = GK.rng(opt("track").length * 31 + 5); line = spline(T.pts);
    map = document.createElement("canvas"); map.width = W * 2; map.height = H * 2; var c = map.getContext("2d"); c.scale(2, 2);
    for (var s = 0; s < W; s += 45) { c.fillStyle = T.g[(s / 45) % 2]; c.fillRect(s, 0, 45, H); }
    for (s = 0; s < 900; s++) { c.fillStyle = r() < 0.5 ? "rgba(0,0,0,.05)" : "rgba(255,255,255,.07)"; c.fillRect(r() * W, r() * H, 2, 2); }
    function path() { c.beginPath(); line.forEach(function (p, i) { if (i) c.lineTo(p[0], p[1]); else c.moveTo(p[0], p[1]); }); c.closePath(); }
    c.lineJoin = "round"; path(); c.strokeStyle = "rgba(0,0,0,.18)"; c.lineWidth = TW + 22; c.stroke();
    path(); c.strokeStyle = "#ece7da"; c.lineWidth = TW + 12; c.stroke(); path(); c.setLineDash([13, 13]); c.strokeStyle = "#b8443a"; c.stroke(); c.setLineDash([]);
    path(); c.strokeStyle = "#55534f"; c.lineWidth = TW; c.stroke(); path(); c.strokeStyle = "#4c4a47"; c.lineWidth = TW * 0.5; c.stroke();
    path(); c.setLineDash([14, 20]); c.strokeStyle = "rgba(255,255,255,.28)"; c.lineWidth = 2; c.stroke(); c.setLineDash([]);
    var p0 = pt(0), a0 = dir(0); c.save(); c.translate(p0[0], p0[1]); c.rotate(a0);
    for (var gx = 0; gx < 2; gx++) for (var gy = 0; gy < 11; gy++) { c.fillStyle = (gx + gy) % 2 ? "#f5f2ea" : "#26231f"; c.fillRect(gx * 6 - 6, gy * 6 - 33, 6, 6); }
    c.fillStyle = "rgba(255,255,255,.4)"; for (var g = 0; g < 6; g++) { var side = g % 2 ? 1 : -1; c.fillRect(-28 - g * 22, side * 15 - 10, 2, 20); } c.restore();
    function clear(x, y, d) { return line.every(function (p) { return Math.hypot(p[0] - x, p[1] - y) > d; }); }
    for (var k = 0, n = 0; k < 900 && n < 46; k++) {
      var x = 16 + r() * (W - 32), y = 18 + r() * (H - 36), R = 11 + r() * 9; if (!clear(x, y, TW / 2 + 12 + R)) continue; n++;
      c.fillStyle = "rgba(0,0,0,.2)"; c.beginPath(); c.arc(x + 5, y + 6, R, 0, 7); c.fill(); c.fillStyle = T.tree[0]; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill();
      c.fillStyle = T.tree[1]; c.beginPath(); c.arc(x - R * 0.25, y - R * 0.28, R * 0.62, 0, 7); c.fill();
    }
  }
  function reset() {
    GK.cancelLater(); build(); cam = null; cars = []; skids = []; best = 0; t = 0; lights = 0; keys = {}; pad = {};
    var pool = OTHERS.filter(function (c) { return c !== CARS[opt("car")]; }), n = opt("rivals");
    for (var i = 0; i <= n; i++) {
      var slot = n - i, idx = N - 6 - slot * 5, p = pt(idx), a = dir(idx), side = (slot % 2 ? 1 : -1) * 15; // you start at the back
      cars.push({ x: p[0] - Math.sin(a) * side, y: p[1] + Math.cos(a) * side, a: a, v: 0, vx: 0, vy: 0, i: idx, lap: -1, col: i ? pool[i - 1] : CARS[opt("car")], me: !i, side: side * 0.8, skill: 0.94 + i * 0.018, t0: 0, done: 0 });
    }
    cars.forEach(function (c, i) { if (!i) return; }); cars[0].i = N - 6 - n * 5; var back = cars[0], p0 = pt(back.i), a0 = dir(back.i); back.x = p0[0] - Math.sin(a0) * back.side; back.y = p0[1] + Math.cos(a0) * back.side; back.a = a0;
    state = "ready"; stats();
  }
  function go() { if (state !== "ready") return; state = "lights"; GK.sfx("click"); }
  function prog(c) { return c.done ? 1e6 - c.done : c.lap * N + c.i; }
  function place() { var me = cars[0]; return 1 + cars.filter(function (c) { return c !== me && prog(c) > prog(me); }).length; }
  function key() { return "lap-" + TRACKS[opt("track")].name; }
  function stats() {
    var me = cars[0], o = { Lap: Math.min(Math.max(me.lap, 0) + 1, opt("laps")) + " of " + opt("laps") }; if (cars.length > 1) o.Place = place() + " of " + cars.length;
    o.Time = GK.time((me.done || t) / 60); var b = GK.best(key()); if (b) o["Best lap"] = b.toFixed(2) + " s"; GK.stats(o);
  }
  function drive(c, dt, steer, gas, brake, top) {
    var p = pt(c.i), off = Math.hypot(c.x - p[0], c.y - p[1]) > TW / 2 + 2; if (off) top = Math.min(top, 1.35);
    if (brake) c.v -= 0.085 * dt; else if (gas) c.v += 0.052 * (1 - c.v / (top * 1.12)) * dt * 1.6; else c.v -= 0.018 * dt;
    if (c.v > top) c.v -= (off ? 0.12 : 0.04) * dt; c.v = Math.max(brake && c.me ? -0.8 : 0, c.v);
    c.a += steer * 0.047 * Math.min(1, Math.abs(c.v) / 1.1) * (c.v < 0 ? -1 : 1) * (1 - Math.abs(c.v) * 0.07) * dt;
    var grip = Math.min(1, (opt("track") === "snow" ? 0.07 : 0.16) * dt); c.vx += (Math.cos(c.a) * c.v - c.vx) * grip; c.vy += (Math.sin(c.a) * c.v - c.vy) * grip;
    c.x = Math.max(8, Math.min(W - 8, c.x + c.vx * dt)); c.y = Math.max(8, Math.min(H - 8, c.y + c.vy * dt));
    var slip = Math.abs(Math.cos(c.a) * c.vy - Math.sin(c.a) * c.vx); if (slip > 0.55 && !off) { skids.push([c.x - Math.cos(c.a) * 9, c.y - Math.sin(c.a) * 9, c.a]); if (skids.length > 260) skids.shift(); }
    var bi = c.i, bd = 1e9; for (var k = -10; k <= 14; k++) { var q = pt(c.i + k), d = Math.hypot(c.x - q[0], c.y - q[1]); if (d < bd) { bd = d; bi = c.i + k; } }
    if (bi >= N) { bi -= N; line1(c); } else if (bi < 0) { bi += N; c.lap--; } c.i = bi;
  }
  function line1(c) { // over the start line
    c.lap++; if (c.lap === 0) { c.t0 = t; return; }
    if (c.me && c.lap > (c.top || 0)) {
      c.top = c.lap; var s = (t - c.t0) / 60, b = GK.best(key(), Math.round(s * 100) / 100, true); best = best ? Math.min(best, s) : s; c.t0 = t;
      if (c.lap < opt("laps")) { GK.toast("Lap " + c.lap + ": " + s.toFixed(2) + " s" + (b.isNew ? ", your best" : "")); GK.sfx("score"); }
    }
    if (c.lap >= opt("laps") && !c.done) { c.done = t; if (c.me) finish(); }
  }
  function finish() {
    var pos = place(); state = "over"; stats(); GK.sfx(pos === 1 ? "win" : "score"); if (cars.length > 1 && pos === 1) GK.store("cr:wins", (GK.store("cr:wins") || 0) + 1);
    GK.later(function () {
      GK.overlay({ title: cars.length < 2 ? "Finished" : pos === 1 ? "You won the race" : "You came " + ["", "", "second", "third", "fourth", "fifth", "sixth"][pos], stats: [["Track", TRACKS[opt("track")].name], ["Time", GK.time(cars[0].done / 60)], ["Best lap", best.toFixed(2) + " s"]].concat(cars.length > 1 ? [["Races won", GK.store("cr:wins") || 0]] : []), buttons: [{ label: "Race again", onClick: function () { reset(); go(); } }] });
    }, 900);
  }
  function step(dt) {
    if (state === "ready") return;
    if (state === "lights") { var was = Math.floor(lights); lights += dt / 45; if (Math.floor(lights) !== was) GK.sfx(lights >= 3 ? "score" : "click"); if (lights >= 3) state = "race"; return; }
    t += dt; var me = cars[0];
    if (state === "race") {
      var st = (keys.ArrowRight || keys.d || pad.right ? 1 : 0) - (keys.ArrowLeft || keys.a || pad.left ? 1 : 0), br = keys.ArrowDown || keys.s || pad.brake;
      drive(me, dt, st, opt("gas") === "auto" || keys.ArrowUp || keys.w || pad.gas, br, 2.7);
    } else drive(me, dt, Math.max(-1, Math.min(1, turn(aim(me, 16) - me.a) * 4)), true, false, 1.6);
    var base = { easy: 2.08, medium: 2.4, hard: 2.62 }[opt("level")];
    cars.forEach(function (c, n) {
      if (!n) return; var want = turn(aim(c, 14 + c.v * 4) - c.a), bend = Math.abs(turn(dir(c.i + 34) - dir(c.i + 4)));
      drive(c, dt, Math.max(-1, Math.min(1, want * 4)), true, bend > 0.9 && c.v > base * 0.82, base * c.skill * (c.done ? 0.6 : 1) * (prog(c) > prog(me) + 90 ? 0.94 : 1));
    });
    for (var i = 0; i < cars.length; i++) for (var j = i + 1; j < cars.length; j++) { var a = cars[i], b = cars[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; if (d < 19) { var push = (19 - d) / 2, ux = dx / d, uy = dy / d; a.x -= ux * push; a.y -= uy * push; b.x += ux * push; b.y += uy * push; a.v *= 0.985; b.v *= 0.985; if ((a.me || b.me) && push > 1.2) GK.sfx("click"); } }
    if (t - shownAt > 12 || t < shownAt) { shownAt = t; stats(); }
  }
  function aim(c, ahead) { var k = Math.round(c.i + ahead), p = pt(k), a = dir(k), s = c.side || 0; return Math.atan2(p[1] + Math.cos(a) * s - c.y, p[0] - Math.sin(a) * s - c.x); }
  function drawCar(c) {
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.a);
    ctx.fillStyle = "rgba(0,0,0,.3)"; ctx.beginPath(); ctx.roundRect(-11, -5, 26, 15, 4); ctx.fill();
    ctx.fillStyle = "#1d1a17"; [[-9, -9], [6, -9], [-9, 6], [6, 6]].forEach(function (w) { ctx.fillRect(w[0], w[1], 7, 3); });
    ctx.fillStyle = c.col; ctx.beginPath(); ctx.roundRect(-13, -7.5, 27, 15, 5); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,.28)"; ctx.fillRect(-12, -1.6, 25, 3.2);
    ctx.fillStyle = "#22303a"; ctx.beginPath(); ctx.roundRect(-5, -5.5, 11, 11, 3); ctx.fill(); ctx.fillStyle = c.col; ctx.beginPath(); ctx.roundRect(-4, -4.5, 6, 9, 2); ctx.fill();
    ctx.fillStyle = "#fff3c4"; ctx.fillRect(12, -6, 2, 3); ctx.fillRect(12, 3, 2, 3); ctx.restore();
  }
  function draw() {
    var me = cars[0]; ctx.save();
    if (NEAR) {
      var tx = Math.max(0, Math.min(W - VW, me.x + me.vx * 22 - VW / 2)), ty = Math.max(0, Math.min(H - VH, me.y + me.vy * 22 - VH / 2));
      if (!cam) cam = [tx, ty]; cam[0] += (tx - cam[0]) * 0.07; cam[1] += (ty - cam[1]) * 0.07; ctx.translate(-cam[0], -cam[1]);
    }
    ctx.drawImage(map, 0, 0, W, H); ctx.fillStyle = "rgba(25,22,18,.3)";
    skids.forEach(function (s) { ctx.save(); ctx.translate(s[0], s[1]); ctx.rotate(s[2]); ctx.fillRect(-2, -6, 4, 2); ctx.fillRect(-2, 4, 4, 2); ctx.restore(); });
    for (var i = cars.length - 1; i >= 0; i--) drawCar(cars[i]);
    ctx.fillStyle = "#fff"; ctx.strokeStyle = "rgba(0,0,0,.6)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(me.x, me.y - 16); ctx.lineTo(me.x - 6, me.y - 26); ctx.lineTo(me.x + 6, me.y - 26); ctx.closePath(); ctx.fill(); ctx.stroke(); ctx.restore();
    if (NEAR) {
      ctx.save(); ctx.translate(VW - 112, 8); ctx.scale(0.1155, 0.1155); ctx.fillStyle = "rgba(26,22,18,.72)"; ctx.beginPath(); ctx.roundRect(0, 0, W, H, 40); ctx.fill();
      ctx.strokeStyle = "#e8e1d2"; ctx.lineWidth = 30; ctx.beginPath(); line.forEach(function (p, i) { if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }); ctx.closePath(); ctx.stroke();
      for (i = cars.length - 1; i >= 0; i--) { ctx.fillStyle = cars[i].col; ctx.strokeStyle = "#1d1a17"; ctx.lineWidth = 10; ctx.beginPath(); ctx.arc(cars[i].x, cars[i].y, i ? 28 : 40, 0, 7); ctx.fill(); ctx.stroke(); } ctx.restore();
    }
    if (state === "ready" || state === "lights" || (state === "race" && t < 40)) {
      ctx.fillStyle = "#26231f"; ctx.beginPath(); ctx.roundRect(VW / 2 - 92, VH * 0.35, 184, 66, 8); ctx.fill();
      for (i = 0; i < 3; i++) { ctx.fillStyle = state === "race" ? "#4fae5c" : state === "lights" && lights > i ? "#d8412f" : "#4a453d"; ctx.beginPath(); ctx.arc(VW / 2 - 56 + i * 56, VH * 0.35 + 33, 19, 0, 7); ctx.fill(); }
      if (state === "ready") { ctx.fillStyle = "rgba(26,22,18,.85)"; ctx.beginPath(); ctx.roundRect(VW / 2 - (NEAR ? 130 : 190), VH * 0.35 + 78, NEAR ? 260 : 380, 46, 8); ctx.fill(); ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.font = "600 18px 'Source Sans 3', sans-serif"; ctx.fillText(NEAR ? "Tap the track to start" : "Tap the track or press any arrow key to start", VW / 2, VH * 0.35 + 102); }
    }
  }
  function loop(now) { var dt = Math.min((now - (last || now)) / 16.67, 2.5); last = now; if (GK.running()) step(dt); draw(); requestAnimationFrame(loop); }
  window.addEventListener("keydown", function (e) { if (GK.overlayOpen() || !GK.isPlaying()) return; var k = e.key.length === 1 ? e.key.toLowerCase() : e.key; keys[k] = true; if (/Arrow| /.test(e.key)) { e.preventDefault(); go(); } else if ("wasd".indexOf(k) >= 0) go(); });
  window.addEventListener("keyup", function (e) { keys[e.key.length === 1 ? e.key.toLowerCase() : e.key] = false; });
  window.addEventListener("blur", function () { keys = {}; pad = {}; });
  canvas.addEventListener("pointerdown", function (e) { if (state === "ready") return go(); var r = canvas.getBoundingClientRect(); pad[e.clientX < r.left + r.width / 2 ? "left" : "right"] = true; });
  area.querySelector(".bdp-pad").addEventListener("pointerdown", function (e) { var b = e.target.closest("button"); if (!b) return; e.preventDefault(); go(); pad[b.dataset.k] = true; b.setPointerCapture && b.releasePointerCapture && 0; });
  ["pointerup", "pointercancel"].forEach(function (n) { window.addEventListener(n, function () { pad = {}; }); });
  GK.onRestart(reset);
  window.__cr = { go: go, auto: function (n) { go(); for (var i = 0; i < n && state !== "over"; i++) { var me = cars[0]; if (state === "race") { var w = turn(aim(me, 18) - me.a); pad = { left: w < -0.08, right: w > 0.08 }; } step(1); } pad = {}; draw(); return this.state(); }, state: function () { return { state: state, lap: cars[0].lap, place: place(), t: Math.round(t / 60), laps: cars.map(function (c) { return c.lap; }), best: best }; } };
  reset(); requestAnimationFrame(loop);
})();
