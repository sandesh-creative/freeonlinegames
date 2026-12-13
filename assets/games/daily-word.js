/* Daily Word — guess the five-letter word in six tries */
(function () {
  "use strict";
  var ANSWERS = ("about above actor acute adapt admit adopt adult after again agent agree ahead alarm album alert alike alive allow alone along alter " +
    "amber among angel anger angle angry apart apple apply arena argue arise array arrow aside asset audio audit avoid awake award aware " +
    "badge baker basic basin batch beach beard beast began begin being below bench berry birth black blade blame blank blast blaze bleak " +
    "blend bless blind block bloom blown board boast bonus boost booth brain brake brand brave bread break breed brick bride brief bring " +
    "broad brook brown brush buddy build built bunch burst cabin cable camel candy canoe cargo carry catch cause cedar chain chair chalk " +
    "charm chart chase cheap check cheek cheer chess chest chief child chill choir chord civil claim class clean clear clerk click cliff " +
    "climb clock close cloth cloud coach coast cocoa color comet comic coral count court cover crack craft crane crash crawl crazy cream " +
    "creek crisp crowd crown crumb crust cubic curve cycle daily dairy dance dealt death debut decay delay depth diary digit diner dizzy " +
    "dodge doubt dough dozen draft drain drama drank dream dress dried drift drill drink drive drove dusty dwarf eager eagle early earth " +
    "eight elbow elder elect elite empty enjoy enter entry equal error essay event every exact exist extra fable faint fairy faith false " +
    "fancy feast fence ferry fetch fever fiber field fifth fifty final first flame flash fleet flesh float flock flood floor flour fluid " +
    "flute focus foggy force forge forth forty forum found frame fresh front frost fruit fully funny gauge giant given glass gleam globe " +
    "glory glove going grace grade grain grand grant grape graph grasp grass grave great green greet grief grill grind group grove grown " +
    "guard guess guest guide habit happy harsh haste haven heart heavy hedge hello hobby honey honor horse hotel house human humor hurry " +
    "ideal image index inner input irony issue ivory jelly jewel joint jolly judge juice jumbo knife knock known label labor large laser " +
    "later laugh layer learn lease least leave ledge legal lemon level light limit linen liver local lodge logic loose lover lower loyal " +
    "lucky lunar lunch magic major maker mango manor maple march match mayor meant medal media melon mercy merit merry metal meter might " +
    "minor minus mirth model moist money month moral motor mount mouse mouth movie muddy music naive nerve never newly night ninja noble " +
    "noise north noted novel nurse oasis ocean offer often olive onion opera orbit order other otter ought ounce outer owner oxide paint " +
    "panel panic paper party pasta patch pause peace peach pearl pedal penny perch phase phone photo piano piece pilot pinch pitch pizza " +
    "place plain plane plant plate plaza plead pluck plumb plump point polar porch pound power press price pride prime print prior prize " +
    "proof proud prove pulse punch pupil puppy purse quest quick quiet quilt quite quote radar radio raise rally ranch range rapid ratio " +
    "reach react ready realm rebel refer reign relax relay reply ridge rifle right rigid rinse risky rival river roast robin robot rocky " +
    "rough round route royal rugby ruler rural salad salon sandy sauce scale scarf scene scent scope score scout scrap sense serve seven " +
    "shade shake shall shape share shark sharp sheep sheet shelf shell shift shine shirt shock shore short shout sight silky silly since " +
    "skill skirt slate sleep slice slide slope small smart smell smile smoke snack snake solar solid solve sound south space spare spark " +
    "speak speed spend spice spine spoke spoon sport spray squad stack staff stage stain stair stake stamp stand start state steam steel " +
    "steep stick still stock stone stool store storm story stove strap straw strip study stuff style sugar suite sunny super sweet swift " +
    "swing sword table taste teach teeth thank theme there thick thing think third thorn those three threw throw thumb tiger tight timer " +
    "tired title toast today token tooth topic torch total touch tough tower towel toxic trace track trade trail train treat trend trial " +
    "tribe trick truck truly trunk trust truth tulip tumor twice twist ultra uncle under union unity until upper upset urban usage usual " +
    "valid value valve vapor vault vivid vocal voice wagon waste watch water weary wheat wheel where which while whisk white whole widow " +
    "width witty woman world worry worth would wound woven wrist write wrong yacht yield young youth zebra").split(" ");
  var EXTRA = ("aback abbey abort acorn adore aisle alien align alley aloud ample anvil apron arise aroma attic avian bacon badly bagel " +
    "banjo barge baton beefy beige belly bingo bison blimp bliss bluff blurt boxer brass brawl brine brisk broil broom brute bully cadet " +
    "camps canal cards cater chant chaos chili chimp chirp chunk cider cigar cinch clamp clash clasp cloak clove clown cobra comma crate " +
    "crept crest crook crush daisy dandy datum decal decor delta denim dense depot devil disco ditch diver donor drape drawl dryer " +
    "easel ebony edict elfin email ember envoy epoch evade exile fairy fauna feign fiery filth finch flair flank flask flint flirt floss " +
    "flown foray frank freak froth fudge fungi gamer gecko genre ghost girth glade gland glide gloom gnome goose gourd gravy grime gripe " +
    "guild gusto hairy handy hasty hatch haunt hazel heist hippo hoist homer hound hyena igloo inlet jazzy jeans joker jumpy kayak kebab " +
    "khaki kiosk koala lance lapse latch leafy leash lilac limbo llama lofty lumpy lyric macho mains manly mason melee midst mimic mocha " +
    "moose motif mural nasal nanny nifty nomad notch nudge nylon oaken occur oddly olden opium optic outdo ovary paddy panda parka pecan " +
    "penne perky petal plaid plank plush poker poppy prank prawn prism prune psalm pudgy quail qualm query quota rainy raven razor relic " +
    "remix rhyme risen roomy rowdy rumor saint salsa scald scamp scorn screw scrub seize shrug siege sixty skate skull slack slang sleek " +
    "slimy sling slush smirk snail sneak snore snowy sober soggy sonic spade spawn spicy spiky spill spite splat spunk squid stalk stern " +
    "stink stray stunt suave surge swamp swarm swirl syrup tabby tacky tango tapir tease tempo tenth thief thyme tidal toddy topaz trait " +
    "tramp tread troop trout tunic tweed udder ulcer umbra unfit unzip usher utter vague vegan venom verge verse vigor vinyl viola viper " +
    "visor vixen vodka vowel wacky waltz weave wedge whale whiff wield wince windy wiper woken wordy wreck yeast yodel zesty").split(" ");
  var VALID = {};
  ANSWERS.concat(EXTRA).forEach(function (w) { VALID[w] = 1; });
  var ORDER = GK.shuffle(ANSWERS.slice(), GK.rng(20260101));

  var area = GK.area;
  var opt = GK.options([
    { k: "mode", label: "Word", o: [["daily", "Today's word"], ["practice", "Practice"]], d: "daily", restart: true, note: "The daily word is the same for everybody. Practice has no limit." },
    { k: "hard", label: "Hard mode", note: "Letters you have found must be used in every later guess", t: "toggle", d: false },
    { k: "contrast", label: "High-contrast colours", note: "Orange and blue in place of green and yellow", t: "toggle", d: false, on: look }
  ]);
  function look() { area.classList.toggle("hc", opt("contrast")); }
  area.innerHTML = '<div class="dw"><div class="bd-bar"><span class="seg2"></span></div>' +
    '<div class="dw-board" role="grid" aria-label="Guesses"></div><div class="dw-kb"></div></div>';
  GK.quick(area.querySelector(".seg2"), "mode"); look();
  var boardEl = area.querySelector(".dw-board"), kbEl = area.querySelector(".dw-kb");
  var rows = [], tiles = [], keys = {};
  for (var r = 0; r < 6; r++) {
    var row = document.createElement("div"); row.className = "dw-row"; tiles.push([]);
    for (var c = 0; c < 5; c++) { var t = document.createElement("div"); t.className = "dw-tile"; row.appendChild(t); tiles[r].push(t); }
    boardEl.appendChild(row); rows.push(row);
  }
  ["qwertyuiop", "asdfghjkl", "+zxcvbnm-"].forEach(function (line) {
    var kr = document.createElement("div"); kr.className = "dw-kr";
    line.split("").forEach(function (ch) {
      var k = document.createElement("button"); k.type = "button"; k.className = "dw-key";
      if (ch === "+") { k.textContent = "Enter"; k.className += " wide"; k.dataset.k = "Enter"; }
      else if (ch === "-") { k.innerHTML = "Delete"; k.className += " wide"; k.dataset.k = "Backspace"; k.setAttribute("aria-label", "Delete"); }
      else { k.textContent = ch; k.dataset.k = ch; keys[ch] = k; }
      kr.appendChild(k);
    });
    kbEl.appendChild(kr);
  });

  var mode = "daily", answer, guesses, current, done, busy = false;

  function load(m) {
    mode = m;
    if (mode === "daily") {
      answer = ORDER[(GK.dayNumber() - 1 + ORDER.length * 100) % ORDER.length];
      var saved = GK.store("dw:today");
      guesses = saved && saved.day === GK.today() ? saved.guesses : [];
    } else {
      answer = ANSWERS[Math.floor(Math.random() * ANSWERS.length)];
      guesses = [];
    }
    current = ""; done = false;
    paintAll();
    if (guesses.length && (guesses[guesses.length - 1] === answer || guesses.length === 6)) { done = true; setTimeout(showResult, 300); }
    stats();
  }
  function score(guess) {
    var res = ["x", "x", "x", "x", "x"], left = {}, i;
    for (i = 0; i < 5; i++) { if (guess[i] === answer[i]) res[i] = "g"; else left[answer[i]] = (left[answer[i]] || 0) + 1; }
    for (i = 0; i < 5; i++) if (res[i] !== "g" && left[guess[i]]) { res[i] = "y"; left[guess[i]]--; }
    return res;
  }
  function paintAll() {
    Object.keys(keys).forEach(function (k) { keys[k].className = "dw-key"; });
    for (var r = 0; r < 6; r++) {
      var g = guesses[r], res = g ? score(g) : null;
      for (var c = 0; c < 5; c++) {
        var t = tiles[r][c];
        t.textContent = g ? g[c] : (r === guesses.length ? current[c] || "" : "");
        t.className = "dw-tile" + (g ? " " + res[c] : (t.textContent ? " filled" : ""));
      }
      if (g) colorKeys(g, res);
    }
    size();
  }
  function colorKeys(g, res) {
    var rank = { x: 1, y: 2, g: 3 };
    for (var c = 0; c < 5; c++) {
      var k = keys[g[c]], cur = (k.className.match(/ (g|y|x)$/) || [])[1];
      if (!cur || rank[res[c]] > rank[cur]) k.className = "dw-key " + res[c];
    }
  }
  function stats() {
    var s = GK.store("dw:stats") || { played: 0, won: 0, streak: 0, max: 0, dist: [0, 0, 0, 0, 0, 0], last: "" };
    GK.stats(mode === "daily" ? { Puzzle: "#" + GK.dayNumber(), Streak: s.streak, "Win %": s.played ? Math.round(100 * s.won / s.played) : 0 } : { Mode: "Practice" });
    return s;
  }
  function type(k) {
    if (done || busy) return;
    if (k === "Enter") return submit();
    if (k === "Backspace") { current = current.slice(0, -1); }
    else if (/^[a-z]$/.test(k) && current.length < 5) { current += k; }
    else return;
    var r = guesses.length;
    for (var c = 0; c < 5; c++) { tiles[r][c].textContent = current[c] || ""; tiles[r][c].className = "dw-tile" + (current[c] ? " filled" : ""); }
  }
  function missing(w) { // hard mode: what the last guess showed must be used again
    var g = guesses[guesses.length - 1]; if (!g) return "";
    var res = score(g), need = {}, i;
    for (i = 0; i < 5; i++) { if (res[i] === "g" && w[i] !== g[i]) return "Letter " + (i + 1) + " must be " + g[i].toUpperCase(); if (res[i] !== "x") need[g[i]] = (need[g[i]] || 0) + 1; }
    for (var k in need) if (w.split(k).length - 1 < need[k]) return "Your guess must use " + k.toUpperCase();
    return "";
  }
  function plausible(w) { return /[aeiouy]/.test(w) && !/(.)\1\1/.test(w); }
  function submit() {
    var r = guesses.length, row = rows[r];
    if (current.length < 5) { shake(row); GK.toast("Not enough letters"); return; }
    if (!VALID[current] && !plausible(current)) { shake(row); GK.toast("Not in word list"); return; }
    var miss = opt("hard") && missing(current); if (miss) { shake(row); GK.toast(miss); return; }
    guesses.push(current);
    var res = score(current), g = current;
    current = ""; busy = true;
    if (mode === "daily") GK.store("dw:today", { day: GK.today(), guesses: guesses });
    for (var c = 0; c < 5; c++) (function (c) {
      setTimeout(function () {
        var t = tiles[r][c]; t.classList.add("flip");
        setTimeout(function () { t.className = "dw-tile flip " + res[c]; }, 220);
        GK.sfx("click");
      }, c * 250);
    })(c);
    setTimeout(function () {
      busy = false; colorKeys(g, res);
      if (g === answer || guesses.length === 6) finish(g === answer);
    }, 5 * 250 + 250);
  }
  function shake(row) { row.classList.remove("shake"); void row.offsetWidth; row.classList.add("shake"); GK.sfx("bad"); }
  function finish(win) {
    done = true;
    if (mode === "daily") {
      var s = stats();
      if (s.last !== GK.today()) {
        s.played++; s.last = GK.today();
        if (win) { s.won++; s.streak++; s.max = Math.max(s.max, s.streak); s.dist[guesses.length - 1]++; GK.markDaily("word"); }
        else s.streak = 0;
        GK.store("dw:stats", s);
      }
      stats();
    }
    GK.sfx(win ? "win" : "lose");
    setTimeout(showResult, 500);
  }
  function showResult() {
    var win = guesses[guesses.length - 1] === answer;
    var title = win ? "You found it: " + answer.toUpperCase() : "The word was " + answer.toUpperCase();
    var ov = GK.overlay({
      title: title, text: win ? guesses.length + (guesses.length === 1 ? " guess" : " guesses") + (opt("hard") ? " in hard mode" : "") : "All six guesses are used.",
      buttons: (mode === "daily" ? [{ label: "Share result", keep: true, onClick: share }] : []).concat([{ label: mode === "daily" ? "Play practice" : "Next word", onClick: function () { if (opt("mode") === "practice") load("practice"); else GK.setOpt("mode", "practice"); } }])
    });
    if (mode === "daily") {
      var s = stats(), max = Math.max.apply(null, s.dist.concat([1]));
      var h = '<div class="dw-statrow"><div><b>' + s.played + '</b><span>Played</span></div><div><b>' + (s.played ? Math.round(100 * s.won / s.played) : 0) +
        '</b><span>Win %</span></div><div><b>' + s.streak + '</b><span>Streak</span></div><div><b>' + s.max + '</b><span>Best streak</span></div></div><div class="dw-dist">';
      s.dist.forEach(function (n, i) {
        h += "<div>" + (i + 1) + ' <span class="bar' + (win && i === guesses.length - 1 ? " cur" : "") + '" style="width:' + Math.max(8, 90 * n / max) + '%">' + n + "</span></div>";
      });
      var box = ov.querySelector(".box"), extra = document.createElement("div");
      extra.innerHTML = h + "</div><p style='font-size:.85rem'>A new word arrives at midnight.</p>";
      box.insertBefore(extra, box.querySelector(".btns"));
    }
  }
  function share() {
    var win = guesses[guesses.length - 1] === answer;
    var txt = "Daily Word #" + GK.dayNumber() + " " + (win ? guesses.length : "X") + "/6\n\n" +
      guesses.map(function (g) { return score(g).map(function (x) { return { g: "🟩", y: "🟨", x: "⬜" }[x]; }).join(""); }).join("\n") +
      "\n\n" + location.origin + location.pathname;
    if (navigator.share && /Mobi|Android/i.test(navigator.userAgent)) navigator.share({ text: txt }).catch(function () {});
    else if (navigator.clipboard) navigator.clipboard.writeText(txt).then(function () { GK.toast("Copied to clipboard"); }, function () { GK.toast("Could not copy"); });
  }
  function size() {
    var full = !!document.fullscreenElement;
    var h = (full ? area.clientHeight : window.innerHeight - 160) - 250;
    var t = Math.floor(Math.min((area.clientWidth - 60) / 5.4, h / 6.6, 62));
    boardEl.style.setProperty("--t", Math.max(t, 36) + "px");
  }

  kbEl.addEventListener("click", function (e) { var k = e.target.closest(".dw-key"); if (k) { type(k.dataset.k); k.blur(); } });
  window.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || e.target.tagName === "INPUT" || GK.overlayOpen()) return;
    if (e.key === "Enter" && e.target.tagName === "BUTTON") e.preventDefault();
    if (e.key === "Enter" || e.key === "Backspace" || /^[a-zA-Z]$/.test(e.key)) type(e.key.length === 1 ? e.key.toLowerCase() : e.key);
  });
  window.addEventListener("resize", size);
  GK.onRestart(function () { GK.hideOverlay(); load(opt("mode")); });
  window.__dw = { answers: ANSWERS, extra: EXTRA, answer: function () { return answer; }, guess: function (w) { w.split("").forEach(type); type("Enter"); return guesses.length; } };
  load(opt("mode"));
})();
