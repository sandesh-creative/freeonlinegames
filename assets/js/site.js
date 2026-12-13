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
    if (!q) { box.classList.remove("open"); box.innerHTML = ""; return; }
    var hits = GAMES.filter(function (g) {
      return norm(g.name + " " + g.cat + " " + g.tags).indexOf(q) !== -1;
    }).slice(0, 8);
    active = -1;
    box.innerHTML = hits.length ? hits.map(function (g) {
      return '<a href="' + BASE + g.slug + '/"><img src="' + BASE + 'assets/thumbs/' + g.slug + '.webp" alt="" width="48" height="30">' + g.name + "</a>";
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
        input.blur(); box.classList.remove("open");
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

  /* ----- recently played ----- */
  var slug = document.body.dataset.slug;
  if (slug) {
    var list = (store("recent") || []).filter(function (s) { return s !== slug; });
    list.unshift(slug);
    store("recent", list.slice(0, 8));
  }
  var recentGrid = document.getElementById("recent-grid");
  if (recentGrid) {
    var recent = (store("recent") || []).map(function (s) {
      return GAMES.filter(function (g) { return g.slug === s; })[0];
    }).filter(Boolean).slice(0, 6);
    if (recent.length) {
      recentGrid.innerHTML = recent.map(function (g) {
        return '<a class="tile" href="' + BASE + g.slug + '/" aria-label="Play ' + g.name + '"><img src="' + BASE + "assets/thumbs/" + g.slug +
          '.webp" alt="' + g.name + '" width="320" height="200" loading="lazy"><span class="tt">' + g.name + "</span></a>";
      }).join("");
      document.getElementById("recent").hidden = false;
    }
  }


  /* ----- All games finder ----- */
  var grid = document.getElementById("ggrid");
  if (grid) {
    var cards = [].slice.call(grid.querySelectorAll(".gcard"));
    var chips = [].slice.call(document.querySelectorAll(".fchip"));
    var fq = document.getElementById("fq"), fsort = document.getElementById("fsort");
    var fcount = document.getElementById("fcount"), fempty = document.getElementById("fempty");
    var params = new URLSearchParams(location.search);
    var filter = params.get("f") || "all";
    if (params.get("q")) fq.value = params.get("q");
    if (params.get("sort")) fsort.value = params.get("sort");
    function apply() {
      var q = norm(fq.value).trim(), n = 0;
      chips.forEach(function (c) { c.setAttribute("aria-pressed", c.dataset.filter === filter ? "true" : "false"); });
      cards.forEach(function (c) {
        var ok = (filter === "all" || c.dataset.f.split(" ").indexOf(filter) !== -1) && (!q || c.dataset.q.indexOf(q) !== -1);
        c.hidden = !ok; if (ok) n++;
      });
      var by = fsort.value;
      cards.slice().sort(function (a, b) {
        if (by === "az") return a.dataset.name < b.dataset.name ? -1 : 1;
        if (by === "new") return (b.dataset.new - a.dataset.new) || (a.dataset.rank - b.dataset.rank);
        return a.dataset.rank - b.dataset.rank;
      }).forEach(function (c) { grid.appendChild(c); });
      var label = chips.filter(function (c) { return c.dataset.filter === filter; })[0];
      fcount.textContent = n === cards.length ? "Showing all " + n + " games" :
        "Showing " + n + " of " + cards.length + " games" + (filter !== "all" && label ? " · " + label.firstChild.textContent.trim() : "") + (q ? " · “" + fq.value.trim() + "”" : "");
      fempty.hidden = n > 0;
      var u = new URLSearchParams();
      if (filter !== "all") u.set("f", filter);
      if (q) u.set("q", fq.value.trim());
      if (by !== "rank") u.set("sort", by);
      history.replaceState(null, "", location.pathname + (u.toString() ? "?" + u : ""));
    }
    chips.forEach(function (c) { c.addEventListener("click", function () { filter = c.dataset.filter; apply(); }); });
    fq.addEventListener("input", apply);
    fsort.addEventListener("change", apply);
    document.getElementById("freset").addEventListener("click", function () { filter = "all"; fq.value = ""; apply(); fq.focus(); });
    apply();
  }

  /* ----- game splash (Play now) ----- */
  var splash = document.getElementById("splash");
  if (splash) {
    var go = function () {
      if (!splash || splash.classList.contains("out")) return;
      splash.classList.add("out");
      setTimeout(function () { if (splash.parentNode) splash.parentNode.removeChild(splash); window.dispatchEvent(new Event("resize")); }, 300);
      var first = document.querySelector("#game canvas, #game button, #game [tabindex]");
      if (first && first.focus) first.focus({ preventScroll: true });
    };
    document.getElementById("splash-play").addEventListener("click", go);
    splash.addEventListener("click", function (e) { if (e.target === splash) go(); });
    window.addEventListener("keydown", function (e) {
      if (splash && document.body.contains(splash) && !splash.classList.contains("out") && (e.key === "Enter" || e.key === " ")) {
        e.preventDefault(); e.stopImmediatePropagation(); go();
      }
    }, true);
    setTimeout(function () { var b = document.getElementById("splash-play"); if (b) b.focus({ preventScroll: true }); }, 50);
  }

  /* ----- daily status on home ----- */
  document.querySelectorAll("[data-daily]").forEach(function (el) {
    var done = store("daily:" + el.getAttribute("data-daily"));
    var d = new Date(), today = d.getFullYear() + "-" + (d.getMonth() + 1) + "-" + d.getDate();
    if (done === today) el.textContent = "Solved today ✓";
  });
})();
