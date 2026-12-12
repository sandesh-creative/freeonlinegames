/* Chess — full rules engine + alpha-beta computer opponent */
(function () {
  "use strict";

  /* =================== ENGINE =================== */
  // board: 64 chars, index = row*8+col, row 0 = rank 8. Uppercase = white. "." = empty.
  var START = "rnbqkbnrpppppppp................................PPPPPPPPRNBQKBNR";
  function white(p) { return p !== "." && p === p.toUpperCase(); }
  function colorOf(p) { return p === "." ? null : (white(p) ? "w" : "b"); }
  function rc(i) { return [i >> 3, i & 7]; }
  function on(r, c) { return r >= 0 && r < 8 && c >= 0 && c < 8; }
  var KN = [[-2, -1], [-2, 1], [-1, -2], [-1, 2], [1, -2], [1, 2], [2, -1], [2, 1]];
  var KG = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];
  var DIAG = [[-1, -1], [-1, 1], [1, -1], [1, 1]], ORTH = [[-1, 0], [1, 0], [0, -1], [0, 1]];

  function newState() {
    return { b: START.split(""), turn: "w", castle: "KQkq", ep: -1, half: 0, full: 1 };
  }
  function clone(s) { return { b: s.b.slice(), turn: s.turn, castle: s.castle, ep: s.ep, half: s.half, full: s.full }; }

  function attacked(b, sq, by) {
    var r = sq >> 3, c = sq & 7, i, p, rr, cc, k;
    // pawns
    var pr = by === "w" ? r + 1 : r - 1, pawn = by === "w" ? "P" : "p";
    if (on(pr, c - 1) && b[pr * 8 + c - 1] === pawn) return true;
    if (on(pr, c + 1) && b[pr * 8 + c + 1] === pawn) return true;
    var n = by === "w" ? "N" : "n", kg = by === "w" ? "K" : "k";
    for (i = 0; i < 8; i++) {
      rr = r + KN[i][0]; cc = c + KN[i][1];
      if (on(rr, cc) && b[rr * 8 + cc] === n) return true;
      rr = r + KG[i][0]; cc = c + KG[i][1];
      if (on(rr, cc) && b[rr * 8 + cc] === kg) return true;
    }
    var bq = by === "w" ? "BQ" : "bq", rq = by === "w" ? "RQ" : "rq";
    for (k = 0; k < 4; k++) {
      rr = r + DIAG[k][0]; cc = c + DIAG[k][1];
      while (on(rr, cc)) { p = b[rr * 8 + cc]; if (p !== ".") { if (bq.indexOf(p) > -1) return true; break; } rr += DIAG[k][0]; cc += DIAG[k][1]; }
      rr = r + ORTH[k][0]; cc = c + ORTH[k][1];
      while (on(rr, cc)) { p = b[rr * 8 + cc]; if (p !== ".") { if (rq.indexOf(p) > -1) return true; break; } rr += ORTH[k][0]; cc += ORTH[k][1]; }
    }
    return false;
  }
  function kingSq(b, col) { return b.indexOf(col === "w" ? "K" : "k"); }
  function inCheck(s, col) { return attacked(s.b, kingSq(s.b, col), col === "w" ? "b" : "w"); }

  function pseudo(s) {
    var b = s.b, me = s.turn, out = [], i, r, c, p, t, rr, cc, k;
    function add(from, to, extra) {
      var m = { from: from, to: to, piece: b[from], cap: b[to] };
      if (extra) for (var key in extra) m[key] = extra[key];
      out.push(m);
    }
    for (i = 0; i < 64; i++) {
      p = b[i];
      if (p === "." || colorOf(p) !== me) continue;
      r = i >> 3; c = i & 7;
      var up = p.toUpperCase();
      if (up === "P") {
        var dir = me === "w" ? -1 : 1, startRow = me === "w" ? 6 : 1, lastRow = me === "w" ? 0 : 7;
        rr = r + dir;
        if (on(rr, c) && b[rr * 8 + c] === ".") {
          if (rr === lastRow) "QRBN".split("").forEach(function (q) { add(i, rr * 8 + c, { promo: q }); });
          else {
            add(i, rr * 8 + c);
            if (r === startRow && b[(r + 2 * dir) * 8 + c] === ".") add(i, (r + 2 * dir) * 8 + c, { dbl: true });
          }
        }
        [-1, 1].forEach(function (dc) {
          var cc2 = c + dc;
          if (!on(rr, cc2)) return;
          var to = rr * 8 + cc2, tp = b[to];
          if (tp !== "." && colorOf(tp) !== me) {
            if (rr === lastRow) "QRBN".split("").forEach(function (q) { add(i, to, { promo: q }); });
            else add(i, to);
          } else if (to === s.ep) add(i, to, { ep: true, cap: me === "w" ? "p" : "P" });
        });
      } else if (up === "N" || up === "K") {
        var set = up === "N" ? KN : KG;
        for (k = 0; k < 8; k++) {
          rr = r + set[k][0]; cc = c + set[k][1];
          if (!on(rr, cc)) continue;
          t = b[rr * 8 + cc];
          if (t === "." || colorOf(t) !== me) add(i, rr * 8 + cc);
        }
        if (up === "K") {
          var opp = me === "w" ? "b" : "w", home = me === "w" ? 60 : 4;
          if (i === home && !attacked(b, home, opp)) {
            var KS = me === "w" ? "K" : "k", QS = me === "w" ? "Q" : "q", rook = me === "w" ? "R" : "r";
            if (s.castle.indexOf(KS) > -1 && b[home + 1] === "." && b[home + 2] === "." && b[home + 3] === rook &&
              !attacked(b, home + 1, opp) && !attacked(b, home + 2, opp)) add(i, home + 2, { castle: "K" });
            if (s.castle.indexOf(QS) > -1 && b[home - 1] === "." && b[home - 2] === "." && b[home - 3] === "." && b[home - 4] === rook &&
              !attacked(b, home - 1, opp) && !attacked(b, home - 2, opp)) add(i, home - 2, { castle: "Q" });
          }
        }
      } else {
        var dirs = up === "B" ? DIAG : up === "R" ? ORTH : DIAG.concat(ORTH);
        for (k = 0; k < dirs.length; k++) {
          rr = r + dirs[k][0]; cc = c + dirs[k][1];
          while (on(rr, cc)) {
            t = b[rr * 8 + cc];
            if (t === ".") add(i, rr * 8 + cc);
            else { if (colorOf(t) !== me) add(i, rr * 8 + cc); break; }
            rr += dirs[k][0]; cc += dirs[k][1];
          }
        }
      }
    }
    return out;
  }
  function make(s, m) {
    var n = clone(s), b = n.b, me = s.turn;
    b[m.to] = m.promo ? (me === "w" ? m.promo : m.promo.toLowerCase()) : b[m.from];
    b[m.from] = ".";
    if (m.ep) b[m.to + (me === "w" ? 8 : -8)] = ".";
    if (m.castle === "K") { b[m.to - 1] = b[m.to + 1]; b[m.to + 1] = "."; }
    if (m.castle === "Q") { b[m.to + 1] = b[m.to - 2]; b[m.to - 2] = "."; }
    var cs = n.castle;
    if (m.piece === "K") cs = cs.replace("K", "").replace("Q", "");
    if (m.piece === "k") cs = cs.replace("k", "").replace("q", "");
    [[63, "K"], [56, "Q"], [7, "k"], [0, "q"]].forEach(function (x) { if (m.from === x[0] || m.to === x[0]) cs = cs.replace(x[1], ""); });
    n.castle = cs;
    n.ep = m.dbl ? (m.from + m.to) / 2 : -1;
    n.half = (m.piece.toUpperCase() === "P" || m.cap !== ".") ? 0 : s.half + 1;
    if (me === "b") n.full++;
    n.turn = me === "w" ? "b" : "w";
    return n;
  }
  function legal(s) {
    var me = s.turn;
    return pseudo(s).filter(function (m) { return !inCheck(make(s, m), me); });
  }
  function insufficient(b) {
    var minors = 0, other = 0;
    for (var i = 0; i < 64; i++) {
      var p = b[i].toUpperCase();
      if (p === "." || p === "K") continue;
      if (p === "B" || p === "N") minors++; else other++;
    }
    return other === 0 && minors <= 1;
  }
  function posKey(s) { return s.b.join("") + s.turn + s.castle + s.ep; }

  /* ---------- evaluation ---------- */
  var VAL = { P: 100, N: 320, B: 330, R: 500, Q: 900, K: 0 };
  var PST = {
    P: [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
    N: [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
    B: [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
    R: [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
    Q: [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
    K: [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20],
    KE: [-50, -40, -30, -20, -20, -30, -40, -50, -30, -20, -10, 0, 0, -10, -20, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -30, 0, 0, 0, 0, -30, -30, -50, -30, -30, -30, -30, -30, -30, -50]
  };
  function evaluate(s) {
    var b = s.b, score = 0, mat = 0, i, p, up;
    for (i = 0; i < 64; i++) { p = b[i]; if (p !== "." && p.toUpperCase() !== "P" && p.toUpperCase() !== "K") mat += VAL[p.toUpperCase()]; }
    var endgame = mat <= 2600;
    for (i = 0; i < 64; i++) {
      p = b[i];
      if (p === ".") continue;
      up = p.toUpperCase();
      var tbl = PST[up === "K" && endgame ? "KE" : up];
      if (white(p)) score += VAL[up] + tbl[i];
      else score -= VAL[up] + tbl[(7 - (i >> 3)) * 8 + (i & 7)];
    }
    return s.turn === "w" ? score : -score;
  }

  /* ---------- search ---------- */
  var MATE = 100000, nodes = 0, deadline = 0, aborted = false;
  function order(moves) {
    return moves.sort(function (a, b) {
      var sa = (a.cap !== "." ? 10 * VAL[a.cap.toUpperCase()] - VAL[a.piece.toUpperCase()] / 10 : 0) + (a.promo ? 800 : 0);
      var sb = (b.cap !== "." ? 10 * VAL[b.cap.toUpperCase()] - VAL[b.piece.toUpperCase()] / 10 : 0) + (b.promo ? 800 : 0);
      return sb - sa;
    });
  }
  function quiesce(s, alpha, beta, depth) {
    nodes++;
    var stand = evaluate(s);
    if (stand >= beta) return beta;
    if (alpha < stand) alpha = stand;
    if (depth <= 0) return alpha;
    var moves = order(pseudo(s).filter(function (m) { return m.cap !== "." || m.promo; }));
    for (var i = 0; i < moves.length; i++) {
      var n = make(s, moves[i]);
      if (inCheck(n, s.turn)) continue;
      var sc = -quiesce(n, -beta, -alpha, depth - 1);
      if (sc >= beta) return beta;
      if (sc > alpha) alpha = sc;
    }
    return alpha;
  }
  function negamax(s, depth, alpha, beta, ply, qdepth) {
    if ((++nodes & 1023) === 0 && Date.now() > deadline) aborted = true;
    if (aborted) return 0;
    if (depth <= 0) return qdepth ? quiesce(s, alpha, beta, qdepth) : evaluate(s);
    var moves = order(pseudo(s)), any = false;
    for (var i = 0; i < moves.length; i++) {
      var n = make(s, moves[i]);
      if (inCheck(n, s.turn)) continue;
      any = true;
      var sc = -negamax(n, depth - 1, -beta, -alpha, ply + 1, qdepth);
      if (sc >= beta) return beta;
      if (sc > alpha) alpha = sc;
    }
    if (!any) return inCheck(s, s.turn) ? -MATE + ply : 0;
    if (s.half >= 100) return 0;
    return alpha;
  }
  function think(s, level) {
    var moves = order(legal(s));
    if (moves.length === 1) return moves[0];
    var cfg = { 1: { depth: 1, q: 0, noise: 120, ms: 400 }, 2: { depth: 2, q: 4, noise: 25, ms: 1200 }, 3: { depth: 5, q: 6, noise: 0, ms: 1800 } }[level];
    deadline = Date.now() + cfg.ms; aborted = false; nodes = 0;
    var best = moves[0], scored = [];
    for (var d = 1; d <= cfg.depth; d++) {
      var iterBest = null, iterScore = -Infinity, iterScored = [];
      for (var i = 0; i < moves.length; i++) {
        var sc = -negamax(make(s, moves[i]), d - 1, -MATE, MATE, 1, cfg.q);
        if (aborted) break;
        iterScored.push({ m: moves[i], s: sc });
        if (sc > iterScore) { iterScore = sc; iterBest = moves[i]; }
      }
      if (aborted) break;
      best = iterBest; scored = iterScored;
      // search the best move first next iteration
      moves.splice(moves.indexOf(best), 1); moves.unshift(best);
    }
    if (cfg.noise && scored.length) {
      scored.forEach(function (x) { x.s += (Math.random() - 0.5) * 2 * cfg.noise; });
      scored.sort(function (a, b) { return b.s - a.s; });
      best = scored[0].m;
    }
    return best;
  }

  /* ---------- notation ---------- */
  var FILES = "abcdefgh";
  function sqName(i) { return FILES[i & 7] + (8 - (i >> 3)); }
  function san(s, m, all) {
    if (m.castle) return m.castle === "K" ? "O-O" : "O-O-O";
    var up = m.piece.toUpperCase(), str = "";
    if (up === "P") {
      if (m.cap !== ".") str = FILES[m.from & 7] + "x";
      str += sqName(m.to);
      if (m.promo) str += "=" + m.promo;
    } else {
      str = up;
      var amb = all.filter(function (o) { return o.from !== m.from && o.piece === m.piece && o.to === m.to; });
      if (amb.length) {
        var sameFile = amb.some(function (o) { return (o.from & 7) === (m.from & 7); });
        var sameRank = amb.some(function (o) { return (o.from >> 3) === (m.from >> 3); });
        if (!sameFile) str += FILES[m.from & 7];
        else if (!sameRank) str += 8 - (m.from >> 3);
        else str += sqName(m.from);
      }
      if (m.cap !== ".") str += "x";
      str += sqName(m.to);
    }
    var n = make(s, m);
    if (inCheck(n, n.turn)) str += legal(n).length ? "+" : "#";
    return str;
  }

  /* =================== UI =================== */
  var GLYPH = { K: "♚", Q: "♛", R: "♜", B: "♝", N: "♞", P: "♟" };
  function glyph(p) { return GLYPH[p.toUpperCase()] + "︎"; }
  var area = GK.area;
  area.innerHTML =
    '<div class="ch-wrap"><div class="ch-board" role="grid" aria-label="Chess board"></div>' +
    '<div class="ch-panel">' +
    '<div><label for="ch-mode">Opponent</label><select id="ch-mode"><option value="1">Computer – Easy</option><option value="2">Computer – Medium</option>' +
    '<option value="3">Computer – Hard</option><option value="0">2 Players (same device)</option></select></div>' +
    '<div><label for="ch-side">You play</label><select id="ch-side"><option value="w">White (move first)</option><option value="b">Black</option></select></div>' +
    '<div class="ch-row"><button class="btn sm ghost" data-a="undo">Undo</button><button class="btn sm ghost" data-a="flip">Flip</button></div>' +
    '<div class="ch-status" aria-live="polite"></div>' +
    '<div class="ch-caps" title="Captured pieces"></div>' +
    '<div class="ch-moves"></div></div></div>';
  var boardEl = area.querySelector(".ch-board"), statusEl = area.querySelector(".ch-status"), movesEl = area.querySelector(".ch-moves");
  var capsEl = area.querySelector(".ch-caps"), modeSel = area.querySelector("#ch-mode"), sideSel = area.querySelector("#ch-side");
  modeSel.value = String(GK.store("chess:mode") != null ? GK.store("chess:mode") : 1);
  sideSel.value = GK.store("chess:side") || "w";

  var state, history, sanList, legalNow, selected = null, last = null, flipped = false, over = null, thinking = false, keys = {};
  var squares = [];
  for (var i = 0; i < 64; i++) { var d = document.createElement("div"); d.className = "ch-sq"; boardEl.appendChild(d); squares.push(d); }

  function human() { return +modeSel.value === 0 ? state.turn : sideSel.value; }
  function newGame() {
    state = newState(); history = []; sanList = []; selected = null; last = null; over = null; thinking = false; keys = {};
    keys[posKey(state)] = 1;
    flipped = +modeSel.value !== 0 && sideSel.value === "b";
    legalNow = legal(state);
    size(); render();
    maybeAI();
  }
  function size() {
    var full = !!document.fullscreenElement;
    var w = area.clientWidth - 28, wide = w > 760;
    var avail = wide ? w - 290 : w;
    var h = full ? area.clientHeight - 30 : Math.max(window.innerHeight - 240, 300);
    var sq = Math.floor(Math.min(avail, h, 640) / 8);
    boardEl.style.width = boardEl.style.height = sq * 8 + "px";
    boardEl.style.setProperty("--sq", sq + "px");
  }

  function render() {
    var targets = {};
    if (selected !== null) legalNow.forEach(function (m) { if (m.from === selected) targets[m.to] = m; });
    var checkSq = inCheck(state, state.turn) ? kingSq(state.b, state.turn) : -1;
    for (var v = 0; v < 64; v++) {
      var idx = flipped ? 63 - v : v, p = state.b[idx], el = squares[v], r = idx >> 3, c = idx & 7;
      el.className = "ch-sq " + ((r + c) % 2 ? "d" : "l") +
        (last && (last.from === idx || last.to === idx) ? " last" : "") + (selected === idx ? " sel" : "") + (checkSq === idx ? " check" : "");
      el.dataset.i = idx;
      var html = p !== "." ? '<span class="pc ' + (white(p) ? "w" : "b") + '">' + glyph(p) + "</span>" : "";
      if (targets[idx]) html += p !== "." || targets[idx].ep ? '<span class="ring"></span>' : '<span class="dot"></span>';
      if ((v & 7) === 0) html += '<span class="co r">' + (8 - r) + "</span>";
      if (v >= 56) html += '<span class="co f">' + FILES[c] + "</span>";
      el.innerHTML = html;
      el.setAttribute("aria-label", sqName(idx) + (p !== "." ? " " + (white(p) ? "white " : "black ") + { K: "king", Q: "queen", R: "rook", B: "bishop", N: "knight", P: "pawn" }[p.toUpperCase()] : ""));
    }
    // status
    var txt;
    if (over) txt = over;
    else if (thinking) txt = "Computer is thinking…";
    else txt = (state.turn === "w" ? "White" : "Black") + " to move" + (checkSq > -1 ? " — check!" : "");
    statusEl.textContent = txt;
    statusEl.classList.toggle("end", !!over);
    // moves
    var mh = "";
    for (var k = 0; k < sanList.length; k += 2) {
      mh += '<span class="n">' + (k / 2 + 1) + ".</span><span" + (k === sanList.length - 1 ? ' class="cur"' : "") + ">" + sanList[k] + "</span><span" +
        (k + 1 === sanList.length - 1 ? ' class="cur"' : "") + ">" + (sanList[k + 1] || "") + "</span>";
    }
    movesEl.innerHTML = mh;
    movesEl.scrollTop = movesEl.scrollHeight;
    // captured
    var count = {}; START.split("").forEach(function (p) { if (p !== ".") count[p] = (count[p] || 0) + 1; });
    state.b.forEach(function (p) { if (p !== ".") count[p]--; });
    var capW = "", capB = "";
    "QRBNP".split("").forEach(function (u) {
      for (var n = 0; n < count[u.toLowerCase()]; n++) capW += glyph(u);
      for (var m = 0; m < count[u]; m++) capB += glyph(u);
    });
    capsEl.innerHTML = (capW ? "<div>White took: " + capW + "</div>" : "") + (capB ? "<div>Black took: " + capB + "</div>" : "");
    GK.stats({ Move: state.full, Turn: state.turn === "w" ? "White" : "Black" });
  }

  function play(m) {
    var s = san(state, m, legalNow);
    history.push({ state: state, last: last, keys: JSON.stringify(keys) });
    state = make(state, m);
    sanList.push(s);
    last = m; selected = null;
    var k = posKey(state); keys[k] = (keys[k] || 0) + 1;
    legalNow = legal(state);
    GK.sfx(m.cap !== "." ? "place" : "move");
    if (!legalNow.length) over = inCheck(state, state.turn) ? "Checkmate — " + (state.turn === "w" ? "Black" : "White") + " wins!" : "Stalemate — it's a draw.";
    else if (state.half >= 100) over = "Draw by the fifty-move rule.";
    else if (insufficient(state.b)) over = "Draw — not enough pieces to checkmate.";
    else if (keys[k] >= 3) over = "Draw by threefold repetition.";
    render();
    if (over) finish();
    else maybeAI();
  }
  function finish() {
    var vsAI = +modeSel.value !== 0, youWon = vsAI && over.indexOf("Checkmate") === 0 && state.turn !== sideSel.value;
    var youLost = vsAI && over.indexOf("Checkmate") === 0 && state.turn === sideSel.value;
    if (youWon) { GK.store("chess:wins", (GK.store("chess:wins") || 0) + 1); GK.sfx("win"); }
    else if (youLost) GK.sfx("lose");
    setTimeout(function () {
      GK.overlay({ title: youWon ? "You won! 🎉" : youLost ? "Checkmate" : "Game over", text: over, buttons: [{ label: "New game", onClick: newGame }, { label: "View board" }] });
    }, 500);
  }
  function maybeAI() {
    if (over || +modeSel.value === 0 || state.turn === sideSel.value) return;
    thinking = true; render();
    setTimeout(function () {
      var m = think(state, +modeSel.value);
      thinking = false;
      if (m) play(m);
    }, 250);
  }

  boardEl.addEventListener("click", function (e) {
    var el = e.target.closest(".ch-sq");
    if (!el || over || thinking) return;
    if (state.turn !== human()) return;
    var idx = +el.dataset.i, p = state.b[idx];
    if (selected !== null) {
      var opts = legalNow.filter(function (m) { return m.from === selected && m.to === idx; });
      if (opts.length) {
        if (opts.length > 1) { askPromotion(opts); return; }
        play(opts[0]); return;
      }
    }
    if (p !== "." && colorOf(p) === state.turn && legalNow.some(function (m) { return m.from === idx; })) { selected = idx; GK.sfx("click"); }
    else selected = null;
    render();
  });
  function askPromotion(opts) {
    var col = state.turn;
    var ov = GK.overlay({ title: "Promote pawn to", text: "", buttons: [] });
    var row = document.createElement("div"); row.className = "ch-promo";
    ["Q", "R", "B", "N"].forEach(function (q) {
      var b = document.createElement("button");
      b.innerHTML = '<span class="pc ' + col + '" style="color:' + (col === "w" ? "#fff;text-shadow:0 0 2px #000,0 0 1px #000" : "#1b1b1b") + '">' + glyph(q) + "</span>";
      b.setAttribute("aria-label", { Q: "Queen", R: "Rook", B: "Bishop", N: "Knight" }[q]);
      b.addEventListener("click", function () { GK.hideOverlay(); play(opts.filter(function (m) { return m.promo === q; })[0]); });
      row.appendChild(b);
    });
    ov.querySelector(".box").appendChild(row);
  }
  function undo() {
    if (thinking || !history.length) return;
    var steps = +modeSel.value === 0 ? 1 : (state.turn === sideSel.value ? 2 : 1);
    if (over && +modeSel.value !== 0 && state.turn !== sideSel.value) steps = 1;
    steps = Math.min(steps, history.length);
    var h;
    for (var k = 0; k < steps; k++) { h = history.pop(); sanList.pop(); }
    state = h.state; last = h.last; keys = JSON.parse(h.keys); over = null; selected = null;
    legalNow = legal(state); GK.hideOverlay(); render();
    maybeAI();
  }

  area.querySelector(".ch-panel").addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return;
    if (b.dataset.a === "undo") undo();
    if (b.dataset.a === "flip") { flipped = !flipped; render(); }
  });
  modeSel.addEventListener("change", function () { GK.store("chess:mode", +modeSel.value); sideSel.disabled = +modeSel.value === 0; newGame(); });
  sideSel.addEventListener("change", function () { GK.store("chess:side", sideSel.value); newGame(); });
  sideSel.disabled = +modeSel.value === 0;
  window.addEventListener("resize", function () { size(); });
  GK.onRestart(newGame);
  window.__chess = { legal: legal, make: make, newState: newState, think: think }; // used by automated tests
  newGame();
})();
