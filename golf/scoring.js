"use strict";
var CCG = (() => {
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __export = (target, all) => {
    for (var name in all)
      __defProp(target, name, { get: all[name], enumerable: true });
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toCommonJS = (mod) => __copyProps(__defProp({}, "__esModule", { value: true }), mod);

  // lib/scoring.ts
  var scoring_exports = {};
  __export(scoring_exports, {
    DEFAULT_OPTIONS: () => DEFAULT_OPTIONS,
    adjustedStroke: () => adjustedStroke,
    evaluateStoppage: () => evaluateStoppage,
    fmt: () => fmt,
    holeResult: () => holeResult,
    holesCompleted: () => holesCompleted,
    matchPlayStatus: () => matchPlayStatus,
    minDrivePenalties: () => minDrivePenalties,
    playOrder: () => playOrder,
    range: () => range,
    scoreMatchup: () => scoreMatchup,
    scoreTeamMatch: () => scoreTeamMatch
  });
  var DEFAULT_OPTIONS = {
    format: 18,
    maxHoleScoreOverPar: 2,
    minDrivesEnabled: true,
    minDrivesPerPlayerPer9: 3,
    segmentWin: 1,
    segmentTie: 0.5,
    segmentLoss: 0
  };
  var opposite = (s) => s === "home" ? "away" : "home";
  function adjustedStroke(strokes, conceded, par, maxOver = 2) {
    if (conceded) return par + maxOver;
    if (strokes == null) return null;
    return Math.min(strokes, par + maxOver);
  }
  function holeResult(h, maxOver = 2) {
    const hc = !!h.homeConceded, ac = !!h.awayConceded;
    if (hc && ac) return "HALVED";
    if (hc) return "AWAY_WIN";
    if (ac) return "HOME_WIN";
    if (h.homeStrokes == null || h.awayStrokes == null) return null;
    const hs = Math.min(h.homeStrokes, h.par + maxOver);
    const as = Math.min(h.awayStrokes, h.par + maxOver);
    if (hs < as) return "HOME_WIN";
    if (as < hs) return "AWAY_WIN";
    return "HALVED";
  }
  function isFinished(h) {
    return !!h.homeConceded || !!h.awayConceded || h.homeStrokes != null && h.awayStrokes != null;
  }
  function minDrivePenalties(holes, nine, side, players, perPlayer) {
    const inNine = nine.map((n) => holes.find((h) => h.number === n)).filter(Boolean);
    if (!players || players.filter(Boolean).length < 2) return { shortfall: 0, penalisedHoles: [], warning: null };
    if (inNine.length < nine.length || !inNine.every(isFinished)) return { shortfall: 0, penalisedHoles: [], warning: null };
    const key = side === "home" ? "homeDriveBy" : "awayDriveBy";
    const recorded = inNine.filter((h) => h[key]);
    if (recorded.length < inNine.length) {
      return { shortfall: 0, penalisedHoles: [], warning: `${side === "home" ? "Home" : "Away"} drive selections missing on ${inNine.length - recorded.length} hole(s) of holes ${nine[0]}-${nine[nine.length - 1]}; minimum-drive rule not checked.` };
    }
    let shortfall = 0;
    const parts = [];
    for (const p of players.filter(Boolean)) {
      const used = recorded.filter((h) => h[key] === p).length;
      if (used < perPlayer) {
        shortfall += perPlayer - used;
        parts.push(`${p}: ${used}/${perPlayer}`);
      }
    }
    shortfall = Math.min(shortfall, nine.length);
    const penalisedHoles = shortfall > 0 ? nine.slice(nine.length - shortfall) : [];
    return {
      shortfall,
      penalisedHoles,
      warning: shortfall > 0 ? `${side === "home" ? "Home" : "Away"} short ${shortfall} drive(s) on holes ${nine[0]}-${nine[nine.length - 1]} (${parts.join(", ")}): loses hole(s) ${penalisedHoles.join(", ")}, scored as par + 2.` : null
    };
  }
  function matchPlayStatus(home, away, thruHole, complete) {
    if (thruHole == null) return "Not started";
    const diff = home - away;
    const suffix = complete ? "final" : `thru ${thruHole}`;
    if (diff === 0) return `All square ${suffix}`;
    return `${diff > 0 ? "Home" : "Away"} ${Math.abs(diff)} up ${suffix}`;
  }
  function scoreMatchup(input, opts = {}, countThrough) {
    const o = { ...DEFAULT_OPTIONS, ...opts };
    const shortened = countThrough != null;
    const order = playOrder(o.format, o.startHole);
    const lastHole = shortened ? countThrough : o.format;
    const nines = shortened ? [order.slice(0, lastHole).sort((a, b) => a - b)] : o.format === 18 ? [range(1, 9), range(10, 18)] : [order.slice().sort((a, b) => a - b)];
    const maxPoints = nines.length + 1;
    const warnings = [];
    if (input.forfeit) {
      const winner = opposite(input.forfeit === "HOME" ? "home" : "away");
      const segs = [...nines.map((n, i) => emptySeg(nines.length === 1 ? "F9" : i === 0 ? "F9" : "B9", n)), emptySeg("OVERALL", nines.flat())];
      segs.forEach((s) => {
        s.complete = true;
        s.status = "Forfeit";
        if (winner === "home") s.homePoints = o.segmentWin;
        else s.awayPoints = o.segmentWin;
      });
      return {
        number: input.number,
        holes: [],
        segments: segs,
        homePoints: winner === "home" ? maxPoints * o.segmentWin : 0,
        awayPoints: winner === "away" ? maxPoints * o.segmentWin : 0,
        maxPoints,
        homeStrokeTotal: null,
        awayStrokeTotal: null,
        homeOverallPoints: winner === "home" ? o.segmentWin : 0,
        awayOverallPoints: winner === "away" ? o.segmentWin : 0,
        complete: true,
        forfeit: input.forfeit,
        warnings: [`Pairing forfeited by ${input.forfeit === "HOME" ? "home" : "away"}.`]
      };
    }
    const penal = { home: /* @__PURE__ */ new Set(), away: /* @__PURE__ */ new Set() };
    if (o.minDrivesEnabled && !shortened) {
      for (const nine of nines) {
        for (const side of ["home", "away"]) {
          const r = minDrivePenalties(input.holes, order.filter((n) => nine.includes(n)), side, side === "home" ? input.homePlayers : input.awayPlayers, o.minDrivesPerPlayerPer9);
          r.penalisedHoles.forEach((h) => penal[side].add(h));
          if (r.warning) warnings.push(r.warning);
        }
      }
    }
    const counted = nines.flat();
    const holes = counted.map((n) => {
      const h = input.holes.find((x) => x.number === n);
      if (!h) return { number: n, par: 4, result: null, homeStroke: null, awayStroke: null, homeLost: false, awayLost: false, penalty: [] };
      const homeLost = !!h.homeConceded || penal.home.has(n);
      const awayLost = !!h.awayConceded || penal.away.has(n);
      const finished = isFinished(h);
      const effective = { ...h, homeConceded: homeLost && finished, awayConceded: awayLost && finished };
      return {
        number: n,
        par: h.par,
        result: finished ? holeResult(effective, o.maxHoleScoreOverPar) : null,
        homeStroke: finished ? adjustedStroke(h.homeStrokes, homeLost, h.par, o.maxHoleScoreOverPar) : null,
        awayStroke: finished ? adjustedStroke(h.awayStrokes, awayLost, h.par, o.maxHoleScoreOverPar) : null,
        homeLost,
        awayLost,
        penalty: [...penal.home.has(n) ? ["home"] : [], ...penal.away.has(n) ? ["away"] : []]
      };
    });
    const segments = nines.map((nine, i) => {
      var _a;
      const key = nines.length === 1 ? "F9" : i === 0 ? "F9" : "B9";
      const label = shortened ? `First ${lastHole} holes MP` : nines.length === 1 ? nine[0] === 10 ? "9-hole MP (10-18)" : "9-hole MP" : i === 0 ? "Front 9" : "Back 9";
      const hs = holes.filter((h) => nine.includes(h.number));
      const homeWon = hs.filter((h) => h.result === "HOME_WIN").length;
      const awayWon = hs.filter((h) => h.result === "AWAY_WIN").length;
      const halved = hs.filter((h) => h.result === "HALVED").length;
      const played = hs.filter((h) => h.result != null).length;
      const complete = played === nine.length;
      const playedOrder = order.filter((n) => nine.includes(n));
      const thru = (_a = [...playedOrder].reverse().find((n) => {
        var _a2;
        return ((_a2 = hs.find((h) => h.number === n)) == null ? void 0 : _a2.result) != null;
      })) != null ? _a : null;
      const seg = { key, label, holes: nine, homeHolesWon: homeWon, awayHolesWon: awayWon, halved, played, complete, homeStrokes: null, awayStrokes: null, homePoints: 0, awayPoints: 0, status: matchPlayStatus(homeWon, awayWon, thru, complete) };
      if (complete) {
        if (homeWon > awayWon) {
          seg.homePoints = o.segmentWin;
          seg.awayPoints = o.segmentLoss;
        } else if (awayWon > homeWon) {
          seg.awayPoints = o.segmentWin;
          seg.homePoints = o.segmentLoss;
        } else {
          seg.homePoints = o.segmentTie;
          seg.awayPoints = o.segmentTie;
        }
      }
      return seg;
    });
    const hsVals = holes.map((h) => h.homeStroke);
    const asVals = holes.map((h) => h.awayStroke);
    const homeTotal = hsVals.every((v) => v != null) ? hsVals.reduce((a, b) => a + b, 0) : null;
    const awayTotal = asVals.every((v) => v != null) ? asVals.reduce((a, b) => a + b, 0) : null;
    const runningHome = hsVals.reduce((a, b) => a + (b != null ? b : 0), 0);
    const runningAway = asVals.reduce((a, b) => a + (b != null ? b : 0), 0);
    const overallComplete = homeTotal != null && awayTotal != null;
    const overall = {
      key: "OVERALL",
      label: shortened ? `Overall (first ${lastHole})` : `Overall ${o.format}`,
      holes: counted,
      homeHolesWon: 0,
      awayHolesWon: 0,
      halved: 0,
      played: holes.filter((h) => h.result != null).length,
      complete: overallComplete,
      homeStrokes: overallComplete ? homeTotal : runningHome,
      awayStrokes: overallComplete ? awayTotal : runningAway,
      homePoints: 0,
      awayPoints: 0,
      status: ""
    };
    if (overallComplete) {
      if (homeTotal < awayTotal) {
        overall.homePoints = o.segmentWin;
        overall.awayPoints = o.segmentLoss;
      } else if (awayTotal < homeTotal) {
        overall.awayPoints = o.segmentWin;
        overall.homePoints = o.segmentLoss;
      } else {
        overall.homePoints = o.segmentTie;
        overall.awayPoints = o.segmentTie;
      }
      overall.status = homeTotal === awayTotal ? `Tied ${homeTotal}` : `${homeTotal < awayTotal ? "Home" : "Away"} by ${Math.abs(homeTotal - awayTotal)} (${homeTotal}-${awayTotal})`;
    } else {
      overall.status = `${runningHome}-${runningAway} so far`;
    }
    segments.push(overall);
    return {
      number: input.number,
      holes,
      segments,
      homePoints: sum(segments.map((s) => s.homePoints)),
      awayPoints: sum(segments.map((s) => s.awayPoints)),
      maxPoints,
      homeStrokeTotal: homeTotal,
      awayStrokeTotal: awayTotal,
      homeOverallPoints: overall.homePoints,
      awayOverallPoints: overall.awayPoints,
      complete: segments.every((s) => s.complete),
      forfeit: null,
      warnings
    };
  }
  function evaluateStoppage(format, completed, darknessOfficialHoles9 = 7, weatherOfficialHoles18 = 9) {
    const pairings = completed.length;
    const min = Math.min(...completed);
    if (format === 9) {
      if (min >= 9) return { official: true, countThrough: null, maxPoints: 2 * pairings, explanation: "All pairings completed 9 holes; scored normally." };
      if (min >= darknessOfficialHoles9) return { official: true, countThrough: min, maxPoints: 2 * pairings, explanation: `Official: every pairing completed at least ${darknessOfficialHoles9}. All pairings scored through hole ${min} only; holes after ${min} thrown out.` };
      return { official: false, countThrough: null, maxPoints: 2 * pairings, explanation: `Not official: a pairing completed only ${min} hole(s) (needs ${darknessOfficialHoles9}). Postpone or resume from stopping point.` };
    }
    if (min >= 18) return { official: true, countThrough: null, maxPoints: 3 * pairings, explanation: "All pairings completed 18; scored normally." };
    if (min >= weatherOfficialHoles18) return { official: true, countThrough: 9, maxPoints: 2 * pairings, explanation: `Official: every pairing completed at least ${weatherOfficialHoles18}. Scored on holes 1-9 only (Front 9 MP + 9-hole overall). Back 9 not awarded.` };
    return { official: false, countThrough: null, maxPoints: 3 * pairings, explanation: `Not official: a pairing completed only ${min} hole(s) (needs ${weatherOfficialHoles18}). Postpone or resume from stopping point.` };
  }
  function holesCompleted(holes, order) {
    const seq = order != null ? order : [...holes].map((h) => h.number).sort((a, b) => a - b);
    let n = 0;
    for (const num of seq) {
      const h = holes.find((x) => x.number === num);
      if (h && isFinished(h)) n++;
      else break;
    }
    return n;
  }
  function scoreTeamMatch(input) {
    const o = { ...DEFAULT_OPTIONS, ...input.options || {} };
    const results = input.matchups.map((m) => {
      var _a;
      return scoreMatchup(m, o, (_a = input.countThrough) != null ? _a : null);
    });
    const homeRaw = sum(results.map((r) => r.homePoints));
    const awayRaw = sum(results.map((r) => r.awayPoints));
    const homePoints = homeRaw - (input.homeLatePenalty || 0);
    const awayPoints = awayRaw - (input.awayLatePenalty || 0);
    const maxPoints = results.length ? results[0].maxPoints * results.length : 0;
    const complete = results.length > 0 && results.every((r) => r.complete);
    const played = results.filter((r) => !r.forfeit);
    const hc = played.every((r) => r.homeStrokeTotal != null) ? sum(played.map((r) => r.homeStrokeTotal)) : null;
    const ac = played.every((r) => r.awayStrokeTotal != null) ? sum(played.map((r) => r.awayStrokeTotal)) : null;
    const ho = sum(results.map((r) => r.homeOverallPoints));
    const ao = sum(results.map((r) => r.awayOverallPoints));
    let winner = null;
    let tiebreak = null;
    let note = null;
    if (complete) {
      if (homePoints !== awayPoints) winner = homePoints > awayPoints ? "HOME" : "AWAY";
      else if (hc != null && ac != null && hc !== ac) {
        winner = hc < ac ? "HOME" : "AWAY";
        tiebreak = "COMBINED_STROKES";
        note = `Tied ${fmt(homePoints)}-${fmt(awayPoints)} on points. Tiebreaker #1: combined strokes ${hc} vs ${ac}.`;
      } else if (ho !== ao) {
        winner = ho > ao ? "HOME" : "AWAY";
        tiebreak = "OVERALL_POINTS";
        note = `Tied on points and combined strokes (${hc}). Tiebreaker #2: overall stroke points ${fmt(ho)} vs ${fmt(ao)}.`;
      } else if (input.isPlayoff) {
        if (input.suddenDeathWinner) {
          winner = input.suddenDeathWinner;
          tiebreak = "SUDDEN_DEATH";
          note = "Still tied after both tiebreakers; decided by sudden-death scramble hole.";
        } else {
          winner = null;
          tiebreak = "SUDDEN_DEATH_PENDING";
          note = "Still tied after both tiebreakers; sudden-death hole required (enter result manually).";
        }
      } else {
        winner = "TIE";
        tiebreak = "TIE";
        note = "Tied after both tiebreakers; regular-season match is a tie.";
      }
    }
    return { matchups: results, homePoints, awayPoints, homeRawPoints: homeRaw, awayRawPoints: awayRaw, maxPoints, homeCombinedStrokes: hc, awayCombinedStrokes: ac, homeOverallPoints: ho, awayOverallPoints: ao, complete, winner, tiebreak, tiebreakNote: note };
  }
  function playOrder(format, startHole = 1) {
    const s = Math.min(18, Math.max(1, Math.round(startHole || 1)));
    if (format === 18) return [...range(s, 18), ...range(1, s - 1)];
    const [a, b] = s <= 9 ? [1, 9] : [10, 18];
    return [...range(s, b), ...range(a, s - 1)];
  }
  function range(a, b) {
    const r = [];
    for (let i = a; i <= b; i++) r.push(i);
    return r;
  }
  function sum(a) {
    return a.reduce((x, y) => x + y, 0);
  }
  function fmt(n) {
    return Number.isInteger(n) ? String(n) : n.toFixed(1);
  }
  function emptySeg(key, holes) {
    return { key, label: key === "OVERALL" ? "Overall" : key === "F9" ? "Front 9" : "Back 9", holes, homeHolesWon: 0, awayHolesWon: 0, halved: 0, played: 0, complete: false, homeStrokes: null, awayStrokes: null, homePoints: 0, awayPoints: 0, status: "" };
  }
  return __toCommonJS(scoring_exports);
})();
