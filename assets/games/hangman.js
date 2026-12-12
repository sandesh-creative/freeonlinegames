/* Hangman */
(function () {
  "use strict";
  var area = GK.area, THEMES = Object.keys(window.WORDS), MAX = 6;
  area.innerHTML = '<div class="bd"><div class="bd-bar"><label class="sr-only" for="hm-theme">Category</label><select id="hm-theme" class="bd-btn"></select>' +
    '<button class="bd-btn" data-act="hint">💡 Reveal a letter</button></div>' +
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
    '<div class="hm-main"><div class="hm-cat"></div><div class="hm-word" aria-live="polite"></div><div class="hm-lives"></div></div></div>' +
    '<div class="hm-keys"></div></div>';
  var sel = area.querySelector("#hm-theme"), wordEl = area.querySelector(".hm-word"), keysEl = area.querySelector(".hm-keys"), art = area.querySelector(".hm-art");
  sel.innerHTML = '<option value="">Any category</option>' + THEMES.map(function (t) { return "<option>" + t + "</option>"; }).join("");
  "QWERTYUIOP ASDFGHJKL ZXCVBNM".split(" ").forEach(function (row) {
    var r = document.createElement("div"); r.className = "hm-row";
    row.split("").forEach(function (ch) { var b = document.createElement("button"); b.className = "hm-k"; b.textContent = ch; b.dataset.k = ch; r.appendChild(b); });
    keysEl.appendChild(r);
  });
  var word, cat, guessed, wrong, over, streak = GK.store("hm:streak") || 0, hints;
  function start() {
    cat = sel.value || THEMES[Math.floor(Math.random() * THEMES.length)];
    var list = window.WORDS[cat]; word = list[Math.floor(Math.random() * list.length)];
    guessed = {}; wrong = 0; over = false; hints = 0;
    draw();
  }
  function draw() {
    area.querySelector(".hm-cat").textContent = "Category: " + cat;
    wordEl.innerHTML = word.split("").map(function (ch) { return '<span class="' + (guessed[ch] ? "on" : "") + (over && !guessed[ch] ? " miss" : "") + '">' + (guessed[ch] || over ? ch : "") + "</span>"; }).join("");
    keysEl.querySelectorAll(".hm-k").forEach(function (b) { var k = b.dataset.k; b.disabled = !!guessed[k] || over; b.className = "hm-k" + (guessed[k] ? (word.indexOf(k) >= 0 ? " good" : " bad") : ""); });
    art.querySelectorAll(".p").forEach(function (p, i) { p.classList.toggle("show", i < wrong); });
    area.querySelector(".hm-lives").innerHTML = "Lives " + '<b>' + "❤".repeat(MAX - wrong) + '</b><i>' + "❤".repeat(wrong) + "</i>";
    GK.stats({ Lives: MAX - wrong, Streak: streak, Best: GK.best("streak") || 0 });
  }
  function guess(k) {
    if (over || guessed[k]) return;
    guessed[k] = true;
    if (word.indexOf(k) >= 0) GK.sfx("score"); else { wrong++; GK.sfx("bad"); }
    settle();
  }
  function settle() {
    var solved = word.split("").every(function (ch) { return guessed[ch]; });
    if (solved || wrong >= MAX) {
      over = true;
      if (solved) { streak++; GK.best("streak", streak); GK.sfx("win"); } else { streak = 0; GK.sfx("lose"); }
      GK.store("hm:streak", streak);
      draw();
      setTimeout(function () {
        GK.overlay({ title: solved ? "You got it! 🎉" : "Out of lives", text: "The word was <b>" + word + "</b>." + (solved ? " Streak: " + streak + "." : ""), buttons: [{ label: "Next word", onClick: start }] });
      }, 600);
      return;
    }
    draw();
  }
  keysEl.addEventListener("click", function (e) { var b = e.target.closest(".hm-k"); if (b) guess(b.dataset.k); });
  window.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || GK.overlayOpen() || e.target.tagName === "INPUT" || e.target.tagName === "SELECT") return;
    var k = e.key.toUpperCase(); if (/^[A-Z]$/.test(k)) guess(k);
  });
  area.querySelector('[data-act="hint"]').addEventListener("click", function () {
    if (over) return;
    if (wrong >= MAX - 1) { GK.toast("Not enough lives for a hint"); return; }
    var hidden = word.split("").filter(function (ch) { return !guessed[ch]; });
    if (!hidden.length) return;
    guessed[hidden[0]] = true; wrong++; hints++; GK.toast("A hint costs one life"); GK.sfx("click"); settle();
  });
  sel.addEventListener("change", start);
  GK.onRestart(start);
  window.__hm = { word: function () { return word; }, guess: guess, state: function () { return { wrong: wrong, over: over, streak: streak }; } };
  start();
})();
