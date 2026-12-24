/* GameKit: what every game page shares.
   Result cards   GK.overlay({title,text,stats,buttons}) GK.hideOverlay() GK.overlayOpen()
   Scores         GK.stats({label:value}) GK.best(name,score,lower) GK.store(key,value)
   Settings       var opt = GK.options([{k,label,t,o,d,on,restart}]); opt("key")
   Pause          GK.running() in loops, GK.now() instead of Date.now() in timers, GK.realtime(fn)
   Other          GK.onRestart(fn) GK.sfx(name) GK.toast(text) GK.rng(seed) GK.dailySeed() GK.markDaily(id) */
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
    if (isNew) { GK.store(key, score); window.dispatchEvent(new Event("fog:best")); }
    return { best: isNew ? score : old, isNew: isNew && score !== 0 }; // a round without a point is nothing to celebrate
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
      (o.title ? "<h2>" + o.title + "</h2>" : "") + (o.text ? "<p>" + o.text + "</p>" : "") +
      (o.stats ? '<dl class="res">' + o.stats.map(function (r) { return "<div><dt>" + r[0] + "</dt><dd>" + r[1] + "</dd></div>"; }).join("") + "</dl>" : "");
    box.setAttribute("aria-label", (o.title || "Message").replace(/<[^>]+>/g, ""));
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
  GK.restart = function () { GK.hideOverlay(); clearPause("user"); if (restartFn) restartFn(); };
  if (rBtn) rBtn.addEventListener("click", function () { GK.restart(); rBtn.blur(); });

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
  var muted = GK.store("muted") === true, volume = GK.store("vol");
  if (typeof volume !== "number") volume = 0.7;
  var sBtn = document.getElementById("btn-sound");
  function paintSound() {
    if (!sBtn) return;
    sBtn.querySelector(".on").style.display = muted ? "none" : "";
    sBtn.querySelector(".off").style.display = muted ? "" : "none";
    sBtn.setAttribute("aria-pressed", muted ? "false" : "true");
    sBtn.setAttribute("aria-label", muted ? "Turn sound on" : "Turn sound off");
    sBtn.title = (muted ? "Sound is off" : "Sound is on") + (typing ? "" : " (M)");
  }
  var typing = document.body.dataset.typing === "1", canPause = document.body.dataset.pause === "1";
  GK.mute = function (m) { muted = m; GK.store("muted", muted); paintSound(); };
  if (sBtn) { paintSound(); sBtn.addEventListener("click", function () { GK.mute(!muted); if (!muted) GK.sfx("click"); }); }
  var ctx = null;
  function tone(freq, dur, type, vol, slide) {
    if (muted || !volume) return;
    try {
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
      if (ctx.state === "suspended") ctx.resume();
      var t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
      o.type = type || "sine";
      o.frequency.setValueAtTime(freq, t);
      if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
      g.gain.setValueAtTime((vol || 0.12) * volume / 0.7, t);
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
    if (!area || GK.store("calm") === true || (window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) return;
    var wrap = document.createElement("div");
    wrap.className = "gk-confetti";
    var cols = ["#e3a93c", "#b5533c", "#5d7f5a", "#3f6c86", "#f3efe7"];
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

  /* ---------- pause ----------
     There can be several reasons to stop the clock at once: the Play screen is still up, a panel is
     open, the player pressed pause, or the countdown is running. The game runs when there are none. */
  var reasons = {}, pausedAt = 0, pausedFor = 0, liveFn = null, pauseEl = null, countT = 0;
  function isPaused() { for (var k in reasons) return true; return false; }
  function addPause(why) { if (!isPaused()) pausedAt = Date.now(); reasons[why] = 1; paintPause(); }
  function clearPause(why) {
    if (!reasons[why]) return;
    delete reasons[why];
    if (!isPaused()) pausedFor += Date.now() - pausedAt;
    paintPause();
  }
  GK.running = function () { return !document.hidden && !isPaused(); };
  GK.paused = isPaused;
  /* a clock that stands still while the game is paused */
  GK.now = function () { return (isPaused() ? pausedAt : Date.now()) - pausedFor; };
  /* action games pass a function that says whether something is moving right now; they get a 3-2-1 before going on */
  GK.realtime = function (fn) { liveFn = fn; };
  var pBtn = document.getElementById("btn-pause"), stage = document.querySelector(".game-stage") || area;
  function paintPause() {
    var on = !!reasons.user;
    if (pBtn) {
      pBtn.setAttribute("aria-label", on ? "Resume" : "Pause"); pBtn.title = (on ? "Resume" : "Pause") + (typing ? "" : " (P)");
      pBtn.classList.toggle("is-paused", on);
    }
    if (on && !pauseEl) {
      pauseEl = document.createElement("div"); pauseEl.className = "game-overlay gk-pause";
      pauseEl.innerHTML = '<div class="box" role="dialog" aria-label="Game paused"><h2>Paused</h2><p>Your game is waiting.</p><div class="btns">' +
        '<button class="btn play" data-a="go">Resume</button><button class="btn ghost" data-a="new">Start again</button></div></div>';
      pauseEl.addEventListener("click", function (e) {
        var b = e.target.closest("button"); if (!b) return;
        if (b.dataset.a === "go") GK.resume(); else GK.restart();
      });
      stage.appendChild(pauseEl);
      setTimeout(function () { var b = pauseEl && pauseEl.querySelector("button"); if (b) b.focus({ preventScroll: true }); }, 20);
    } else if (!on && pauseEl) { pauseEl.remove(); pauseEl = null; }
  }
  GK.pause = function () { if (canPause && !reasons.splash && !GK.overlayOpen()) addPause("user"); };
  function easeIn(why) { // leave a pause, with a short countdown if things were moving
    if (!(liveFn && liveFn()) || reasons.count) { clearPause(why); return; }
    addPause("count"); clearPause(why);
    var el = document.createElement("div"), n = 3; el.className = "gk-count"; el.setAttribute("aria-hidden", "true"); stage.appendChild(el);
    clearInterval(countT);
    (function tick() {
      if (!n) { clearInterval(countT); el.remove(); clearPause("count"); return; }
      el.innerHTML = "<b>" + n + "</b>"; n--; GK.sfx("click");
      if (n === 2) countT = setInterval(tick, 600);
    })();
  }
  GK.resume = function () { if (reasons.user) easeIn("user"); if (area.focus) area.focus({ preventScroll: true }); };
  if (pBtn) pBtn.addEventListener("click", function () { if (reasons.user) GK.resume(); else GK.pause(); pBtn.blur(); });
  if (document.getElementById("splash")) addPause("splash");
  window.addEventListener("fog:play", function () { clearPause("splash"); });
  document.addEventListener("visibilitychange", function () { if (document.hidden) GK.pause(); });

  /* ---------- side panel (settings, how to play) ---------- */
  var panel = null, panelBtn = null, dirty = false;
  GK.closePanel = function () {
    if (!panel) return;
    panel.off(); panel.remove(); panel = null;
    if (panelBtn) { panelBtn.setAttribute("aria-expanded", "false"); panelBtn.focus({ preventScroll: true }); panelBtn = null; }
    if (dirty) { dirty = false; clearPause("panel"); GK.restart(); GK.toast("New game with your settings"); }
    else if (reasons.user) clearPause("panel"); else easeIn("panel");
  };
  function openPanel(title, btn, fill) {
    var same = panelBtn === btn; GK.closePanel(); if (same) return;
    addPause("panel");
    panel = document.createElement("div"); panel.className = "gk-panel"; panelBtn = btn;
    panel.innerHTML = '<div class="gk-sheet" role="dialog" aria-modal="true" aria-label="' + title + '"><div class="gk-ph"><h2>' + title +
      '</h2><button type="button" class="icon-btn gk-x" aria-label="Close"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div><div class="gk-pb"></div></div>';
    fill(panel.querySelector(".gk-pb"));
    panel.addEventListener("click", function (e) { if (e.target === panel || e.target.closest(".gk-x")) GK.closePanel(); });
    panel.addEventListener("keydown", function (e) {
      e.stopPropagation();
      if (e.key !== "Tab") return;
      var f = panel.querySelectorAll("button:not([disabled]),input,select,a[href],summary"), a = f[0], z = f[f.length - 1];
      if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
      else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
    });
    stage.appendChild(panel); btn.setAttribute("aria-expanded", "true"); place();
    function place() { // a board that runs past the screen edge: keep the sheet inside the part you can see
      if (!panel) return; var r = stage.getBoundingClientRect(), vh = window.innerHeight, sh = panel.querySelector(".gk-sheet");
      panel.style.top = panel.style.bottom = ""; sh.style.maxHeight = ""; if (document.fullscreenElement) return;
      panel.style.top = Math.max(0, Math.min(66 - r.top, r.height - 380)) + "px"; panel.style.bottom = Math.max(0, Math.min(r.bottom - vh, r.height - 380)) + "px"; sh.style.maxHeight = "100%";
    }
    window.addEventListener("resize", place); window.addEventListener("scroll", place, { passive: true });
    panel.off = function () { window.removeEventListener("resize", place); window.removeEventListener("scroll", place); };
    panel.querySelector(".gk-x").focus({ preventScroll: true });
  }

  /* ---------- settings ---------- */
  var schema = [], values = GK.store("set:" + GK.slug) || {};
  function valid(s, v) {
    if (v === undefined || v === null) return false;
    if (s.t === "toggle") return typeof v === "boolean";
    if (s.t === "range" || s.t === "number") return typeof v === "number" && v >= s.min && v <= s.max;
    return s.o.some(function (o) { return o[0] === v; });
  }
  GK.options = function (list) {
    schema = schema.concat(list);
    list.forEach(function (s) { s.t = s.t || "seg"; if (!valid(s, values[s.k])) values[s.k] = s.d; });
    return GK.opt;
  };
  GK.opt = function (k) { return values[k]; };
  GK.setOpt = function (k, v) {
    var s = schema.filter(function (x) { return x.k === k; })[0];
    if (!s || !valid(s, v) || values[k] === v) return;
    values[k] = v; GK.store("set:" + GK.slug, values);
    if (s.restart) dirty = !!panel;
    quick.forEach(function (q) { q(); });
    if (s.on) s.on(v);
    if (s.restart && !panel) GK.restart();
  };
  function row(s, v, set) {
    var el = document.createElement("div"), id = "gs-" + s.k; el.className = "gs-row gs-" + s.t;
    var lab = '<span class="gs-l" id="' + id + '">' + s.label + (s.note ? "<small>" + s.note + "</small>" : "") + "</span>";
    if (s.t === "toggle") {
      el.innerHTML = lab + '<button type="button" class="gs-sw" role="switch" aria-labelledby="' + id + '" aria-checked="' + v + '"><i></i></button>';
      var sw = el.querySelector("button");
      sw.addEventListener("click", function () { v = !v; sw.setAttribute("aria-checked", v); GK.sfx("click"); set(v); });
    } else if (s.t === "select") {
      el.innerHTML = lab + '<select aria-labelledby="' + id + '">' + s.o.map(function (o) { return '<option value="' + o[0] + '"' + (o[0] === v ? " selected" : "") + ">" + o[1] + "</option>"; }).join("") + "</select>";
      el.querySelector("select").addEventListener("change", function () { set(s.o[this.selectedIndex][0]); });
    } else if (s.t === "range") {
      var show = s.fmt || function (x) { return x; };
      el.innerHTML = lab + '<input type="range" aria-labelledby="' + id + '" min="' + s.min + '" max="' + s.max + '" step="' + (s.step || 1) + '" value="' + v + '"><output>' + show(v) + "</output>";
      el.querySelector("input").addEventListener("input", function () { el.querySelector("output").textContent = show(+this.value); set(+this.value); });
    } else if (s.t === "number") {
      el.innerHTML = lab + '<span class="gs-num"><input type="number" aria-labelledby="' + id + '" min="' + s.min + '" max="' + s.max + '" value="' + v + '"><button type="button" class="btn sm">' + (s.go || "Set") + "</button></span>";
      var num = el.querySelector("input"), ok = function () {
        var n = Math.round(+num.value); if (n >= s.min && n <= s.max) set(n, true); else GK.toast("Pick a number from " + s.min + " to " + s.max);
      };
      el.querySelector("button").addEventListener("click", ok);
      num.addEventListener("keydown", function (e) { if (e.key === "Enter") ok(); });
    } else {
      el.innerHTML = lab + '<span class="gs-seg" role="group" aria-labelledby="' + id + '">' + s.o.map(function (o, i) {
        return '<button type="button" data-i="' + i + '" aria-pressed="' + (o[0] === v) + '">' + (o[2] ? '<i class="sw" style="background:' + o[2] + '"></i>' : "") + o[1] + "</button>"; }).join("") + "</span>";
      el.querySelector(".gs-seg").addEventListener("click", function (e) {
        var b = e.target.closest("button"); if (!b) return;
        el.querySelectorAll(".gs-seg button").forEach(function (x) { x.setAttribute("aria-pressed", x === b); });
        GK.sfx("click"); set(s.o[+b.dataset.i][0]);
      });
    }
    return el;
  }
  function fillSettings(pb) {
    var shown = schema.filter(function (s) { return !s.when || s.when(); });
    if (shown.length) { var h = document.createElement("h3"); h.textContent = "This game"; pb.appendChild(h); }
    shown.forEach(function (s) {
      pb.appendChild(row(s, values[s.k], function (v, close) {
        if (s.t === "number") { values[s.k] = v; GK.store("set:" + GK.slug, values); if (close) { GK.closePanel(); if (s.on) s.on(v); } return; }
        GK.setOpt(s.k, v);
        if (s.redraw) { pb.innerHTML = ""; fillSettings(pb); }
      }));
    });
    if (shown.some(function (s) { return s.restart; })) { var n = document.createElement("p"); n.className = "gs-note"; n.textContent = "Changes to the rules or the board start a new game when you close this panel."; pb.appendChild(n); }
    h = document.createElement("h3"); h.textContent = "Every game"; pb.appendChild(h);
    pb.appendChild(row({ k: "vol", label: "Volume", t: "range", min: 0, max: 100, step: 10, fmt: function (x) { return x + "%"; } }, Math.round(volume * 100), function (v) {
      volume = v / 100; GK.store("vol", volume); if (muted && v) GK.mute(false); GK.sfx("click"); }));
    pb.appendChild(row({ k: "calm", label: "Calm mode", note: "No confetti or screen shake", t: "toggle" }, GK.store("calm") === true, function (v) { GK.store("calm", v); }));
    if (schema.length) {
      var r = document.createElement("button"); r.type = "button"; r.className = "btn ghost sm gs-reset"; r.textContent = "Reset this game's settings";
      r.addEventListener("click", function () {
        schema.forEach(function (s) { if (s.t !== "number" && values[s.k] !== s.d) GK.setOpt(s.k, s.d); });
        pb.innerHTML = ""; fillSettings(pb); GK.toast("Settings reset");
      });
      pb.appendChild(r);
    }
  }
  GK.calm = function () { return GK.store("calm") === true; };
  var setBtn = document.getElementById("btn-settings"), helpBtn = document.getElementById("btn-help");
  if (setBtn) setBtn.addEventListener("click", function () { openPanel("Settings", setBtn, fillSettings); });
  /* guide language: what the player chose, else Hindi for a Hindi browser or a device set to Indian time */
  var guide = GK.store("guide"), zone = ""; try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) {}
  if (guide !== "hi" && guide !== "en") guide = (navigator.languages || [navigator.language]).some(function (l) { return /^hi\b/i.test(l); }) || /Kolkata|Calcutta/.test(zone) ? "hi" : "en";
  function setGuide(v) { guide = v; document.documentElement.dataset.guide = v; document.querySelectorAll("#splash-help span, #btn-help span").forEach(function (s) { s.textContent = v === "hi" ? "कैसे खेलें" : "How to play"; }); }
  setGuide(guide);
  /* the clip: the caption that belongs to the moment lights up, a tap on a caption jumps there */
  function demo(box, auto) {
    var v = box.querySelector("video"), t = box.dataset.t.split(",").map(Number), now = -1;
    function light() { var i = 0; while (i + 1 < t.length && v.currentTime >= t[i + 1] - 0.05) i++; if (i === now) return; now = i; box.querySelectorAll(".demo-steps").forEach(function (ol) { [].forEach.call(ol.children, function (li, k) { li.classList.toggle("on", k === i); }); }); }
    /* fetched whole (100 to 400 KB): jumping around then works on every server and phone */
    var ready = null;
    function load() { return ready || (ready = fetch(v.getAttribute("src")).then(function (r) { if (!r.ok) throw 0; return r.blob(); }).then(function (b) { v.src = URL.createObjectURL(b); return new Promise(function (ok) { v.addEventListener("loadedmetadata", ok, { once: true }); v.load(); }); }).catch(function () {})); }
    function play(at) { v.muted = true; load().then(function () { if (!v.isConnected) return; if (typeof at === "number") v.currentTime = at; var p = v.play(); if (p) p.catch(function () {}); }); }
    v.addEventListener("timeupdate", light); v.addEventListener("play", function () { box.classList.add("playing"); }); v.addEventListener("pause", function () { box.classList.remove("playing"); });
    v.addEventListener("error", function () { box.classList.add("failed"); });
    box.addEventListener("click", function (e) {
      var li = e.target.closest(".demo-steps li");
      if (li) play(t[[].indexOf.call(li.parentNode.children, li)] + 0.06);
      else if (e.target.closest(".demo-v")) { if (v.paused) play(); else v.pause(); }
    });
    light(); if (auto && !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches)) play();
  }
  var pageDemo = document.querySelector("#watch .demo"); if (pageDemo) demo(pageDemo);
  var splashHelp = document.getElementById("splash-help"); if (splashHelp && helpBtn) splashHelp.addEventListener("click", function () { helpBtn.click(); });
  if (helpBtn) helpBtn.addEventListener("click", function () {
    openPanel("How to play", helpBtn, function (pb) {
      var sheet = pb.parentNode, tabs = document.createElement("div"); sheet.classList.add("help"); tabs.className = "gs-seg guide-lang"; tabs.setAttribute("role", "group"); tabs.setAttribute("aria-label", "Language");
      tabs.innerHTML = '<button type="button" data-g="hi" lang="hi">हिंदी</button><button type="button" data-g="en" lang="en">English</button>'; sheet.querySelector(".gk-ph").insertBefore(tabs, sheet.querySelector(".gk-x"));
      function paint() { tabs.querySelectorAll("button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.g === guide); }); var h = sheet.querySelector(".gk-ph h2"); h.textContent = guide === "hi" ? "कैसे खेलें" : "How to play"; h.lang = guide; go.textContent = guide === "hi" ? "समझ गया, खेलें" : "Got it, play"; }
      var foot = document.createElement("div"), go = document.createElement("button"); foot.className = "gk-pf"; go.type = "button"; go.className = "btn play"; foot.appendChild(go); sheet.appendChild(foot);
      go.addEventListener("click", function () { GK.closePanel(); var s = document.getElementById("splash-play"); if (s) s.click(); });
      tabs.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) { setGuide(b.dataset.g); GK.store("guide", guide); GK.sfx("click"); paint(); } });
      paint();
      var film = document.querySelector("#watch .demo"); if (film) { var pv = film.querySelector("video"); pv.pause(); film = film.cloneNode(true); film.className = "demo"; pb.appendChild(film); demo(film, true); }
      var hi = document.createElement("div"), src = document.getElementById("hindi"); hi.className = "g-hi"; hi.lang = "hi"; hi.innerHTML = src ? src.innerHTML : ""; pb.appendChild(hi);
      var en = document.createElement("div"); en.className = "g-en"; en.lang = "en"; pb.appendChild(en); pb = en;
      ["how", "controls", "tips"].forEach(function (id) { var el = document.getElementById(id); if (el) pb.insertAdjacentHTML("beforeend", el.innerHTML); });
      var keys = [["Full screen", "F"], ["Sound on or off", "M"]]; if (canPause) keys.unshift(["Pause", "P"]);
      if (!typing) pb.insertAdjacentHTML("beforeend", '<h2>Shortcuts</h2><table class="keys"><tbody>' + keys.map(function (k) { return "<tr><td>" + k[0] + "</td><td><kbd>" + k[1] + "</kbd></td></tr>"; }).join("") + "</tbody></table>");
    });
  });

  /* keys: shortcuts, and nothing reaches the game while it is paused */
  window.addEventListener("keydown", function (e) {
    var t = e.target.tagName, inField = t === "INPUT" || t === "SELECT" || t === "TEXTAREA";
    if (inField && !area.contains(e.target) && !(panel && panel.contains(e.target))) return; // typing in the site search
    if (e.key === "Escape") { if (panel) { e.stopImmediatePropagation(); GK.closePanel(); return; } if (reasons.user) { GK.resume(); return; } }
    if (!inField && !typing && !panel && !reasons.splash && !e.ctrlKey && !e.metaKey && !e.altKey && GK.isPlaying()) {
      var k = e.key.toLowerCase();
      if (k === "p" && canPause) { e.stopImmediatePropagation(); if (reasons.user) GK.resume(); else GK.pause(); return; }
      if (k === "m") { GK.mute(!muted); GK.toast(muted ? "Sound off" : "Sound on"); e.stopImmediatePropagation(); return; }
      if (k === "f" && fsBtn && !fsBtn.hidden) { fsBtn.click(); e.stopImmediatePropagation(); return; }
    }
    if (panel && panel.contains(e.target)) return; // the panel keeps its own keys, see below
    if (isPaused() && !reasons.splash) e.stopImmediatePropagation();
  }, true);

  /* the computer's reply: waits while the game is paused, dropped when a new game starts */
  var gen = 0;
  GK.later = function (fn, ms) { var g = gen; setTimeout(function go() { if (g !== gen) return; if (isPaused()) { setTimeout(go, 80); return; } fn(); }, ms); };
  GK.cancelLater = function () { gen++; };

  /* the one setting people change most, as buttons above the board; stays in step with the panel */
  var quick = [];
  GK.quick = function (el, k) {
    var s = schema.filter(function (x) { return x.k === k; })[0];
    el.setAttribute("role", "group"); el.setAttribute("aria-label", s.label);
    el.innerHTML = s.o.map(function (o, i) { return '<button type="button" data-i="' + i + '">' + o[1] + "</button>"; }).join("");
    function paint() { el.querySelectorAll("button").forEach(function (b, i) { b.setAttribute("aria-pressed", s.o[i][0] === values[k]); }); }
    el.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) { GK.sfx("click"); GK.setOpt(k, s.o[+b.dataset.i][0]); b.blur(); } });
    quick.push(paint); paint();
  };
  GK.openSettings = function () { if (setBtn && !panel) setBtn.click(); };

  /* ---------- undo and redo ----------
     h = GK.history(takeSnapshot, putBack); call h.push() just before a move. The buttons dim themselves. */
  GK.history = function (snap, restore, o) {
    o = o || {};
    var past = [], future = [], h;
    function paint() {
      if (o.undo) o.undo.disabled = !h.canUndo();
      if (o.redo) o.redo.disabled = !future.length;
    }
    h = {
      push: function () { past.push(snap()); if (past.length > 500) past.shift(); future = []; paint(); },
      undo: function () { if (!h.canUndo() || (o.ok && !o.ok())) return; future.push(snap()); restore(past.pop()); GK.sfx("move"); if (o.onUndo) o.onUndo(); paint(); },
      redo: function () { if (!future.length || (o.ok && !o.ok())) return; past.push(snap()); restore(future.pop()); GK.sfx("move"); paint(); },
      clear: function () { past = []; future = []; paint(); },
      canUndo: function () { return past.length > 0 && !(o.limit && o.limit() <= 0); },
      paint: paint, size: function () { return past.length; }
    };
    if (o.undo) o.undo.addEventListener("click", h.undo);
    if (o.redo) o.redo.addEventListener("click", h.redo);
    GK.undoKeys(h.undo, h.redo); paint();
    return h;
  };
  GK.undoKeys = function (undo, redo) {
    window.addEventListener("keydown", function (e) {
      if (!(e.ctrlKey || e.metaKey) || GK.overlayOpen() || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      var k = e.key.toLowerCase();
      if (k === "z" && !e.shiftKey) { e.preventDefault(); undo(); }
      else if (k === "y" || (k === "z" && e.shiftKey)) { e.preventDefault(); redo(); }
    });
  };
  function svg(p) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + "</svg>"; }
  GK.icon = {
    undo: svg('<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>'),
    redo: svg('<path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>'),
    hint: svg('<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>'),
    auto: svg('<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>'),
    flip: svg('<path d="M7 4v15M3.5 7.5 7 4l3.5 3.5M17 20V5M13.5 16.5 17 20l3.5-3.5"/>'),
    flag: svg('<path d="M5 22V3M5 4h13l-3 4.5 3 4.5H5"/>'),
    swap: svg('<path d="M4 8h14l-4-4M20 16H6l4 4"/>'),
    pen: svg('<path d="M4 20h4L19 9l-4-4L4 16z"/>')
  };
  /* a button row above the board: GK.tool("undo", "Undo") */
  GK.tool = function (act, label, icon) { return '<button type="button" data-act="' + act + '" aria-label="' + label + '" title="' + label + '">' + (GK.icon[icon || act] || "") + "<span>" + label + "</span></button>"; };

  /* ---------- if a game file does not arrive or stops with an error on start ---------- */
  var started = false;
  function broken() {
    if (started || area.querySelector(".gk-err")) return;
    area.insertAdjacentHTML("beforeend", '<div class="gk-err" role="alert"><h2>The game did not load</h2><p>This is usually a connection hiccup. Loading the page again nearly always fixes it.</p><button type="button" class="btn play">Load again</button></div>');
    area.querySelector(".gk-err button").addEventListener("click", function () { location.reload(); });
    var sp = document.getElementById("splash"); if (sp) sp.remove();
  }
  window.addEventListener("error", function (e) {
    var src = (e.target && e.target.src) || e.filename || "";
    if (src.indexOf("/assets/games/") > -1) broken();
  }, true);
  window.addEventListener("load", function () { setTimeout(function () { started = true; }, 0); });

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
      var availH = full ? area.clientHeight - 20 : Math.min(window.innerHeight - (window.innerHeight < 500 ? 70 : 345), maxH || 720);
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
