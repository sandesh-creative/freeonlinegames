/* Free Online Games — shared site script (theme, menu, search, recently played) */
(function () {
  "use strict";
  var root = document.documentElement;
  var GAMES = window.GAMES || [];
  var BASE = window.SITE_BASE || "/";

  function store(key, val) {
    try {
      if (val === undefined) return JSON.parse(localStorage.getItem("fog:" + key));
      localStorage.setItem("fog:" + key, JSON.stringify(val));
    } catch (e) { return null; }
  }

  /* ----- theme ----- */
  var themeBtn = document.querySelector(".theme-btn");
  if (themeBtn) themeBtn.addEventListener("click", function () {
    var next = root.getAttribute("data-theme") === "light" ? "dark" : "light";
    if (next === "light") root.setAttribute("data-theme", "light"); else root.removeAttribute("data-theme");
    store("theme", next);
    themeBtn.setAttribute("aria-label", next === "dark" ? "Switch to light mode" : "Switch to dark mode");
  });

  /* ----- mobile menu ----- */
  var menuBtn = document.querySelector(".menu-btn");
  function setNav(open) {
    document.body.classList.toggle("nav-open", open);
    if (menuBtn) menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
  }
  if (menuBtn) menuBtn.addEventListener("click", function () { setNav(!document.body.classList.contains("nav-open")); });
  var scrim = document.querySelector(".scrim");
  if (scrim) scrim.addEventListener("click", function () { setNav(false); });
  document.querySelectorAll(".sidebar a").forEach(function (a) { a.addEventListener("click", function () { setNav(false); }); });

  /* ----- search ----- */
  var input = document.getElementById("site-search");
  var box = document.getElementById("search-results");
  var active = -1;
  function norm(s) { return (s || "").toLowerCase(); }
  function render(q) {
    q = norm(q).trim();
    input.setAttribute("aria-expanded", q ? "true" : "false");
    if (!q) { box.classList.remove("open"); box.innerHTML = ""; return; }
    var hits = GAMES.filter(function (g) {
      return norm(g.name + " " + g.cat + " " + g.tags).indexOf(q) !== -1;
    }).sort(function (a, b) { return (norm(b.name).indexOf(q) === 0) - (norm(a.name).indexOf(q) === 0); }).slice(0, 8);
    active = -1;
    box.innerHTML = hits.length ? hits.map(function (g) {
      return '<a href="' + BASE + g.slug + '/"><img src="' + BASE + 'assets/thumbs/' + g.slug + '.webp?v=' + g.v + '" alt="" width="48" height="30"><span>' + g.name + "<small>" + g.cat + "</small></span></a>";
    }).join("") : '<div class="none">No games found for “' + q.replace(/[<>&"]/g, "") + '”</div>';
    box.classList.add("open");
  }
  if (input && box) {
    input.addEventListener("input", function () { render(input.value); });
    input.addEventListener("focus", function () { if (input.value) render(input.value); });
    input.addEventListener("keydown", function (e) {
      var links = box.querySelectorAll("a");
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        if (!links.length) return;
        active = (active + (e.key === "ArrowDown" ? 1 : -1) + links.length) % links.length;
        links.forEach(function (a, i) { a.classList.toggle("active", i === active); });
      } else if (e.key === "Enter") {
        var target = links[active >= 0 ? active : 0];
        e.preventDefault();
        location.href = target ? target.href : BASE + "games/?q=" + encodeURIComponent(input.value.trim());
      } else if (e.key === "Escape") {
        input.blur(); box.classList.remove("open"); input.setAttribute("aria-expanded", "false");
      }
    });
    document.addEventListener("click", function (e) {
      if (!e.target.closest(".search")) box.classList.remove("open");
    });
    document.addEventListener("keydown", function (e) {
      var t = e.target.tagName;
      if (e.key === "/" && t !== "INPUT" && t !== "TEXTAREA" && !document.body.dataset.slug) {
        e.preventDefault(); input.focus();
      }
    });
  }

  /* ----- tiles drawn in the browser (same markup as tile() in build.py) ----- */
  var BY = {}; GAMES.forEach(function (g, i) { g.rank = i; BY[g.slug] = g; });
  var HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5 4.2 12.9a5 5 0 0 1 7.1-7.1l.7.8.7-.8a5 5 0 0 1 7.1 7.1z"/></svg>';
  function tile(g, note) {
    return '<div class="tile"><a href="' + BASE + g.slug + '/">' + (g.badge ? '<span class="badge">' + g.badge + "</span>" : "") +
      '<img src="' + BASE + "assets/thumbs/" + g.slug + ".webp?v=" + g.v + '" alt="" width="320" height="200" loading="lazy"><span class="tt">' + g.name +
      "<small>" + (note || g.cat) + '</small></span></a><button type="button" class="fav" data-fav="' + g.slug + '" aria-label="Add ' + g.name + ' to favourites" aria-pressed="false">' + HEART + "</button></div>";
  }
  function fill(id, list, note) {
    var sec = document.getElementById(id); if (!sec) return;
    sec.hidden = !list.length;
    sec.querySelector(".strip").innerHTML = list.map(function (g) { return tile(g, note && note(g)); }).join("");
  }
  function known(list) { return (list || []).map(function (s) { return BY[s]; }).filter(Boolean); }

  /* ----- toast for pages without a game ----- */
  var toastEl, toastT;
  function toast(msg) {
    if (window.GK) return window.GK.toast(msg);
    if (!toastEl) { toastEl = document.createElement("div"); toastEl.className = "toast"; toastEl.setAttribute("role", "status"); document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add("show"); clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove("show"); }, 1800);
  }

  /* ----- favourites ----- */
  function favs() { return (store("favs") || []).filter(function (s) { return BY[s]; }); }
  function paintFavs() {
    var f = favs();
    document.querySelectorAll("[data-fav]").forEach(function (b) {
      var on = f.indexOf(b.dataset.fav) > -1, g = BY[b.dataset.fav]; if (!g) return;
      b.setAttribute("aria-pressed", on ? "true" : "false");
      b.setAttribute("aria-label", (on ? "Remove " : "Add ") + g.name + (on ? " from favourites" : " to favourites"));
      var t = b.querySelector(".lbl"); if (t) t.textContent = on ? "In favourites" : "Favourite";
    });
    document.querySelectorAll(".fav-count").forEach(function (el) { el.textContent = f.length || ""; el.hidden = !f.length; });
    document.querySelectorAll(".gcard").forEach(function (c) { c.dataset.favd = f.indexOf(c.dataset.slug) > -1 ? "1" : "0"; });
  }
  document.addEventListener("click", function (e) {
    var b = e.target.closest("[data-fav]"); if (!b) return;
    e.preventDefault();
    var s = b.dataset.fav, f = favs(), on = f.indexOf(s) > -1;
    store("favs", on ? f.filter(function (x) { return x !== s; }) : [s].concat(f));
    b.classList.remove("pop"); void b.offsetWidth; if (!on) b.classList.add("pop");
    toast(BY[s].name + (on ? " removed from favourites" : " added to favourites"));
    personal(); paintFavs();
    if (applyFinder) applyFinder();
  });

  /* ----- what this visitor has played (kept in this browser only) ----- */
  var slug = document.body.dataset.slug;
  function countPlay() {
    var p = store("plays") || {}; p[slug] = (p[slug] || 0) + 1; store("plays", p);
    var list = (store("recent") || []).filter(function (s) { return s !== slug; });
    list.unshift(slug); store("recent", list.slice(0, 12));
    store("last:" + slug, Date.now());
    paintRecord();
  }
  function recommended() {
    var plays = store("plays") || {}, f = favs(), seen = store("recent") || [], w = {}, any = false;
    function add(g, n) { any = true; g.cats.forEach(function (c, i) { w[c] = (w[c] || 0) + n / (i + 1); }); }
    Object.keys(plays).forEach(function (s) { if (BY[s]) add(BY[s], Math.min(plays[s], 5)); });
    known(f).forEach(function (g) { add(g, 4); });
    if (!any) return [];
    return GAMES.filter(function (g) { return !plays[g.slug] && seen.indexOf(g.slug) < 0 && f.indexOf(g.slug) < 0; }).map(function (g) {
      return { g: g, n: g.cats.reduce(function (t, c) { return t + (w[c] || 0); }, 0) / Math.sqrt(g.cats.length) };
    }).sort(function (a, b) { return b.n - a.n || a.g.rank - b.g.rank; }).slice(0, 8).map(function (x) { return x.g; });
  }
  function ago(ms) {
    var d = Math.floor((Date.now() - ms) / 864e5);
    return d < 1 ? "Played today" : d === 1 ? "Played yesterday" : "Played " + d + " days ago";
  }
  function personal() {
    var plays = store("plays") || {};
    fill("recent", known(store("recent")).slice(0, 8), function (g) { var t = store("last:" + g.slug); return t ? ago(t) : g.cat; });
    fill("favs", known(favs()));
    fill("foryou", recommended());
    fill("mine", Object.keys(plays).filter(function (s) { return BY[s] && plays[s] > 1; }).sort(function (a, b) { return plays[b] - plays[a]; }).slice(0, 8).map(function (s) { return BY[s]; }),
      function (g) { return "Played " + plays[g.slug] + " times"; });
  }

  /* ----- record box on game pages ----- */
  function paintRecord() {
    var box = document.getElementById("record"); if (!box || !slug) return;
    var n = (store("plays") || {})[slug] || 0, rows = [["Times played", n]], pre = "fog:best:" + slug + ":";
    try {
      Object.keys(localStorage).filter(function (k) { return k.indexOf(pre) === 0; }).sort().slice(0, 8).forEach(function (k) {
        var v = JSON.parse(localStorage.getItem(k)), name = k.slice(pre.length), parts = name.split("-"), kind = parts.shift(), rest = parts.join(" ");
        if (typeof v !== "number") return;
        var label = { time: "Best time", moves: "Fewest moves", score: "High score", streak: "Longest streak", lap: "Best lap", shots: "Fewest shots" }[kind];
        if (!label) { label = "High score"; rest = name.replace(/-/g, " "); }
        rows.push([label + (rest ? " (" + rest + ")" : ""), kind === "time" ? Math.floor(v / 60) + ":" + ("0" + Math.floor(v % 60)).slice(-2) : kind === "lap" ? v.toFixed(2) + " s" : v.toLocaleString("en")]);
      });
    } catch (e) {}
    box.innerHTML = rows.map(function (r) { return "<li><span>" + r[0] + "</span><b>" + r[1] + "</b></li>"; }).join("");
    document.getElementById("record-note").hidden = rows.length > 1;
  }
  window.addEventListener("fog:best", paintRecord);

  /* ----- share ----- */
  var share = document.getElementById("btn-share");
  if (share) share.addEventListener("click", function () {
    var url = document.querySelector('link[rel="canonical"]').href, name = BY[slug].name;
    function copy() {
      if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(url).then(function () { toast("Link copied"); }, function () { window.prompt("Copy this link", url); });
      else window.prompt("Copy this link", url);
    }
    if (navigator.share && matchMedia("(pointer: coarse)").matches) navigator.share({ title: name, text: "Play " + name + " with me", url: url }).catch(function (e) { if (e.name !== "AbortError") copy(); });
    else copy();
  });

  /* ----- game of the day: the same for everyone, picked by the date ----- */
  var gotd = document.getElementById("gotd");
  if (gotd) {
    var now = new Date(), dayNo = Math.round((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - Date.UTC(2026, 0, 1)) / 864e5);
    var g0 = GAMES[(dayNo * 7) % GAMES.length];
    gotd.href = BASE + g0.slug + "/";
    gotd.querySelector("img").src = BASE + "assets/thumbs/" + g0.slug + ".webp?v=" + g0.v;
    gotd.querySelector("h2").textContent = g0.name;
    gotd.querySelector("p").textContent = g0.short;
    gotd.querySelector(".when").textContent = "Game of the day, " + now.toLocaleDateString("en-GB", { day: "numeric", month: "long" });
  }
  document.querySelectorAll(".surprise").forEach(function (b) {
    b.addEventListener("click", function () {
      var seen = (store("recent") || []).slice(0, 5), pool = GAMES.filter(function (g) { return seen.indexOf(g.slug) < 0; });
      location.href = BASE + pool[Math.floor(Math.random() * pool.length)].slug + "/";
    });
  });

  /* ----- finder: all games and every category page ----- */
  var grid = document.getElementById("ggrid"), applyFinder = null;
  if (grid) {
    var cards = [].slice.call(grid.querySelectorAll(".gcard"));
    var chips = [].slice.call(document.querySelectorAll(".fchip"));
    var fq = document.getElementById("fq"), fsort = document.getElementById("fsort"), fshow = document.getElementById("fshow");
    var fcount = document.getElementById("fcount"), fempty = document.getElementById("fempty");
    var params = new URLSearchParams(location.search), filter = params.get("f") || "all";
    var has = function (sel, v) { return [].some.call(sel.options, function (o) { return o.value === v; }); };
    if (has(fshow, filter)) { fshow.value = filter; filter = "all"; } // links like /games/?f=2p
    if (chips.length && !chips.some(function (c) { return c.dataset.filter === filter; })) filter = "all";
    if (params.get("q")) fq.value = params.get("q");
    if (has(fsort, params.get("sort"))) fsort.value = params.get("sort");
    if (has(fshow, params.get("show"))) fshow.value = params.get("show");
    applyFinder = function () {
      var q = norm(fq.value).trim(), n = 0, show = fshow.value, by = fsort.value, plays = store("plays") || {};
      chips.forEach(function (c) { c.setAttribute("aria-pressed", c.dataset.filter === filter ? "true" : "false"); });
      cards.forEach(function (c) {
        var tags = c.dataset.f.split(" ");
        var ok = (filter === "all" || tags.indexOf(filter) !== -1) && (!q || c.dataset.q.indexOf(q) !== -1) &&
          (show === "any" || (show === "fav" ? c.dataset.favd === "1" : show === "unplayed" ? !plays[c.dataset.slug] : tags.indexOf(show) !== -1));
        c.hidden = !ok; if (ok) n++;
      });
      cards.slice().sort(function (a, b) {
        var r = a.dataset.rank - b.dataset.rank;
        if (by === "az") return a.dataset.name < b.dataset.name ? -1 : 1;
        if (by === "new") return a.dataset.added === b.dataset.added ? r : a.dataset.added < b.dataset.added ? 1 : -1;
        if (by === "mine") return (plays[b.dataset.slug] || 0) - (plays[a.dataset.slug] || 0) || r;
        return r;
      }).forEach(function (c) { grid.appendChild(c); });
      fcount.textContent = n === cards.length ? n + " games" : n + " of " + cards.length + " games";
      fempty.hidden = n > 0;
      if (!n) fempty.querySelector("p").textContent = show === "fav" ? "No favourites here yet. Press the heart on any game to keep it in this list." :
        q ? "Nothing matches “" + fq.value.trim() + "”. Check the spelling or try a shorter word." : "No games fit these filters.";
      var u = new URLSearchParams();
      if (filter !== "all") u.set("f", filter);
      if (show !== "any") u.set("show", show);
      if (q) u.set("q", fq.value.trim());
      if (by !== "rank") u.set("sort", by);
      history.replaceState(null, "", location.pathname + (u.toString() ? "?" + u : ""));
    };
    chips.forEach(function (c) { c.addEventListener("click", function () { filter = c.dataset.filter; applyFinder(); }); });
    fq.addEventListener("input", applyFinder);
    fsort.addEventListener("change", applyFinder);
    fshow.addEventListener("change", applyFinder);
    document.getElementById("freset").addEventListener("click", function () { filter = "all"; fq.value = ""; fshow.value = "any"; applyFinder(); fq.focus(); });
  }
  personal(); paintFavs(); paintRecord();
  if (applyFinder) applyFinder();

  /* ----- game splash (Play) ----- */
  var splash = document.getElementById("splash");
  if (splash) {
    var go = function () {
      if (splash.classList.contains("out")) return;
      splash.classList.add("out"); countPlay();
      window.dispatchEvent(new Event("fog:play"));
      setTimeout(function () { splash.remove(); window.dispatchEvent(new Event("resize")); }, 300);
      if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    };
    document.getElementById("splash-play").addEventListener("click", go);
    window.addEventListener("keydown", function (e) {
      if (document.body.contains(splash) && !splash.classList.contains("out") && (e.key === "Enter" || e.key === " ") && e.target.id !== "splash-help" &&
        (e.target === document.body || splash.contains(e.target))) { e.preventDefault(); e.stopImmediatePropagation(); go(); }
    }, true);
    document.getElementById("splash-play").focus({ preventScroll: true });
  }

  /* ----- daily status on home ----- */
  document.querySelectorAll("[data-daily]").forEach(function (el) {
    var done = store("daily:" + el.getAttribute("data-daily"));
    var d = new Date(), today = d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
    if (done === today) el.textContent = "Solved today ✓";
  });
})();
