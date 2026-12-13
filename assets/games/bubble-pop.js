/* Bubble Pop: aim, shoot and pop groups of three. Levels, endless and 90-second play. */
(function () {
  "use strict";
  var R = 18, COLS = 12, W = COLS * R * 2 + R, H = 640, ROWH = R * 1.732, LOSE = H - 116, LEVELS = 40;
  var COL = [["#f08a80", "#c8372f"], ["#f7d560", "#d69a14"], ["#85cf87", "#35893f"], ["#85bdec", "#2569ad"], ["#c99ae0", "#8740a8"], ["#f5b36a", "#d0661b"]];
  var MARK = ["●", "▲", "■", "◆", "★", "✚"];
  var BG = { sea: ["#39616f", "#1d3640", "#8fc1cf"], forest: ["#4b6b4a", "#24382a", "#c2d69a"], dusk: ["#a8665a", "#3d2a3a", "#f2c08a"], paper: ["#efe6d3", "#d8c9ab", "#a08c66"] };
  var DIFF = { easy: { colors: 4, misses: 7, rows: 5, shots: 1.3 }, normal: { colors: 5, misses: 5, rows: 6, shots: 1 }, hard: { colors: 6, misses: 4, rows: 7, shots: 0.85 } };
  var area = GK.area;
  var opt = GK.options([
    { k: "mode", label: "Game", o: [["levels", "Levels"], ["endless", "Endless"], ["timed", "90 seconds"]], d: "levels", restart: true, note: "Levels: clear the board before you run out of bubbles. Endless: misses push the ceiling down." },
    { k: "diff", label: "Difficulty", o: [["easy", "Easy"], ["normal", "Normal"], ["hard", "Hard"]], d: "easy", restart: true },
    { k: "guide", label: "Aiming guide", o: [["long", "With bounces"], ["short", "Short"], ["off", "Off"]], d: "long" },
    { k: "bg", label: "Background", o: [["sea", "Sea", "#39616f"], ["forest", "Forest", "#4b6b4a"], ["dusk", "Dusk", "#a8665a"], ["paper", "Paper", "#e5d9bf"]], d: "sea" },
    { k: "marks", label: "Shapes on the bubbles", note: "Easier if colours look alike to you", t: "toggle", d: false, on: function () { sprites = null; } }
  ]);
  area.innerHTML = '<div class="arc"><div class="bd-bar"><span class="seg2"></span>' + GK.tool("levels", "Choose level", "flag") + GK.tool("swap", "Swap") + '</div><canvas aria-label="Bubble Pop. Move to aim, click or tap to shoot."></canvas></div>';
  var canvas = area.querySelector("canvas"), ctx = canvas.getContext("2d"), levelBtn = area.querySelector('[data-act="levels"]');
  GK.quick(area.querySelector(".seg2"), "mode");
  GK.fitCanvas(canvas, W, H, 660);
  var grid, shot, cur, nxt, aim = -Math.PI / 2, score, shotsLeft, misses, time, state, offset, level = 1, fall = [], pops = [], tags = [], last = 0, sx = W / 2, sy = H - 50, recoil = 0, push = 0, sprites = null;
  function D() { return DIFF[opt("diff")]; }
  function key(r, c) { return r + "," + c; }
  function pos(r, c) { return { x: R + c * R * 2 + ((r + offset) % 2 ? R : 0), y: R + r * ROWH - push }; }
  function maxC(r) { return (r + offset) % 2 ? COLS - 1 : COLS; }
  function each(fn) { for (var k in grid) { var i = k.indexOf(","); fn(+k.slice(0, i), +k.slice(i + 1), k); } }
  function count() { return Object.keys(grid).length; }
  function reached() { return Math.min(GK.store("bp:level:" + opt("diff")) || 1, LEVELS); }

  /* every level has its own outline and the same bubbles each time you play it */
  var SHAPES = [
    function (r, c, n) { return true; },
    function (r, c, n) { return Math.abs(c - 5.5) + r * 0.9 < 7.2; },
    function (r, c, n) { return c % 4 !== 3 || r === 0; },
    function (r, c, n) { return (r + c) % 5 !== 0 || r === 0; },
    function (r, c, n) { return r < 2 || c < 3 || c > 8; },
    function (r, c, n) { return Math.abs(c - 5.5) > r * 0.7 - 0.8 || r === 0; },
    function (r, c, n) { return r % 3 !== 2 || c % 5 === 2; },
    function (r, c, n) { return Math.hypot(c - 5.5, (r - n / 2) * 0.9) < 4.9 || r === 0; }
  ];
  function buildLevel() {
    var rng = GK.rng(level * 977 + { easy: 1, normal: 2, hard: 3 }[opt("diff")] * 31), n = Math.min(4 + Math.floor(level / 5) + (opt("diff") === "hard" ? 1 : 0), 11);
    var colors = Math.min(3 + Math.floor((level + 2) / 6), D().colors), shape = SHAPES[(level - 1) % SHAPES.length];
    for (var r = 0; r < n; r++) for (var c = 0; c < maxC(r); c++) if (shape(r, c, n)) {
      var near = neighbors(r, c).map(function (p) { return grid[key(p[0], p[1])]; }).filter(function (v) { return v !== undefined; });
      grid[key(r, c)] = near.length && rng() < 0.5 ? near[Math.floor(rng() * near.length)] : Math.floor(rng() * colors);
    }
    dropLoose(true);
    shotsLeft = Math.round((count() / 3.1 + 5 + colors) * D().shots);
  }
  function fill(rows) { for (var r = 0; r < rows; r++) for (var c = 0; c < maxC(r); c++) if (grid[key(r, c)] === undefined) grid[key(r, c)] = Math.floor(Math.random() * D().colors); }
  function reset() {
    grid = {}; offset = 0; score = 0; misses = 0; time = 90; state = "ready"; fall = []; pops = []; tags = []; push = 0; shot = null;
    if (opt("mode") === "levels") { level = Math.min(level, reached()); buildLevel(); } else fill(D().rows);
    cur = pick(); nxt = pick(); levelBtn.hidden = opt("mode") !== "levels"; stats();
  }
  function pick() { var s = {}; each(function (r, c, k) { s[grid[k]] = 1; }); s = Object.keys(s).map(Number); return s.length ? s[Math.floor(Math.random() * s.length)] : 0; }
  function bestKey() { return "score-" + (opt("mode") === "timed" ? "90 seconds" : "endless") + ", " + opt("diff"); }
  function stats() {
    var m = opt("mode"), o = {};
    if (m === "levels") { o.Level = level; o.Bubbles = shotsLeft; } else if (m === "timed") o.Time = GK.time(Math.ceil(time)); else o.Misses = misses + " of " + D().misses;
    o.Score = score; if (m !== "levels") o.Best = Math.max(GK.best(bestKey()) || 0, score);
    GK.stats(o);
  }
  function neighbors(r, c) {
    var d = (r + offset) % 2 ? [[0, -1], [0, 1], [-1, 0], [-1, 1], [1, 0], [1, 1]] : [[0, -1], [0, 1], [-1, -1], [-1, 0], [1, -1], [1, 0]];
    return d.map(function (v) { return [r + v[0], c + v[1]]; }).filter(function (p) { return p[0] >= 0 && p[1] >= 0 && p[1] < maxC(p[0]); });
  }
  function flood(r, c, test) {
    var seen = {}, out = [], stack = [[r, c]];
    while (stack.length) {
      var p = stack.pop(), k = key(p[0], p[1]);
      if (seen[k] || grid[k] === undefined || !test(grid[k])) continue;
      seen[k] = 1; out.push(p); neighbors(p[0], p[1]).forEach(function (n) { stack.push(n); });
    }
    return out;
  }
  function dropLoose(quiet) {
    var held = {}, n = 0;
    for (var c = 0; c < maxC(0); c++) if (grid[key(0, c)] !== undefined && !held[key(0, c)]) flood(0, c, function () { return true; }).forEach(function (g) { held[key(g[0], g[1])] = 1; });
    each(function (r, c, k) { if (!held[k]) { if (!quiet) { var p = pos(r, c); fall.push({ x: p.x, y: p.y, vx: (Math.random() - 0.5) * 2, vy: -2, k: grid[k] }); } delete grid[k]; n++; } });
    return n;
  }
  function fire() {
    if (GK.paused()) return;
    if (state === "ready") state = "play";
    if (state !== "play" || shot || (opt("mode") === "levels" && !shotsLeft)) return;
    shot = { x: sx, y: sy, vx: Math.cos(aim) * 15, vy: Math.sin(aim) * 15, k: cur }; recoil = 1;
    cur = nxt; nxt = pick(); if (opt("mode") === "levels") shotsLeft--;
    GK.sfx("shoot"); stats();
  }
  function swap() { if (state === "over" || GK.paused()) return; var t = cur; cur = nxt; nxt = t; GK.sfx("click"); }
  function land() {
    var best = null;
    for (var r = 0; r < 22; r++) for (var c = 0; c < maxC(r); c++) {
      if (grid[key(r, c)] !== undefined) continue;
      var p = pos(r, c), d = Math.hypot(p.x - shot.x, p.y - shot.y);
      if (d < R * 3 && (!best || d < best.d) && (r === 0 || neighbors(r, c).some(function (n) { return grid[key(n[0], n[1])] !== undefined; }))) best = { r: r, c: c, d: d };
    }
    if (!best) { shot = null; return; }
    var k = shot.k; grid[key(best.r, best.c)] = k; shot = null;
    var group = flood(best.r, best.c, function (v) { return v === k; }), m = opt("mode");
    if (group.length >= 3) {
      group.forEach(function (g) { var q = pos(g[0], g[1]); burst(q.x, q.y, k); delete grid[key(g[0], g[1])]; });
      var n = dropLoose(), gain = group.length * 10 + n * 20, at = pos(best.r, best.c);
      score += gain; tags.push({ x: at.x, y: at.y, t: "+" + gain, l: 1, big: n > 4 }); GK.sfx(n > 4 ? "boom" : "score");
    } else { GK.sfx("place"); if (m === "endless" && ++misses >= D().misses) { misses = 0; addRow(); } }
    var left = count();
    if (!left && m === "levels") return won();
    if (m === "timed" && left < 40) { addRow(); addRow(); addRow(); }
    if (m === "endless" && left < 14) { if (!left) { score += 500; GK.toast("Board cleared, 500 extra"); } addRow(); addRow(); addRow(); }
    if (grid && left) { var have = {}; each(function (r, c, kk) { have[grid[kk]] = 1; }); if (!have[cur]) cur = pick(); if (!have[nxt]) nxt = pick(); } // never hand out a colour that is gone
    stats();
    var low = 0; each(function (r, c) { low = Math.max(low, R + r * ROWH + R); });
    if (low > LOSE) over("The bubbles reached the line");
    else if (m === "levels" && !shotsLeft) over("Out of bubbles, " + left + " still up");
  }
  function addRow() {
    var ng = {}; each(function (r, c, k) { ng[key(r + 1, c)] = grid[k]; });
    offset ^= 1; grid = ng; push += ROWH;
    for (var c = 0; c < maxC(0); c++) grid[key(0, c)] = Math.floor(Math.random() * D().colors);
    GK.sfx("bad");
  }
  function burst(x, y, k) { for (var i = 0; i < 7; i++) { var a = Math.random() * 7, s = 1.5 + Math.random() * 2.5; pops.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: 1, col: COL[k][0] }); } }
  function won() {
    state = "over"; var bonus = shotsLeft * 25, stars = shotsLeft >= 10 ? 3 : shotsLeft >= 4 ? 2 : 1, id = opt("diff") + ":" + level; score += bonus;
    var all = GK.store("bp:stars") || {}; all[id] = Math.max(all[id] || 0, stars); GK.store("bp:stars", all);
    if (level < LEVELS && reached() <= level) GK.store("bp:level:" + opt("diff"), level + 1);
    GK.best("level-" + opt("diff"), level); GK.sfx("win"); stats();
    var b = [{ label: "Play it again", onClick: reset }];
    if (level < LEVELS) b.unshift({ label: "Level " + (level + 1), onClick: function () { level++; reset(); } });
    setTimeout(function () { GK.overlay({ title: '<span class="bp-stars" aria-label="' + stars + ' of 3 stars">' + "★★★".slice(0, stars) + "<i>" + "★★★".slice(stars) + "</i></span>Level " + level + " cleared", stats: [["Score", score], ["Bubbles left", shotsLeft + " (" + bonus + " points)"]], buttons: b }); }, 600);
  }
  function over(why) {
    state = "over"; GK.sfx("lose");
    var m = opt("mode"), b = m === "levels" ? null : GK.best(bestKey(), score), rows = [["Score", score + (b && b.isNew && score ? " (best yet)" : "")]];
    if (b) rows.push(["Best", b.best]);
    stats(); setTimeout(function () { GK.overlay({ title: m === "timed" ? "Time" : m === "levels" ? "Level not cleared" : "Game over", text: why + ".", stats: rows, buttons: [{ label: m === "levels" ? "Try again" : "Play again", onClick: reset }] }); }, 400);
  }
  function chooser() {
    if (GK.paused()) return;
    var ov = GK.overlay({ title: "Choose a level", buttons: [{ label: "Back to the game" }] }), box = document.createElement("div"), top = reached(), stars = GK.store("bp:stars") || {};
    box.className = "bp-levels";
    for (var i = 1; i <= LEVELS; i++) box.innerHTML += '<button type="button" data-l="' + i + '"' + (i > top ? " disabled" : "") + (i === level ? ' class="on"' : "") + ">" + i + "<small>" + "★".repeat(stars[opt("diff") + ":" + i] || 0) + "</small></button>";
    box.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b && !b.disabled) { level = +b.dataset.l; GK.hideOverlay(); reset(); } });
    ov.querySelector(".box").insertBefore(box, ov.querySelector(".btns"));
  }

  /* ---------- drawing ---------- */
  function makeSprites() {
    var S = 3;
    sprites = COL.map(function (col, k) {
      var c = document.createElement("canvas"), x = c.getContext("2d"), m = R * S, r = m - S; c.width = c.height = m * 2;
      var g = x.createRadialGradient(m * 0.7, m * 0.62, r * 0.1, m, m, r); g.addColorStop(0, "#fff6ec"); g.addColorStop(0.28, col[0]); g.addColorStop(1, col[1]);
      x.fillStyle = g; x.beginPath(); x.arc(m, m, r, 0, 7); x.fill(); x.strokeStyle = "rgba(30,20,10,.35)"; x.lineWidth = S; x.stroke();
      x.fillStyle = "rgba(255,255,255,.75)"; x.beginPath(); x.ellipse(m * 0.64, m * 0.55, r * 0.2, r * 0.11, -0.7, 0, 7); x.fill();
      if (opt("marks")) { x.fillStyle = "rgba(30,18,8,.72)"; x.font = r * 0.95 + "px 'Segoe UI Symbol','Noto Sans Symbols2',sans-serif"; x.textAlign = "center"; x.textBaseline = "middle"; x.fillText(MARK[k], m, m * 1.06); }
      return c;
    });
  }
  function bubble(x, y, k, s) { var r = R * (s || 1); ctx.drawImage(sprites[k], x - r, y - r, r * 2, r * 2); }
  function step(dt) {
    if (opt("mode") === "timed" && state === "play") { var b = Math.ceil(time); time = Math.max(0, time - dt / 60); if (Math.ceil(time) !== b) { stats(); if (time < 10) GK.sfx("click"); } if (!time) { shot = null; over("You popped until the last second"); } }
    push = Math.max(0, push - dt * 4); recoil = Math.max(0, recoil - dt * 0.12);
    for (var i = 0; i < 4 && shot; i++) {
      shot.x += shot.vx * dt / 4; shot.y += shot.vy * dt / 4;
      if (shot.x < R) { shot.x = R; shot.vx *= -1; GK.sfx("click"); } if (shot.x > W - R) { shot.x = W - R; shot.vx *= -1; GK.sfx("click"); }
      var hit = shot.y < R; if (!hit) for (var k in grid) { var j = k.indexOf(","), p = pos(+k.slice(0, j), +k.slice(j + 1)); if (Math.hypot(p.x - shot.x, p.y - shot.y) < R * 1.74) { hit = true; break; } }
      if (hit) land();
    }
    fall.forEach(function (f) { f.vy += 0.5 * dt; f.y += f.vy * dt; f.x += f.vx * dt; }); fall = fall.filter(function (f) { return f.y < H + 30; });
    pops.forEach(function (p) { p.x += p.vx * dt; p.y += p.vy * dt; p.l -= 0.05 * dt; }); pops = pops.filter(function (p) { return p.l > 0; });
    tags.forEach(function (t) { t.y -= 0.7 * dt; t.l -= 0.02 * dt; }); tags = tags.filter(function (t) { return t.l > 0; });
  }
  function guide() {
    var g = opt("guide"); if (g === "off" || state === "over") return;
    var x = sx, y = sy, vx = Math.cos(aim) * 4, vy = Math.sin(aim) * 4, max = g === "long" ? 400 : 42, dark = opt("bg") === "paper";
    ctx.fillStyle = dark ? "rgba(60,45,25,.5)" : "rgba(255,255,255,.55)";
    for (var i = 1; i < max; i++) {
      x += vx; y += vy; if (x < R || x > W - R) { vx *= -1; x += vx * 2; }
      if (y < R) break;
      var stop = false; for (var k in grid) { var j = k.indexOf(","), p = pos(+k.slice(0, j), +k.slice(j + 1)); if (Math.hypot(p.x - x, p.y - y) < R * 1.74) { stop = true; break; } }
      if (i > 8 && i % 5 === 0) { ctx.beginPath(); ctx.arc(x, y, 2.4, 0, 7); ctx.fill(); }
      if (stop) { if (g === "long") { ctx.strokeStyle = ctx.fillStyle; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, R - 2, 0, 7); ctx.stroke(); } break; }
    }
  }
  function draw() {
    if (!sprites) makeSprites();
    var pal = BG[opt("bg")], bg = ctx.createLinearGradient(0, 0, 0, H), paper = opt("bg") === "paper"; bg.addColorStop(0, pal[0]); bg.addColorStop(1, pal[1]);
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = pal[2]; ctx.globalAlpha = 0.1; // low hills or waves at the bottom
    [0, 1, 2].forEach(function (l) { ctx.beginPath(); ctx.moveTo(0, H); for (var x = 0; x <= W; x += 15) ctx.lineTo(x, H - 150 + l * 45 + Math.sin(x / (70 - l * 12) + l * 2) * 22); ctx.lineTo(W, H); ctx.fill(); });
    ctx.globalAlpha = 1;
    ctx.strokeStyle = paper ? "rgba(150,50,30,.45)" : "rgba(255,225,200,.4)"; ctx.lineWidth = 2; ctx.setLineDash([10, 8]); ctx.beginPath(); ctx.moveTo(0, LOSE); ctx.lineTo(W, LOSE); ctx.stroke(); ctx.setLineDash([]);
    guide();
    each(function (r, c, k) { var p = pos(r, c); if (p.y > -R) bubble(p.x, p.y, grid[k]); });
    fall.forEach(function (f) { bubble(f.x, f.y, f.k); });
    pops.forEach(function (p) { ctx.globalAlpha = p.l; ctx.fillStyle = p.col; ctx.beginPath(); ctx.arc(p.x, p.y, 3.5 * p.l + 1, 0, 7); ctx.fill(); }); ctx.globalAlpha = 1;
    if (shot) bubble(shot.x, shot.y, shot.k);
    // launcher: a brass tube on a wooden stand
    ctx.save(); ctx.translate(sx, sy); ctx.rotate(aim + Math.PI / 2); ctx.translate(0, recoil * 7);
    ctx.fillStyle = "#b98f4a"; ctx.beginPath(); ctx.roundRect(-R - 3, -R - 24, R * 2 + 6, 26, 5); ctx.fill(); ctx.fillStyle = "#e2c078"; ctx.fillRect(-R + 2, -R - 24, 7, 26); ctx.fillStyle = "#8c6730"; ctx.fillRect(-R - 3, -R - 24, R * 2 + 6, 4); ctx.restore();
    ctx.fillStyle = "#6f4a2a"; ctx.beginPath(); ctx.arc(sx, sy, R + 11, 0, 7); ctx.fill(); ctx.fillStyle = "#53351c"; ctx.beginPath(); ctx.arc(sx, sy, R + 3, 0, 7); ctx.fill();
    if (state !== "over" && !(opt("mode") === "levels" && !shotsLeft)) bubble(sx, sy, cur, shot ? 0.8 : 1);
    var ink = paper ? "#4a3a22" : "#fff";
    ctx.textAlign = "center"; ctx.fillStyle = ink; ctx.font = "600 14px 'Source Sans 3', sans-serif"; ctx.globalAlpha = 0.85; ctx.fillText("Next", sx + 84, sy + 34); ctx.globalAlpha = 1;
    if (opt("mode") !== "levels" || shotsLeft > 1) bubble(sx + 84, sy, nxt, 0.78);
    if (opt("mode") === "endless") for (var i = 0; i < D().misses; i++) { ctx.beginPath(); ctx.arc(22 + i * 17, sy + 4, 5.5, 0, 7); ctx.fillStyle = i < D().misses - misses ? ink : "rgba(0,0,0,.25)"; ctx.fill(); }
    if (opt("mode") === "levels") { ctx.textAlign = "left"; ctx.fillStyle = ink; ctx.font = "700 30px 'Source Sans 3', sans-serif"; ctx.fillText(shotsLeft, 18, sy + 8); ctx.font = "600 14px 'Source Sans 3', sans-serif"; ctx.fillText("bubbles left", 18, sy + 28); }
    tags.forEach(function (t) { ctx.globalAlpha = Math.min(1, t.l * 2); ctx.textAlign = "center"; ctx.font = "700 " + (t.big ? 30 : 20) + "px 'Source Sans 3', sans-serif"; ctx.lineWidth = 4; ctx.strokeStyle = "rgba(0,0,0,.45)"; ctx.strokeText(t.t, t.x, t.y); ctx.fillStyle = "#fff"; ctx.fillText(t.t, t.x, t.y); }); ctx.globalAlpha = 1;
    if (state === "ready") { ctx.fillStyle = "rgba(25,18,10,.78)"; ctx.beginPath(); ctx.roundRect(W / 2 - 150, H - 250, 300, 52, 8); ctx.fill(); ctx.fillStyle = "#fff"; ctx.textAlign = "center"; ctx.font = "600 17px 'Source Sans 3', sans-serif"; ctx.fillText(opt("mode") === "levels" ? "Level " + level + ". Aim, then tap to shoot" : "Aim, then tap to shoot", W / 2, H - 218); }
  }
  function loop(now) { var dt = Math.min((now - (last || now)) / 16.67, 2.5); last = now; if (GK.running()) step(dt); draw(); requestAnimationFrame(loop); }

  /* ---------- input ---------- */
  function xy(e) { var r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H]; }
  function setAim(p) { aim = Math.max(-Math.PI + 0.12, Math.min(-0.12, Math.atan2(Math.min(p[1] - sy, -15), p[0] - sx))); }
  function onNext(p) { return Math.hypot(p[0] - sx - 84, p[1] - sy) < 34 || Math.hypot(p[0] - sx, p[1] - sy) < 26; }
  canvas.addEventListener("pointermove", function (e) { setAim(xy(e)); });
  canvas.addEventListener("pointerdown", function (e) { var p = xy(e); if (onNext(p)) return swap(); setAim(p); if (e.pointerType === "mouse") fire(); else canvas.dataset.aim = 1; });
  canvas.addEventListener("pointerup", function () { if (canvas.dataset.aim) { delete canvas.dataset.aim; fire(); } });
  window.addEventListener("keydown", function (e) {
    if (GK.overlayOpen() || !GK.isPlaying()) return;
    if (e.key === "ArrowLeft") aim = Math.max(-Math.PI + 0.12, aim - 0.04); else if (e.key === "ArrowRight") aim = Math.min(-0.12, aim + 0.04);
    else if (e.key === " " || e.key === "ArrowUp") fire(); else if (e.key === "ArrowDown" || e.key.toLowerCase() === "s") swap(); else return;
    e.preventDefault();
  });
  area.querySelector('[data-act="swap"]').addEventListener("click", swap);
  levelBtn.addEventListener("click", chooser);
  GK.realtime(function () { return state === "play" && (opt("mode") === "timed" || !!shot); });
  GK.onRestart(reset);
  window.__bp2 = { fire: function (a) { if (a !== undefined) aim = a; fire(); }, swap: swap, tick: function (n) { for (var i = 0; i < n; i++) step(1); draw(); }, clear: function () { var k = Object.keys(grid); k.forEach(function (x) { delete grid[x]; }); grid["0,5"] = cur; grid["0,6"] = cur; },
    state: function () { return { state: state, score: score, bubbles: count(), shots: shotsLeft, level: level, cur: cur, nxt: nxt, misses: misses, time: time }; } };
  level = reached(); reset(); requestAnimationFrame(loop);
})();
