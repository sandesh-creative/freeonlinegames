/* GameKit — small helper shared by every game page.
   Games use: GK.area, GK.stats(), GK.overlay(), GK.hideOverlay(), GK.onRestart(),
   GK.sfx(), GK.store(), GK.best(), GK.rng(), GK.dailySeed(), GK.toast(), GK.markDaily() */
(function () {
  "use strict";
  var GK = {};
  var area = document.getElementById("game");
  var shell = document.querySelector(".game-shell");
  var statsEl = document.getElementById("game-stats");
  GK.area = area;
  GK.slug = document.body.dataset.slug;

  /* ---------- storage ---------- */
  GK.store = function (key, val) {
    try {
      if (val === undefined) return JSON.parse(localStorage.getItem("fog:" + key));
      localStorage.setItem("fog:" + key, JSON.stringify(val));
    } catch (e) { return null; }
  };
  /* save best score; lower=true for times/moves. returns {best, isNew} */
  GK.best = function (name, score, lower) {
    var key = "best:" + GK.slug + ":" + (name || "score");
    var old = GK.store(key);
    if (score === undefined) return old;
    var isNew = old === null || old === undefined || (lower ? score < old : score > old);
    if (isNew) GK.store(key, score);
    return { best: isNew ? score : old, isNew: isNew };
  };

  /* ---------- stats bar ---------- */
  GK.stats = function (obj) {
    if (!statsEl) return;
    var html = "";
    for (var k in obj) {
      if (obj[k] === null || obj[k] === undefined) continue;
      html += '<span class="stat">' + k + "<b>" + obj[k] + "</b></span>";
    }
    statsEl.innerHTML = html;
  };

  /* ---------- overlay ---------- */
  var overlay = null;
  GK.overlay = function (o) {
    GK.hideOverlay();
    overlay = document.createElement("div");
    overlay.className = "game-overlay";
    var box = document.createElement("div");
    box.className = "box";
    box.setAttribute("role", "dialog");
    var ico = document.querySelector(".game-bar .gt img");
    box.innerHTML = (ico && o.icon !== false ? '<img class="gk-ico" src="' + ico.getAttribute("src") + '" alt="">' : "") +
      (o.title ? "<h2>" + o.title + "</h2>" : "") + (o.text ? "<p>" + o.text + "</p>" : "");
    var btns = document.createElement("div");
    btns.className = "btns";
    (o.buttons || []).forEach(function (b, i) {
      var el = document.createElement("button");
      el.className = "btn " + (b.primary === false || i > 0 ? "ghost" : "play");
      el.textContent = b.label;
      el.addEventListener("click", function () { if (b.keep !== true) GK.hideOverlay(); if (b.onClick) b.onClick(); });
      btns.appendChild(el);
    });
    box.appendChild(btns);
    overlay.appendChild(box);
    (o.target || area).appendChild(overlay);
    var first = btns.querySelector("button");
    if (first) setTimeout(function () { first.focus({ preventScroll: true }); }, 30);
    return overlay;
  };
  GK.hideOverlay = function () { if (overlay && overlay.parentNode) overlay.parentNode.removeChild(overlay); overlay = null; };
  GK.overlayOpen = function () { return !!overlay; };

  /* ---------- toolbar ---------- */
  var restartFn = null;
  GK.onRestart = function (fn) { restartFn = fn; };
  var rBtn = document.getElementById("btn-restart");
  if (rBtn) rBtn.addEventListener("click", function () { GK.hideOverlay(); if (restartFn) restartFn(); });

  var fsBtn = document.getElementById("btn-full");
  if (fsBtn && shell) {
    if (!document.fullscreenEnabled && !shell.webkitRequestFullscreen) fsBtn.hidden = true;
    fsBtn.addEventListener("click", function () {
      if (document.fullscreenElement) document.exitFullscreen();
      else if (shell.requestFullscreen) shell.requestFullscreen().catch(function () {});
      else if (shell.webkitRequestFullscreen) shell.webkitRequestFullscreen();
    });
    document.addEventListener("fullscreenchange", function () {
      setTimeout(function () { window.dispatchEvent(new Event("resize")); }, 60);
    });
  }

  /* ---------- sound ---------- */
  var muted = GK.store("muted") === true;
  var sBtn = document.getElementById("btn-sound");
  function paintSound() {
    if (!sBtn) return;
    sBtn.querySelector(".on").style.display = muted ? "none" : "";
    sBtn.querySelector(".off").style.display = muted ? "" : "none";
    sBtn.setAttribute("aria-label", muted ? "Turn sound on" : "Turn sound off");
  }
  if (sBtn) { paintSound(); sBtn.addEventListener("click", function () { muted = !muted; GK.store("muted", muted); paintSound(); }); }
  var ctx = null;
  function tone(freq, dur, type, vol, slide) {
    if (muted) return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === "suspended") ctx.resume();
      var t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
      g.gain.setValueAtTime(vol || 0.12, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(ctx.destination);
      o.start(t); o.stop(t + dur + 0.02);
    } catch (e) {}
  }
  var SFX = {
    click: function () { tone(520, 0.05, "triangle", 0.08); },
    move: function () { tone(330, 0.06, "triangle", 0.08); },
    place: function () { tone(240, 0.08, "sine", 0.14, 160); },
    score: function () { tone(660, 0.09, "square", 0.06); setTimeout(function () { tone(880, 0.1, "square", 0.06); }, 70); },
    flap: function () { tone(420, 0.08, "sine", 0.08, 700); },
    hit: function () { tone(160, 0.25, "sawtooth", 0.12, 60); },
    bad: function () { tone(200, 0.15, "square", 0.07, 140); },
    shoot: function () { tone(880, 0.07, "square", 0.04, 440); },
    boom: function () { tone(120, 0.3, "sawtooth", 0.12, 40); },
    win: function () { [523, 659, 784, 1046].forEach(function (f, i) { setTimeout(function () { tone(f, 0.16, "triangle", 0.1); }, i * 110); }); },
    lose: function () { [392, 330, 262].forEach(function (f, i) { setTimeout(function () { tone(f, 0.2, "triangle", 0.1); }, i * 140); }); }
  };
  GK.sfx = function (name) { if (SFX[name]) SFX[name](); if (name === "win") GK.confetti(); };

  /* ---------- confetti (on wins) ---------- */
  GK.confetti = function () {
    if (!area || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
    var wrap = document.createElement("div");
    wrap.className = "gk-confetti";
    var cols = ["#ffd43b", "#5b7cff", "#22c55e", "#ff6b6b", "#b197fc", "#66d9e8"];
    for (var i = 0; i < 70; i++) {
      var p = document.createElement("i");
      p.style.left = (Math.random() * 100) + "%";
      p.style.background = cols[i % cols.length];
      p.style.animationDelay = (Math.random() * 0.5) + "s";
      p.style.animationDuration = (1.6 + Math.random() * 1.4) + "s";
      p.style.setProperty("--dx", (Math.random() * 160 - 80) + "px");
      p.style.setProperty("--r", (Math.random() * 720 - 360) + "deg");
      if (i % 3 === 0) p.style.borderRadius = "50%";
      wrap.appendChild(p);
    }
    area.appendChild(wrap);
    setTimeout(function () { if (wrap.parentNode) wrap.parentNode.removeChild(wrap); }, 3600);
  };

  /* ---------- random ---------- */
  GK.rng = function (seed) {
    var a = (seed >>> 0) || 1;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  GK.today = function () { var d = new Date(); return d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate(); };
  GK.dailySeed = function (salt) {
    var d = new Date();
    return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate() + (salt || 0) * 7919;
  };
  /* days since 1 Jan 2026 (local) — used to number daily puzzles */
  GK.dayNumber = function () {
    var d = new Date(); d.setHours(12, 0, 0, 0);
    return Math.round((d - new Date(2026, 0, 1, 12)) / 86400000) + 1;
  };
  GK.markDaily = function (id) { GK.store("daily:" + id, GK.today()); };
  GK.dailyDone = function (id) { return GK.store("daily:" + id) === GK.today(); };
  GK.shuffle = function (arr, rnd) {
    rnd = rnd || Math.random;
    for (var i = arr.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)); var t = arr[i]; arr[i] = arr[j]; arr[j] = t; }
    return arr;
  };
  GK.time = function (sec) { sec = Math.max(0, Math.floor(sec)); return Math.floor(sec / 60) + ":" + ("0" + (sec % 60)).slice(-2); };

  /* ---------- toast ---------- */
  var toastEl = null, toastT = 0;
  GK.toast = function (msg, ms) {
    if (!toastEl) { toastEl = document.createElement("div"); toastEl.className = "toast"; toastEl.setAttribute("role", "status"); document.body.appendChild(toastEl); }
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastT);
    toastT = setTimeout(function () { toastEl.classList.remove("show"); }, ms || 1800);
  };

  /* ---------- keep arrow keys / space from scrolling the page while playing ---------- */
  GK.isPlaying = function () {
    if (!shell) return false;
    if (document.fullscreenElement) return true;
    var r = shell.getBoundingClientRect();
    return r.bottom > 80 && r.top < window.innerHeight * 0.55;
  };
  window.addEventListener("keydown", function (e) {
    var t = e.target.tagName;
    if (t === "INPUT" || t === "TEXTAREA" || t === "SELECT" || (t === "BUTTON" && (e.key === " " || e.key === "Enter"))) return;
    if ([" ", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].indexOf(e.key) !== -1 && GK.isPlaying()) e.preventDefault();
  }, { passive: false });

  /* canvas helper: makes a crisp canvas that fits the area at a fixed aspect ratio */
  GK.fitCanvas = function (canvas, w, h, maxH) {
    function fit() {
      var full = !!document.fullscreenElement;
      var availW = area.clientWidth - (full ? 0 : 28);
      var availH = full ? area.clientHeight - 20 : Math.min(window.innerHeight - 235, maxH || 720);
      var scale = Math.min(availW / w, availH / h);
      scale = Math.max(scale, 0.3);
      canvas.style.width = Math.floor(w * scale) + "px";
      canvas.style.height = Math.floor(h * scale) + "px";
      var dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.getContext("2d").setTransform(dpr, 0, 0, dpr, 0, 0);
      if (canvas.onfit) canvas.onfit();
    }
    window.addEventListener("resize", fit);
    fit();
    return fit;
  };

  window.GK = GK;
})();
