/* Hangman */
(function () {
  "use strict";
  var area = GK.area, THEMES = Object.keys(window.WORDS), MAX = 6;
  function friend() { return opt("mode") === "friend"; }
  var opt = GK.options([
    { k: "mode", label: "The word comes from", o: [["list", "The computer"], ["friend", "A friend, who types it"]], d: "list", restart: true, redraw: true },
    { k: "theme", label: "Topic", t: "select", o: [["", "Any topic"]].concat(THEMES.map(function (t) { return [t, t]; })), d: "", restart: true, when: function () { return !friend(); }, on: function (v) { sel.value = v; } },
    { k: "lives", label: "Wrong guesses allowed", o: [[6, "6"], [8, "8"], [10, "10"]], d: 6, restart: true },
    { k: "cat", label: "Show the topic", t: "toggle", d: true, when: function () { return !friend(); }, on: function () { draw(); } }
  ]);
  area.innerHTML = '<div class="bd"><div class="bd-bar"><label class="sr-only" for="hm-theme">Topic</label><select id="hm-theme" class="bd-btn"></select>' +
    '<span class="seg2"></span>' + GK.tool("clue", "Hint", "hint") + GK.tool("reveal", "Reveal a letter", "auto") + '</div>' +
    '<div class="hm-wrap"><svg class="hm-art" viewBox="0 0 200 220" aria-hidden="true">' +
    '<defs><linearGradient id="hmw" x1="0" x2="1"><stop offset="0" stop-color="#7a4a24"/><stop offset=".5" stop-color="#b07a46"/><stop offset="1" stop-color="#6a3d1c"/></linearGradient>' +
    '<radialGradient id="hmh" cx=".4" cy=".35"><stop offset="0" stop-color="#ffe8cc"/><stop offset="1" stop-color="#f4b183"/></radialGradient></defs>' +
    '<ellipse cx="100" cy="208" rx="86" ry="8" fill="rgba(0,0,0,.3)"/>' +
    '<rect class="wood" x="14" y="196" width="130" height="12" rx="4"/><rect class="wood" x="44" y="16" width="12" height="186" rx="4"/>' +
    '<rect class="wood" x="44" y="16" width="94" height="11" rx="4"/><path class="brace" d="M52 58l32-36"/>' +
    '<path class="rope" d="M130 26v20"/>' +
    '<g class="p p0"><circle class="head" cx="130" cy="62" r="17"/><circle class="eye" cx="124" cy="60" r="2.4"/><circle class="eye" cx="136" cy="60" r="2.4"/><path class="mouth" d="M124 70q6 -4 12 0"/></g>' +
    '<path class="p p1 body" d="M130 79v56"/><path class="p p2 limb" d="M130 95l-22 22"/><path class="p p3 limb" d="M130 95l22 22"/>' +
    '<path class="p p4 limb" d="M130 135l-18 34"/><path class="p p5 limb" d="M130 135l18 34"/></svg>' +
    '<div class="hm-main"><div class="hm-cat"></div><div class="hm-word" aria-live="polite"></div><div class="hm-clue" role="status"></div><div class="hm-lives"></div><form class="hm-set" hidden><label for="hm-own">Type a secret word while the other player looks away</label><div><input id="hm-own" maxlength="22" autocomplete="off" autocapitalize="characters" spellcheck="false"><button class="btn">Start</button></div></form></div></div>' +
    '<div class="hm-keys"></div></div>';
  var sel = area.querySelector("#hm-theme"), wordEl = area.querySelector(".hm-word"), keysEl = area.querySelector(".hm-keys"), art = area.querySelector(".hm-art");
  var setForm = area.querySelector(".hm-set"), own = area.querySelector("#hm-own");
  GK.quick(area.querySelector(".seg2"), "mode");
  sel.innerHTML = '<option value="">Any topic</option>' + THEMES.map(function (t) { return "<option>" + t + "</option>"; }).join("");
  sel.value = opt("theme");
  "QWERTYUIOP ASDFGHJKL ZXCVBNM".split(" ").forEach(function (row) {
    var r = document.createElement("div"); r.className = "hm-row";
    row.split("").forEach(function (ch) { var b = document.createElement("button"); b.className = "hm-k"; b.textContent = ch; b.dataset.k = ch; r.appendChild(b); });
    keysEl.appendChild(r);
  });
  var word = "", cat, guessed, wrong, over, asking, streak = GK.store("hm:streak") || 0, hints;
  function start() {
    GK.cancelLater(); MAX = opt("lives"); sel.hidden = friend(); guessed = {}; wrong = 0; over = false; hints = 0; clued = ""; asking = friend(); setForm.hidden = !asking; own.value = "";
    if (asking) { word = ""; cat = ""; draw(); own.focus({ preventScroll: true }); return; }
    cat = opt("theme") || THEMES[Math.floor(Math.random() * THEMES.length)];
    var list = window.WORDS[cat], w; do { w = list[Math.floor(Math.random() * list.length)]; } while (w === word && list.length > 1); word = w;
    draw();
  }
  setForm.addEventListener("submit", function (e) {
    e.preventDefault(); var w = own.value.toUpperCase().replace(/[^A-Z ]/g, "").replace(/ +/g, " ").trim();
    if (w.replace(/ /g, "").length < 2) { GK.toast("Use at least two letters, A to Z"); return; }
    word = w; asking = false; setForm.hidden = true; cat = "Your friend's word"; own.blur(); draw();
  });
  var clued = "", clueBtn = area.querySelector('[data-act="clue"]'), clueEl = area.querySelector(".hm-clue");
  function clue() { // says what the word means, in the language of the guide; free
    var c = !friend() && window.CLUES[word]; clueBtn.hidden = friend(); clueBtn.disabled = !c || over || clued === word;
    clueEl.innerHTML = c && clued === word ? '<span class="g-en" lang="en">' + c[0] + '</span><span class="g-hi" lang="hi">' + c[1] + "</span>" : "";
  }
  clueBtn.addEventListener("click", function () { if (over || asking) return; clued = word; GK.sfx("click"); clue(); });
  function draw() {
    clue();
    area.querySelector(".hm-cat").textContent = asking ? "" : friend() ? cat : opt("cat") || over ? "Topic: " + cat : "";
    area.classList.toggle("asking", asking);
    wordEl.innerHTML = word.split("").map(function (ch) { if (ch === " ") return '<i class="gap"></i>'; return '<span class="' + (guessed[ch] ? "on" : "") + (over && !guessed[ch] ? " miss" : "") + '">' + (guessed[ch] || over ? ch : "") + "</span>"; }).join("");
    keysEl.querySelectorAll(".hm-k").forEach(function (b) { var k = b.dataset.k; b.disabled = !!guessed[k] || over || asking; b.className = "hm-k" + (guessed[k] ? (word.indexOf(k) >= 0 ? " good" : " bad") : ""); });
    art.querySelectorAll(".p").forEach(function (p, i) { p.classList.toggle("show", i < Math.floor(wrong * 6 / MAX)); });
    area.querySelector(".hm-lives").innerHTML = asking ? "" : "Wrong guesses left: <b>" + (MAX - wrong) + "</b>";
    GK.stats(friend() ? { "Guesses left": MAX - wrong } : { "Guesses left": MAX - wrong, "In a row": streak, Best: GK.best("streak") || 0 });
  }
  function guess(k) {
    if (over || asking || guessed[k]) return;
    guessed[k] = true;
    if (word.indexOf(k) >= 0) GK.sfx("score"); else { wrong++; GK.sfx("bad"); }
    settle();
  }
  function settle() {
    var solved = word.split("").every(function (ch) { return ch === " " || guessed[ch]; });
    if (solved || wrong >= MAX) {
      over = true;
      GK.sfx(solved ? "win" : "lose"); if (!friend()) { streak = solved ? streak + 1 : 0; if (solved) GK.best("streak", streak); }
      GK.store("hm:streak", streak);
      draw();
      GK.later(function () {
        GK.overlay({ title: solved ? "You found the word" : "Out of guesses", stats: [["The word", word], ["Wrong guesses", wrong]].concat(friend() ? [] : [["In a row", streak]]), buttons: [{ label: "Next word", onClick: start }] });
      }, 800);
      return;
    }
    draw();
  }
  keysEl.addEventListener("click", function (e) { var b = e.target.closest(".hm-k"); if (b) guess(b.dataset.k); });
  window.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || GK.overlayOpen() || e.target.tagName === "INPUT" || e.target.tagName === "SELECT") return;
    var k = e.key.toUpperCase(); if (/^[A-Z]$/.test(k)) guess(k);
  });
  area.querySelector('[data-act="reveal"]').addEventListener("click", function () {
    if (over || asking) return;
    if (wrong >= MAX - 1) { GK.toast("You need two guesses left for this"); return; }
    var hidden = word.split("").filter(function (ch) { return ch !== " " && !guessed[ch]; });
    if (!hidden.length) return;
    guessed[hidden[0]] = true; wrong++; hints++; GK.toast("That costs one guess"); GK.sfx("click"); settle();
  });
  sel.addEventListener("change", function () { GK.setOpt("theme", sel.value); });
  GK.onRestart(start);
  window.__hm = { word: function () { return word; }, guess: guess, state: function () { return { wrong: wrong, over: over, streak: streak }; } };
  start();
})();
