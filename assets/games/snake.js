/* Snake */
(function () {
  "use strict";
  var N = 20, W = 480, H = 480, CS = W / N, rocks = [];
  var SPEEDS = { slow: 135, normal: 95, fast: 65 };
  var area = GK.area;
  var opt = GK.options([
    { k: "speed", label: "Speed", o: [["slow", "Slow"], ["normal", "Normal"], ["fast", "Fast"]], d: "normal", restart: true },
    { k: "size", label: "Board size", o: [[16, "Small"], [20, "Medium"], [24, "Large"]], d: 20, restart: true },
    { k: "edge", label: "At the edge", o: [["wall", "Walls"], ["wrap", "Come out on the other side"]], d: "wall", restart: true },
    { k: "rocks", label: "Stones on the board", t: "toggle", d: false, restart: true },
    { k: "look", label: "Ground", o: [["grass", "Meadow", "#93c25a"], ["sand", "Beach", "#e3c68c"], ["night", "Night", "#3b4a52"]], d: "grass", on: function () { boardImg = null; draw(); } }
  ]);
  area.innerHTML = '<div class="arc"><div class="bd-bar"><span class="seg2"></span></div><canvas aria-label="Snake game board"></canvas></div>';
  GK.quick(area.querySelector(".seg2"), "speed"); GK.realtime(function () { return state === "play"; });
  var canvas = area.querySelector("canvas"), ctx = canvas.getContext("2d");
  GK.fitCanvas(canvas, W, H, 560);

  var snake, dir, queue, apple, score, state, acc, last, eatPulse = 0, deathFlash = 0;
  function key() { return "score-" + opt("speed") + ", " + { 16: "small", 20: "medium", 24: "large" }[N] + (opt("edge") === "wrap" ? ", open edges" : "") + (opt("rocks") ? ", stones" : ""); }
  function reset() {
    if (N !== opt("size")) { N = opt("size"); CS = W / N; boardImg = null; }
    var m = N / 2; snake = [{ x: 7, y: m }, { x: 6, y: m }, { x: 5, y: m }]; rocks = [];
    if (opt("rocks")) while (rocks.length < N * 0.6) { var rx = 1 + Math.floor(Math.random() * (N - 2)), ry = 1 + Math.floor(Math.random() * (N - 2)); if (Math.abs(ry - m) > 1 && !rocks.some(function (r) { return Math.abs(r.x - rx) < 2 && Math.abs(r.y - ry) < 2; })) rocks.push({ x: rx, y: ry }); }
    dir = { x: 1, y: 0 }; queue = []; score = 0; acc = 0; deathFlash = 0;
    placeApple(); state = "ready"; stats(); draw();
  }
  function placeApple() {
    var free = [];
    for (var x = 0; x < N; x++) for (var y = 0; y < N; y++) if (!snake.concat(rocks).some(function (s) { return s.x === x && s.y === y; })) free.push({ x: x, y: y });
    apple = free[Math.floor(Math.random() * free.length)];
  }
  function stats() { var b = GK.best(key()) || 0; GK.stats({ Score: score, Best: Math.max(b, score), Length: snake.length }); }
  function turn(dx, dy) {
    if (state === "over") return;
    var lastDir = queue.length ? queue[queue.length - 1] : dir;
    if ((dx === -lastDir.x && dy === -lastDir.y) || (dx === lastDir.x && dy === lastDir.y)) { if (state === "ready") start(); return; }
    if (queue.length < 3) queue.push({ x: dx, y: dy });
    if (state === "ready") start();
  }
  function start() { if (state !== "play") { state = "play"; last = performance.now(); GK.hideOverlay(); } }
  function step() {
    if (queue.length) dir = queue.shift();
    var h = { x: snake[0].x + dir.x, y: snake[0].y + dir.y };
    if (opt("edge") === "wrap") { h.x = (h.x + N) % N; h.y = (h.y + N) % N; }
    var willEat = h.x === apple.x && h.y === apple.y;
    var body = willEat ? snake : snake.slice(0, -1);
    if (h.x < 0 || h.y < 0 || h.x >= N || h.y >= N || rocks.concat(body).some(function (s) { return s.x === h.x && s.y === h.y; })) return die();
    snake.unshift(h);
    if (willEat) {
      score += 10; eatPulse = 1; GK.sfx("score");
      if (snake.length === N * N - rocks.length) return win();
      placeApple();
    } else snake.pop();
    stats();
  }
  function die() {
    state = "over"; deathFlash = 1; GK.sfx("hit");
    var b = GK.best(key(), score); stats();
    setTimeout(function () {
      GK.overlay({ title: "Game over", text: (b.isNew && score ? "That is your best so far." : ""), stats: [["Score", score], ["Length", snake.length], ["Best", b.best]],
        buttons: [{ label: "Play again", onClick: function () { reset(); start(); } }] });
    }, 450);
  }
  function win() { state = "over"; GK.best(key(), score); GK.sfx("win"); GK.overlay({ title: "The board is full", stats: [["Score", score]], buttons: [{ label: "Play again", onClick: reset }] }); }

  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y, w, h, r) : ctx.rect(x, y, w, h); }
  var boardImg = null;
  function makeBoard() {
    var c = document.createElement("canvas"); c.width = W; c.height = H; var b = c.getContext("2d");
    for (var x = 0; x < N; x++) for (var y = 0; y < N; y++) {
      var g = b.createLinearGradient(x * CS, y * CS, x * CS, y * CS + CS);
      var pal = { grass: ["#8fbf55", "#84b44c", "#9bca62", "#90bf58"], sand: ["#dcbd80", "#d3b377", "#e5c98f", "#dcbf85"], night: ["#3a484f", "#344148", "#425159", "#3c4a52"] }[opt("look")], odd = (x + y) % 2 ? 0 : 2; g.addColorStop(0, pal[odd]); g.addColorStop(1, pal[odd + 1]);
      b.fillStyle = g; b.fillRect(x * CS, y * CS, CS, CS);
    }
    var r = GK.rng(7);
    b.lineCap = "round";
    for (var i = 0; i < N * N * 1.6; i++) {
      var gx = r() * W, gy = r() * H, h = 3 + r() * 5;
      b.strokeStyle = r() < 0.5 ? "rgba(60,80,30,.2)" : "rgba(255,255,255,.14)"; b.lineWidth = 1.2;
      b.beginPath(); b.moveTo(gx, gy); b.quadraticCurveTo(gx + 1, gy - h * 0.6, gx + (r() - 0.5) * 3, gy - h); b.stroke();
    }
    for (var f = 0; f < (opt("look") === "grass" ? 10 : 0); f++) {
      var fx = r() * W, fy = r() * H, fc = ["#fff", "#ffe066", "#ffc9de"][f % 3];
      b.fillStyle = fc; for (var k = 0; k < 5; k++) { b.beginPath(); b.arc(fx + Math.cos(k * 1.256) * 2.2, fy + Math.sin(k * 1.256) * 2.2, 1.6, 0, 7); b.fill(); }
      b.fillStyle = "#f59f00"; b.beginPath(); b.arc(fx, fy, 1.3, 0, 7); b.fill();
    }
    var v = b.createRadialGradient(W / 2, H / 2, W * 0.3, W / 2, H / 2, W * 0.75); v.addColorStop(0, "rgba(0,0,0,0)"); v.addColorStop(1, "rgba(30,30,10,.26)");
    b.fillStyle = v; b.fillRect(0, 0, W, H);
    boardImg = c;
  }
  function draw() {
    if (!boardImg || boardImg.width !== W) makeBoard();
    ctx.drawImage(boardImg, 0, 0);
    rocks.forEach(function (r) {
      var x = r.x * CS + CS / 2, y = r.y * CS + CS / 2, s = CS * 0.46; ctx.fillStyle = "rgba(0,0,0,.25)"; ctx.beginPath(); ctx.ellipse(x + 1, y + s * 0.7, s, s * 0.4, 0, 0, 7); ctx.fill();
      ctx.fillStyle = "#857d70"; ctx.beginPath(); ctx.moveTo(x - s, y + s * 0.6); ctx.lineTo(x - s * 0.7, y - s * 0.5); ctx.lineTo(x, y - s * 0.95); ctx.lineTo(x + s * 0.8, y - s * 0.4); ctx.lineTo(x + s, y + s * 0.65); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#a89f90"; ctx.beginPath(); ctx.moveTo(x - s * 0.7, y - s * 0.5); ctx.lineTo(x, y - s * 0.95); ctx.lineTo(x + s * 0.2, y - s * 0.1); ctx.lineTo(x - s * 0.4, y + s * 0.1); ctx.closePath(); ctx.fill();
    });
    // apple
    var ax = apple.x * CS + CS / 2, ay = apple.y * CS + CS / 2, pr = CS * 0.36 * (1 + Math.sin(performance.now() / 180) * 0.05);
    ctx.fillStyle = "rgba(0,0,0,.18)"; ctx.beginPath(); ctx.ellipse(ax, ay + pr * 0.85, pr * 0.9, pr * 0.3, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#e5383b"; ctx.beginPath(); ctx.arc(ax, ay, pr, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,.45)"; ctx.beginPath(); ctx.arc(ax - pr * 0.35, ay - pr * 0.35, pr * 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#5c3a1e"; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.moveTo(ax, ay - pr * 0.8); ctx.lineTo(ax + 2, ay - pr * 1.25); ctx.stroke();
    ctx.fillStyle = "#2b9348"; ctx.beginPath(); ctx.ellipse(ax + 6, ay - pr * 1.15, 5, 2.6, -0.5, 0, Math.PI * 2); ctx.fill();
    // snake body: thick rounded path (skip segments that wrapped across the board)
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.strokeStyle = "rgba(0,0,0,.18)"; ctx.lineWidth = CS * 0.78; pathBody(2);
    var grad = ctx.createLinearGradient(0, 0, W, H); grad.addColorStop(0, "#3f6ea8"); grad.addColorStop(1, "#2f5585");
    ctx.strokeStyle = grad; ctx.lineWidth = CS * 0.72; pathBody(0);
    ctx.strokeStyle = "rgba(255,255,255,.22)"; ctx.lineWidth = CS * 0.18; pathBody(-3);
    ctx.fillStyle = "rgba(255,255,255,.16)";
    for (var si = 2; si < snake.length; si += 2) { ctx.beginPath(); ctx.arc(snake[si].x * CS + CS / 2, snake[si].y * CS + CS / 2 + 2, CS * 0.1, 0, 7); ctx.fill(); }
    ctx.fillStyle = "#2f5585"; ctx.beginPath(); ctx.arc(snake[0].x * CS + CS / 2, snake[0].y * CS + CS / 2, CS * 0.46, 0, 7); ctx.fill();
    // eyes
    var hd = snake[0], cx = hd.x * CS + CS / 2, cy = hd.y * CS + CS / 2, ex = dir.y !== 0 ? 5 : 0, ey = dir.x !== 0 ? 5 : 0;
    [-1, 1].forEach(function (k) {
      var px = cx + dir.x * 4 + ex * k, py = cy + dir.y * 4 + ey * k;
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(px, py, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(px + dir.x * 1.5, py + dir.y * 1.5, 2, 0, Math.PI * 2); ctx.fill();
    });
    if (eatPulse > 0) { ctx.strokeStyle = "rgba(255,255,255," + eatPulse * 0.6 + ")"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, CS * (1.6 - eatPulse), 0, Math.PI * 2); ctx.stroke(); }
    if (deathFlash > 0) { ctx.fillStyle = "rgba(220,38,38," + deathFlash * 0.35 + ")"; ctx.fillRect(0, 0, W, H); }
    if (state === "ready") banner("Press an arrow key or swipe to start");
  }
  function pathBody(dy) {
    ctx.beginPath();
    for (var i = 0; i < snake.length; i++) {
      var p = snake[i], x = p.x * CS + CS / 2, y = p.y * CS + CS / 2 + dy;
      var prev = snake[i - 1];
      if (!i || Math.abs(prev.x - p.x) + Math.abs(prev.y - p.y) > 1) ctx.moveTo(x, y); else ctx.lineTo(x, y);
    }
    if (snake.length === 1) ctx.lineTo(snake[0].x * CS + CS / 2 + 0.1, snake[0].y * CS + CS / 2 + dy);
    ctx.stroke();
  }
  function banner(text) {
    ctx.fillStyle = "rgba(10,14,22,.62)"; rr(W / 2 - 190, H / 2 - 30, 380, 60, 16); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = "700 18px 'Source Sans 3', system-ui, sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(text, W / 2, H / 2);
  }
  function loop(now) {
    if (state === "play" && !GK.running()) last = now;
    else if (state === "play") {
      acc += Math.min(now - last, 250); last = now;
      var interval = SPEEDS[opt("speed")];
      while (acc >= interval && state === "play") { acc -= interval; step(); }
    }
    eatPulse = Math.max(0, eatPulse - 0.06); deathFlash = Math.max(0, deathFlash - 0.03);
    draw();
    requestAnimationFrame(loop);
  }

  window.addEventListener("keydown", function (e) {
    if (e.target.tagName === "INPUT" || e.target.tagName === "SELECT" || GK.overlayOpen()) return;
    var k = e.key.toLowerCase();
    if (k === "arrowup" || k === "w") turn(0, -1);
    else if (k === "arrowdown" || k === "s") turn(0, 1);
    else if (k === "arrowleft" || k === "a") turn(-1, 0);
    else if (k === "arrowright" || k === "d") turn(1, 0);
    else if (k === " ") { if (state === "ready") start(); } else return;
    if (GK.isPlaying()) e.preventDefault();
  });
  var sx, sy, down = false;
  canvas.addEventListener("pointerdown", function (e) { sx = e.clientX; sy = e.clientY; down = true; });
  window.addEventListener("pointermove", function (e) { // turns as soon as the finger has gone far enough, without lifting it
    if (!down) return; var dx = e.clientX - sx, dy = e.clientY - sy; if (Math.max(Math.abs(dx), Math.abs(dy)) < 22) return;
    if (Math.abs(dx) > Math.abs(dy)) turn(dx > 0 ? 1 : -1, 0); else turn(0, dy > 0 ? 1 : -1); sx = e.clientX; sy = e.clientY;
  });
  window.addEventListener("pointerup", function (e) { if (down && state === "ready" && e.target === canvas) start(); down = false; });
  GK.onRestart(reset);
  window.__snake = { tick: function (n) { for (var i = 0; i < n && state === "play"; i++) step(); draw(); }, turn: turn, start: start,  state: function () { return { state: state, score: score, len: snake.length, head: snake[0], apple: apple, dir: dir }; } };
  reset();
  requestAnimationFrame(loop);
})();
