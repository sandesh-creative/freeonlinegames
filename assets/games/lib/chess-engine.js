/* Chess rules and computer player. Loaded by the page, and again as a worker so thinking never freezes the board. */
(function (scope) {
  "use strict";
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
  var hist = {}, killers = [];
  function order(moves, ply) {
    var k = ply === undefined ? null : killers[ply];
    moves.forEach(function (m) {
      m.o = (m.cap !== "." ? 10000 + 10 * VAL[m.cap.toUpperCase()] - VAL[m.piece.toUpperCase()] / 10 : 0) + (m.promo ? 9000 : 0);
      if (!m.o) m.o = k && k === m.from * 64 + m.to ? 5000 : Math.min(hist[m.piece + m.to] || 0, 4000);
    });
    return moves.sort(function (a, b) { return b.o - a.o; });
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
    var moves = order(pseudo(s), ply), any = false;
    for (var i = 0; i < moves.length; i++) {
      var n = make(s, moves[i]);
      if (inCheck(n, s.turn)) continue;
      any = true;
      var sc = -negamax(n, depth - 1, -beta, -alpha, ply + 1, qdepth);
      if (sc >= beta) {
        if (moves[i].cap === ".") { killers[ply] = moves[i].from * 64 + moves[i].to; var hk = moves[i].piece + moves[i].to; hist[hk] = (hist[hk] || 0) + depth * depth; }
        return beta;
      }
      if (sc > alpha) alpha = sc;
    }
    if (!any) return inCheck(s, s.turn) ? -MATE + ply : 0;
    if (s.half >= 100) return 0;
    return alpha;
  }
  /* eight strengths: how far it looks, how much it misjudges, and how often it plays any old move */
  var LEVELS = [null,
    { depth: 1, q: 0, noise: 220, slip: 0.35, ms: 300 }, { depth: 1, q: 0, noise: 110, slip: 0.12, ms: 300 },
    { depth: 2, q: 2, noise: 60, slip: 0.05, ms: 600 }, { depth: 2, q: 4, noise: 25, slip: 0, ms: 900 },
    { depth: 3, q: 5, noise: 10, slip: 0, ms: 1200 }, { depth: 4, q: 6, noise: 0, slip: 0, ms: 1800 },
    { depth: 6, q: 7, noise: 0, slip: 0, ms: 3000 }, { depth: 12, q: 8, noise: 0, slip: 0, ms: 5500 }];
  /* seen: how often each position has been on the board, so it does not repeat moves when it is ahead */
  function think(s, level, seen, limit) {
    var moves = legal(s), cfg = LEVELS[level] || LEVELS[4];
    if (moves.length === 1) return moves[0];
    if (cfg.slip && Math.random() < cfg.slip) return moves[Math.floor(Math.random() * moves.length)];
    order(moves); hist = {}; killers = [];
    deadline = Date.now() + Math.min(cfg.ms, limit || cfg.ms); aborted = false; nodes = 0;
    var best = moves[0], scored = [];
    for (var d = 1; d <= cfg.depth; d++) {
      var iterBest = null, iterScore = -Infinity, iterScored = [];
      for (var i = 0; i < moves.length; i++) {
        var n = make(s, moves[i]), a = cfg.noise ? -MATE * 2 : Math.max(iterScore, -MATE * 2);
        var sc = seen && seen[posKey(n)] ? -15 : -negamax(n, d - 1, -MATE * 2, -a, 1, cfg.q);
        if (aborted) break;
        iterScored.push({ m: moves[i], s: sc });
        if (sc > iterScore) { iterScore = sc; iterBest = moves[i]; }
      }
      if (aborted) { if (iterBest && iterScored.length > 1 && iterScore > -MATE / 2) best = iterBest; break; }
      best = iterBest; scored = iterScored;
      moves.splice(moves.indexOf(best), 1); moves.unshift(best); // best move first in the next round
      if (iterScore > MATE - 100) break;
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

  scope.ChessEngine = { START: START, FILES: FILES, white: white, colorOf: colorOf, newState: newState, legal: legal, make: make, inCheck: inCheck,
    kingSq: kingSq, insufficient: insufficient, posKey: posKey, san: san, sqName: sqName, think: think, VAL: VAL };
  if (typeof document === "undefined") {
    scope.onmessage = function (e) { scope.postMessage({ id: e.data.id, move: think(e.data.state, e.data.level, e.data.seen, e.data.limit) }); };
  }
})(self);
