// Cross Club Golf — live site on the Cross Club (CPL) shell. Plain JS, no build step.
// Scoring comes from scoring.js (the same engine as the Next.js app, bundled as window.CCG).
{
const $ = (s) => document.querySelector(s);
const app = $("#app");
let D = null, I = {}, SUBS = {}, LIVE = {}, MSGS = [], db = null, sample = null;
const LS = { subs: "ccg3-subs", draft: "ccg3-draft", div: "ccg3-div", role: "ccg2-role", msgs: "ccg2-msgs", me: "ccg3-me" };

// ---------- helpers ----------
const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const store = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const by = (k) => (a, b) => (a[k] < b[k] ? -1 : a[k] > b[k] ? 1 : 0);
const fmt = (n) => (n == null ? "–" : Number.isInteger(n) ? String(n) : n.toFixed(1));
const sg = (n) => (n > 0 ? "+" : "") + fmt(n);
const rel = (d) => (d === 0 ? "E" : d > 0 ? "+" + d : String(d));
const relf = (d) => (d == null || isNaN(d) ? "–" : Math.abs(d) < 0.05 ? "E" : (d > 0 ? "+" : "") + d.toFixed(1));
const pct = (a, b) => (b ? Math.round((a / b) * 100) + "%" : "–");
const day = (s, o = { weekday: "short", month: "short", day: "numeric" }) => new Date(s).toLocaleDateString("en-US", { ...o, timeZone: "America/New_York" });
const time = (s) => new Date(s).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: "America/New_York" });
const club = (id) => I.club[id], course = (id) => I.course[id], team = (id) => I.team[id], pl = (id) => I.player[id], div = (id) => I.div[id], match = (id) => I.match[id];
const courseOfClub = (cid) => D.courses.find((x) => x.clubId === cid);
const clubOfCourse = (coid) => club(course(coid).clubId);
const pname = (id) => pl(id)?.name ?? "—";
const last = (id) => pname(id).split(" ").slice(-1)[0];
const pairName = (ids) => ids.filter(Boolean).map(last).join(" / ");
const ini = (n) => String(n || "").split(/\s+/).filter((w) => /^[A-Z]/.test(w) && !["Golf", "Club", "Country", "Course", "Links", "Municipal", "The"].includes(w)).map((w) => w[0]).join("").slice(0, 3);
const bd = (clubId, cls = "") => { const c = club(clubId); return `<span class="bd ${cls}" style="background:${esc(c.color)}" aria-hidden="true">${esc(ini(c.name))}</span>`; };
const AVC = ["#003AB8", "#0B7650", "#7E5E00", "#AE3623", "#5B3FA6", "#0D5C63", "#8A1C2B", "#2F6B3A"];
let PROF = load("ccg3-prof", {}), MED = null;
const av = (pid, cls = "") => { const n = pl(pid)?.name || "?", pr = { ...(PROF[pid] || {}), ...(MED && MED._pid === pid ? MED : {}) }; if (pr.photo) return `<span class="av avp ${cls}" style="background-image:url('${pr.photo}')" aria-hidden="true"></span>`; const c = pr.color || AVC[[...n].reduce((a, ch) => a + ch.charCodeAt(0), 0) % AVC.length]; return `<span class="av ${cls}" style="background:${c}" aria-hidden="true">${esc(n.split(" ").map((w) => w[0]).join("").slice(0, 2))}</span>`; };
const tl = (tid, sm) => { const t = team(tid); return `<a class="tm" href="#team-${t.id}">${bd(t.clubId, sm ? "sm" : "")}<span>${esc(t.name)}</span></a>`; };
const pll = (pid, a = true) => `<a class="tm" href="#player-${pid}">${a ? av(pid) : ""}<span>${esc(pname(pid))}</span></a>`;
const TRACK = { PRIVATE: "Private", SEMI_PRIVATE: "Semi-Private", PUBLIC: "Public" };
const SLOT = { WEEKDAY: "Weekday", WEEKNIGHT: "Weeknight", WEEKEND: "Weekend" };
const CAPS = { PUBLIC: [150, 150], SEMI_PRIVATE: [150, 150], PRIVATE: [150, 150] }; // one league cap: $150 a visiting player, any track
// Real golf photos, free to reuse with credit (Wikimedia Commons). Not photos of league clubs.
const PHOTOS = [
  { src: "photos/galloping-hill.jpg", place: "Galloping Hill GC · Kenilworth, NJ", by: "Gatorfan252525", lic: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Galloping_Hill_Golf_Course_in_November_2022.jpg" },
  { src: "photos/royal-canberra.jpg", place: "Putting green · Royal Canberra GC", by: "Neuroxic", lic: "CC BY 4.0", url: "https://commons.wikimedia.org/wiki/File:Putting_green_at_the_Royal_Canberra_Golf_Club_4.JPG" },
  { src: "photos/peddie.jpg", place: "Peddie Golf Club · Hightstown, NJ", by: "Mr. Matté", lic: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Peddie_School_Golf_Course,_Oct._2024.jpg" },
  { src: "photos/driving-range.jpg", place: "Short-game practice area", by: "Anna Anichkova", lic: "CC BY-SA 3.0", url: "https://commons.wikimedia.org/wiki/File:Golf_fields_2802.jpg" },
  { src: "photos/narin-portnoo.jpg", place: "Narin & Portnoo GC · 1st hole", by: "Bernard Gagnon", lic: "CC BY-SA 4.0", url: "https://commons.wikimedia.org/wiki/File:Narin_%26_Portnoo_Golf_Club_-_1st_hole.jpg" },
];
const credit = (p) => `Photo: ${p.place} · ${p.by} · ${p.lic} · cropped`;
const TEEROLE = { black: "back", blue: "back", white: "middle", red: "forward" };
const tn = (d, co, g = "M") => co.roles[d.teeRole[g]];
function toast(t) { const d = document.createElement("div"); d.className = "toast"; d.textContent = t; document.body.appendChild(d); setTimeout(() => d.remove(), 2600); }

// ---------- glossary tips ----------
const GL = {
  gp: ["GP", "Matches played (team) or pairing rounds played (player)."],
  wlt: ["W-L-T", "Wins, losses and ties. A team wins a match by taking more of its points; a pairing wins its matchup the same way."],
  pf: ["PF / PA", "Points for and points against: team points won and conceded across all matches (12 per 18-hole match, 8 per 9-hole match)."],
  diff: ["+/−", "Point differential: points for minus points against."],
  ptspct: ["Pts %", "Share of all available points won. Accounts for 9- and 18-hole matches having different totals."],
  strokes: ["Strokes", "Combined gross strokes across the team's pairings, double-bogey max. It's tiebreaker #1 for a tied match and the last standings tiebreaker."],
  form: ["Form", "Results of the last four matches: W win, L loss, T tie. Tap one to open that match."],
  topar: ["To par / 9", "Average pairing score against par for every nine played. Scramble scores belong to the pairing, so partners share this number."],
  best: ["Best / 9", "The pairing's lowest round, shown per nine against par."],
  birdies: ["Birdies", "Holes the pairing finished under par (birdie or better)."],
  drives: ["Drives used", "Share of holes where the team played this player's tee shot. Each player needs at least 3 drives per nine."],
  ghin: ["GHIN", "Handicap Index at registration. It only decides division eligibility; all play is gross."],
  slr: ["SLR", "Scramble League Rating: starts at GHIN and moves with match results. Used to spot sandbagging; never changes strokes."],
  pts: ["Pts", "Segment points won: Front 9, Back 9 and Overall (18 holes) or 9-hole match play and Overall (9 holes). Win 1, tie 0.5."],
  combined: ["Comb. GHIN", "The two partners' indexes added together. Divisions cap this for each pairing."],
  seed: ["Seed", "Playoff seed from the standings. Higher seed hosts and the lower seed submits pairings first."],
  holes: ["Holes", "Holes finished by both pairings in the matchup."],
  partners: ["Partners", "Different teammates this player has been paired with."],
};
const tip = (k) => (GL[k] ? `<button type="button" class="q" data-tip="${k}" aria-label="What does ${esc(GL[k][0])} mean?" aria-expanded="false">?</button>` : "");
const th = (label, k, cls = "") => `<th class="${cls}">${label}${k ? tip(k) : ""}</th>`;

// ---------- league state ----------
let role = load(LS.role, "player"), OWNER = false;
let DIV = load(LS.div, "div-semi-adv");
const dv = () => div(DIV) || D.divisions[0];
const can = (k) => ({ submit: ["captain", "admin"].includes(role), admin: role === "admin" })[k];
const divName = (d) => `${TRACK[d.track]} ${d.label}`;
const divFull = (d) => `${TRACK[d.track]} · ${d.label} (${d.indivFloor}–${d.indivCap}) · ${d.holes} holes`;

// ---------- scoring ----------
const OPTS = { maxHoleScoreOverPar: 2, minDrivesEnabled: true, minDrivesPerPlayerPer9: 3, segmentWin: 1, segmentTie: 0.5, segmentLoss: 0 };
function cardOf(m) {
  const s = SUBS[m.id];
  if (s && Array.isArray(s.card)) return { card: s.card, startHole: Number(s.startHole) || 1, countThrough: s.countThrough ?? null, sub: s, kind: "sub" };
  if (m.card) return { card: m.card, startHole: m.startHole || 1, countThrough: m.shortened, sub: null, kind: "final" };
  const l = LIVE[m.id] || (m.live ? { card: m.live, startHole: 1, updatedAt: null } : null);
  if (l && Array.isArray(l.card)) return { card: l.card, startHole: Number(l.startHole) || 1, countThrough: null, sub: null, kind: "live", live: l };
  return null;
}
const SC = new Map();
function score(m, c = cardOf(m)) {
  if (!c) return null;
  const key = c.kind === "final" ? m.id : null;
  if (key && SC.has(key)) return SC.get(key);
  const d = div(m.divisionId), co = course(m.courseId);
  const order = CCG.playOrder(d.holes, c.startHole);
  const inputs = c.card.map((mu) => ({
    number: mu.n, homePlayers: mu.home, awayPlayers: mu.away,
    holes: order.map((n) => { const s = (mu.holes || {})[n] || {}; return { number: n, par: co.holes[n - 1].par, homeStrokes: s.h ?? null, awayStrokes: s.a ?? null, homeConceded: !!s.hc, awayConceded: !!s.ac, homeDriveBy: s.hd || null, awayDriveBy: s.ad || null }; }),
  }));
  const r = CCG.scoreTeamMatch({ matchups: inputs, options: { ...OPTS, format: d.holes, startHole: c.startHole }, countThrough: c.countThrough ?? null, homeLatePenalty: m.latePenalty?.home || 0, awayLatePenalty: m.latePenalty?.away || 0 });
  r.order = order; r.inputs = inputs; r.startHole = c.startHole; r.countThrough = c.countThrough; r.sub = c.sub; r.kind = c.kind; r.live = c.live;
  r.thru = inputs.map((x) => CCG.holesCompleted(x.holes, order));
  if (key) SC.set(key, r);
  return r;
}
const isLive = (m) => { const c = cardOf(m); return !!c && c.kind === "live"; };
const scored = (divId) => D.matches.filter((m) => !divId || m.divisionId === divId).map((m) => ({ m, r: score(m) })).filter((x) => x.r && x.r.complete && x.r.kind !== "live");
function statusOf(m) {
  if (SUBS[m.id]) return ["Submitted", "y"];
  if (isLive(m)) return ["● Live", "live"];
  if (m.status === "FINAL") return [m.shortened ? `Final · thru ${m.shortened}` : "Final", "n"];
  if (m.status === "POSTPONED_WEATHER" && m.wx?.makeup) return [`Postponed · make-up ${day(m.wx.makeup)}`, "r"];
  const map = { CANCELLED: ["Cancelled · no result", "r"], SUBMITTED: ["Submitted", "y"], CONFIRMED: ["Confirmed", "g"], LOCKED: ["Pairings set", "g"], POSTPONED_WEATHER: ["Postponed · weather", "r"], SUSPENDED_RESUMABLE: ["Suspended · resumes", "r"], SUSPENDED_WEATHER: ["Suspended · 30-min wait", "r"], IN_PROGRESS: ["In progress", "y"], AWAY_LINEUP_OPEN: ["Lineups open", ""], HOME_MATCHUPS_OPEN: ["Lineups open", ""], SCHEDULED: ["Scheduled", ""] };
  return map[m.status] || [m.status, ""];
}

// ---------- standings & stats ----------
function standings(divId) {
  const rows = {};
  D.teams.filter((t) => t.divisionId === divId).forEach((t) => (rows[t.id] = { id: t.id, w: 0, l: 0, t: 0, pf: 0, pa: 0, max: 0, str: 0, gp: 0, form: [] }));
  for (const { m, r } of scored(divId).sort((a, b) => a.m.teeTime.localeCompare(b.m.teeTime))) {
    const h = rows[m.home], a = rows[m.away];
    h.pf += r.homePoints; h.pa += r.awayPoints; a.pf += r.awayPoints; a.pa += r.homePoints; h.gp++; a.gp++; h.max += r.maxPoints; a.max += r.maxPoints;
    h.str += r.homeCombinedStrokes || 0; a.str += r.awayCombinedStrokes || 0;
    if (r.winner === "HOME") { h.w++; a.l++; h.form.push(["W", m]); a.form.push(["L", m]); } else if (r.winner === "AWAY") { a.w++; h.l++; a.form.push(["W", m]); h.form.push(["L", m]); } else { h.t++; a.t++; h.form.push(["T", m]); a.form.push(["T", m]); }
  }
  return Object.values(rows).sort((x, y) => (y.w + y.t / 2) - (x.w + x.t / 2) || y.pf - x.pf || x.str - y.str).map((r, i) => ({ ...r, rank: i + 1 }));
}
const STATS = new Map();
function stats(divId) {
  const ck = (divId || "all") + ":" + Object.values(SUBS).map((s) => s.submittedAt).join();
  if (STATS.has(ck)) return STATS.get(ck);
  const P = {}, Q = {}, H = {}, LOG = {};
  for (const { m, r } of scored(divId)) {
    r.matchups.forEach((mr, i) => {
      const inp = r.inputs[i];
      for (const side of ["home", "away"]) {
        const ids = side === "home" ? inp.homePlayers : inp.awayPlayers, opp = side === "home" ? inp.awayPlayers : inp.homePlayers;
        const pts = side === "home" ? mr.homePoints : mr.awayPoints, op = side === "home" ? mr.awayPoints : mr.homePoints;
        let toPar = 0, holes = 0, birdies = 0;
        mr.holes.forEach((h) => {
          const s = side === "home" ? h.homeStroke : h.awayStroke; if (s == null) return;
          toPar += s - h.par; holes++; if (s < h.par) birdies++;
          const k = m.courseId + ":" + h.number; const hs = (H[k] ||= { n: h.number, par: h.par, sum: 0, cnt: 0 }); hs.sum += s; hs.cnt++;
        });
        const drives = {}; let dTot = 0;
        inp.holes.forEach((h) => { const d = side === "home" ? h.homeDriveBy : h.awayDriveBy; if (d && mr.holes.some((x) => x.number === h.number)) { drives[d] = (drives[d] || 0) + 1; dTot++; } });
        const key = [...ids].sort().join("|");
        const q = (Q[key] ||= { ids: [...ids].sort(), teamId: pl(ids[0])?.teamId, gp: 0, w: 0, l: 0, t: 0, pts: 0, max: 0, toPar: 0, holes: 0, birdies: 0, best: null });
        q.gp++; q.pts += pts; q.max += mr.maxPoints; q.toPar += toPar; q.holes += holes; q.birdies += birdies;
        if (pts > op) q.w++; else if (pts < op) q.l++; else q.t++;
        const per9 = holes ? (toPar / holes) * 9 : null; if (holes >= 9 && (q.best == null || per9 < q.best)) q.best = per9;
        for (const id of ids) {
          const p = (P[id] ||= { id, gp: 0, w: 0, l: 0, t: 0, pts: 0, max: 0, toPar: 0, holes: 0, birdies: 0, dUsed: 0, dTot: 0, partners: {} });
          p.gp++; p.pts += pts; p.max += mr.maxPoints; p.toPar += toPar; p.holes += holes; p.birdies += birdies; p.dUsed += drives[id] || 0; p.dTot += dTot;
          if (pts > op) p.w++; else if (pts < op) p.l++; else p.t++;
          const mate = ids.find((x) => x !== id); if (mate) { const pp = (p.partners[mate] ||= { id: mate, gp: 0, w: 0, l: 0, t: 0, pts: 0, max: 0, toPar: 0, holes: 0 }); pp.gp++; pp.pts += pts; pp.max += mr.maxPoints; pp.toPar += toPar; pp.holes += holes; if (pts > op) pp.w++; else if (pts < op) pp.l++; else pp.t++; }
          (LOG[id] ||= []).push({ m, n: mr.number, mate, opp, pts, op, max: mr.maxPoints, strokes: side === "home" ? mr.homeStrokeTotal : mr.awayStrokeTotal });
        }
      }
    });
  }
  const out = { players: Object.values(P), pairs: Object.values(Q), holes: H, log: LOG, P };
  STATS.set(ck, out); return out;
}

// ---------- shell ----------
const IC = { home: '<path d="M4 11l8-7 8 7v9H4z"/><path d="M9 20v-6h6v6"/>', dash: '<path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z"/>', matchups: '<path d="M4 6h10M4 12h10M4 18h10M17 5l2 2 3-3M17 11l2 2 3-3"/>', standings: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3"/>', players: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3 3-5 6-5s6 2 6 5M16 11a3 3 0 1 0 0-6M21 20c0-2-1-4-4-5"/>', playoffs: '<path d="M4 5h5v6h5M4 19h5v-6M14 11h6"/>', teams: '<path d="M8 3l-5 3 2 4 3-1v12h8V9l3 1 2-4-5-3c-1 2-2 3-4 3s-3-1-4-3z"/>', schedule: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>', courses: '<path d="M6 21V4l10 4-10 4"/><path d="M3 21h18"/>', submit: '<path d="M5 3h10l4 4v14H5z"/><path d="M9 12h6M9 16h6M9 8h3"/>', faq: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01"/>', rules: '<path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11"/>', contact: '<path d="M4 6h16v12H4z"/><path d="M4 7l8 6 8-6"/>', live: '<circle cx="12" cy="12" r="3"/><path d="M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14"/>' };
const svg = (k) => `<svg viewBox="0 0 24 24" fill="none" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${IC[k]}</svg>`;
const NAV_H = () => [["home", "Home", "home"], ...(role !== "guest" ? [["me", "My profile", "players"]] : []), ...(can("submit") ? [["lineups", "Lineups", "players"], ["submit", "Live scoring", "live"]] : []), ...(can("admin") ? [["ghin", "GHIN & watchlist", "dash"], ["weather", "Weather & schedule", "live"]] : [])];
const NAV_S = [["dash", "Division dashboard", "dash"], ["matchups", "Scorecards & schedule", "matchups"], ["standings", "Standings & playoffs", "standings"], ["players", "Players & partners", "players"], ["teams", "Teams & home courses", "teams"]];
const NAV_M = [["join", "Join the league", "players"], ["faq", "Help & FAQ", "faq"], ["rules", "Format & rules", "rules"], ["contact", "Contact us", "contact"]];
const navHtml = (list, cur) => list.map(([k, label, ic]) => `<a href="#${k}" class="${cur === k ? "on" : ""}">${svg(ic)}<span>${esc(label)}</span></a>`).join("");
const SECTION = { rulebook: "rulebook", rules: "rulebook", playoffs: "standings", "playoffs-how": "standings", lineup: "lineups", match: "matchups", pairing: "matchups", schedule: "matchups", player: "players", team: "teams", course: "teams" };
function shell(route) {
  const cur = SECTION[route] || route;
  $("#hnav").innerHTML = navHtml(NAV_H(), cur);
  $("#snav").innerHTML = navHtml(NAV_S, cur);
  $("#mnav").innerHTML = navHtml(NAV_M, cur);
  document.querySelectorAll("#tnav a").forEach((a) => a.classList.toggle("on", a.getAttribute("href") === "#" + cur));
  const mt = $("#meTop"); if (mt) { const on = role !== "guest" && D; mt.style.display = on ? "" : "none"; if (on) { const me = meId(); mt.innerHTML = `${av(me)}<span>${esc(pname(me).split(" ")[0])}</span>`; mt.classList.toggle("on", route === "me"); } }
  $("#side").classList.remove("open"); $("#burger").setAttribute("aria-expanded", "false");
}
let PHI = 0;
const ph = (lab, title, sub, extra = "") => { const p = PHOTOS[PHI++ % PHOTOS.length]; return `<div class="ph pb phx"><div class="phi" style="background-image:url('${esc(p.src)}')" role="img" aria-label="${esc(p.place)}" title="${esc(credit(p))}"></div><p class="lab">${lab}</p><h1>${title}</h1>${sub ? `<p>${sub}</p>` : ""}${extra}</div>`; };
const divLab = () => `${esc(D.season)} · ${esc(D.territory.name)} · ${esc(divFull(dv()))}`;
let saveMode = "";
const foot = () => `<div class="foot"><span><b style="color:var(--nv)">Cross Club Golf</b> · run by Cross Club · gross play only · no skins, halved holes are dead · <a href="#rules">photo credits</a></span><span id="savemode">${esc(saveMode)}</span></div>`;
const segBtns = (name, cur, opts) => `<div class="seg2" role="tablist">${opts.map(([k, l]) => `<button role="tab" aria-selected="${cur === k}" class="${cur === k ? "on" : ""}" data-seg="${name}" data-v="${k}">${esc(l)}</button>`).join("")}</div>`;
const SEG = { match: "pairings", team: "overview", players: "players", schedule: "week" };

// ---------- cards ----------
function mcard(m) {
  const r = score(m), [st, cls] = statusOf(m), done = r && r.complete && r.kind !== "live", live = r && r.kind === "live";
  const aw = done && r.winner === "AWAY", hw = done && r.winner === "HOME";
  const showPts = done || live;
  return `<a class="mcard" href="#match-${m.id}"><div class="mh"><span>Week ${m.week} · ${esc(day(m.teeTime))} · ${esc(time(m.tees[0]))}</span><span class="pill ${cls}">${esc(st)}</span></div>
    <div class="r ${done && !aw ? "lo" : ""}">${bd(team(m.away).clubId, "sm")}<span>${esc(team(m.away).name)}</span><b>${showPts ? fmt(r.awayPoints) : ""}</b></div>
    <div class="r ${done && !hw ? "lo" : ""}">${bd(team(m.home).clubId, "sm")}<span>@ ${esc(team(m.home).name)}</span><b>${showPts ? fmt(r.homePoints) : ""}</b></div>
    <div class="mh"><span>${esc(clubOfCourse(m.courseId).name)}</span><span>${live ? `thru ${Math.min(...r.thru)}–${Math.max(...r.thru)}` : r?.tiebreak && r.tiebreak !== "TIE" ? "Won on tiebreaker" : done ? `of ${r.maxPoints}` : m.lineup ? "Pairings set" : ""}</span></div></a>`;
}
const formChips = (form) => form.slice(-4).map(([x, m]) => `<a href="#match-${m.id}" class="pill ${x === "W" ? "g" : x === "L" ? "r" : ""}" style="margin-left:3px">${x}</a>`).join("");
const holesLogged = (list) => list.reduce((a, { r }) => a + r.matchups.reduce((b, mr) => b + mr.holes.filter((h) => h.result).length, 0), 0);

// ---------- views ----------
const V = {};
V.home = () => {
  const d = dv(), st = standings(d.id), all = scored();
  const holes = holesLogged(all);
  const photos = [...PHOTOS, ...PHOTOS].map((p) => `<figure class="wt wph" style="background-image:url('${esc(p.src)}')" title="${esc(credit(p))}"><figcaption>${esc(p.place)}</figcaption></figure>`);
  const sd = `<a class="wt sd" href="#standings"><b style="color:#FFE700;font-size:12px;letter-spacing:.1em;text-transform:uppercase">${esc(divName(d))} standings</b>${st.slice(0, 5).map((s) => `<div class="sr"><em>${s.rank}</em><span>${esc(team(s.id).name)}</span><b>${s.w}-${s.l}-${s.t}</b></div>`).join("")}</a>`;
  const stt = `<div class="wt stt"><b>${holes.toLocaleString()}</b><span>holes logged this season</span></div>`;
  const stc = `<div class="wt stt"><b>${D.clubs.length}</b><span>New Jersey clubs in the pilot</span></div>`;
  const row1 = [photos[0], sd, photos[1], stc, photos[2], stt, photos[3]].join(""), row2 = [photos[4], photos[5], stt, photos[6], photos[7], sd].join("");
  const how = [["flag", "Play for your club", "Your club fields a team of 10–16. Every match is your club against another, home and away."], ["users", "Two-person scrambles", "Four pairings a side, each playing the pairing across from it. Pick the better shot, play from there."], ["calendar", "One match a week", "9 holes on weeknights or 18 on weekends, depending on your division. 8 weeks, then 2 weeks of playoffs."], ["trophy", "Straight up, every point counts", "Gross only. GHIN just sets your division. Front 9, Back 9 and Overall points per pairing; halved holes are dead."]];
  const ico = { flag: "M5 21V4h11l-2 4 2 4H5", users: "M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-7 10a7 7 0 0 1 14 0M17 11a3 3 0 1 0 0-6m5 16a6 6 0 0 0-4-5.6", calendar: "M4 6h16v15H4zM4 10h16M9 3v5M15 3v5", trophy: "M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4", user: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zm-8 9a8 8 0 0 1 16 0", shield: "M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z", book: "M4 5a2 2 0 0 1 2-2h14v16H6a2 2 0 0 0-2 2zM4 19V5", help: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zm-2.5-13a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .9-1 1.7M12 17h.01" };
  const svg = (k) => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ico[k]}"/></svg>`;
  const wcard = (href, k, t, sub) => `<a class="wcd" href="${href}"><span class="wci">${svg(k)}</span><span><b>${t}</b><small>${sub}</small></span><span aria-hidden="true">→</span></a>`;
  const divs = D.divisions.map((x) => `<button class="fdb ${x.id === d.id ? "on" : ""}" data-home-div="${x.id}"><b>${esc(divName(x))}</b><small>Handicap ${x.indivFloor}–${x.indivCap} · ${x.holes} holes · ${SLOT[x.slot].toLowerCase()}s</small><span>Standings →</span></button>`).join("");
  return `<section class="ghero2"><div class="wall" aria-hidden="true"><div class="wrow"><div class="wtr" style="--d:70s">${row1}${row1}</div></div><div class="wrow"><div class="wtr rev" style="--d:80s">${row2}${row2}</div></div></div>
    <div class="gpanel"><p class="lab" style="color:var(--y)">Spring 2027 · ${esc(D.territory.name)}</p><h1>Registration <span class="y">is open.</span></h1><p class="lead">Rep your club in home-and-away two-person scrambles. Season starts the week of May 3 · $100 a player · 8 weeks, then playoffs.</p>
    <div class="gcta"><a class="btn" href="#join">Register to play</a><a class="btn o light" href="#join-club">Bring CGL to your club</a></div></div></section>
    <div class="pg">
    <div class="howc"><div class="howh"><div><p class="lab" style="margin:0">New to Cross Club Golf?</p><h2 style="margin:4px 0 0">How the league works</h2></div><a class="lnk" href="#rulebook-cheat">Rules on one page →</a></div><div class="howg">${how.map(([k, t, p]) => `<div class="howi"><span class="howic">${svg(k)}</span><b>${t}</b><p class="note">${p}</p></div>`).join("")}</div></div>
    <div class="card fdv"><p class="lab" style="margin:0">Find your division</p><h3 style="margin:2px 0 12px">Where would you play?</h3><div class="fdg">${divs}</div><p class="note" style="margin:10px 0 0">Your GHIN index sets your division. Your club's type (private, semi-private, public) sets the track.</p></div>
    <p class="lab" style="margin-top:26px">Get involved</p><div class="wcg">${wcard("#join", "user", "Register to play", "Join your club's team, or tell us your club and we'll find you one.")}${wcard("#join-club", "shield", "Bring CGL to your club", "Host home matches and field a team. We handle the schedule and scoring.")}${wcard("#rulebook", "book", "Read the rulebook", "Format, scoring, weather and GHIN rules, searchable.")}${wcard("#faq", "help", "Help &amp; FAQ", "Plain-English answers, or ask CGL bottom right.")}</div>
    <section class="ctab"><div><h2>Spring 2027 tees off the week of May 3.</h2><p>Get your club's team together now. Registration takes two minutes; your captain handles lineups from there.</p></div><div class="gcta" style="margin:0"><a class="btn" href="#join">Register to play</a><a class="btn o light" href="#contact">Questions? Contact us</a></div></section>
    </div>`;
};
app.addEventListener("click", (e) => { const b = e.target.closest("[data-home-div]"); if (!b) return; DIV = b.dataset.homeDiv; store(LS.div, DIV); WK = null; syncSide(); location.hash = "#standings"; });

V.dash = () => {
  const d = dv(), st = standings(d.id), sc = scored(d.id), S = stats(d.id);
  const upcoming = D.matches.filter((m) => m.divisionId === d.id && !(score(m)?.complete && score(m).kind !== "live")).sort(by("teeTime"));
  const nextWk = upcoming[0]?.week;
  const lead = [...S.players].filter((p) => p.gp >= 2).sort((a, b) => b.pts - a.pts).slice(0, 5);
  const lowP = [...S.pairs].filter((q) => q.gp >= 2).sort((a, b) => a.toPar / a.holes - b.toPar / b.holes).slice(0, 5);
  return ph(divLab(), `${esc(divName(d))} dashboard`, `${SLOT[d.slot]} · ${d.holes} holes · ${TEEROLE[d.teeRole.M]} men's tees at each course · individual index ${d.indivFloor}–${d.indivCap}`) +
  `<div class="pg"><div class="kpi"><div><small>Matches played</small><b class="d">${sc.length}</b></div><div><small>Holes logged</small><b class="d">${holesLogged(sc).toLocaleString()}</b></div><div><small>Teams</small><b class="d">${st.length}</b></div><div><small>Playoff spots</small><b class="d">${d.playoffTeams}</b></div></div>
  <div class="g2" style="margin-top:22px"><div><h2 style="margin-bottom:12px">${nextWk ? `Week ${nextWk}` : "Season complete"}</h2><div class="mcards" style="grid-template-columns:1fr">${upcoming.filter((m) => m.week === nextWk).map(mcard).join("") || '<p class="note">No upcoming matches.</p>'}</div></div>
  <div><h2 style="margin-bottom:12px">Standings</h2><div class="tw"><table><tbody>${st.map((s) => `<tr class="${s.rank === d.playoffTeams ? "cut" : ""}"><td class="l"><div class="tc"><span class="rk">${s.rank}</span>${tl(s.id, true)}</div></td><td><b>${s.w}-${s.l}-${s.t}</b></td><td class="note">${fmt(s.pf)} pts</td></tr>`).join("")}</tbody></table></div>
  <div class="card" style="margin-top:18px"><h3>Points leaders${tip("pts")}</h3>${lead.map((p) => `<div class="brow"><span>${pll(p.id, false)}</span><div class="bar2"><i style="width:${(p.pts / lead[0].pts) * 100}%"></i></div><b style="text-align:right">${fmt(p.pts)}</b></div>`).join("")}</div>
  <div class="card" style="margin-top:18px"><h3>Lowest-scoring pairings${tip("topar")}</h3>${lowP.map((q) => `<div class="brow" style="grid-template-columns:minmax(0,1fr) 60px"><span>${pll(q.ids[0], false)} &amp; ${pll(q.ids[1], false)}</span><b style="text-align:right">${relf((q.toPar / q.holes) * 9)}</b></div>`).join("")}</div></div></div></div>`;
};

// ---------- Scorecards & schedule (merged, Cross Club style) ----------
let WK = null, LVW = "list", LTEAM = null;
const isDone = (m) => { const r = score(m); return !!(r && r.complete && r.kind !== "live"); };
const tab3 = (t) => t.name.split(/\s+/).map((w) => w[0]).join("").toUpperCase().slice(0, 3);
function lrow(m) {
  const r = score(m), [st, cls] = statusOf(m), done = isDone(m), live = r && r.kind === "live";
  const h = team(m.home), a = team(m.away), hw = done && r.winner === "HOME", aw = done && r.winner === "AWAY";
  const sc = done || live ? `<span class="ls"><b class="${hw ? "W" : ""}">${fmt(r.homePoints)}</b><i>–</i><b class="${aw ? "W" : ""}">${fmt(r.awayPoints)}</b></span>` : `<span class="ls up"><i>${esc(time(m.tees[0]))}</i></span>`;
  return `<a class="lrow" href="#match-${m.id}"><span class="lt h ${hw ? "W" : ""}">${bd(h.clubId, "sm")}<span>${esc(h.name)}</span></span>${sc}<span class="lt a ${aw ? "W" : ""}"><span>${esc(a.name)}</span>${bd(a.clubId, "sm")}</span><span class="lm"><span class="pill ${cls}">${esc(st)}</span><span class="note">at ${esc(clubOfCourse(m.courseId).name)}</span><span class="lgo">${done || live ? "Scorecard →" : "Preview →"}</span></span></a>`;
}
function masterGrid(d, ms) {
  const weeks = [...new Set(ms.map((m) => m.week))];
  const teams = standings(d.id).map((s) => s.id);
  return `<p class="note" style="margin:0 0 10px">Every team, every week: who they play, home (vs) or away (@), and the result. Tap a cell for the scorecard.</p><div class="tw"><table class="mg stk"><thead><tr><th class="l">Team</th>${weeks.map((w) => `<th style="text-align:center">Wk ${w}<span class="sc2">${esc(day(ms.find((m) => m.week === w).teeTime, { month: "short", day: "numeric" }))}</span></th>`).join("")}</tr></thead><tbody>
  ${teams.map((tid) => `<tr><td class="l">${tl(tid, true)}</td>${weeks.map((w) => { const m = ms.find((x) => x.week === w && (x.home === tid || x.away === tid)); if (!m) return `<td class="note">bye</td>`; const home = m.home === tid, opp = team(home ? m.away : m.home), r = score(m), done = isDone(m); const mine = done ? (home ? r.homePoints : r.awayPoints) : null, theirs = done ? (home ? r.awayPoints : r.homePoints) : null; const res = done ? (r.winner === "TIE" ? "T" : (r.winner === "HOME") === home ? "W" : "L") : null; return `<td class="${res ? { W: "gw", L: "gl", T: "gt" }[res] : ""}" title="${esc(team(tid).name)} ${home ? "vs" : "at"} ${esc(opp.name)}"><a href="#match-${m.id}"><span class="note">${home ? "vs" : "@"}</span> ${esc(tab3(opp))}</a><span class="sc2">${done ? `${res} ${fmt(mine)}–${fmt(theirs)}` : isLive(m) ? "● live" : esc(time(m.tees[0]))}</span></td>`; }).join("")}</tr>`).join("")}
  </tbody></table></div><p class="note" style="margin-top:8px">Green = win, red = loss, yellow = tie. Abbreviations: ${teams.map((t) => `<b>${esc(tab3(team(t)))}</b> ${esc(team(t).name)}`).join(" · ")}</p>`;
}
V.matchups = () => {
  const d = dv(), ms = D.matches.filter((m) => m.divisionId === d.id).sort(by("teeTime"));
  const weeks = [...new Set(ms.map((m) => m.week))];
  const cur = (ms.find((m) => isLive(m)) || ms.find((m) => !isDone(m)) || ms[ms.length - 1]).week;
  const wk = weeks.includes(WK) ? WK : cur;
  const inWk = ms.filter((m) => m.week === wk), thisWk = ms.filter((m) => m.week === cur);
  const views = [["list", "List"], ["table", "Table"]];
  if (!["list", "table"].includes(LVW)) LVW = "list";
  let body;
  if (LVW === "master") body = masterGrid(d, ms);
  else if (LVW === "cards") body = `<div class="mcards">${inWk.map(mcard).join("")}</div>`;
  else if (LVW === "table") body = `<div class="tw"><table class="stk lrt"><thead><tr><th class="l">When</th><th class="l">Home</th><th>Points</th><th class="l">Away</th><th class="l">Status</th><th class="l">Where</th><th></th></tr></thead><tbody>${inWk.map((m) => { const r = score(m), [st, cls] = statusOf(m), done = isDone(m) || isLive(m), tn2 = (tid) => `<span class="tm">${bd(team(tid).clubId, "sm")}<span>${esc(team(tid).name)}</span></span>`; return `<tr data-href="#match-${m.id}" tabindex="0" role="link" aria-label="${esc(team(m.away).name)} at ${esc(team(m.home).name)}: open scorecard"><td class="l"><b>${esc(day(m.teeTime))}</b><div class="note">${esc(time(m.tees[0]))}</div></td><td class="l">${tn2(m.home)}</td><td>${done ? `<b>${fmt(r.homePoints)}–${fmt(r.awayPoints)}</b>` : '<span class="note">vs</span>'}</td><td class="l">${tn2(m.away)}</td><td class="l"><span class="pill ${cls}">${esc(st)}</span></td><td class="l note">${esc(clubOfCourse(m.courseId).name)}</td><td class="l"><a class="lgo" href="#match-${m.id}">${done ? "Scorecard →" : "Preview →"}</a></td></tr>`; }).join("")}</tbody></table></div>`;
  else if (LVW === "team") {
    const tid = LTEAM && team(LTEAM) && team(LTEAM).divisionId === d.id ? LTEAM : standings(d.id)[0].id;
    body = `<div style="margin-bottom:12px"><label class="fl" for="lteam">Team</label><select id="lteam" class="fi" style="max-width:340px">${standings(d.id).map((s) => `<option value="${s.id}" ${s.id === tid ? "selected" : ""}>${esc(team(s.id).name)}</option>`).join("")}</select></div>${ms.filter((m) => m.home === tid || m.away === tid).map((m) => `<div class="lday"><div class="lab">Week ${m.week} · ${esc(day(m.teeTime, { weekday: "long", month: "long", day: "numeric" }))}</div>${lrow(m)}</div>`).join("")}`;
  } else body = `<div class="lday"><div class="lab">Week ${wk} · ${esc(day(inWk[0].teeTime, { weekday: "long", month: "long", day: "numeric" }))} · groups tee off 10 minutes apart</div>${inWk.map(lrow).join("")}</div>`;
  const kpi = `<div class="kpi" style="margin-bottom:16px"><div><small>This week</small><b class="d">Week ${cur}</b></div><div><small>Matches</small><b class="d">${thisWk.length}</b></div><div><small>Live now</small><b class="d">${thisWk.filter(isLive).length}</b></div><div><small>Final</small><b class="d">${thisWk.filter(isDone).length}</b></div></div>`;
  const wkChips = ["list", "table"].includes(LVW) ? `<div class="chips wkchips">${weeks.map((w) => `<button data-wk="${w}" class="${w === wk ? "on" : ""}">${w === cur ? "● " : ""}Wk ${w}</button>`).join("")}</div>` : "";
  return ph(divLab(), "Scorecards &amp; schedule", "Every match, week by week. Earlier weeks show final points; open any match for who played who and the full hole-by-hole scorecard.") +
    `<div class="pg">${kpi}<div class="lbar">${wkChips}<div class="chips" style="margin-left:auto"><span class="note" style="align-self:center;margin-right:4px">View</span>${views.map(([k, v]) => `<button data-lvw="${k}" class="${LVW === k ? "on" : ""}">${v}</button>`).join("")}</div></div>${body}</div>`;
};
V.schedule = () => { LVW = "list"; return V.matchups(); };

// ---------- Representative photos ----------
const clubPhoto = (c) => PHOTOS[D.clubs.indexOf(c) % PHOTOS.length];
const repCap = (c, p) => `Representative photo (${p.place}), not ${c.name}. Club photos go here once the club sends them.`;

// ---------- Hole diagram from the real card ----------
function holeMap(h, co) {
  const M = h.map, back = co.tees[0].name, yds = h.y[back];
  const cap = M.src === "aerial"
    ? "Drawn from Esri World Imagery satellite photos. Hole numbers are worked out from the routing (each green to the next tee) and the scorecard, so a few may be out of order."
    : "Drawn from OpenStreetMap data © OpenStreetMap contributors (ODbL).";
  return `<figure class="hmap"><div class="hmi"><img src="${esc(M.img)}" alt="Hole ${h.n} yardage page: par ${h.par}, ${yds} yards from the ${esc(back)} tees, with yardage arcs, hazard carries, tee boxes and a green close-up" width="320" height="700" loading="lazy"></div><figcaption>${cap} Bunker and water numbers are yards from the ${esc(back)} tees to reach and to carry.</figcaption></figure>`;
}
function holeDiagram(h, co) {
  if (h.map) return holeMap(h, co);
  const back = co.tees[0].name, yds = h.y[back], W = 240, H = 400, gx = 120, gy = 60, ty = H - 46, g = h.g;
  const yAt = (d) => gy + (d / yds) * (ty - gy);
  const fw = h.par === 3 ? "" : `<path d="M${gx - 22} ${ty - 34} C ${gx - 36} ${ty - 120}, ${gx - 36} ${gy + 140}, ${gx - 30} ${gy + 38} L ${gx + 30} ${gy + 38} C ${gx + 36} ${gy + 140}, ${gx + 36} ${ty - 120}, ${gx + 22} ${ty - 34} Z" fill="#7cc36b"/>`;
  const marks = [250, 150, 100].filter((d) => d < yds - 40).map((d) => `<g><line x1="${gx - 46}" x2="${gx + 46}" y1="${yAt(d)}" y2="${yAt(d)}" stroke="#fff" stroke-width="1.5" stroke-dasharray="4 4"/><text x="${gx + 52}" y="${yAt(d) + 4}" font-size="11" font-weight="700" fill="#0E1A33">${d}</text></g>`).join("");
  const ry = g ? Math.max(18, Math.min(32, g.depth * 0.75)) : 22, rx = 30;
  let haz = "";
  if (g) {
    const bunk = (cx, cy) => `<ellipse cx="${cx}" cy="${cy}" rx="11" ry="7" fill="#f1e3b8" stroke="#c9b37a"/>`;
    const side = (k, n) => Array.from({ length: n }, (_, i) => { const off = (i - (n - 1) / 2) * 16; return k === "L" ? bunk(gx - rx - 12, gy + off) : k === "R" ? bunk(gx + rx + 12, gy + off) : k === "F" ? bunk(gx + off, gy + ry + 10) : bunk(gx + off, gy - ry - 10); }).join("");
    haz += Object.entries(g.bunkers || {}).map(([k, n]) => side(k, n)).join("");
    (g.water || []).forEach((w) => { haz += w === "L" ? `<path d="M${gx - rx - 34} ${gy - 34} q -14 34 0 70 q 10 6 14 -10 q -6 -30 0 -60 z" fill="#5aa9e6"/>` : w === "R" ? `<path d="M${gx + rx + 34} ${gy - 34} q 14 34 0 70 q -10 6 -14 -10 q 6 -30 0 -60 z" fill="#5aa9e6"/>` : w === "F" ? `<path d="M${gx - 46} ${gy + ry + 26} q 46 14 92 0 l 0 12 q -46 12 -92 0 z" fill="#5aa9e6"/>` : `<path d="M${gx - 46} ${gy - ry - 26} q 46 -14 92 0 l 0 -12 q -46 -12 -92 0 z" fill="#5aa9e6"/>`; });
  }
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Hole ${h.n} diagram: par ${h.par}, ${yds} yards from the ${esc(back)} tees" style="width:100%;max-width:260px;display:block;margin:0 auto">
  <rect width="${W}" height="${H}" rx="18" fill="#3f8f4a"/>${fw}${haz}
  <ellipse cx="${gx}" cy="${gy}" rx="${rx}" ry="${ry}" fill="#a7e08e" stroke="#2f6b2c" stroke-width="2"/><line x1="${gx + 4}" y1="${gy + 6}" x2="${gx + 4}" y2="${gy - 20}" stroke="#fff" stroke-width="2"/><path d="M${gx + 4} ${gy - 20} l14 4 -14 4z" fill="#FFE700"/>
  ${g ? `<text x="14" y="24" font-size="11" font-weight="700" fill="#fff">Green ${g.depth} yds deep</text>` : ""}
  ${marks}
  <rect x="${gx - 16}" y="${ty - 8}" width="32" height="18" rx="4" fill="#a7e08e" stroke="#2f6b2c" stroke-width="2"/>
  <text x="14" y="${H - 14}" font-size="12" font-weight="800" fill="#fff">${yds} yds · par ${h.par}</text>
  <text x="${W - 14}" y="${H - 14}" text-anchor="end" font-size="11" font-weight="700" fill="#fff">HCP ${h.hcp}</text></svg>`;
}
const SIDEW = { L: "left", R: "right", F: "in front", B: "behind" };
function greenText(g) {
  if (!g) return "";
  const b = Object.entries(g.bunkers || {}).map(([k, n]) => `${n} ${k === "F" ? "in front" : k === "B" ? "behind" : k === "L" ? "left" : "right"}`);
  const nb = Object.values(g.bunkers || {}).reduce((a, n) => a + n, 0);
  return `Green: ${g.depth} yards deep. ${nb ? `${nb} greenside bunker${nb > 1 ? "s" : ""} (${b.join(", ")}).` : "No greenside bunkers."}${(g.water || []).length ? ` Water ${g.water.map((w) => SIDEW[w]).join(" and ")} of the green.` : ""}`;
}
let HOPEN = new Set();
function holeGuide(c, co) {
  const S = stats(), mx = 18;
  return `<h2 style="margin:26px 0 6px">Hole-by-hole guide</h2><p class="note" style="margin:0 0 12px">Tap a hole to open it: the layout, every tee's yardage, how hard it is and how it's playing in league matches.</p>
  <div class="hlist">${co.holes.map((h) => {
    const p = S.holes[co.id + ":" + h.n], avg = p ? p.sum / p.cnt - h.par : null;
    const diff = Math.round(((19 - h.hcp) / mx) * 100);
    const word = h.hcp <= 4 ? "Very hard" : h.hcp <= 9 ? "Hard" : h.hcp <= 14 ? "Medium" : "Easier";
    const ph = PHOTOS[(h.n + D.clubs.indexOf(c)) % PHOTOS.length];
    return `<details class="hl" ${HOPEN.has(co.id + ":" + h.n) ? "open" : ""} data-hole="${esc(co.id)}:${h.n}"><summary><b class="hn">${h.n}</b><span><b>Par ${h.par}</b> · ${h.y[co.tees[0].name]} yds</span><span class="note">HCP ${h.hcp}</span><span class="dbar" title="${word}"><i style="width:${diff}%"></i></span><span class="note hw">${word}</span><span class="chev" aria-hidden="true">▾</span></summary>
    <div class="hbody"><div>${holeDiagram(h, co)}${h.map ? "" : `<p class="note" style="text-align:center;margin:6px 0 0">Markers show yards to the green from the ${esc(co.tees[0].name)} tees. ${h.g ? `Green shape, bunkers and water from the ${esc(co.layoutSource || "course scorecard")}.` : "Greenside bunkers and water are added once this club's yardage book is in."}</p>`}</div>
    <div><div class="strip" style="margin:0 0 12px">${co.tees.map((t) => `<div><small>${esc(t.name)}</small><b class="d">${h.y[t.name]}</b></div>`).join("")}</div>
    <div class="card" style="padding:14px 16px"><h3 style="margin-bottom:6px">How hard is it?</h3><p style="margin:0;color:var(--tx)"><b>${word}.</b> Handicap ${h.hcp} of 18 (1 is the hardest hole on the card).</p><div class="dbar big"><i style="width:${diff}%"></i></div>
    <p style="margin:10px 0 0;color:var(--tx)">${avg == null ? "No league rounds logged here yet." : `In league play pairings average <b>${relf(avg)}</b> on this hole (${p.cnt} scores).`}</p>${h.g ? `<p style="margin:8px 0 0;color:var(--tx)">${esc(greenText(h.g))}</p>` : ""}<p class="note" style="margin:8px 0 0">${esc(h.notes)}</p></div>
    <figure class="hph" style="background-image:url('${esc(ph.src)}')" title="${esc(credit(ph))}"><figcaption>Representative photo, not this hole</figcaption></figure></div></div></details>`;
  }).join("")}</div>`;
}

function pairCard(m, r, i) {
  const mr = r.matchups[i], inp = r.inputs[i], d = div(m.divisionId), co = course(m.courseId);
  const A = inp.awayPlayers, Hh = inp.homePlayers, an = pairName(A), hn = pairName(Hh);
  const cols = r.order.map((num) => ({ num, h: co.holes[num - 1], raw: inp.holes.find((h) => h.number === num), sh: mr.holes.find((h) => h.number === num) }));
  // Front 9 and Back 9 are separate matches, so the "who's up" count restarts each nine.
  const parts = d.holes === 18 ? [cols.filter((x) => x.num <= 9), cols.filter((x) => x.num > 9)] : [cols];
  if (d.holes === 18 && r.order[0] > 9) parts.reverse();
  const chip = (side, txt) => `<span class="mu ${side}">${txt}</span>`;
  const cell = (side, x) => { const c2 = side === "home" ? x.raw.homeConceded : x.raw.awayConceded, v = side === "home" ? x.raw.homeStrokes : x.raw.awayStrokes, won = x.sh?.result === (side === "home" ? "HOME_WIN" : "AWAY_WIN"); return `<td class="${won ? "wn" : ""}${c2 ? " cc" : ""}">${c2 ? "C" : v ?? "·"}</td>`; };
  const drv = (side, x) => { const dd = side === "home" ? x.raw.homeDriveBy : x.raw.awayDriveBy; return `<td class="dr">${dd ? esc(pname(dd).split(" ").map((w) => w[0]).join("")) : ""}</td>`; };
  const tbl = (cs, label) => {
    let run = 0, played = 0;
    const st = cs.map((x) => { if (!x.sh?.result) return ""; played++; if (x.sh.result === "AWAY_WIN") run--; else if (x.sh.result === "HOME_WIN") run++; return run === 0 ? chip("t", "Tied") : chip(run > 0 ? "h" : "a", `${Math.abs(run)} up`); });
    const left = cs.length - played;
    const fin = !played ? "" : run === 0 ? (left ? chip("t", "Tied") : chip("t", "Halved")) : chip(run > 0 ? "h" : "a", left ? `${Math.abs(run)} up` : `Won ${Math.abs(run)} up`);
    return `<div class="scroll"><table class="pcg"><thead><tr><th>${label}</th>${cs.map((x) => `<th>${x.num}</th>`).join("")}<th>Total</th></tr></thead><tbody>
    <tr class="par"><td>Par</td>${cs.map((x) => `<td>${x.h.par}</td>`).join("")}<td>${cs.reduce((a, x) => a + x.h.par, 0)}</td></tr>
    <tr class="par"><td>${esc(tn(d, co))} yds</td>${cs.map((x) => `<td>${x.h.y[tn(d, co)]}</td>`).join("")}<td>${cs.reduce((a, x) => a + x.h.y[tn(d, co)], 0)}</td></tr>
    <tr><td>${chip("a", "Away")} ${esc(an)}</td>${cs.map((x) => cell("away", x)).join("")}<td><b>${cs.reduce((a, x) => a + (x.sh?.awayStroke ?? 0), 0) || "–"}</b></td></tr>
    <tr><td class="note" style="font-weight:600">Drive used</td>${cs.map((x) => drv("away", x)).join("")}<td></td></tr>
    <tr><td>${chip("h", "Home")} ${esc(hn)}</td>${cs.map((x) => cell("home", x)).join("")}<td><b>${cs.reduce((a, x) => a + (x.sh?.homeStroke ?? 0), 0) || "–"}</b></td></tr>
    <tr><td class="note" style="font-weight:600">Drive used</td>${cs.map((x) => drv("home", x)).join("")}<td></td></tr>
    <tr><td>Hole won by</td>${cs.map((x) => `<td>${!x.sh?.result ? "" : x.sh.result === "HALVED" ? '<span class="note">tie</span>' : x.sh.result === "HOME_WIN" ? chip("h", "H") : chip("a", "A")}</td>`).join("")}<td></td></tr>
    <tr><td>Match after hole</td>${cs.map((x, k) => `<td>${st[k]}</td>`).join("")}<td>${fin}</td></tr></tbody></table></div>`;
  };
  const aw = mr.awayPoints > mr.homePoints, hw = mr.homePoints > mr.awayPoints;
  const thru = r.thru[i], live = r.kind === "live";
  const who = (s) => s.awayPoints > s.homePoints ? `<b>${esc(an)}</b> (away)` : s.homePoints > s.awayPoints ? `<b>${esc(hn)}</b> (home)` : null;
  const segLine = (s) => { const w = who(s); const pts = `${fmt(s.awayPoints)}–${fmt(s.homePoints)}`;
    if (s.key === "OVERALL") return `<li><b>${esc(s.label)} (strokes):</b> ${s.awayStrokes ?? "–"} away v ${s.homeStrokes ?? "–"} home. ${w ? `${w} win the point` : "Tied, half a point each"} <span class="note">(${pts})</span></li>`;
    const margin = Math.abs((s.awayHolesWon ?? 0) - (s.homeHolesWon ?? 0));
    return `<li><b>${esc(s.label)} (match play):</b> ${w ? `${w} win, ${margin} up` : "Halved, half a point each"} <span class="note">(${pts}${s.complete ? "" : ", in progress"})</span></li>`; };
  const verdict = live ? `In progress, thru ${thru} holes: ${fmt(mr.awayPoints)}–${fmt(mr.homePoints)}` : aw ? `${esc(an)} (away) win the matchup ${fmt(mr.awayPoints)}–${fmt(mr.homePoints)}` : hw ? `${esc(hn)} (home) win the matchup ${fmt(mr.homePoints)}–${fmt(mr.awayPoints)}` : `Matchup tied ${fmt(mr.awayPoints)}–${fmt(mr.homePoints)}`;
  return `<details class="acc" ${OPEN.has(m.id + ":" + mr.number) ? "open" : ""} data-acc="${esc(m.id)}:${mr.number}"><summary><span class="cn">MATCH ${mr.number}<br>${esc(time(m.tees[i] || m.teeTime))} tee</span>
    <span class="pr ${aw ? "w" : ""}">${A.map((x) => esc(pname(x))).join("<br>")}<br><span class="note">${mr.awayStrokeTotal ?? mr.segments[mr.segments.length - 1].awayStrokes ?? "–"} strokes</span>${aw && !live ? ' <span class="pill g">WIN</span>' : ""}</span>
    <span class="s">${fmt(mr.awayPoints)}–${fmt(mr.homePoints)}<small>${live ? `thru ${thru}` : "points"}</small></span>
    <span class="pr r ${hw ? "w" : ""}">${hw && !live ? '<span class="pill g">WIN</span> ' : ""}${Hh.map((x) => esc(pname(x))).join("<br>")}<br><span class="note">${mr.homeStrokeTotal ?? mr.segments[mr.segments.length - 1].homeStrokes ?? "–"} strokes</span></span><span class="chev" aria-hidden="true">▾</span></summary>
    <div class="body"><div class="verdict"><b>${verdict}</b><ul>${mr.segments.map(segLine).join("")}</ul></div>
    ${mr.warnings.filter((w) => !/missing/.test(w)).map((w) => `<div class="warn r">${esc(w)}</div>`).join("")}
    <div class="pc" style="margin-top:14px"><div class="pc-band"><div class="pc-t"><b>Match ${mr.number} scorecard</b><span>${chip("a", "Away")} ${esc(an)} v ${chip("h", "Home")} ${esc(hn)} · holes in the order played</span></div><span class="pill y">${fmt(mr.awayPoints)}–${fmt(mr.homePoints)}</span></div>
    ${parts.map((p, pi) => tbl(p, d.holes === 18 ? (p[0].num <= 9 ? "Front 9" : "Back 9") : "Hole")).join("")}
    <div class="pc-key"><span>Numbers are strokes for the pairing; <b style="color:var(--g)">green</b> = won the hole</span><span><b style="color:var(--r)">C</b> = conceded or picked up (counts double bogey)</span><span>${chip("a", "A")} away pairing · ${chip("h", "H")} home pairing · <span class="note">tie</span> = halved, no carry-over</span><span><b>Match after hole</b>: how many holes the leading pairing is up in that nine's match (each nine is its own match)</span><span><b>Drive used</b>: initials of the player whose tee shot was played</span></div></div>
    <p class="note" style="margin:10px 0 0">${[...A, ...Hh].map((x) => `<a href="#player-${x}">${esc(pname(x))}</a>`).join(" · ")}</p></div></details>`;
}
const OPEN = new Set();

V.match = (id) => {
  const m = match(id); if (!m) return notFound();
  const d = div(m.divisionId), c = clubOfCourse(m.courseId), co = course(m.courseId), r = score(m), [st, cls] = statusOf(m);
  const seg = SEG.match;
  const hero = `<div class="dhero photo" style="background-image:url('${esc(clubPhoto(c).src)}')" title="${esc(repCap(c, clubPhoto(c)))}"><p class="lab">Week ${m.week} · ${esc(divName(d))}</p><h1>${esc(team(m.away).name)} @ ${esc(team(m.home).name)}</h1><p>${esc(c.name)} · ${esc(day(m.teeTime, { weekday: "long", month: "long", day: "numeric" }))} · tee times ${m.tees.map(time).join(", ")} · ${d.holes} holes · ${esc(tn(d, co))} tees${r ? ` · started on hole ${r.startHole}` : ""}</p><p style="margin-top:12px"><span class="pill ${cls}">${esc(st)}</span>${m.stopped && !m.shortened ? ` <span class="pill r">Stopped: ${esc(m.stopped.toLowerCase())}</span>` : ""}</p></div>`;
  const live = r && r.kind === "live";
  const scoreboard = `<div class="sb"><div class="sd">${bd(team(m.away).clubId, "lg")}<div><a href="#team-${m.away}" style="font-size:20px;font-weight:800;color:var(--tx)">${esc(team(m.away).name)}</a><div class="note">Away · ${esc(club(team(m.away).clubId).name)}</div></div></div>
    <div class="sc">${r ? `<span style="color:${r.winner === "AWAY" || live ? "var(--tx)" : "var(--mu)"}">${fmt(r.awayPoints)}</span> – <span style="color:${r.winner === "HOME" || live ? "var(--tx)" : "var(--mu)"}">${fmt(r.homePoints)}</span>` : "vs"}<small>${!r ? esc(time(m.tees[0])) : live ? `Live · ${r.maxPoints} points in play${r.live?.updatedAt ? " · updated " + esc(time(r.live.updatedAt)) : ""}` : (r.winner === "TIE" ? "Match tied" : esc(team(r.winner === "HOME" ? m.home : m.away).name) + " win") + ` · of ${r.maxPoints}`}</small></div>
    <div class="sd r"><div><a href="#team-${m.home}" style="font-size:20px;font-weight:800;color:var(--tx)">${esc(team(m.home).name)}</a><div class="note">Home · ${esc(club(team(m.home).clubId).name)}</div></div>${bd(team(m.home).clubId, "lg")}</div></div>`;
  let body = "";
  const WX = { LIGHTNING: "lightning", WEATHER: "weather", CLOSURE: "a course closure", DARKNESS: "darkness" };
  const cut = d.holes === 9 ? 7 : 9;
  const wx = m.status === "POSTPONED_WEATHER" ? `<div class="warn r" style="margin-top:16px"><b>Postponed because of ${esc(WX[m.stopped] || "weather")}.</b> The host club's pro or superintendent called it before tee-off. The match will be rescheduled; lineups stay open until the new date.</div>`
    : m.status === "SUSPENDED_RESUMABLE" ? `<div class="warn r" style="margin-top:16px"><b>Play stopped for ${esc(WX[m.stopped] || "weather")} before the cutoff.</b> A ${d.holes}-hole match becomes official once every pairing finishes ${cut} holes. They hadn't, so the match will resume from where it stopped, with the same pairings and scores so far.</div>`
    : m.shortened ? "" : "";
  if (seg === "pairings") body += m.wx ? wxNotice(m) : wx;
  if (seg === "pairings") {
    if (r) {
      const segs = r.matchups[0].segments;
      const tot = (si) => [r.matchups.reduce((a, x) => a + x.segments[si].awayPoints, 0), r.matchups.reduce((a, x) => a + x.segments[si].homePoints, 0)];
      body += `${r.tiebreakNote && !live ? `<div class="warn">${esc(r.tiebreakNote)}</div>` : ""}${r.countThrough ? `<div class="warn">Official shortened match: every pairing finished at least ${d.holes === 9 ? 7 : 9} holes, so all pairings are scored through hole ${r.countThrough} of play, out of ${r.maxPoints} points.</div>` : ""}
      <div class="segt">${segs.map((s, si) => { const [a, h] = tot(si); return `<div><small>${esc(s.label)}</small><b>${fmt(a)}–${fmt(h)}</b><span>away–home points</span></div>`; }).join("")}<div><small>Combined strokes${tip("strokes")}</small><b>${r.awayCombinedStrokes ?? "–"}–${r.homeCombinedStrokes ?? "–"}</b><span>tiebreaker #1</span></div></div>
      <h2 style="margin:26px 0 4px">Who played who</h2><p class="note" style="margin:0 0 8px">Tap a matchup to open or close its hole-by-hole card. Groups tee off 10 minutes apart.</p>
      ${r.matchups.map((_, i) => pairCard(m, r, i)).join("")}
      ${r.sub ? `<p class="note">Scorecard submitted by ${esc(r.sub.submittedBy || "captain")} · ${esc(day(r.sub.submittedAt))} ${esc(time(r.sub.submittedAt))}</p>` : ""}`;
    } else {
      body += m.lineup ? `<h2 style="margin:24px 0 10px">Who plays who</h2><div class="rds"><div class="rd" style="grid-column:1/-1"><div class="rh"><span>Locked pairings</span><span class="note">Away set first; home picked the matchups</span></div>${m.lineup.map((mu, i) => `<div class="ct"><span class="cn">MATCH ${mu.n}<br>${esc(time(m.tees[i]))}</span><span class="pr">${mu.away.map((x) => esc(pname(x))).join("<br>")}</span><span class="s">vs</span><span class="pr r">${mu.home.map((x) => esc(pname(x))).join("<br>")}</span></div>`).join("")}</div></div>` : `<div class="warn" style="margin-top:18px">Pairings aren't locked yet. The away captain submits four pairings first; then the home captain assigns the matchups. Tee times: ${m.tees.map(time).join(", ")}.</div>`;
    }
    const off = ["POSTPONED_WEATHER", "CANCELLED", "SUSPENDED_WEATHER"].includes(m.status) && !r;
    body += can("submit") && !off ? `<div style="margin-top:18px;display:flex;gap:10px;flex-wrap:wrap">${lineupOpen(m) ? `<a class="btn" href="#lineup-${esc(m.id)}">${m.lineup ? "View lineup" : "Set lineup"}</a>` : ""}<a class="btn${lineupOpen(m) ? " o" : ""}" href="#submit" data-pick="${esc(m.id)}">${!r ? "Start live scoring" : live ? "Keep scoring live" : "Edit this scorecard"}</a><a class="btn o" href="#matchups">All matchups</a></div>` : "";
  } else if (seg === "course") body = courseBlock(c, m);
  else body = matchPlayers(m, r);
  const shareB = r && r.complete && !live ? `<div style="margin-top:14px;display:flex;gap:10px;flex-wrap:wrap;align-items:center"><button class="btn o" data-share="${esc(m.id)}">Make share card</button><span class="note">A 1080×1350 image of the result for socials and group chats</span></div><div id="sharebox"></div>` : "";
  return hero + `<div class="pg">${scoreboard}${shareB}<div style="margin-top:20px">${segBtns("match", seg, [["pairings", "Who played who"], ["course", "Course"], ["players", "Player stats"]])}</div>${body}${seg === "pairings" && !(r && r.complete) ? wxPanel(m) : ""}</div>`;
};
function matchPlayers(m, r) {
  const S = stats(m.divisionId);
  const ids = m.lineup ? m.lineup.flatMap((mu) => [...mu.away, ...mu.home]) : D.players.filter((p) => p.teamId === m.home || p.teamId === m.away).map((p) => p.id);
  const row = (pid) => { const p = pl(pid), s = S.P[pid]; return `<tr><td class="l">${pll(pid)}</td><td class="l">${tl(p.teamId, true)}</td><td>${s?.gp || 0}</td><td>${s ? `${s.w}-${s.l}-${s.t}` : "–"}</td><td><b>${fmt(s?.pts || 0)}</b></td><td>${s ? pct(s.pts, s.max) : "–"}</td><td>${s ? relf((s.toPar / s.holes) * 9) : "–"}</td><td>${s?.dTot ? pct(s.dUsed, s.dTot) : "–"}</td><td>${p.idx.toFixed(1)}</td></tr>`; };
  return `<p class="note" style="margin:0 0 12px">${m.lineup ? "Season stats for the 16 players in this match." : "Pairings aren't set yet, so this shows both rosters."}</p><div class="tw"><table class="stk"><thead><tr><th class="l">Player</th><th class="l">Team</th>${th("GP", "gp")}${th("W-L-T", "wlt")}${th("Pts", "pts")}${th("Pts %", "ptspct")}${th("To par / 9", "topar")}${th("Drives", "drives")}${th("GHIN", "ghin")}</tr></thead><tbody>${ids.map(row).join("")}</tbody></table></div>`;
}
function courseBlock(c, m) {
  const co = courseOfClub(c.id), S = stats();
  const out = co.holes.filter((h) => h.n <= 9).reduce((a, h) => a + h.par, 0), inn = co.holes.filter((h) => h.n > 9).reduce((a, h) => a + h.par, 0);
  const diff = co.holes.map((h) => ({ h, p: S.holes[co.id + ":" + h.n] })).filter((x) => x.p).map((x) => ({ ...x, d: x.p.sum / x.p.cnt - x.h.par })).sort((a, b) => b.d - a.d);
  const mx = Math.max(0.01, ...diff.map((x) => Math.abs(x.d)));
  const back = co.tees[0];
  const desc = `${c.name} is a ${TRACK[c.track].toLowerCase()} club in ${c.town}${c.opened ? `, opened in ${c.opened}` : ""}${c.architect ? ` and designed by ${c.architect}` : ""}. The course plays to par ${out + inn}, ${back.total.toLocaleString()} yards from the ${back.name} tees (rating ${back.rating}, slope ${back.slope}), with ${co.holes.filter((h) => h.par === 3).length} par 3s and ${co.holes.filter((h) => h.par === 5).length} par 5s. The No. 1 handicap hole is #${co.holes.find((h) => h.hcp === 1).n}${diff[0] ? `; in league play the toughest so far has been #${diff[0].h.n} (${relf(diff[0].d)} on average)` : ""}.`;
  const cp = clubPhoto(c), others = PHOTOS.filter((p) => p !== cp).slice(0, 4);
  const src = /golfpass/.test(c.source) ? "GolfPass" : "club scorecard";
  return `<div class="cphotos"><div class="cbig" style="background-image:url('${esc(cp.src)}')" title="${esc(credit(cp))}"><span>${esc(c.name)}</span></div><div class="csmall">${others.map((p) => `<div style="background-image:url('${esc(p.src)}')" title="${esc(credit(p))}"><span>${esc(p.place)}</span></div>`).join("")}</div></div><p class="note" style="margin:-8px 0 14px">Real golf photos, shown as stand-ins: they are not ${esc(c.name)}. The club's own photos replace them once it sends them. <a href="#rules">Credits</a></p>
  <div class="card"><h3>Course overview</h3><p style="color:var(--tx)">${esc(desc)}</p><p class="note">${esc(c.address)}, ${esc(c.town)} · visitor fee: ask the club (league cap: $${CAPS[c.track][0]} a visiting player, greens fee + cart)</p><p class="note">${c.website ? `<a href="${esc(c.website)}" target="_blank" rel="noopener">Club website ↗</a> · ` : ""}<a href="${esc(c.source)}" target="_blank" rel="noopener">Scorecard source (${src}) ↗</a></p></div>
  <div class="strip"><div><small>Par</small><b class="d">${out + inn}</b></div>${co.tees.map((t) => `<div><small>${esc(t.name)} tees</small><b class="d">${t.total.toLocaleString()}</b><small>${t.rating ? `${t.rating} / ${t.slope}` : "rating n/a"}</small></div>`).join("")}</div>
  ${holeGuide(c, co)}
  <h2 style="margin:26px 0 12px">Full scorecard</h2><div class="tw"><table><thead><tr><th class="l">Hole</th><th>Par</th><th>Hcp</th>${co.tees.map((t) => `<th>${esc(t.name)}</th>`).join("")}</tr></thead><tbody>
  ${co.holes.map((h) => `<tr class="${h.n === 9 ? "cut" : ""}"><td class="l"><b>${h.n}</b></td><td><b>${h.par}</b></td><td class="note">${h.hcp}</td>${co.tees.map((t) => `<td>${h.y[t.name]}</td>`).join("")}</tr>`).join("")}
  <tr><td class="l"><b>Total</b></td><td><b>${out + inn}</b></td><td></td>${co.tees.map((t) => `<td><b>${t.total}</b></td>`).join("")}</tr></tbody></table></div>
  <div class="card" style="margin-top:20px"><h3>How it's playing</h3><p>Average pairing score against par from league scorecards, hardest first.</p><div style="columns:2 300px;column-gap:28px">${diff.length ? diff.map((x) => `<div class="hcbar"><b>#${x.h.n}</b><span><i class="${x.d < 0 ? "e" : ""}" style="width:${Math.max(4, (Math.abs(x.d) / mx) * 100)}%"></i></span><span style="text-align:right" class="${x.d > 0 ? "neg" : "pos"}">${relf(x.d)}</span></div>`).join("") : '<p class="note">No league rounds here yet.</p>'}</div></div>
  <p class="note" style="margin-top:12px">Pars, yardages, handicaps and ratings are the real card (source above); check them against the club's printed card.</p>`;
}

V.pairing = (arg) => { const k = arg.lastIndexOf("-"); OPEN.add(arg.slice(0, k) + ":" + arg.slice(k + 1)); SEG.match = "pairings"; return V.match(arg.slice(0, k)); };

V.standings = () => {
  const d = dv(), st = standings(d.id);
  return ph(divLab(), "Standings &amp; playoffs", `Match wins, then points for, then combined strokes. Top ${d.playoffTeams} make the playoffs: the dashed line is the cut.`, stTabs("standings")) +
  `<div class="pg"><div class="tw"><table class="stk"><thead><tr><th class="l">Team</th>${th("GP", "gp")}${th("W-L-T", "wlt")}${th("PF", "pf")}${th("PA", "pf")}${th("+/−", "diff")}${th("Pts %", "ptspct")}${th("Strokes", "strokes")}${th("Last 4", "form", "l")}</tr></thead><tbody>
  ${st.map((s) => `<tr class="${s.rank === d.playoffTeams ? "cut" : ""}"><td class="l"><div class="tc"><span class="rk">${s.rank}</span>${tl(s.id)}${s.rank <= d.playoffTeams ? '<span class="pill y" style="margin-left:4px">P</span>' : ""}</div></td><td>${s.gp}</td><td><b>${s.w}-${s.l}-${s.t}</b></td><td>${fmt(s.pf)}</td><td>${fmt(s.pa)}</td><td class="${s.pf - s.pa > 0 ? "pos" : s.pf - s.pa < 0 ? "neg" : ""}">${sg(s.pf - s.pa)}</td><td>${pct(s.pf, s.max)}</td><td>${s.str || "–"}</td><td class="l">${formChips(s.form)}</td></tr>`).join("")}
  </tbody></table></div><p class="note" style="margin-top:12px">P = in playoff position. <a href="#playoffs">See the playoff bracket →</a></p></div>`;
};

// ---------- standings & playoffs (CPL structure: Standings · Playoffs · How playoffs work) ----------
const stTabs = (on) => `<div class="htabs" role="tablist">${[["standings", "Standings"], ["playoffs", "Playoffs"], ["playoffs-how", "How playoffs work"]].map(([k, l]) => `<a role="tab" aria-selected="${on === k}" class="${on === k ? "on" : ""}" href="#${k}">${l}</a>`).join("")}</div>`;
let PV = "bracket";
const poDates = (d) => { const lastM = D.matches.filter((m) => m.divisionId === d.id).sort(by("teeTime")).slice(-1)[0]; return [7, 14].map((k) => new Date(Date.parse(lastM.teeTime) + k * 864e5).toISOString()); };
function seedsOf(d) {
  const s = standings(d.id), N = d.playoffTeams, gp = s.reduce((a, r) => Math.max(a, r.gp), 0);
  const total = D.matches.filter((m) => m.divisionId === d.id).reduce((a, m) => Math.max(a, m.week), 0);
  const left = Math.max(0, total - gp), cutW = s[N - 1] ? s[N - 1].w + s[N - 1].t / 2 : 0, outBest = s[N] ? s[N].w + s[N].t / 2 + left : -1;
  return s.map((r, i) => {
    const wins = r.w + r.t / 2, maxW = wins + left;
    const mk = i < N && wins > outBest ? "x" : i >= N && maxW < cutW ? "e" : "";
    return { ...r, seed: i + 1, mk };
  });
}
const MK = { x: ["✓ Clinched", "x"], e: ["Eliminated", "e"] };
function pbox(rows, label, fin) {
  const line = (r) => r ? `<div><span class="sd">${r.seed}</span>${tl(r.id, true)}<span class="s note">${r.w}-${r.l}-${r.t}</span></div>` : `<div class="note"><span class="sd"></span>TBD</div>`;
  return `<div class="mt ${fin ? "fin" : ""}">${rows.map(line).join("")}<div class="tag2">${label}</div></div>`;
}
function bracketGrid(d) {
  const S = seedsOf(d), N = d.playoffTeams, [w9, w10] = poDates(d);
  const host = (r) => r ? club(team(r.id).clubId).name : "higher seed";
  const champ = `<div class="champ"><div class="lab" style="color:var(--y);margin-bottom:10px">${esc(D.season)} champion</div><img src="brand/mark.svg" alt="" width="72" height="72" style="display:block;margin:2px auto 8px"><b>${esc(divName(d))}</b><span style="color:#C9D3E6;font-size:13px">Decided ${esc(day(w10))}</span></div>`;
  const cols = N >= 4
    ? [{ name: "Semifinals", items: [pbox([S[0], S[3]], `1 vs 4 · ${esc(day(w9))} · at ${esc(host(S[0]))}`), pbox([S[1], S[2]], `2 vs 3 · ${esc(day(w9))} · at ${esc(host(S[1]))}`)] },
       { name: "Final", items: [pbox([null, null], `Winner of semifinal 1 vs semifinal 2 · ${esc(day(w10))} · higher seed hosts`, true)] },
       { name: "Champion", items: [champ] }]
    : [{ name: "Final", items: [pbox([S[0], S[1]], `1 vs 2 · ${esc(day(w9))} · at ${esc(host(S[0]))}`, true)] }, { name: "Champion", items: [champ] }];
  return `<div class="scroll"><div class="brk" style="--n:${cols.length}"><div class="bh">${cols.map((c) => `<div class="lab" style="margin:0">${c.name}</div>`).join("")}</div><div class="bb">${cols.map((c) => `<div class="rnd">${c.items.map((x) => `<div class="slot">${x}</div>`).join("")}</div>`).join("")}</div></div></div>`;
}
V.playoffs = () => {
  const d = dv(), S = seedsOf(d), N = d.playoffTeams, [w9, w10] = poDates(d);
  const pairs = N >= 4 ? [[S[0], S[3]], [S[1], S[2]]] : [[S[0], S[1]]];
  const ins = S.filter((r) => r.mk === "x"), out = S.filter((r) => r.mk === "e"), bub = S.filter((r) => !r.mk);
  const views = `<div class="chips" style="margin:18px 0"><span class="note" style="align-self:center;margin-right:4px">View</span>${[["bracket", "Bracket"], ["list", "List"], ["table", "Table"]].map(([k, l]) => `<button data-pv="${k}" class="${PV === k ? "on" : ""}">${l}</button>`).join("")}</div>`;
  let body;
  if (PV === "list") body = `<div class="pic"><div class="card"><h3>Seeds</h3>${S.map((r, k) => `<div class="seed" style="${k === N - 1 ? "border-bottom:2px dashed #D9B23A" : ""}"><b class="sn">${k + 1}</b>${tl(r.id, true)}${r.mk ? `<span class="cl ${MK[r.mk][1]}">${MK[r.mk][0]}</span>` : ""}<span class="note" style="margin-left:auto">${r.w}-${r.l}-${r.t}</span></div>`).join("")}
      <div class="lab" style="margin-top:18px">Projected ${N >= 4 ? "semifinals" : "final"}</div>${pairs.map(([a, b]) => `<p style="margin:6px 0;color:var(--tx)"><b>${esc(team(a.id).name)}</b> <span class="note">(host)</span> vs ${esc(team(b.id).name)}</p>`).join("")}</div></div>
      <div class="g3" style="margin-top:20px"><div class="card"><h3>In</h3><p>${ins.map((r) => esc(team(r.id).name)).join(", ") || "Nobody has clinched yet"}</p></div><div class="card"><h3>On the bubble</h3><p>${bub.map((r) => esc(team(r.id).name)).join(", ") || "Nobody: every spot is decided"}</p></div><div class="card"><h3>Eliminated</h3><p>${out.map((r) => esc(team(r.id).name)).join(", ") || "Nobody yet"}</p></div></div>`;
  else if (PV === "table") body = `<div class="tw"><table class="stk"><thead><tr><th>Seed</th><th class="l">Team</th>${th("W-L-T", "wlt")}${th("PF", "pf")}${th("Strokes", "strokes")}<th class="l">Status</th><th class="l">${N >= 4 ? "Semifinal" : "Final"}</th><th class="l">Played at</th></tr></thead><tbody>${S.map((r, k) => {
      const pr = pairs.find((p) => p.some((x) => x.id === r.id)), opp = pr && pr.find((x) => x.id !== r.id), home = pr && pr[0].id === r.id;
      return `<tr class="${k === N - 1 ? "cut" : ""}"><td><b>${k + 1}</b></td><td class="l">${tl(r.id, true)}</td><td>${r.w}-${r.l}-${r.t}</td><td>${fmt(r.pf)}</td><td>${r.str || "–"}</td><td class="l">${r.mk ? `<span class="cl ${MK[r.mk][1]}">${MK[r.mk][0]}</span>` : k < N ? '<span class="pill y">In for now</span>' : '<span class="pill">Out for now</span>'}</td><td class="l">${opp ? `${home ? "vs" : "@"} ${esc(team(opp.id).name)}` : "–"}</td><td class="l note">${opp ? esc(club(team((home ? r : opp).id).clubId).name) : "–"}</td></tr>`;
    }).join("")}</tbody></table></div>`;
  else body = bracketGrid(d);
  return ph(divLab(), "Standings &amp; playoffs", `Playoffs are weeks 9 and 10: ${esc(day(w9))} and ${esc(day(w10))}.`, stTabs("playoffs")) +
    `<div class="pg"><div class="warn">If the season ended today. Top ${N} make it; higher seed hosts at its club (<a href="#rulebook-11-3">Rulebook 11.3</a>). <span class="cl x">✓ Clinched</span> a playoff spot · <span class="cl e">Eliminated</span> can't catch the cut.</div>${views}${body}</div>`;
};
V["playoffs-how"] = () => {
  const d = dv(), [w9, w10] = poDates(d), c = (n, h, b) => `<div class="card"><div class="lab">Step ${n}</div><h3>${h}</h3><p>${b}</p></div>`;
  return ph(divLab(), "Standings &amp; playoffs", "", stTabs("playoffs-how")) + `<div class="pg"><div class="g2">
  ${c(1, "Qualify", `The top ${d.playoffTeams} teams in ${esc(divName(d))} make the playoffs. Standings rank by match wins, then total match points, then head-to-head, then combined strokes across the season (11.1–11.2).`)}
  ${c(2, "Seeding and home course", `The higher seed is the home team and hosts at its club, unless the league sets a neutral site (11.3). ${d.playoffTeams >= 4 ? "1 hosts 4 and 2 hosts 3 in the semifinals; the higher remaining seed hosts the final." : "1 hosts 2 in the final."}`)}
  ${c(3, "Dates", `Week 9 (${esc(day(w9))}) and week 10 (${esc(day(w10))}), same day and tee times as the regular season.`)}
  ${c(4, "Lineups", "Same as the regular season: the lower seed (away) submits its 4 pairings first, then the higher seed sets its pairings and picks who plays who (5.7, 11.4).")}
  ${c(5, "Ties", "Tiebreaker #1 is lower combined strokes, #2 is more overall-stroke points. Still tied: a sudden-death scramble hole. Each captain picks a pairing for each hole, a different one each hole until all 4 have played; the away team names its pairing first (11.5).")}
  ${c(6, "Scoring", `Gross only, same format: ${d.holes === 18 ? "12 points (Front 9, Back 9 and Overall per pairing)" : "8 points (match play and Overall per pairing)"}. Halved holes are dead. Weather cutoffs still apply: official after ${d.holes === 9 ? 7 : 9} holes.`)}</div>
  <p class="note" style="margin-top:16px">Summaries of the Cross Club Golf Rulebook v1. The official wording governs.</p></div>`;
};

let PSORT = "pts";
const PS = { pts: ["Points", (a, b) => b.pts - a.pts], pct: ["Points %", (a, b) => b.pts / b.max - a.pts / a.max], par: ["Scoring", (a, b) => a.toPar / a.holes - b.toPar / b.holes], bir: ["Birdies", (a, b) => b.birdies / b.gp - a.birdies / a.gp], drv: ["Drives used", (a, b) => b.dUsed / (b.dTot || 1) - a.dUsed / (a.dTot || 1)] };
V.players = () => {
  const d = dv(), S = stats(d.id), seg = SEG.players;
  let body;
  if (seg === "players") {
    const rows = S.players.slice().sort(PS[PSORT][1]);
    body = `<div class="chips" style="margin-bottom:14px">${Object.entries(PS).map(([k, [l]]) => `<button data-psort="${k}" class="${PSORT === k ? "on" : ""}">Sort: ${l}</button>`).join("")}</div>
    <div class="tw"><table class="stk"><thead><tr><th class="l">Player</th><th class="l">Team</th>${th("GP", "gp")}${th("W-L-T", "wlt")}${th("Pts", "pts")}${th("Pts %", "ptspct")}${th("To par / 9", "topar")}${th("Birdies", "birdies")}${th("Drives used", "drives")}${th("Partners", "partners")}${th("GHIN", "ghin")}${th("SLR", "slr")}</tr></thead><tbody>
    ${rows.map((p, i) => { const x = pl(p.id); return `<tr><td class="l"><div class="tc"><span class="rk">${i + 1}</span>${pll(p.id)}</div></td><td class="l">${tl(x.teamId, true)}</td><td>${p.gp}</td><td>${p.w}-${p.l}-${p.t}</td><td><b>${fmt(p.pts)}</b></td><td>${pct(p.pts, p.max)}</td><td>${relf((p.toPar / p.holes) * 9)}</td><td>${p.birdies}</td><td>${p.dTot ? pct(p.dUsed, p.dTot) : "–"}</td><td>${Object.keys(p.partners).length}</td><td>${x.idx.toFixed(1)}</td><td>${x.slr.toFixed(1)}</td></tr>`; }).join("")}</tbody></table></div>`;
  } else if (seg === "clubs") {
    const C = {};
    D.teams.forEach((t) => (C[t.clubId] ||= { id: t.clubId, teams: 0, w: 0, l: 0, t: 0, pf: 0, max: 0, home: [0, 0], away: [0, 0] }).teams++);
    scored(null).forEach(({ m, r }) => {
      [[m.home, r.homePoints, "HOME", "home"], [m.away, r.awayPoints, "AWAY", "away"]].forEach(([tid, pts, me, where]) => {
        const c = C[team(tid).clubId]; c.pf += pts; c.max += r.maxPoints;
        if (r.winner === me) { c.w++; c[where][0]++; } else if (r.winner === "TIE") c.t++; else { c.l++; c[where][1]++; }
      });
    });
    const rows = Object.values(C).sort((x, y) => y.pf / (y.max || 1) - x.pf / (x.max || 1));
    body = `<p class="note" style="margin:0 0 12px">Club pride, every division counted: how each club's teams have done this season. Ranked by share of points won.</p><div class="tw"><table class="stk"><thead><tr><th class="l">Club</th><th>Type</th><th>Teams</th>${th("W-L-T", "wlt")}<th>Points</th>${th("Pts %", "ptspct")}<th>Home W-L</th><th>Away W-L</th></tr></thead><tbody>
    ${rows.map((c, i) => `<tr><td class="l"><div class="tc"><span class="rk">${i + 1}</span>${bd(c.id, "sm")}<span>${esc(club(c.id).name)}</span></div></td><td>${esc(TRACK[club(c.id).track])}</td><td>${c.teams}</td><td>${c.w}-${c.l}-${c.t}</td><td><b>${fmt(c.pf)}</b></td><td>${pct(c.pf, c.max)}</td><td>${c.home[0]}-${c.home[1]}</td><td>${c.away[0]}-${c.away[1]}</td></tr>`).join("")}</tbody></table></div>`;
  } else {
    const rows = S.pairs.slice().sort((a, b) => b.pts - a.pts || a.toPar / a.holes - b.toPar / b.holes);
    body = `<div class="tw"><table class="stk"><thead><tr><th class="l">Pairing</th><th class="l">Team</th>${th("GP", "gp")}${th("W-L-T", "wlt")}${th("Pts", "pts")}${th("Pts %", "ptspct")}${th("To par / 9", "topar")}${th("Best / 9", "best")}${th("Birdies", "birdies")}${th("Comb. GHIN", "combined")}</tr></thead><tbody>
    ${rows.map((q, i) => `<tr><td class="l"><div class="tc"><span class="rk">${i + 1}</span><span style="display:flex">${q.ids.map((x) => av(x)).join("")}</span><span>${q.ids.map((x) => `<a href="#player-${x}" style="color:var(--tx);font-weight:600">${esc(pname(x))}</a>`).join(" &amp; ")}</span></div></td><td class="l">${tl(q.teamId, true)}</td><td>${q.gp}</td><td><b>${q.w}-${q.l}-${q.t}</b></td><td><b>${fmt(q.pts)}</b></td><td>${pct(q.pts, q.max)}</td><td>${relf((q.toPar / q.holes) * 9)}</td><td>${q.best == null ? "–" : relf(q.best)}</td><td>${q.birdies}</td><td>${q.ids.reduce((a, x) => a + pl(x).idx, 0).toFixed(1)}</td></tr>`).join("")}</tbody></table></div>`;
  }
  return ph(divLab(), "Players &amp; partners", "From every submitted scorecard. Tap the ? on any column for what it means.") + `<div class="pg">${segBtns("players", seg, [["players", "Players"], ["partners", "Partner combos"], ["clubs", "Club leaderboard"]])}${body}</div>`;
};
V.partners = () => { SEG.players = "partners"; return V.players(); };
const pStats = (pid) => {
  const p = pl(pid), t = team(p.teamId), d = div(t.divisionId), S = stats(d.id), s = S.P[pid], log = (S.log[pid] || []).sort((a, b) => a.m.teeTime.localeCompare(b.m.teeTime));
  const partners = s ? Object.values(s.partners).sort((a, b) => b.gp - a.gp || b.pts - a.pts) : [];
  return `${s ? `<div class="strip" style="margin-top:0"><div><small>Matches${tip("gp")}</small><b class="d">${s.gp}</b></div><div><small>Record${tip("wlt")}</small><b class="d">${s.w}-${s.l}-${s.t}</b></div><div><small>Points${tip("pts")}</small><b class="d">${fmt(s.pts)}</b></div><div><small>Points %${tip("ptspct")}</small><b class="d">${pct(s.pts, s.max)}</b></div><div><small>To par / 9${tip("topar")}</small><b class="d">${relf((s.toPar / s.holes) * 9)}</b></div><div><small>Birdies${tip("birdies")}</small><b class="d">${s.birdies}</b></div><div><small>Drives used${tip("drives")}</small><b class="d">${s.dTot ? pct(s.dUsed, s.dTot) : "–"}</b></div></div>
  <div class="g2" style="margin-top:22px"><div class="card"><h3>Partners</h3><div class="scroll"><table><thead><tr><th class="l">Partner</th>${th("GP", "gp")}${th("W-L-T", "wlt")}${th("Pts %", "ptspct")}${th("To par / 9", "topar")}</tr></thead><tbody>${partners.map((q) => `<tr><td class="l">${pll(q.id)}</td><td>${q.gp}</td><td>${q.w}-${q.l}-${q.t}</td><td><b>${pct(q.pts, q.max)}</b></td><td>${relf((q.toPar / q.holes) * 9)}</td></tr>`).join("")}</tbody></table></div></div>
  <div class="card"><h3>Round log</h3><div class="scroll"><table><thead><tr><th class="l">Week</th><th class="l">With</th><th class="l">Against</th><th>Strokes</th>${th("Pts", "pts")}</tr></thead><tbody>${log.map((x) => `<tr><td class="l"><a href="#pairing-${x.m.id}-${x.n}">Wk ${x.m.week} · M${x.n}</a></td><td class="l">${esc(last(x.mate))}</td><td class="l">${esc(pairName(x.opp))}</td><td>${x.strokes ?? "–"}</td><td class="${x.pts > x.op ? "W" : x.pts < x.op ? "L" : ""}">${fmt(x.pts)}–${fmt(x.op)}</td></tr>`).join("")}</tbody></table></div></div></div>` : `<div class="warn">No rounds yet this season.</div>`}`;
};
V.player = (pid) => {
  const p = pl(pid); if (!p) return notFound();
  const t = team(p.teamId), d = div(t.divisionId), c = club(t.clubId), S = stats(d.id), s = S.P[pid], log = (S.log[pid] || []).sort((a, b) => a.m.teeTime.localeCompare(b.m.teeTime));
  const partners = s ? Object.values(s.partners).sort((a, b) => b.gp - a.gp || b.pts - a.pts) : [];
  return `<div class="dhero" style="display:flex;gap:22px;align-items:center;flex-wrap:wrap">${av(pid, "lg")}<div><p class="lab">${esc(divName(d))} · ${esc(c.name)}</p><h1>${esc(p.name)}</h1><p><a href="#team-${t.id}" style="color:#fff;font-weight:700">${esc(t.name)}</a> · GHIN ${bioOf(pid).ghinLinked ? fmt(effIdx(p)) : "not connected"} · SLR ${p.slr.toFixed(1)}</p></div></div>
  <div class="pg">${pid === meId() && role !== "guest" ? `<div class="warn mel" style="margin-bottom:16px">This is your public player page. <a href="#me">Edit your profile →</a></div>` : ""}<div class="g2 meg" style="margin-bottom:20px"><div>${aboutCard(pid)}</div>${ghinCard(pid)}</div>${pStats(pid)}</div>`;
};

// ---------- player bio (editable) + GHIN connection ----------
const QUOTES = ["Fairways and greens. Mostly greens.", "Will lay up when it counts.", "Best putter on the team. Ask anyone.", "Here for the 19th hole.", "Drives for show, scrambles for dough.", "Never met a bunker I liked.", "Reads greens better than emails.", "One good shot keeps me coming back."];
const TOWNS = ["Manalapan", "Freehold", "Colts Neck", "Howell", "Marlboro", "Holmdel", "Red Bank", "Middletown", "Englishtown", "Millstone", "Jackson", "Wall"];
const hsh = (x) => [...x].reduce((a, ch) => (a * 31 + ch.charCodeAt(0)) >>> 0, 7);
const bioOf = (pid) => {
  const p = pl(pid), h = hsh(pid), idx = p.idx;
  const base = { quote: QUOTES[h % QUOTES.length], town: TOWNS[(h >>> 3) % TOWNS.length], since: String(1994 + ((h >>> 5) % 25)), fav: D.clubs[(h >>> 7) % D.clubs.length].name, tees: idx < 10 ? "Blue" : idx < 20 ? "White" : "Gold", avail: ["Weeknights", "Weekends", "Either"][(h >>> 9) % 3], email: "", phone: "",
    ghinLinked: effSt(p) !== "PENDING", ghinNum: p.ghin };
  return { ...base, ...(PROF[pid] || {}), ...(MED && MED._pid === pid ? MED : {}) };
};
const GSTL = { VERIFIED: ["Verified by the league", "g"], CAPTAIN_VERIFIED: ["Captain verified", "y"], PENDING: ["Pending league check", "y"] };
const aboutCard = (pid, { edit } = {}) => {
  const b = bioOf(pid), p = pl(pid), t = team(p.teamId);
  const facts = [["Hometown", `${b.town}, NJ`], ["Playing since", b.since], ["Favorite course", b.fav], ["Usual tees", b.tees], ["Prefers", b.avail]];
  return `<section class="about" aria-label="About ${esc(p.name)}"><div class="ah">${av(pid, "md")}<div><h3>About ${esc(p.name.split(" ")[0])}</h3><div class="sub">${bd(t.clubId, "sm")} ${esc(t.name)}</div></div>${edit ? `<button class="btn o sm ed" data-seg="me" data-v="edit">✎ Edit profile</button>` : ""}</div>
    ${b.quote ? `<blockquote>“${esc(b.quote)}”</blockquote>` : ""}<div class="facts">${facts.map(([l, v]) => `<div><small>${l}</small><b title="${esc(v)}">${esc(v)}</b></div>`).join("")}</div></section>`;
};
const ghinCard = (pid, { own } = {}) => {
  const p = pl(pid), b = bioOf(pid), t = team(p.teamId), d = div(t.divisionId);
  if (!b.ghinLinked) {
    if (!own) return `<section class="card gcard"><h3>GHIN</h3><p class="note" style="margin:0">${esc(p.name.split(" ")[0])} hasn't connected a GHIN number yet. They can't be put in a lineup until it's connected and checked (Rulebook <a href="#rulebook-12.1">12.1</a>).</p></section>`;
    return `<section class="card gcard"><div class="gch"><h3 style="margin:0">Connect your GHIN</h3><span class="pill r">Not connected</span></div>
      <p class="note">Your GHIN Handicap Index sets your division. Connect it once and it updates here every time GHIN revises it (1st and 15th of the month). You can't be put in a lineup until it's connected.</p>
      <div class="gform"><label class="mf"><span>GHIN number</span><input class="fi" id="ghinNum" inputmode="numeric" maxlength="10" placeholder="e.g. 4103886" value="${esc(b.ghinNum || "")}"></label><label class="mf"><span>Last name</span><input class="fi" id="ghinLast" value="${esc(p.name.split(" ").slice(-1)[0])}"></label></div>
      <div class="gcta" style="margin:12px 0 0"><button class="btn" data-ghin-connect>Connect GHIN</button><a class="lnk" href="https://www.ghin.com/" target="_blank" rel="noopener">Don't know your number? Look it up on GHIN →</a></div>
      <p class="note" style="margin:12px 0 0;font-size:12.5px">Demo: no real GHIN lookup happens here. The live site would connect through GHIN's official sign-in.</p></section>`;
  }
  const h = effHist(p), last = h[h.length - 1], st = GSTL[effSt(p)] || GSTL.PENDING, idx = effIdx(p);
  const yr = h.filter((x) => +new Date(x[0]) >= +new Date(last[0]) - 365 * 864e5), low = Math.min(...yr.map((x) => x[1]));
  const fits = idx >= d.indivFloor && idx <= d.indivCap;
  return `<section class="card gcard"><div class="gch"><h3 style="margin:0">GHIN${tip("ghin")}</h3><span class="pill ${st[1]}">${st[0]}</span></div>
    <div class="gtop"><div class="gbig"><small>Handicap Index</small><b>${fmt(idx)}</b></div>
      <dl class="medl gdl"><div><dt>GHIN number</dt><dd>${esc(b.ghinNum || p.ghin)}</dd></div><div><dt>Last revision</dt><dd>${esc(day(last[0] + "T12:00:00", { month: "short", day: "numeric", year: "numeric" }))}</dd></div><div><dt>Low index (12 mo)</dt><dd>${fmt(low)}</dd></div><div><dt>Division range</dt><dd>${d.indivFloor}–${d.indivCap} ${fits ? '<span class="pill g">In range</span>' : '<span class="pill r">Out of range</span>'}</dd></div></dl></div>
    <div class="gchart">${ghinChart(p)}</div>
    ${own ? `<div class="gcta" style="margin:10px 0 0"><button class="btn o sm" data-ghin-refresh>Refresh from GHIN</button><button class="btn o sm" data-ghin-off>Disconnect</button></div><p class="note" style="margin:10px 0 0;font-size:12.5px">${effSt(p) === "PENDING" ? "Connected. The league checks new GHIN numbers before your first lineup, usually within a day." : "Your index updates automatically when GHIN revises it."}</p>` : ""}</section>`;
};
const medit = (pid) => {
  const b = bioOf(pid), p = pl(pid), cur = { ...(PROF[pid] || {}), ...(MED || {}) };
  const f = (k, l, ph, ty = "text") => `<label class="mf"><span>${l}</span><input class="fi" type="${ty}" data-pf="${k}" value="${esc(String(b[k] ?? ""))}" placeholder="${esc(ph)}"></label>`;
  const s = (k, l, opts) => `<label class="mf"><span>${l}</span><select class="fi" data-pf="${k}">${opts.map((o) => `<option${String(b[k]) === o ? " selected" : ""}>${esc(o)}</option>`).join("")}</select></label>`;
  const years = []; for (let y = 2026; y >= 1970; y--) years.push(String(y));
  return `<div class="melay"><div>
    <div class="card"><h3 style="margin-top:0">Photo</h3><div class="phrow">${av(pid, "lg")}<div><div class="gcta" style="margin:0"><label class="btn o sm" style="cursor:pointer">Upload a photo<input type="file" accept="image/*" data-pf-photo hidden></label>${cur.photo ? '<button class="btn o sm" data-pf-nophoto>Remove photo</button>' : ""}</div>
      <p class="note" style="margin:10px 0 6px">No photo? Pick a colour for your initials.</p><div class="sws">${AVC.map((c) => `<button class="swb${(cur.color || "") === c && !cur.photo ? " on" : ""}" data-pf-color="${c}" style="background:${c}" aria-label="Colour ${c}"></button>`).join("")}</div></div></div></div>
    <div class="card" style="margin-top:16px"><h3 style="margin-top:0">About you</h3><div class="mgrid">
      <label class="mf full"><span>Something about you</span><textarea class="fi" rows="2" maxlength="120" data-pf="quote" placeholder="Drives for show, scrambles for dough.">${esc(b.quote || "")}</textarea></label>
      ${f("town", "Hometown (NJ)", "Manalapan")}${s("since", "Playing since", years)}
      ${s("fav", "Favorite course", D.clubs.map((c) => c.name))}${s("tees", "Usual tees", ["Black", "Blue", "White", "Gold", "Red"])}
      ${s("avail", "Prefers to play", ["Weeknights", "Weekends", "Either"])}<span></span>
      ${f("email", 'Email <span class="priv">· private</span>', "you@email.com", "email")}${f("phone", 'Phone <span class="priv">· private</span>', "(732) 555-0100", "tel")}
    </div><div class="gcta" style="margin:16px 0 0"><button class="btn" data-pf-save>Save profile</button><button class="btn o" data-pf-undo>Undo changes</button><a class="lnk" href="#player-${pid}" style="margin-left:auto">View my public page →</a></div>
    <p class="note" style="margin:10px 0 0;font-size:12.5px">Email and phone are only shown to your captain and the league. Demo: changes save on this device only.</p></div></div>
    <div><div class="lab" style="margin:4px 2px 8px">Preview · what other players see</div><div id="mepv">${aboutCard(pid)}</div></div></div>`;
};
const mePv = () => { const el = document.getElementById("mepv"); if (el && MED) el.innerHTML = aboutCard(MED._pid); document.querySelectorAll(".phrow .av").forEach((x) => (x.outerHTML = av(MED._pid, "lg"))); };
document.addEventListener("input", (e) => { const k = e.target.dataset?.pf; if (!k) return; MED = MED || { _pid: meId() }; MED[k] = e.target.value; mePv(); });
document.addEventListener("change", (e) => {
  const k = e.target.dataset?.pf; if (k) { MED = MED || { _pid: meId() }; MED[k] = e.target.value; mePv(); return; }
  if (e.target.matches("[data-pf-photo]")) { const f = e.target.files?.[0]; if (!f) return; const img = new Image(); img.onload = () => { const c = document.createElement("canvas"), z = 200, r = Math.max(z / img.width, z / img.height); c.width = c.height = z; c.getContext("2d").drawImage(img, (z - img.width * r) / 2, (z - img.height * r) / 2, img.width * r, img.height * r); MED = MED || { _pid: meId() }; MED.photo = c.toDataURL("image/jpeg", 0.82); URL.revokeObjectURL(img.src); keepScroll(render); }; img.src = URL.createObjectURL(f); }
});
app.addEventListener("click", (e) => {
  const t = e.target.closest("[data-pf-color],[data-pf-nophoto],[data-pf-save],[data-pf-undo],[data-ghin-connect],[data-ghin-refresh],[data-ghin-off]"); if (!t) return;
  const pid = meId(), keep = (o) => { PROF[pid] = { ...(PROF[pid] || {}), ...o }; store("ccg3-prof", PROF); };
  if (t.dataset.pfColor) { MED = MED || { _pid: pid }; MED.color = t.dataset.pfColor; MED.photo = ""; keepScroll(render); }
  else if (t.hasAttribute("data-pf-nophoto")) { MED = MED || { _pid: pid }; MED.photo = ""; keepScroll(render); }
  else if (t.hasAttribute("data-pf-save")) { if (MED) { const { _pid, ...rest } = MED; keep(rest); } MED = null; SEG.me = "overview"; toast("Profile saved"); render(); scrollTo(0, 0); }
  else if (t.hasAttribute("data-pf-undo")) { MED = null; keepScroll(render); }
  else if (t.hasAttribute("data-ghin-connect")) {
    const n = (document.getElementById("ghinNum")?.value || "").replace(/\D/g, ""), last = (document.getElementById("ghinLast")?.value || "").trim();
    if (n.length < 6) { toast("Enter your GHIN number (6 to 8 digits)"); return; } if (!last) { toast("Enter your last name as it shows on GHIN"); return; }
    t.disabled = true; t.textContent = "Checking GHIN…"; setTimeout(() => { keep({ ghinLinked: true, ghinNum: n }); toast("GHIN connected"); keepScroll(render); }, 900);
  } else if (t.hasAttribute("data-ghin-refresh")) { const h = effHist(pl(pid)); toast(`Up to date. Last GHIN revision ${day(h[h.length - 1][0] + "T12:00:00")}.`); }
  else if (t.hasAttribute("data-ghin-off")) { keep({ ghinLinked: false }); toast("GHIN disconnected"); keepScroll(render); }
});

// ---------- my profile (player view) ----------
const meId = () => { const saved = load(LS.me, null); if (saved && pl(saved)) return saved; const t2 = D.players.filter((p) => p.teamId === "team-2"); return (t2.find((p) => p.name !== team("team-2").captain) || D.players[0]).id; };
V.me = () => {
  const pid = meId(), p = pl(pid), t = team(p.teamId), d = div(t.divisionId), c = club(t.clubId), co = courseOfClub(c.id);
  const st = standings(d.id), mine = st.find((x) => x.id === t.id), S = stats(d.id), s = S.P[pid];
  const ms = D.matches.filter((m) => m.home === t.id || m.away === t.id).sort(by("teeTime"));
  const next = ms.find((m) => !isDone(m) && !isLive(m) && m.status !== "CANCELLED"), live = ms.find(isLive), rest = ms.filter((m) => !isDone(m) && m !== next);
  const slot = (m) => { const side = m.home === t.id ? "home" : "away", row = (m.lineup || []).find((r) => (r[side] || []).includes(pid)); return row ? { n: row.n, mate: row[side].find((x) => x !== pid), opp: row[side === "home" ? "away" : "home"] } : null; };
  const nx = next && slot(next), lv = live && slot(live);
  const opts = D.teams.map((tt) => `<optgroup label="${esc(tt.name)}">${D.players.filter((x) => x.teamId === tt.id).map((x) => `<option value="${x.id}" ${x.id === pid ? "selected" : ""}>${esc(x.name)}</option>`).join("")}</optgroup>`).join("");
  const nextCard = next ? `<div class="card mecard"><p class="lab" style="margin:0">Your next match · Week ${next.week}</p><h3 style="margin:4px 0 2px">${next.home === t.id ? "vs" : "@"} ${esc(team(next.home === t.id ? next.away : next.home).name)}</h3>
    <p class="note" style="margin:0 0 12px">${esc(day(next.teeTime, { weekday: "long", month: "long", day: "numeric" }))} · ${esc(time(next.teeTime))} · ${esc(clubOfCourse(next.courseId).name)} · ${next.home === t.id ? "home" : "away"} · ${d.holes} holes</p>
    ${nx ? `<div class="mepair"><div><small>Your pairing</small><b>Match ${nx.n}</b></div><div><small>Partner</small><b>${pll(nx.mate)}</b></div><div><small>Against</small><b>${esc(pairName(nx.opp || []))}</b></div></div>` : `<div class="warn" style="margin:0">Pairings aren't posted yet. Your captain, ${esc(t.captain)}, sets them before lineup lock (24 hours before tee time).</div>`}
    <div class="gcta" style="margin:14px 0 0"><a class="btn" href="#match-${next.id}">Match preview</a><a class="btn o" href="#team-${t.id}">Home course guide</a></div></div>` : `<div class="card mecard"><p class="lab" style="margin:0">Your next match</p><h3 style="margin:4px 0">Regular season complete</h3><p class="note" style="margin:0"><a href="#playoffs">See the playoff grid →</a></p></div>`;
  const acct = [["Team", `<a href="#team-${t.id}">${esc(t.name)}</a>`], ["Captain", esc(t.captain)], ["Division", esc(divFull(d))], ["Home course", `${esc(c.name)} · par ${co.holes.reduce((a, h) => a + h.par, 0)}`], ["GHIN index", bioOf(pid).ghinLinked ? `${fmt(effIdx(p))} <span class="pill ${(GSTL[effSt(p)] || GSTL.PENDING)[1]}">${effSt(p) === "VERIFIED" ? "Verified" : "Pending"}</span>` : '<span class="pill r">Not connected</span>'], ["Season dues", '$100 <span class="pill g">Paid</span>']];
  const seg = SEG.me === "edit" ? "edit" : "overview"; if (MED && MED._pid !== pid) MED = null;
  const hero = `<div class="dhero mehero"><div class="meh">${av(pid, "lg")}<div><p class="lab">My profile · ${esc(divName(d))}</p><h1>${esc(p.name)}</h1><p><a href="#team-${t.id}" style="color:#fff;font-weight:700">${esc(t.name)}</a> · ${esc(c.name)} · #${mine.rank} in the division (${mine.w}-${mine.l}-${mine.t})</p></div></div>
    <label class="mesw"><span>Demo: signed in as</span><select id="meSel" aria-label="Choose which player to view as">${opts}</select></label></div>`;
  if (seg === "edit") return hero + `<div class="pg">${segBtns("me", seg, [["overview", "Overview"], ["edit", "Edit profile"]])}${medit(pid)}</div>`;
  return hero + `<div class="pg">${segBtns("me", seg, [["overview", "Overview"], ["edit", "Edit profile"]])}
    ${live ? `<a class="warn mel" href="#match-${live.id}"><b>● Your team is on the course now.</b> ${lv ? `You're in Match ${lv.n} with ${esc(pname(lv.mate))}.` : ""} Follow it live →</a>` : ""}
    <div class="g2 meg">${nextCard}
    <div class="card"><h3>My details</h3><dl class="medl">${acct.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join("")}</dl></div></div>
    <div class="g2 meg" style="margin-top:20px"><div>${aboutCard(pid, { edit: true })}</div>${ghinCard(pid, { own: true })}</div>
    <h2 style="margin:26px 0 12px">My season</h2>${pStats(pid)}
    <h2 style="margin:26px 0 12px">Team schedule</h2>${rest.length ? rest.map((m) => `<div class="lday"><div class="lab">Week ${m.week} · ${esc(day(m.teeTime, { weekday: "long", month: "long", day: "numeric" }))} · ${m.home === t.id ? "home" : "away"}${slot(m) ? ` · you're in Match ${slot(m).n}` : ""}</div>${lrow(m)}</div>`).join("") : '<p class="note">No more regular-season matches.</p>'}
    <p class="note" style="margin-top:14px"><a href="#team-${t.id}">Full team page, roster and results →</a></p>
  </div>`;
};
document.addEventListener("change", (e) => { if (e.target.id === "meSel") { store(LS.me, e.target.value); MED = null; render(); } });

V.teams = () => {
  const d = dv(), st = standings(d.id);
  return ph(divLab(), "Teams &amp; home courses", `Every team in ${esc(divName(d))}, with the club it represents. Open a team for its home course: photos, full scorecard and hole guide.`) +
  `<div class="pg"><div class="ccards">${st.map((s) => { const t = team(s.id), c = club(t.clubId), co = courseOfClub(c.id); return `<a class="ccard" href="#team-${t.id}"><div class="im" style="background-image:url('${esc(clubPhoto(c).src)}')" title="${esc(repCap(c, clubPhoto(c)))}"><span class="pill y">#${s.rank}</span></div><div class="bt"><span style="display:flex;gap:10px;align-items:center">${bd(c.id)}<b>${esc(t.name)}</b></span><small>${esc(c.name)} · ${esc(c.area)} · par ${co.holes.reduce((a, h) => a + h.par, 0)}</small><small><b style="color:var(--tx)">${s.w}-${s.l}-${s.t}</b> · ${fmt(s.pf)} pts · captain ${esc(t.captain)}</small></div></a>`; }).join("")}</div></div>`;
};
V.team = (tid) => {
  const t = team(tid); if (!t) return notFound();
  const c = club(t.clubId), d = div(t.divisionId), st = standings(d.id).find((x) => x.id === tid), S = stats(d.id);
  const seg = ["course", "overview", "roster", "partners", "schedule"].includes(SEG.team) ? SEG.team : "course";
  const roster = D.players.filter((p) => p.teamId === tid);
  const combos = S.pairs.filter((q) => q.teamId === tid).sort((a, b) => b.gp - a.gp || b.pts - a.pts);
  const ms = D.matches.filter((m) => m.home === tid || m.away === tid).sort(by("teeTime"));
  const played = ms.filter(isDone), next = ms.find((m) => !isDone(m)), lastM = played[played.length - 1];
  let body;
  if (seg === "course") body = courseBlock(c);
  else if (seg === "overview") {
    const top = combos.slice().sort((a, b) => b.pts / (b.max || 1) - a.pts / (a.max || 1) || b.gp - a.gp)[0];
    const res = (m) => { const r = score(m), home = m.home === tid; return r.winner === "TIE" ? "T" : (r.winner === "HOME") === home ? "W" : "L"; };
    let streak = "", sk = 0; for (let k = played.length - 1; k >= 0; k--) { const x = res(played[k]); if (!streak) streak = x; if (x !== streak) break; sk++; }
    body = `<div class="strip" style="margin-top:0"><div><small>Rank</small><b class="d">#${st.rank}</b></div><div><small>Record${tip("wlt")}</small><b class="d">${st.w}-${st.l}-${st.t}</b></div><div><small>Points for${tip("pf")}</small><b class="d">${fmt(st.pf)}</b></div><div><small>Points against</small><b class="d">${fmt(st.pa)}</b></div><div><small>Points %${tip("ptspct")}</small><b class="d">${pct(st.pf, st.max)}</b></div><div><small>Strokes${tip("strokes")}</small><b class="d">${st.str || "–"}</b></div></div>
    <div class="g2" style="margin-top:20px">
      <div class="card"><h3>Season at a glance</h3><div style="display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 10px">${played.map((m) => { const x = res(m); return `<a href="#match-${m.id}" class="pill ${x === "W" ? "g" : x === "L" ? "r" : "y"}" title="Week ${m.week}">${x}</a>`; }).join("") || '<span class="note">No results yet</span>'}</div><p class="note" style="margin:0">${sk ? `Current streak: ${sk} ${streak === "W" ? "win" : streak === "L" ? "loss" : "tie"}${sk > 1 ? (streak === "L" ? "es" : "s") : ""}` : ""}</p></div>
      <div class="card"><h3>Best pairing</h3>${top ? `<p style="margin:4px 0;color:var(--tx)"><b>${top.ids.map((x) => `<a href="#player-${x}">${esc(pname(x))}</a>`).join(" &amp; ")}</b></p><p class="note" style="margin:0">${fmt(top.pts)} of ${fmt(top.max)} points in ${top.gp} match${top.gp === 1 ? "" : "es"} · ${relf(top.toPar / (top.holes || 1) * 9)} per 9</p>` : '<p class="note">No pairings played yet</p>'}</div>
    </div>
    <h2 style="margin:24px 0 10px">Next match</h2>${next ? lrow(next) : '<p class="note">Regular season complete.</p>'}
    <h2 style="margin:24px 0 10px">Last result</h2>${lastM ? lrow(lastM) : '<p class="note">No results yet.</p>'}
    <div class="card" style="margin-top:20px"><h3>Team info</h3><p style="color:var(--tx);margin:4px 0">Captain: <b>${esc(t.captain)}</b> · ${roster.length} players · ${esc(divFull(d))}</p><p class="note" style="margin:0">Home course: ${esc(c.name)}, ${esc(c.town)} · <a href="#" data-seg="team" data-v="course">Course guide →</a></p></div>`;
  } else if (seg === "partners") body = `<p class="note" style="margin:0 0 12px">Every pairing ${esc(t.name)} has sent out, most used first.</p><div class="tw"><table class="stk"><thead><tr><th class="l">Pairing</th>${th("GP", "gp")}${th("W-L-T", "wlt")}${th("Pts", "pts")}${th("Pts %", "ptspct")}${th("To par / 9", "topar")}</tr></thead><tbody>${combos.map((q) => `<tr><td class="l"><div class="tc"><span style="display:flex">${q.ids.map((x) => av(x)).join("")}</span><span>${q.ids.map((x) => `<a href="#player-${x}" style="color:var(--tx);font-weight:600">${esc(pname(x))}</a>`).join(" &amp; ")}</span></div></td><td>${q.gp}</td><td>${q.w}-${q.l}-${q.t}</td><td><b>${fmt(q.pts)}</b></td><td>${pct(q.pts, q.max)}</td><td>${relf(q.toPar / (q.holes || 1) * 9)}</td></tr>`).join("") || '<tr><td class="l note" colspan="6">No pairings played yet</td></tr>'}</tbody></table></div>`;
  else if (seg === "schedule") body = ms.map((m) => `<div class="lday"><div class="lab">Week ${m.week} · ${esc(day(m.teeTime, { weekday: "long", month: "long", day: "numeric" }))} · ${m.home === tid ? "home" : "away"}</div>${lrow(m)}</div>`).join("");
  else body = `<div class="tw"><table class="stk"><thead><tr><th class="l">Player</th>${th("GHIN", "ghin")}${th("SLR", "slr")}${th("GP", "gp")}${th("W-L-T", "wlt")}${th("Pts", "pts")}${th("To par / 9", "topar")}${th("Drives used", "drives")}</tr></thead><tbody>${roster.sort((a, b) => (S.P[b.id]?.pts || 0) - (S.P[a.id]?.pts || 0)).map((p) => { const x = S.P[p.id]; return `<tr><td class="l">${pll(p.id)}${p.name === t.captain ? ' <span class="pill y">C</span>' : ""}</td><td>${fmt(effIdx(p))}</td><td>${fmt(p.slr)}</td><td>${x?.gp || 0}</td><td>${x ? `${x.w}-${x.l}-${x.t}` : "0-0-0"}</td><td><b>${fmt(x?.pts || 0)}</b></td><td>${x && x.holes ? relf(x.toPar / x.holes * 9) : "–"}</td><td>${x && x.dTot ? `${x.dUsed}/${x.dTot}` : "–"}</td></tr>`; }).join("")}</tbody></table></div>`;
  return `<div class="dhero photo" style="background-image:url('${esc(clubPhoto(c).src)}')" title="${esc(repCap(c, clubPhoto(c)))}"><div style="display:flex;gap:18px;align-items:center;flex-wrap:wrap">${bd(c.id, "lg")}<div><p class="lab">${esc(divName(d))} · ${esc(c.area)}</p><h1>${esc(t.name)}</h1><p>${esc(c.name)} · ${esc(c.town)} · captain ${esc(t.captain)}</p></div></div></div>
  <div class="pg">${segBtns("team", seg, [["course", "Home course"], ["overview", "Overview"], ["roster", "Roster stats"], ["partners", "Partners"], ["schedule", "Schedule"]])}${body}</div>`;
};
V.course = (slug) => { const c = D.clubs.find((x) => x.slug === slug); if (!c) return notFound(); const t = D.teams.find((x) => x.clubId === c.id && x.divisionId === DIV) || D.teams.find((x) => x.clubId === c.id); SEG.team = "course"; return t ? V.team(t.id) : notFound(); };

const FAQ = [
  ["Format", "How does a match work?", "<p>Each team sends four two-person scramble pairings. The away captain submits all four first, without seeing the home side. The home captain then decides which home pairing plays which away pairing. The four groups tee off 10 minutes apart.</p>"],
  ["Format", "How are points scored?", "<p>On 18 holes each pairing plays for three points: Front 9 match play, Back 9 match play and the overall low score. That's 12 points a match. On 9 holes it's 9-hole match play plus the overall low score: 8 points a match. Win a segment 1 point, tie 0.5 each.</p>"],
  ["Format", "Is there a handicap?", "<p>No. Every match is played straight up (gross). Your GHIN only decides which division you play in: Scratch (0–10), Advanced (10–20) or Intermediate (20–30).</p>"],
  ["Format", "What happens on a halved hole?", "<p>Nothing. Halved holes are dead and never carry over. There are no skins.</p>"],
  ["Format", "What if we tie as a team?", "<p>Tiebreaker #1 is the lower combined strokes across all four pairings. Tiebreaker #2 is more overall-stroke points. Still tied: a tie in the regular season, a sudden-death scramble hole in the playoffs.</p>"],
  ["On the course", "What does conceding a hole count as?", "<p>A conceded or picked-up hole is lost for match play and counts as double bogey (par + 2) for stroke totals. Every hole is capped at double bogey.</p>"],
  ["On the course", "Do we have to use each player's drives?", "<p>Yes. Each player's tee shot must be used on at least 3 holes per nine. Short of that, the pairing loses the last holes of that nine and those holes count par + 2. Record whose drive was used on the scorecard.</p>"],
  ["On the course", "Breakfast ball?", "<p>One per player on the Hole 1 tee shot only. Calling it makes the first ball dead, and you must play the second even if it's worse.</p>"],
  ["On the course", "What if weather or darkness stops play?", "<p>A 9-hole match is official once every pairing has finished 7 holes. An 18-hole match is official once every pairing has finished 9; it's scored on the first nine, out of 8 points. Otherwise it's postponed or resumed later.</p>"],
  ["Scorecards", "How does live scoring work?", "<p>The home captain opens <a href='#submit'>Live scoring</a> on a phone, picks the match and starting hole, and taps in each hole as the groups finish. Every tap saves on the phone right away and shows up live on the match page for everyone else. When all holes are in, the captain submits the card; the away captain confirms it.</p>"],
  ["Scorecards", "What does starting hole mean?", "<p>Where your first group teed off. Start on 10 and the card runs 10 through 18, then 1 through 9. A 9-hole match plays the nine that contains your starting hole. Front 9 and Back 9 points always mean holes 1–9 and 10–18.</p>"],
  ["Scorecards", "Can I fix a mistake after submitting?", "<p>Yes. Open the match and choose Edit this scorecard, then resubmit. The newest submission counts.</p>"],
  ["GHIN & divisions", "How do club types and divisions work?", "<p>Pick your territory, then your club type (Private or Semi-Private), then your handicap division: Scratch 0–10, Advanced 10–20 or Intermediate 20–30. Your registration GHIN decides your division for the season.</p>"],
  ["GHIN & divisions", "Do I need a GHIN?", "<p>Yes. Every player needs an active GHIN, verified by the league before their first match.</p>"],
  ["Clubs", "How does my club host?", "<p>Host clubs give four consecutive tee times within 40 minutes, keep visitor fees under the track cap, set the division tees, and make the weather call. <a href='#contact'>Contact us</a> to get your club in.</p>"],
];
let FQ = "", FCAT = "All";
V.faq = () => {
  const cats = ["All", ...new Set(FAQ.map((f) => f[0]))];
  const q = FQ.trim().toLowerCase();
  const hits = FAQ.filter((f) => (FCAT === "All" || f[0] === FCAT) && (!q || (f[1] + f[2]).toLowerCase().includes(q)));
  const hl = (s) => (q ? esc(s).replace(new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi"), (x) => `<mark>${x}</mark>`) : esc(s));
  return `<div class="pg" style="max-width:1000px"><div class="hchero"><p class="lab">Help center</p><h1>How can we help?</h1><label class="hcs"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#5D6A85" stroke-width="2"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg><input id="fq" type="search" placeholder="Search: concede, live scoring, GHIN…" value="${esc(FQ)}" aria-label="Search the FAQ"></label></div>
  <div class="chips" style="margin-bottom:12px">${cats.map((c) => `<button data-fcat="${esc(c)}" class="${FCAT === c ? "on" : ""}">${esc(c)}</button>`).join("")}</div>
  ${hits.map((f) => `<div class="hq ${q ? "open" : ""}"><h3><button class="hqb" data-hq aria-expanded="${q ? "true" : "false"}"><span>${hl(f[1])}</span><span class="pill">${esc(f[0])}</span><i></i></button></h3><div class="hqp">${f[2]}</div></div>`).join("") || `<div class="card"><h3>No answer for that yet</h3><p>Try Ask CGL at the bottom right, or ask the league directly.</p><a class="btn" href="#contact">Contact us</a></div>`}
  <div class="card" style="margin-top:24px;border-top:4px solid var(--y)"><h3>Still stuck?</h3><p>Ask CGL (bottom right) or send the league a note.</p><a class="btn" href="#contact">Contact us</a></div></div>`;
};
V.rules = () => `${ph("Format &amp; rules", "How Cross Club Golf works", "The short version. The full rulebook is the source of truth.", `<div class="row8" style="margin-top:14px"><a class="btn" href="#rulebook">Read the full rulebook</a><a class="btn o" href="#rulebook-cheat">Cheat sheet</a></div>`)}<div class="pg" style="max-width:1000px"><div class="g2">
  ${[["Teams & lineups", "Rosters of 10–16 with a captain. Each match: four 2-person scramble pairings a side, teeing off 10 minutes apart. Away submits first (48h before), home assigns matchups (24h before). Late lineups cost 1 team point."], ["Scoring", "Gross only. 18 holes: Front 9, Back 9 and Overall points per pairing (12 a match). 9 holes: 9-hole match play + Overall (8 a match). Halved holes are dead."], ["On the course", "Two-person scramble from the division's tees. Each player's drive used on 3+ holes per nine. One Hole 1 breakfast ball. Double-bogey max; a conceded hole counts double bogey."], ["Weather & darkness", "9-hole: official once every pairing finishes 7 holes. 18-hole: official once every pairing finishes 9 (scored on the first nine, out of 8). Otherwise postponed or resumed."], ["Club types & divisions", "Territory → club type (Private, Semi-Private) → handicap division: Scratch 0–10, Advanced 10–20, Intermediate 20–30. Active, league-verified GHIN required; registration index locked for the season."], ["Host clubs", "Four consecutive tee times within 40 minutes, not before 7:30 AM. Visitor fees capped at $150 a player. Head pro or superintendent makes the weather call."]].map(([h, t]) => `<div class="card"><h3>${h}</h3><p>${t}</p></div>`).join("")}
  </div>
  <div class="card" style="margin-top:20px" id="credits"><h3>Photo credits</h3><p>General golf photos from Wikimedia Commons, used under their Creative Commons licenses and cropped to fit. They are not photos of league clubs. Course drawings on club pages are illustrations until each club sends its own photos.</p>${PHOTOS.map((p) => `<p class="note" style="margin:4px 0"><a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.place)}</a> · ${esc(p.by)} · ${esc(p.lic)}</p>`).join("")}</div></div>`;
// ---------- Rulebook (built from docs/Cross_Club_Golf_Rulebook_v1.md by scripts/build-rulebook.py) ----------
let RBQ = "", RBTAB = "full";
const rbTable = (head, rows) => `<div class="tw"><table class="rbtab"><thead><tr>${head.map((h) => `<th>${h}</th>`).join("")}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => `<td data-l="${esc(String(head[i]).replace(/<[^>]+>/g, ""))}"><div>${c}</div></td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
const RBT = {
  SEASON: () => rbTable(["Spring 2027 pilot", "What it means"], [
    ["Dues", "<b>$100 per player</b>, paid at registration. Away matches add the host club's visitor fee, capped at <b>$150</b> a player (8.2)."],
    ["Regular season", "<b>8 weeks</b>, starting the week of <b>May 3, 2027</b>. One match a week."],
    ["Playoffs", "<b>Weeks 9 and 10</b>: semifinals, then the final (Section 11)."],
    ["Tracks", D.divisions.map((d) => TRACK[d.track]).filter((t, i, a) => a.indexOf(t) === i).join(", ") + ". Same-club teams may play each other when a club enters two teams."],
    ["Territory", esc(D.territory.name) + (D.territory.areas ? ": " + D.territory.areas.map(esc).join(", ") : "")]]),
  DIVISIONS: () => rbTable(["Division", "Handicap band", "Individual cap", "Pairing cap (2 players combined)", "Holes", "Plays"],
    D.divisions.map((d) => [`<b>${esc(divName(d))}</b>`, `${d.indivFloor}–${d.indivCap}`, `≤ ${d.indivCap}`, `≤ ${d.pairingCap}`, d.holes, SLOT[d.slot]])),
  TEES: () => rbTable(["Division", "Men", "Women"], D.divisions.map((d) => [`<b>${esc(divName(d))}</b>`, d.teeRole.M ? `${cap(TEEROLE[d.teeRole.M])} tees` : "–", d.teeRole.F ? `${cap(TEEROLE[d.teeRole.F])} tees` : "–"])) +
    `<p class="note">Each club's page names the actual tee colour for every division.</p>`,
  LINEUPS: () => rbTable(["When", "Who", "What happens"], [
    ["48 hours before tee time", "Away captain", "Submits all 4 pairings. Can't see the home pairings yet."],
    ["24 hours before", "Home captain", "Submits 4 pairings and assigns which plays which (Match 1–4)."],
    ["Lock", "The site", "Match card publishes: matchups, tee times, tees, GHIN and course."],
    ["2 hours before", "League", "Sets the lineup from the roster if a captain still hasn't."],
    ["Late without approval", "Either team", "Loses <b>1 team point</b> from that match."]]),
  FEES: () => rbTable(["Track", "Max visitor fee per visiting player"], [["Public", "<b>$150</b>"], ["Semi-Private", "<b>$150</b>"], ["Private", "<b>$150</b>"]]) +
    `<p class="note">One cap for every track and for 9 or 18 holes: greens fee plus cart. A club may charge less, never more.</p>`,
  FORFEITS: () => rbTable(["Situation", "Result"], [
    ["One pairing forfeits", "Its points go to the opponent: <b>3</b> on 18 holes, <b>2</b> on 9 holes."],
    ["Team can't field 6 players (3 pairings)", "Team forfeit: <b>12–0</b> (18 holes) or <b>8–0</b> (9 holes)."],
    ["No one from a pairing after 20 minutes", "That pairing forfeits (9.3)."],
    ["Two team forfeits", "The team may be removed from the playoffs."],
    ["Host club delay (frost, backed-up tee sheet)", "Never a forfeit. Teams wait."]]),
  PLAYOFFS: () => rbTable(["Division", "Teams in", "Semifinals", "Final"], D.divisions.map((d) => [`<b>${esc(divName(d))}</b>`, `Top ${d.playoffTeams}`, d.playoffTeams >= 4 ? "Week 9: 1 v 4, 2 v 3" : "–", d.playoffTeams >= 4 ? "Week 10" : "Week 9 or 10: 1 v 2"])),
};
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
const rbFill = (h) => h.replace(/<div data-rbt="(\w+)"><\/div>/g, (m, k) => (RBT[k] ? RBT[k]() : ""));
const rbCheat = () => `<div class="card rbcheat"><h2 style="margin-top:0">The rules people look up most</h2>
  ${rbTable(["Topic", "Rule", "See"], [
    ["Format", "Two-person scramble, home vs away, <b>4 pairings a side</b>.", "1.3"],
    ["Scoring", "<b>Gross only.</b> GHIN only decides eligibility.", "4.2"],
    ["Points, 18 holes", "Front 9, Back 9 and Overall per pairing: <b>3 a pairing, 12 a match</b>.", "7.2"],
    ["Points, 9 holes", "9-hole match play + Overall: <b>2 a pairing, 8 a match</b>.", "7.3"],
    ["Halved holes", "Dead. No carry-over, no skins.", "7.1"],
    ["Max score", "<b>Double bogey</b> for stroke totals. Pick up at par + 2.", "6.8"],
    ["Conceded hole", "Lost for match play, counts as double bogey.", "6.9"],
    ["Breakfast ball", "Hole 1 tee shot only, one per player, called first. First ball is dead.", "6.4"],
    ["Minimum drives", "Each player's drive used on 3 holes per nine.", "6.2"],
    ["Gimmes", "Only the opposing pairing can concede a putt.", "6.7"],
    ["Lineups", "Away submits 48h before, home assigns matchups 24h before.", "5.1"],
    ["Team tie", "Lowest combined strokes, then most overall points.", "7.4"],
    ["Weather, 9 holes", "Official once every pairing has 7 holes.", "10.4"],
    ["Weather, 18 holes", "Official once every pairing has 9 holes; scored on 1–9 out of 8.", "10.4"],
    ["Late", "10-minute grace; 20 minutes and the pairing forfeits.", "9.3"],
    ["Playoffs", "Higher seed hosts. Sudden-death hole if still tied.", "11.3"]].map((r) => [r[0], r[1], `<a class="xr" href="#rulebook-${r[2].replace(".", "-")}">${r[2]}</a>`]))}
  <div class="row8" style="margin-top:12px"><button class="btn o sm" onclick="print()">Print</button><a class="btn o sm" href="#rulebook">Full rulebook</a></div></div>`;
V.rulebook = (target) => {
  const RB = window.RULEBOOK; if (!RB) return `<div class="pg"><p class="note">The rulebook could not load.</p></div>`;
  RBTAB = target === "cheat" ? "cheat" : "full";
  const tabs = `<div class="rbtabs" role="tablist"><a role="tab" href="#rulebook" class="${RBTAB === "full" ? "on" : ""}" aria-selected="${RBTAB === "full"}">Full rulebook</a><a role="tab" href="#rulebook-cheat" class="${RBTAB === "cheat" ? "on" : ""}" aria-selected="${RBTAB === "cheat"}">Cheat sheet</a><a href="#rules">Quick guide</a><a href="#" onclick="print();return false">Print</a></div>`;
  const head = ph(`${esc(D.season)} · ${RB.version}`, "Rulebook", "The official rules for Cross Club Golf. Search it, jump to a section, or open the cheat sheet. Rules marked <span class=\"ts\">Test setting</span> are pilot defaults the league can change.");
  if (RBTAB === "cheat") return head + `<div class="pg">${tabs}${rbCheat()}</div>`;
  const re = RBQ ? new RegExp(RBQ.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "gi") : null;
  const S = RB.sections.map((s) => ({ ...s, h: rbFill(s.h) }));
  const txt = (s) => (s.t + " " + s.h.replace(/<[^>]+>/g, " "));
  const shown = re ? S.filter((s) => re.test(txt(s)) && ((re.lastIndex = 0), true)) : S;
  const hits = re ? S.reduce((n, s) => n + (txt(s).match(re) || []).length, 0) : 0;
  const hl = (h) => (re ? h.replace(/>([^<]+)</g, (m, t) => ">" + t.replace(re, (x) => `<mark>${x}</mark>`) + "<") : h);
  return head + `<div class="pg">${tabs}<div class="rbw"><nav class="rbt" aria-label="Rulebook sections"><input id="rbq" class="fi" type="search" placeholder="Search the rulebook" value="${esc(RBQ)}" aria-label="Search the rulebook">${re ? `<p class="note" style="margin:6px 2px">${hits} match${hits === 1 ? "" : "es"} in ${shown.length} section${shown.length === 1 ? "" : "s"}</p>` : ""}
    ${S.map((s) => `<a href="#rulebook-${s.n}" class="${shown.includes(s) || shown.some((x) => x.n === s.n) ? "" : "dim"}">${s.n}. ${esc(s.t)}</a>`).join("")}<a class="btn o sm" href="#faq" style="margin-top:12px">Plain-English help</a></nav>
    <article class="rb">${shown.map((s) => `<section id="r-${s.n}"><h2>${s.n}. ${esc(s.t)}</h2>${hl(s.h)}</section>`).join("") || `<p>No rules match "${esc(RBQ)}".</p>`}</article></div></div>`;
};
V.contact = () => {
  const inbox = can("admin") ? MSGS.slice().sort((a, b) => b.at.localeCompare(a.at)) : null;
  return ph("Contact us", "Talk to the league", "Questions, a club that wants in, a scorecard problem. Send it here and the league office will reply by email.") +
  `<div class="pg"><div class="ctg"><form class="card" id="cform" novalidate><h3>Send a message</h3>
  <div class="two"><div><label class="fl" for="cn">Name</label><input class="fi" id="cn" name="name" autocomplete="name" required></div><div><label class="fl" for="ce">Email</label><input class="fi" id="ce" name="email" type="email" autocomplete="email" required></div></div>
  <div class="two"><div><label class="fl" for="cc">Club (optional)</label><input class="fi" id="cc" name="club" autocomplete="organization"></div><div><label class="fl" for="ct">Topic</label><select class="fi" id="ct" name="topic"><option>General question</option><option>My club wants to join</option><option>Scorecard or results</option><option>GHIN or eligibility</option><option>Register a team</option></select></div></div>
  <label class="fl" for="cm">Message</label><textarea class="fi" id="cm" name="message" rows="6" required></textarea>
  <button class="btn" type="submit">Send message</button> <span id="cmsg" class="note" role="status"></span></form>
  <div><div class="card"><h3>Other ways in</h3><p><b>Clubs:</b> want to host? Pick "My club wants to join" and tell us your club type.</p><p><b>Captains:</b> scorecard problems go to the league within 48 hours.</p><p><b>Players:</b> need a team? Tell us your home club and GHIN.</p><a class="btn o" href="#faq">Browse the FAQ</a></div>
  ${inbox ? `<div class="card" style="margin-top:18px"><h3>League inbox (admin view)</h3>${inbox.length ? inbox.map((x) => `<div style="border-top:1px solid var(--ln2);padding:10px 0"><b>${esc(x.name)}</b> <span class="note">&lt;${esc(x.email)}&gt; · ${esc(x.topic)} · ${esc(day(x.at))}</span>${x.club ? `<div class="note">${esc(x.club)}</div>` : ""}<p style="margin:6px 0 0;color:var(--tx);white-space:pre-wrap">${esc(x.message)}</p></div>`).join("") : '<p class="note">No messages yet.</p>'}</div>` : ""}</div></div></div>`;
};
// ---------- About us & Join ----------
V["join-club"] = () => V.join();
V.join = () => {
  const clubs = D.clubs.map((c) => `<option>${esc(c.name)}</option>`).join("");
  const player = `<form class="card msgform" data-topic="Join: player" novalidate><h3>Join as a player</h3><p class="note" style="margin-top:0">We'll place you on your club's team in the right division, or match you with a team if your club isn't in yet.</p>
    <div class="two"><div><label class="fl" for="jn">Name</label><input class="fi" id="jn" name="name" autocomplete="name" required></div><div><label class="fl" for="je">Email</label><input class="fi" id="je" name="email" type="email" autocomplete="email" required></div></div>
    <div class="two"><div><label class="fl" for="jp">Phone (optional)</label><input class="fi" id="jp" name="phone" type="tel" autocomplete="tel"></div><div><label class="fl" for="jc">Home club</label><select class="fi" id="jc" name="club">${clubs}<option>Another club (tell us below)</option><option>No club yet</option></select></div></div>
    <div class="two"><div><label class="fl" for="jg">GHIN number</label><input class="fi" id="jg" name="ghin" inputmode="numeric"></div><div><label class="fl" for="ji">Handicap index</label><input class="fi" id="ji" name="index" inputmode="decimal" placeholder="e.g. 14.2"></div></div>
    <p class="note" id="jdiv" style="margin:0 0 10px">Your index places you: Scratch 0–10, Advanced 10–20, Intermediate 20–30.</p>
    <label class="fl" for="jm">Anything else? (partner's name, which nights work)</label><textarea class="fi" id="jm" name="message" rows="3"></textarea>
    <button class="btn" type="submit">Send my sign-up</button> <span class="note fmsg" role="status"></span></form>`;
  const clubF = `<form class="card msgform" id="join-club" data-topic="Join: club" novalidate><h3>Bring your club</h3><p class="note" style="margin-top:0">For pros, GMs and members who want their club to host a team. We'll follow up with the hosting details.</p>
    <div class="two"><div><label class="fl" for="kn">Your name</label><input class="fi" id="kn" name="name" autocomplete="name" required></div><div><label class="fl" for="ke">Email</label><input class="fi" id="ke" name="email" type="email" autocomplete="email" required></div></div>
    <div class="two"><div><label class="fl" for="kc">Club name</label><input class="fi" id="kc" name="club" autocomplete="organization"></div><div><label class="fl" for="kt">Club type</label><select class="fi" id="kt" name="clubType"><option>Private</option><option>Semi-Private</option><option>Public</option></select></div></div>
    <div class="two"><div><label class="fl" for="kr">Your role</label><select class="fi" id="kr" name="role"><option>Member / player</option><option>Head pro</option><option>General manager</option><option>Other</option></select></div><div><label class="fl" for="kk">How many teams could you field?</label><select class="fi" id="kk" name="teams"><option>1</option><option>2</option><option>3+</option><option>Not sure</option></select></div></div>
    <label class="fl" for="km">Message</label><textarea class="fi" id="km" name="message" rows="3"></textarea>
    <button class="btn" type="submit">Send</button> <span class="note fmsg" role="status"></span></form>`;
  return ph("Join the league", "Join Cross Club Golf", "Sign up to play, or ask about bringing your club into the league. It takes a minute; the league office replies by email.") +
  `<div class="pg"><div class="ctg">${player}<div>${clubF}<div class="card" style="margin-top:18px"><h3>What it costs and when</h3>
<div class="strip" style="margin:6px 0 12px"><div><small>League dues</small><b class="d">$100</b><small>per player, per season</small></div><div><small>Season starts</small><b class="d">May 3</b><small>2027 · first week of May</small></div><div><small>Regular season</small><b class="d">8 wks</b><small>+ 2 weeks of playoffs</small></div></div>
<p>Sign-ups are open now and close <b>April 15, 2027</b>; captains set rosters by <b>April 22</b>, and the schedule comes out the last week of April. Dues work the same way as Cross Club: each player pays $100 when they register. Away matches also have the host club's visitor fee, capped at $150 a player; home matches cost nothing extra.</p><a class="btn o" href="#faq">Read the FAQ</a></div></div></div></div>`;
};

function notFound() { return `<div class="pg"><h1>Page not found</h1><p class="note"><a href="#home">Back to home</a></p></div>`; }

// ---------- live scoring (submit) ----------
const blank = () => ({ step: 1, matchId: null, startHole: 1, pairs: null, holes: null, tab: 0, stopped: false, by: "" });
let S = load(LS.draft, null) || blank();
function initFor(mid) {
  const m = match(mid), c = cardOf(m), src = c ? c.card : m.lineup;
  S = { step: c && c.kind === "live" ? 3 : 2, matchId: mid, startHole: c ? c.startHole : 1, tab: 0, stopped: !!(c && c.countThrough), by: S.by || "",
    pairs: [0, 1, 2, 3].map((i) => ({ home: [...(src?.[i]?.home || [null, null])], away: [...(src?.[i]?.away || [null, null])] })),
    holes: [0, 1, 2, 3].map((i) => JSON.parse(JSON.stringify(c?.card?.[i]?.holes || {}))) };
  if (m.divisionId !== DIV) { DIV = m.divisionId; store(LS.div, DIV); syncSide(); }
  save();
}
function save() { store(LS.draft, S); window.claude?.hot?.snapshot?.(() => S); }
const draftCard = () => S.pairs.map((p, i) => ({ n: i + 1, home: p.home, away: p.away, holes: S.holes[i] }));
const draftScore = (ct = null) => score(match(S.matchId), { card: draftCard(), startHole: S.startHole, countThrough: ct, kind: "draft" });
let pushT = null, liveState = "";
function pushLive() {
  clearTimeout(pushT);
  liveState = "Saved on this phone";
  pushT = setTimeout(async () => {
    const doc = { matchId: S.matchId, startHole: S.startHole, card: draftCard(), updatedAt: new Date().toISOString(), by: S.by || "captain" };
    LIVE[S.matchId] = doc;
    if (!db) { liveState = "Saved on this phone (sign in to share live)"; setLS(); return; }
    try { await db.doc("live/" + S.matchId).set(doc); liveState = "Live · everyone sees this · " + time(doc.updatedAt); } catch (e) { liveState = "Saved on this phone · will retry"; }
    setLS();
  }, 1200);
  setLS();
}
function setLS() { const el = $("#livestate"); if (el) el.textContent = liveState; }
addEventListener("online", () => { if (S.matchId && S.step === 3) pushLive(); });

V.submit = () => {
  if (!can("submit")) return ph("Captains", "Live scoring", "Home captains score the match on their phone as the groups play.") + `<div class="pg"><div class="warn">Only captains and league admins can score. Switch <b>View as</b> to Captain to try it.</div></div>`;
  const steps = ["Match", "Start hole & pairings", "Score live", "Review & submit"];
  const head = (m) => ph(divLab(), "Live scoring", m ? `Week ${m.week} · ${esc(team(m.away).name)} @ ${esc(team(m.home).name)} · ${esc(clubOfCourse(m.courseId).name)} · ${div(m.divisionId).holes} holes, ${esc(tn(div(m.divisionId), course(m.courseId)))} tees` : "Pick the match, set the starting hole and pairings, then tap in each hole as you play. Everyone sees the scores live.") + `<div class="pg"><div class="steps">${steps.map((s, i) => `<div class="${S.step === i + 1 ? "on" : S.step > i + 1 ? "done" : ""}"><span>${S.step > i + 1 ? "✓" : i + 1}</span>${s}</div>`).join("")}</div>`;
  if (S.step === 1 || !S.matchId || !match(S.matchId)) {
    const ms = D.matches.filter((m) => m.divisionId === dv().id && !["POSTPONED_WEATHER", "CANCELLED"].includes(m.status)).sort(by("teeTime"));
    return head(null) + `<p class="note" style="margin:0 0 14px">Showing ${esc(divName(dv()))}: change it in the sidebar. Scored matches can be corrected and resubmitted.</p><div class="mcards">${ms.map((m) => { const [st, cls] = statusOf(m); return `<button class="mcard" style="text-align:left;cursor:pointer;font:inherit" data-pick="${esc(m.id)}"><div class="mh"><span>Week ${m.week} · ${esc(day(m.teeTime))} · ${esc(time(m.tees[0]))}</span><span class="pill ${cls}">${esc(st)}</span></div><div class="r">${bd(team(m.away).clubId, "sm")}<span>${esc(team(m.away).name)}</span></div><div class="r">${bd(team(m.home).clubId, "sm")}<span>@ ${esc(team(m.home).name)}</span><b style="font-size:13px;color:var(--lk)">${isLive(m) ? "Keep scoring" : cardOf(m) ? "Edit" : "Start"} →</b></div></button>`; }).join("")}</div></div>`;
  }
  const m = match(S.matchId), d = div(m.divisionId), co = course(m.courseId);
  if (S.step === 2) {
    const order = CCG.playOrder(d.holes, S.startHole);
    const roster = (tid) => D.players.filter((p) => p.teamId === tid).sort(by("name"));
    const used = new Set(S.pairs.flatMap((p) => [...p.home, ...p.away]).filter(Boolean));
    const sel = (side, i, j, tid) => `<select class="fi" data-pp="${side}" data-i="${i}" data-j="${j}" aria-label="${side} pairing ${i + 1} player ${j + 1}"><option value="">Choose player</option>${roster(tid).map((p) => `<option value="${p.id}" ${S.pairs[i][side][j] === p.id ? "selected" : ""} ${used.has(p.id) && S.pairs[i][side][j] !== p.id ? "disabled" : ""}>${esc(p.name)} (${p.idx.toFixed(1)})</option>`).join("")}</select>`;
    const ok = S.pairs.every((p) => p.home.every(Boolean) && p.away.every(Boolean));
    return head(m) + `<div class="card"><h3>Starting hole</h3><p>Where the first group teed off. ${d.holes === 9 ? "A 9-hole match plays the nine that contains this hole." : "All 18 are played, wrapping around."} Pars come from the course scorecard.</p>
      <div class="holes">${co.holes.map((h) => `<button data-start="${h.n}" class="${S.startHole === h.n ? "on" : ""}" aria-pressed="${S.startHole === h.n}">${h.n}<small>par ${h.par}</small></button>`).join("")}</div>
      <p class="note" style="margin-top:12px">Play order: ${order.join(" → ")} · par ${order.reduce((a, n) => a + co.holes[n - 1].par, 0)}</p></div>
      <h2 style="margin:24px 0 6px">Who's playing who</h2><p class="note" style="margin:0 0 14px">${m.lineup ? "Filled in from the locked lineup. Change anyone who switched on the day." : "No lineup was locked for this match, so pick all 16 players."}</p>
      <div class="prs">${S.pairs.map((p, i) => `<div class="card"><h3>Match ${i + 1} · ${esc(time(m.tees[i]))} tee</h3><label class="fl">Away · ${esc(team(m.away).name)}</label><div class="two">${sel("away", i, 0, m.away)}${sel("away", i, 1, m.away)}</div><label class="fl">Home · ${esc(team(m.home).name)}</label><div class="two">${sel("home", i, 0, m.home)}${sel("home", i, 1, m.home)}</div></div>`).join("")}</div>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:18px;align-items:center"><button class="btn o" data-step="1">← Change match</button><button class="btn" data-step="3" ${ok ? "" : "disabled"}>Start scoring →</button>${ok ? "" : '<span class="note">Pick all 16 players to continue.</span>'}</div></div>`;
  }
  const r = draftScore();
  const comp = r.inputs.map((x) => CCG.holesCompleted(x.holes, r.order));
  if (S.step === 3) {
    const i = S.tab, mr = r.matchups[i], hs = S.holes[i], p = S.pairs[i];
    const rows = r.order.map((n) => {
      const h = co.holes[n - 1], s = hs[n] || {}, sh = mr.holes.find((x) => x.number === n);
      const side = (sd) => {
        const v = s[sd === "home" ? "h" : "a"], c = !!s[sd === "home" ? "hc" : "ac"], dd = s[sd === "home" ? "hd" : "ad"], ids = p[sd];
        const won = sh?.result === (sd === "home" ? "HOME_WIN" : "AWAY_WIN");
        return `<div class="sdx ${won ? "won" : ""}"><div class="who"><span>${sd === "home" ? "HOME" : "AWAY"} · ${esc(pairName(ids))}</span>${won ? '<span class="W">wins</span>' : ""}</div>
        <div class="stp"><button data-st="${n}" data-sd="${sd}" data-d="-1" ${c ? "disabled" : ""} aria-label="One fewer stroke">−</button><output class="${v == null || c ? "e" : ""}" data-par="${n}" data-sd="${sd}">${c ? "Conceded" : v == null ? "tap for par" : `${v}<span class="rel">${rel(v - h.par)}</span>`}</output><button data-st="${n}" data-sd="${sd}" data-d="1" ${c || (v ?? 0) >= h.par + 2 ? "disabled" : ""} aria-label="One more stroke">+</button></div>
        <div class="opts">${ids.map((id) => `<button data-drv="${n}" data-sd="${sd}" data-v="${id}" class="${dd === id ? "on" : ""}" aria-pressed="${dd === id}" title="${esc(pname(id))}'s drive was used">${esc(last(id))}</button>`).join("")}<button class="cc ${c ? "on" : ""}" data-cc="${n}" data-sd="${sd}" aria-pressed="${c}" title="Conceded or picked up (double bogey)" aria-label="Concede hole ${n}">C</button></div></div>`;
      };
      return `<div class="hrow"><div class="hn"><b>${n}</b><span>Par ${h.par}</span><span>${h.y[tn(d, co)]} yds</span><span style="margin-top:4px;font-size:16px;font-weight:900;color:var(--nv)">${!sh?.result ? "" : sh.result === "HALVED" ? "–" : sh.result === "HOME_WIN" ? "H" : "A"}</span></div>${side("away")}${side("home")}</div>`;
    }).join("");
    const ev = S.stopped ? CCG.evaluateStoppage(d.holes, comp) : null;
    return head(m) + `<div class="live"><div class="sb2"><div class="nm" style="text-align:right">${esc(team(m.away).name)}</div><div style="text-align:center"><b class="big">${fmt(r.awayPoints)}<span>–</span>${fmt(r.homePoints)}</b><div style="font-size:11px;color:#B5C0D8" id="livestate">${esc(liveState || "Every tap saves on this phone and goes live")}</div></div><div class="nm">${esc(team(m.home).name)}</div></div></div>
      <div class="mtabs">${r.matchups.map((x, j) => `<button class="${j === i ? "on" : ""}" data-tab="${j}"><b>Match ${j + 1}</b><span>${comp[j]}/${r.order.length} · ${fmt(x.awayPoints)}–${fmt(x.homePoints)}</span></button>`).join("")}</div>
      <div class="segt" style="margin:0 0 10px">${mr.segments.map((s2) => `<div style="padding:10px"><small>${esc(s2.label)}</small><b style="font-size:20px">${s2.key === "OVERALL" ? `${s2.awayStrokes ?? 0} / ${s2.homeStrokes ?? 0}` : `${s2.awayHolesWon}–${s2.homeHolesWon}`}</b><span>${s2.complete ? `${fmt(s2.awayPoints)}–${fmt(s2.homePoints)} pts` : esc(s2.status)}</span></div>`).join("")}</div>
      <p class="note">Tap +/− (or the score to start at par). Under each score tap whose drive was used; <b>C</b> = conceded or picked up, counts double bogey. Match ${i + 1} tees off at ${esc(time(m.tees[i]))}.</p>
      ${mr.warnings.filter((w) => !/missing/.test(w)).map((w) => `<div class="warn r">${esc(w)}</div>`).join("")}
      <div class="card" style="padding:6px 14px">${rows}</div>
      <label style="display:flex;gap:10px;align-items:center;margin-top:16px;font-weight:700"><input type="checkbox" id="stopped" ${S.stopped ? "checked" : ""} style="width:22px;height:22px"> Play was stopped early (weather or darkness)</label>
      ${ev ? `<div class="warn ${ev.official ? "g" : "r"}">${esc(ev.explanation)}</div>` : ""}
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:16px"><button class="btn o" data-step="2">← Pairings</button>${i < 3 ? `<button class="btn o" data-tab="${i + 1}">Match ${i + 2} →</button>` : ""}<a class="btn o" href="#match-${m.id}">Watch live view</a><button class="btn" data-step="4">Review &amp; submit →</button></div></div>`;
  }
  const ev = S.stopped ? CCG.evaluateStoppage(d.holes, comp) : null;
  const final = ev && ev.official && ev.countThrough ? draftScore(ev.countThrough) : r;
  const missing = r.inputs.map((x, j) => ({ j, miss: r.order.filter((n) => { const h = x.holes.find((y) => y.number === n); return !(h.homeConceded || h.awayConceded || (h.homeStrokes != null && h.awayStrokes != null)); }) }));
  const canSubmit = S.stopped ? !!ev?.official : final.complete;
  const winMiss = r.inputs.flatMap((x, j) => x.holes.filter((h) => (h.homeConceded && !h.awayConceded && h.awayStrokes == null) || (h.awayConceded && !h.homeConceded && h.homeStrokes == null)).map((h) => `Match ${j + 1} hole ${h.number}`));
  return head(m) + `<div class="sb"><div class="sd">${bd(team(m.away).clubId, "lg")}<b>${esc(team(m.away).name)}</b></div><div class="sc">${fmt(final.awayPoints)} – ${fmt(final.homePoints)}<small>${final.complete ? (final.winner === "TIE" ? "Match tied" : esc(team(final.winner === "HOME" ? m.home : m.away).name) + " win") : "Scorecard not complete yet"}</small></div><div class="sd r"><b>${esc(team(m.home).name)}</b>${bd(team(m.home).clubId, "lg")}</div></div>
    ${final.tiebreakNote ? `<div class="warn">${esc(final.tiebreakNote)}</div>` : ""}
    <div class="rds"><div class="rd" style="grid-column:1/-1"><div class="rh"><span>Pairings</span><span class="note">holes completed</span></div>${final.matchups.map((x, j) => `<div class="ct"><span class="cn">MATCH ${j + 1}<br>${comp[j]}/${r.order.length}</span><span class="pr">${esc(pairName(S.pairs[j].away))}<br><span class="note">${x.awayStrokeTotal ?? "–"} strokes</span></span><span class="s">${fmt(x.awayPoints)}–${fmt(x.homePoints)}</span><span class="pr r">${esc(pairName(S.pairs[j].home))}<br><span class="note">${x.homeStrokeTotal ?? "–"} strokes</span></span></div>`).join("")}</div></div>
    ${!S.stopped && missing.some((x) => x.miss.length) ? `<div class="warn r">Holes still missing a score: ${missing.filter((x) => x.miss.length).map((x) => `Match ${x.j + 1} (${x.miss.join(", ")})`).join("; ")}. If play was stopped, go back and tick "Play was stopped early".</div>` : ""}
    ${winMiss.length ? `<div class="warn">Enter the winning side's strokes on conceded holes for stroke totals: ${esc(winMiss.join(", "))}.</div>` : ""}
    ${ev ? `<div class="warn ${ev.official ? "g" : "r"}">${esc(ev.explanation)}</div>` : ""}
    <div class="card" style="margin-top:18px;max-width:520px"><label class="fl" for="by">Submitted by (captain name)</label><input class="fi" id="by" value="${esc(S.by)}" placeholder="Your name" autocomplete="name">
    <div style="display:flex;gap:10px;flex-wrap:wrap;align-items:center"><button class="btn o" data-step="3">← Back to holes</button><button class="btn" id="dosubmit" data-can="${canSubmit ? 1 : 0}" ${canSubmit && S.by.trim() ? "" : "disabled"}>Submit final scorecard</button></div><p id="submsg" class="note">${canSubmit ? (S.by.trim() ? "" : "Add your name to submit.") : "Complete every hole (or mark play stopped) to submit."}</p></div></div>`;
};
async function doSubmit() {
  const m = match(S.matchId), d = div(m.divisionId), r = draftScore();
  const comp = r.inputs.map((x) => CCG.holesCompleted(x.holes, r.order));
  const ev = S.stopped ? CCG.evaluateStoppage(d.holes, comp) : null;
  const countThrough = ev && ev.official ? ev.countThrough : null;
  const final = draftScore(countThrough);
  const doc = { matchId: m.id, startHole: S.startHole, countThrough, card: draftCard(), submittedBy: S.by.trim().slice(0, 80), submittedAt: new Date().toISOString(), points: [final.homePoints, final.awayPoints] };
  try {
    if (db) { await db.doc("scorecards/" + m.id).set(doc); try { await db.doc("live/" + m.id).delete(); } catch {} }
    else { const all = load(LS.subs, {}); all[m.id] = doc; store(LS.subs, all); }
    SUBS[m.id] = doc; delete LIVE[m.id]; STATS.clear();
    S = { ...blank(), by: S.by }; save();
    toast("Scorecard submitted"); location.hash = "match-" + m.id;
  } catch (e) { $("#submsg").textContent = "Could not save: " + (e?.message || e) + ". Your draft is kept on this phone; try again."; }
}

// ---------- AI assistant ----------
function leagueContext() {
  const d = dv();
  const st = standings(d.id).map((s) => `${s.rank}. ${team(s.id).name} ${s.w}-${s.l}-${s.t}, ${fmt(s.pf)} pts`).join("\n");
  const S = stats(d.id);
  const pairs = S.pairs.filter((q) => q.gp >= 2).sort((a, b) => b.pts / b.max - a.pts / a.max).slice(0, 6).map((q) => `${q.ids.map(pname).join(" & ")} (${team(q.teamId).name}): ${q.w}-${q.l}-${q.t}, ${pct(q.pts, q.max)} of points, ${relf((q.toPar / q.holes) * 9)} per 9`).join("\n");
  const leaders = S.players.sort((a, b) => b.pts - a.pts).slice(0, 6).map((p) => `${pname(p.id)} (${team(pl(p.id).teamId).name}) ${fmt(p.pts)} pts`).join("\n");
  const next = D.matches.filter((m) => m.divisionId === d.id && !(score(m)?.complete && score(m).kind !== "live")).sort(by("teeTime"));
  const wk = next[0]?.week;
  const sched = next.filter((m) => m.week === wk).map((m) => `Week ${m.week} ${day(m.teeTime)} ${time(m.tees[0])}: ${team(m.away).name} @ ${team(m.home).name} (${clubOfCourse(m.courseId).name}), ${statusOf(m)[0]}`).join("\n");
  const rules = FAQ.map((f) => `Q: ${f[1]} A: ${f[2].replace(/<[^>]+>/g, "")}`).join("\n");
  return `Division in view: ${divFull(d)} (${SLOT[d.slot]}), ${d.playoffTeams} playoff spots.\nSTANDINGS\n${st}\nPOINTS LEADERS\n${leaders}\nBEST PARTNER PAIRINGS\n${pairs}\nNEXT WEEK\n${sched || "No upcoming matches"}\nRULES / FAQ\n${rules}`;
}
function localAnswer(q) {
  const s = q.toLowerCase(), d = dv();
  if (/lead|first|standing|top/.test(s)) { const st = standings(d.id); return `${team(st[0].id).name} lead ${divName(d)} at ${st[0].w}-${st[0].l}-${st[0].t}. Next: ${st.slice(1, 3).map((x) => `${team(x.id).name} (${x.w}-${x.l}-${x.t})`).join(", ")}.`; }
  if (/pair|partner/.test(s)) { const q2 = stats(d.id).pairs.filter((x) => x.gp >= 2).sort((a, b) => b.pts / b.max - a.pts / a.max)[0]; return q2 ? `Best pairing so far: ${q2.ids.map(pname).join(" & ")}, ${q2.w}-${q2.l}-${q2.t} with ${pct(q2.pts, q2.max)} of available points.` : "Not enough rounds yet."; }
  if (/schedule|next|week/.test(s)) { const n = D.matches.filter((m) => m.divisionId === d.id && !(score(m)?.complete)).sort(by("teeTime")); const wk = n[0]?.week; return wk ? n.filter((m) => m.week === wk).map((m) => `Week ${wk}: ${team(m.away).name} @ ${team(m.home).name}, ${day(m.teeTime)} ${time(m.tees[0])}`).join("\n") : "No upcoming matches."; }
  const f = FAQ.find((x) => s.split(/\W+/).filter((w) => w.length > 3).some((w) => (x[1] + x[2]).toLowerCase().includes(w)));
  return f ? f[2].replace(/<[^>]+>/g, "") : "I couldn't find that. Try the Help & FAQ page or Contact us.";
}
const CHAT = [];
async function ask(q) {
  q = q.trim(); if (!q) return;
  const list = $("#askl");
  const u = document.createElement("div"); u.className = "am u"; u.textContent = q; list.appendChild(u);
  const b = document.createElement("div"); b.className = "am b"; b.textContent = "Thinking…"; list.appendChild(b); list.scrollTop = list.scrollHeight;
  CHAT.push({ role: "user", content: q });
  if (!sample) { const a = localAnswer(q); b.textContent = a; CHAT.push({ role: "assistant", content: a }); return; }
  const sys = `You are the Cross Club Golf league assistant. Answer briefly (2-5 sentences, plain text, no markdown) using ONLY the league data and rules below. If the answer isn't there, say so and suggest the Contact us page. Scoring is gross only.\n\n${leagueContext()}`;
  const msgs = [{ role: "user", content: sys + "\n\nQuestion: " + CHAT[0].content }, ...CHAT.slice(1)];
  try {
    const res = await sample(msgs, { cache: false, modelTier: "quick", onText: ({ text }) => { b.textContent = text; list.scrollTop = list.scrollHeight; } });
    b.textContent = res.text; CHAT.push({ role: "assistant", content: res.text });
  } catch (e) {
    if (e?.code === "not_granted") sample = null;
    const a = localAnswer(q); b.textContent = a; CHAT.push({ role: "assistant", content: a });
  }
}
$("#askb").addEventListener("click", () => { const o = $("#askp").classList.toggle("open"); $("#askb").setAttribute("aria-expanded", o); if (o) $("#askq").focus(); });
$("#askx").addEventListener("click", () => { $("#askp").classList.remove("open"); $("#askb").setAttribute("aria-expanded", "false"); });
$("#askf").addEventListener("submit", (e) => { e.preventDefault(); const q = $("#askq").value; $("#askq").value = ""; ask(q); });
$("#askp").addEventListener("click", (e) => { const b = e.target.closest("[data-ask]"); if (b) ask(b.dataset.ask); });

// ---------- events ----------
document.addEventListener("click", (e) => {
  const q = e.target.closest(".q"), pop = $("#pop");
  if (!q) { if (!e.target.closest("#pop")) { pop.style.display = "none"; document.querySelectorAll('.q[aria-expanded="true"]').forEach((x) => x.setAttribute("aria-expanded", "false")); } return; }
  e.preventDefault(); e.stopPropagation();
  const g = GL[q.dataset.tip]; const open = q.getAttribute("aria-expanded") === "true";
  document.querySelectorAll('.q[aria-expanded="true"]').forEach((x) => x.setAttribute("aria-expanded", "false"));
  if (open) { pop.style.display = "none"; return; }
  pop.innerHTML = `<b>${esc(g[0])}</b>${esc(g[1])}`; pop.style.display = "block"; q.setAttribute("aria-expanded", "true");
  const r = q.getBoundingClientRect(); const w = Math.min(300, innerWidth - 24);
  pop.style.left = Math.max(12, Math.min(r.left + scrollX - w / 2, scrollX + innerWidth - w - 12)) + "px"; pop.style.top = r.bottom + scrollY + 8 + "px"; pop.style.maxWidth = w + "px";
}, true);
app.addEventListener("toggle", (e) => { const d = e.target; if (d.dataset?.acc) { if (d.open) OPEN.add(d.dataset.acc); else OPEN.delete(d.dataset.acc); } if (d.dataset?.hole) { if (d.open) HOPEN.add(d.dataset.hole); else HOPEN.delete(d.dataset.hole); } }, true);
app.addEventListener("click", (e) => {
  const t = e.target.closest("button,a"); if (!t) return;
  const ds = t.dataset;
  if (ds.pick) { e.preventDefault(); initFor(ds.pick); if (location.hash !== "#submit") location.hash = "submit"; else render(); scrollTo(0, 0); return; }
  if (ds.seg) { SEG[ds.seg] = ds.v; keepScroll(render); return; }
  if (ds.pv) { PV = ds.pv; keepScroll(render); return; }
  if (ds.wk) { WK = Number(ds.wk); keepScroll(render); return; }
  if (ds.lvw) { LVW = ds.lvw; keepScroll(render); return; }
  if (ds.psort) { PSORT = ds.psort; render(); return; }
  if (ds.fcat) { FCAT = ds.fcat; render(); return; }
  if (ds.hq !== undefined) { const q = t.closest(".hq"); q.classList.toggle("open"); t.setAttribute("aria-expanded", q.classList.contains("open")); return; }
  if (ds.step) { S.step = Number(ds.step); save(); render(); scrollTo(0, 0); return; }
  if (ds.start) { S.startHole = Number(ds.start); save(); render(); return; }
  if (ds.tab) { S.tab = Number(ds.tab); save(); render(); scrollTo(0, 0); return; }
  if (t.id === "dosubmit") { doSubmit(); return; }
  const n = ds.st || ds.cc || ds.drv; if (!n) return;
  const hs = S.holes[S.tab], s = (hs[n] ||= {}), par = course(match(S.matchId).courseId).holes[n - 1].par;
  const sd = ds.sd, k = sd === "home" ? "h" : "a", ck = sd === "home" ? "hc" : "ac", dk = sd === "home" ? "hd" : "ad";
  if (ds.st) s[k] = Math.max(1, Math.min(par + 2, (s[k] ?? par) + Number(ds.d)));
  if (ds.cc) { s[ck] = !s[ck]; if (s[ck]) s[k] = null; }
  if (ds.drv) s[dk] = s[dk] === ds.v ? null : ds.v;
  save(); pushLive(); keepScroll(render);
});
app.addEventListener("click", (e) => { const o = e.target.closest("output[data-par]"); if (!o) return; const n = o.dataset.par, sd = o.dataset.sd, s = (S.holes[S.tab][n] ||= {}); const k = sd === "home" ? "h" : "a", ck = sd === "home" ? "hc" : "ac"; if (s[ck] || s[k] != null) return; s[k] = course(match(S.matchId).courseId).holes[n - 1].par; save(); pushLive(); keepScroll(render); });
app.addEventListener("change", (e) => {
  const t = e.target;
  if (t.id === "lteam") { LTEAM = t.value; keepScroll(render); return; }
  if (t.dataset.pp) { S.pairs[Number(t.dataset.i)][t.dataset.pp][Number(t.dataset.j)] = t.value || null; save(); render(); }
  if (t.id === "stopped") { S.stopped = t.checked; save(); keepScroll(render); }
});
app.addEventListener("input", (e) => {
  const t = e.target;
  if (t.id === "by") { S.by = t.value; save(); const b = $("#dosubmit"); if (b) b.disabled = !(b.dataset.can === "1" && S.by.trim()); const m2 = $("#submsg"); if (m2 && b?.dataset.can === "1") m2.textContent = S.by.trim() ? "" : "Add your name to submit."; }
  if (t.id === "ji") { const v = parseFloat(t.value), el = $("#jdiv"); if (el) el.textContent = isNaN(v) ? "Your index places you: Scratch 0–10, Advanced 10–20, Intermediate 20–30." : v < 10 ? "That's the Scratch division (0–10)." : v < 20 ? "That's the Advanced division (10–20)." : v <= 30 ? "That's the Intermediate division (20–30)." : "Over 30: tell us below and we'll find a fit."; }
  if (t.id === "fq") { FQ = t.value; const pos = t.selectionStart; render(); const f = $("#fq"); f.focus(); f.setSelectionRange(pos, pos); }
});
app.addEventListener("submit", async (e) => {
  const form = e.target; if (form.id !== "cform" && !form.classList.contains("msgform")) return;
  e.preventDefault();
  const f = new FormData(form), msg = form.id === "cform" ? $("#cmsg") : form.querySelector(".fmsg");
  const v = Object.fromEntries([...f.entries()].map(([k, x]) => [k, String(x).trim().slice(0, k === "message" ? 4000 : 200)]));
  if (form.dataset.topic) { v.topic = form.dataset.topic; const extra = Object.entries(v).filter(([k]) => !["name", "email", "message", "topic", "club"].includes(k) && v[k]).map(([k, x]) => `${k}: ${x}`).join("\n"); v.message = [extra, v.message].filter(Boolean).join("\n"); }
  if (!v.name || !/^\S+@\S+\.\S+$/.test(v.email) || (form.id === "cform" && !v.message)) { msg.textContent = form.id === "cform" ? "Add your name, a valid email and a message." : "Add your name and a valid email."; return; }
  const doc = { name: v.name, email: v.email, club: v.club || "", topic: v.topic || "General question", message: v.message || "", at: new Date().toISOString() };
  try {
    if (db) {
      const user = await window.claude.use("user"); const uid = user && (await user.id());
      if (!uid) throw new Error("sign in to send");
      const ref = db.doc("messages/" + uid); const snap = await ref.get();
      const list = snap.exists && Array.isArray(snap.data().list) ? [...snap.data().list] : [];
      list.push(doc); await ref.set({ list: list.slice(-50) });
    } else { const all = load(LS.msgs, []); all.push(doc); store(LS.msgs, all); MSGS = all; }
    form.reset(); msg.textContent = form.dataset.topic ? "You're on the list. The league office will email you next steps." : "Thanks, your message is in. The league will reply by email."; toast("Sent to the league");
  } catch (err) { msg.textContent = "Could not send (" + (err?.message || err) + "). Please try again."; }
});
function keepScroll(fn) { const y = scrollY; fn(); scrollTo(0, y); }

// ---------- sidebar, search, role ----------
function syncSide() {
  const d = dv();
  $("#sTrk").value = d.track;
  $("#sDiv").innerHTML = D.divisions.filter((x) => x.track === d.track).map((x) => `<option value="${x.id}" ${x.id === DIV ? "selected" : ""}>${esc(x.label)} · ${x.indivFloor}–${x.indivCap} · ${x.holes} holes</option>`).join("");
  $("#role").value = role; $("#role2").value = role;
}
function setDiv(id) { DIV = id; store(LS.div, DIV); WK = null; syncSide(); render(); toast("Showing " + divFull(dv())); }
$("#sTrk").addEventListener("change", (e) => { const first = D.divisions.find((x) => x.track === e.target.value); if (first) setDiv(first.id); });
$("#sDiv").addEventListener("change", (e) => setDiv(e.target.value));
const setRole = (v) => { if (!OWNER && v === "admin") v = "player"; role = v; store(LS.role, role); syncSide(); render(); if (role === "admin" && db) watchMsgs(); };
$("#role").addEventListener("change", (e) => setRole(e.target.value));
$("#role2").addEventListener("change", (e) => setRole(e.target.value));
$("#burger").addEventListener("click", () => { const o = $("#side").classList.toggle("open"); $("#burger").setAttribute("aria-expanded", o); });
$("#sclose").addEventListener("click", () => { $("#side").classList.remove("open"); $("#burger").setAttribute("aria-expanded", "false"); });
$("#q").addEventListener("input", (e) => {
  const q = e.target.value.trim().toLowerCase(), res = $("#res");
  if (q.length < 2) { res.style.display = "none"; return; }
  const hits = [...D.players.filter((p) => p.name.toLowerCase().includes(q)).slice(0, 6).map((p) => `<a href="#player-${p.id}">${av(p.id)}<span>${esc(p.name)}<small>${esc(team(p.teamId).name)}</small></span></a>`),
    ...D.teams.filter((t) => t.name.toLowerCase().includes(q)).slice(0, 4).map((t) => `<a href="#team-${t.id}">${bd(t.clubId, "sm")}<span>${esc(t.name)}<small>Team · ${esc(divName(div(t.divisionId)))}</small></span></a>`),
    ...D.clubs.filter((c) => c.name.toLowerCase().includes(q)).slice(0, 4).map((c) => `<a href="#course-${c.slug}">${bd(c.id, "sm")}<span>${esc(c.name)}<small>Home course · ${esc(c.town)}</small></span></a>`)];
  res.innerHTML = hits.join("") || '<a><span class="note">No matches</span></a>'; res.style.display = "block";
});
$("#res").addEventListener("click", () => { $("#res").style.display = "none"; $("#q").value = ""; });
document.addEventListener("click", (e) => { if (!e.target.closest(".srch")) $("#res").style.display = "none"; });

document.addEventListener("input", (e) => { if (e.target.id === "rbq") { RBQ = e.target.value.trim(); const pos = e.target.selectionStart; render(); const q = document.getElementById("rbq"); if (q) { q.focus(); q.setSelectionRange(pos, pos); } } });
// ---------- routing ----------
let lastRoute = "";
function render() {
  if (!D) return;
  const h = (location.hash || "#home").slice(1);
  const m = h.match(/^(match|pairing|player|team|course|lineup|rulebook)-(.+)$/);
  const route = m ? m[1] : V[h] ? h : "home";
  if (h !== lastRoute) { SWP = null; if (m && (m[1] === "match")) SEG.match = "pairings"; if (m && m[1] === "team") SEG.team = "course"; if (h === "players") SEG.players = "players"; lastRoute = h; }
  shell(route); document.querySelectorAll(".hpc.ghost").forEach((x) => x.remove());
  let html;
  try { html = m ? V[m[1]](m[2]) : V[route](); } catch (err) { console.error(err); html = `<div class="pg"><div class="warn r">Something went wrong drawing this page (${esc(err.message)}).</div></div>`; }
  app.innerHTML = html + foot();
  if (h === "join-club") setTimeout(() => document.getElementById("join-club")?.scrollIntoView({ block: "start" }), 0);
  if (m && m[1] === "rulebook" && m[2] !== "cheat") setTimeout(() => { const el = document.getElementById("r-" + m[2]); if (el) { el.scrollIntoView({ block: "start" }); el.classList.add("rbhit"); } }, 0);
  $("#pop").style.display = "none";
}
addEventListener("hashchange", () => { render(); if (!/^#rulebook-(?!cheat)/.test(location.hash)) scrollTo(0, 0); });

// ---------- captain lineups (Rulebook 5.1-5.3) ----------
// LU[matchId] = { away:[[pid,pid]x4], awayAt, home:[[pid,pid]x4], assign:[homePairIdx for Match 1..4], locked, lockedAt }
let LU = load("ccg3-lineups", {});
let LSIDE = "away", LSEL = null, SWP = null;
const emptyPairs = () => [[null, null], [null, null], [null, null], [null, null]];
const roster = (tid) => D.players.filter((p) => p.teamId === tid).sort((a, b) => effIdx(a) - effIdx(b));
const OKST = ["VERIFIED", "CAPTAIN_VERIFIED"];
const GHST = { VERIFIED: ["Verified", "g"], CAPTAIN_VERIFIED: ["Captain-verified", "g"], PENDING: ["Not verified", "r"] };
const lineupOpen = (m) => !score(m) && !["FINAL", "SUBMITTED", "CONFIRMED", "IN_PROGRESS", "POSTPONED_WEATHER", "SUSPENDED_RESUMABLE", "SUSPENDED_WEATHER", "CANCELLED"].includes(m.status);
function luOf(m) {
  if (LU[m.id]) return LU[m.id];
  const s = { away: emptyPairs(), home: emptyPairs(), assign: [0, 1, 2, 3], awayAt: null, locked: false };
  if (m.lineup) { s.away = m.lineup.map((x) => [...x.away]); s.home = m.lineup.map((x) => [...x.home]); s.awayAt = m.teeTime; s.locked = true; s.seed = true; }
  else if (m.status === "HOME_MATCHUPS_OPEN") {
    const r = roster(m.away).filter((p) => OKST.includes(effSt(p))).slice(0, 8);
    s.away = [0, 1, 2, 3].map((i) => [r[i]?.id ?? null, r[7 - i]?.id ?? null]); s.awayAt = new Date(new Date(m.teeTime) - 50 * 3600e3).toISOString(); s.seed = true;
  }
  return s;
}
function pairCheck(d, pair) {
  const ps = pair.map(pl).filter(Boolean);
  if (ps.length < 2) return { ok: false, msg: "Pick 2 players", sum: ps.reduce((a, p) => a + effIdx(p), 0) };
  const sum = ps.reduce((a, p) => a + effIdx(p), 0);
  const bad = ps.find((p) => !OKST.includes(effSt(p)));
  if (bad) return { ok: false, sum, msg: `${bad.name}'s GHIN isn't verified` };
  const hi = ps.find((p) => effIdx(p) > d.indivCap);
  if (hi) return { ok: false, sum, msg: `${hi.name} is over the ${d.indivCap} individual cap` };
  if (sum > d.pairingCap) return { ok: false, sum, msg: `Combined ${fmt(sum)} is over the ${d.pairingCap} cap` };
  return { ok: true, sum, msg: `Combined ${fmt(sum)} of ${d.pairingCap}` };
}
const sideOk = (d, pairs) => pairs.every((p) => pairCheck(d, p).ok) && new Set(pairs.flat()).size === 8;
async function luSave(mid) {
  store("ccg3-lineups", LU); applyLineups();
  if (db) { try { await db.doc("lineups/" + mid).set(LU[mid] ?? { cleared: true }); } catch { toast("Saved on this device only"); } }
}
const SEEDLU = {};
function applyLineups() {
  D.matches.forEach((m) => { m.wx = null; });
  D.matches.forEach((m) => {
    if (!(m.id in SEEDLU)) SEEDLU[m.id] = { lineup: m.lineup, status: m.status };
    const s = LU[m.id];
    if (s && !s.cleared && s.locked) { m.lineup = s.away.map((a, k) => ({ n: k + 1, away: a, home: s.home[s.assign[k]] })); if (lineupOpen(m) || m.status === "LOCKED") m.status = "LOCKED"; }
    else if (s && !s.cleared && s.awayAt) { m.lineup = null; if (!score(m)) m.status = "HOME_MATCHUPS_OPEN"; }
    else { m.lineup = SEEDLU[m.id].lineup; m.status = SEEDLU[m.id].status; }
  });
  applyWeather();
}
const due = (m, h) => `${day(new Date(new Date(m.teeTime) - h * 3600e3).toISOString())} ${time(new Date(new Date(m.teeTime) - h * 3600e3).toISOString())}`;

function pairEditor(m, d, side, pairs, editable) {
  const tid = side === "away" ? m.away : m.home, used = new Set(pairs.flat().filter(Boolean));
  const slots = pairs.map((p, i) => {
    const c = pairCheck(d, p);
    return `<div class="lus ${c.ok ? "ok" : p.some(Boolean) ? "bad" : ""}"><div class="lush"><b>Pairing ${i + 1}</b><span class="pill ${c.ok ? "g" : p.some(Boolean) ? "r" : ""}">${esc(c.msg)}</span></div><div class="lusl">${p.map((pid, j) => {
      const sel = LSEL === `${side}:${i}:${j}`;
      return pid ? `<button type="button" class="luc ${sel ? "sel" : ""}" ${editable ? `data-lu-slot="${side}:${i}:${j}"` : "disabled"}>${av(pid)}<span>${esc(pname(pid))}<small>GHIN ${fmt(effIdx(pl(pid)))}</small></span>${editable ? '<i aria-hidden="true">×</i>' : ""}</button>`
        : `<button type="button" class="luc empty ${sel ? "sel" : ""}" ${editable ? `data-lu-slot="${side}:${i}:${j}"` : "disabled"}>${editable ? "+ Add player" : "Empty"}</button>`;
    }).join("")}</div></div>`;
  }).join("");
  const pool = editable ? `<h3 style="margin:18px 0 8px">${esc(team(tid).name)} roster</h3><p class="note" style="margin:0 0 10px">Tap a player to drop them into ${LSEL ? "the selected spot" : "the next open spot"}. Lowest GHIN first.</p><div class="lup">${roster(tid).map((p) => {
    const st = effSt(p), ok = OKST.includes(st) && effIdx(p) <= d.indivCap;
    return `<button type="button" class="lupc ${used.has(p.id) ? "used" : ""} ${ok ? "" : "no"}" data-lu-player="${p.id}" ${used.has(p.id) ? "disabled" : ""}>${av(p.id)}<span>${esc(p.name)}<small>GHIN ${fmt(effIdx(p))}${st === "PENDING" ? " · not verified" : effIdx(p) > d.indivCap ? " · over cap" : ""}</small></span></button>`;
  }).join("")}</div>` : "";
  return `<div class="lug">${slots}</div>${pool}`;
}

V.lineup = (id) => {
  const m = match(id); if (!m) return notFound();
  const d = div(m.divisionId), s = luOf(m), co = course(m.courseId), c = clubOfCourse(m.courseId);
  const step = s.locked ? 3 : s.awayAt ? 2 : 1;
  const head = `<div class="pg"><p class="lab">Set lineup · Week ${m.week} · ${esc(divName(d))}</p><h1>${esc(team(m.away).name)} @ ${esc(team(m.home).name)}</h1>
    <p class="note">${esc(c.name)} · ${esc(day(m.teeTime, { weekday: "long", month: "long", day: "numeric" }))} · ${esc(tn(d, co))} tees · pairing cap ${d.pairingCap} combined, ${d.indivCap} per player</p>
    <ol class="lstep">${[["Away submits 4 pairings", `due ${due(m, 48)}`], ["Home sets pairings and who plays who", `due ${due(m, 24)}`], ["Locked · tee times set", m.tees.map(time).join(", ")]].map(([t, sub], i) => `<li class="${step > i + 1 ? "done" : step === i + 1 ? "on" : ""}"><b>${i + 1}</b><span>${t}<small>${esc(sub)}</small></span></li>`).join("")}</ol>`;
  if (!can("submit")) return head + `<div class="warn">Only captains and league admins set lineups. Switch "View as" to Captain to try it.</div></div>`;
  if (s.locked) {
    const chip = (side, pi, j, pid) => `<button type="button" class="swc ${SWP === `${side}:${pi}:${j}` ? "sel" : ""}" data-sw="${side}:${pi}:${j}" title="Swap this player">${esc(pname(pid))}${(s.swaps || []).some((w) => w.in === pid) ? ' <span class="pill g">in</span>' : ""}<i aria-hidden="true">⇄</i></button>`;
    const rows = s.away.map((a, k) => `<div class="ct"><span class="cn">MATCH ${k + 1}<br>${esc(time(m.tees[k]))}</span><span class="pr">${a.map((x, j) => chip("away", k, j, x)).join("")}<small class="note">${esc(team(m.away).name)}</small></span><span class="s">vs</span><span class="pr r">${s.home[s.assign[k]].map((x, j) => chip("home", s.assign[k], j, x)).join("")}<small class="note">${esc(team(m.home).name)}</small></span></div>`).join("");
    let picker = "";
    if (SWP) {
      const [side, pi, j] = SWP.split(":"), tid = side === "away" ? m.away : m.home, pair = s[side][pi], out = pair[j];
      const inLineup = new Set([...s.away.flat(), ...s.home.flat()]);
      const cands = roster(tid).filter((p) => !inLineup.has(p.id)).map((p) => { const np = pair.map((x, i) => (i === +j ? p.id : x)); return { p, c: pairCheck(d, np) }; });
      picker = `<div class="card swp" style="margin-top:14px"><h3 style="margin:0 0 4px">Swap out ${esc(pname(out))}</h3><p class="note" style="margin:0 0 10px">Pick a rostered ${esc(team(tid).name)} player who isn't already playing. The pairing slot, matchup and tee time stay the same, and the new pairing still has to fit the ${d.pairingCap} combined cap (<a href="#rulebook-3-8">Rulebook 3.8</a>).</p>
        <div class="lup">${cands.map(({ p, c }) => `<button type="button" class="lupc ${c.ok ? "" : "no"}" ${c.ok ? `data-sw-in="${p.id}"` : "disabled"}>${av(p.id)}<span>${esc(p.name)}<small>GHIN ${fmt(effIdx(p))} · ${esc(c.ok ? c.msg : c.msg)}</small></span></button>`).join("") || '<p class="note">No one else on the roster is free.</p>'}</div>
        <button class="btn o sm" style="margin-top:10px" data-sw-cancel>Cancel</button></div>`;
    }
    const log = (s.swaps || []).length ? `<div class="card" style="margin-top:14px"><h3 style="margin:0 0 6px">Swaps after lock</h3>${s.swaps.map((w) => `<p class="note" style="margin:4px 0">${esc(day(w.at))} ${esc(time(w.at))} · ${esc(team(w.side === "away" ? m.away : m.home).name)}: <b>${esc(pname(w.in))}</b> in for ${esc(pname(w.out))}</p>`).join("")}</div>` : "";
    return head + `<div class="card"><div class="rh" style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap"><h2 style="margin:0">Locked: who plays who</h2><span class="pill g">Locked${s.lockedAt ? " · " + esc(day(s.lockedAt)) + " " + esc(time(s.lockedAt)) : ""}</span></div>
      ${rows}
      <p class="note">Someone drop out? Tap their name to make a clean swap with another rostered player. Pairings, matchups and tee times don't change. Groups tee off 10 minutes apart.</p>
      <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:12px"><a class="btn" href="#submit" data-pick="${esc(m.id)}">Start live scoring</a><a class="btn o" href="#match-${esc(m.id)}">Match page</a>${s.seed && !LU[m.id] ? "" : `<button class="btn o" data-lu-act="reset">Reset this demo lineup</button>`}</div></div>${picker}${log}</div>`;
  }
  const sideTabs = `<div class="seg2" role="tablist" style="margin:16px 0">${[["away", `Away captain · ${team(m.away).name}`], ["home", `Home captain · ${team(m.home).name}`]].map(([k, l]) => `<button role="tab" aria-selected="${LSIDE === k}" class="${LSIDE === k ? "on" : ""}" data-lu-side="${k}">${esc(l)}</button>`).join("")}</div><p class="note" style="margin:-6px 0 14px">Demo: switch between the two captains to run the whole flow yourself.</p>`;
  let body = "";
  if (LSIDE === "away") {
    if (s.awayAt) body = `<div class="warn" style="border-color:#2E8B57;background:#E9F6EE">Submitted ${esc(day(s.awayAt))} ${esc(time(s.awayAt))}. The home captain can now see these and set the matchups.</div>${pairEditor(m, d, "away", s.away, false)}<button class="btn o" style="margin-top:14px" data-lu-act="unsubmit">Take back and edit</button>`;
    else body = `<div class="warn">The home captain can't see your pairings until you submit. Due ${esc(due(m, 48))}.</div>${pairEditor(m, d, "away", s.away, true)}<div style="margin-top:16px"><button class="btn" data-lu-act="submit" ${sideOk(d, s.away) ? "" : "disabled"}>Submit away pairings</button></div>`;
  } else {
    const awayBlock = s.awayAt ? `<h2 style="margin:0 0 8px">Away pairings</h2>${pairEditor(m, d, "away", s.away, false)}`
      : `<div class="warn">${esc(team(m.away).name)}'s pairings are hidden until their captain submits (due ${esc(due(m, 48))}). You can build your pairings now.</div>`;
    const assign = s.awayAt ? `<h2 style="margin:22px 0 8px">Who plays who</h2><p class="note" style="margin:0 0 10px">Drag one of your pairings onto another match to swap them, or use the arrows.</p><div class="card dnd">${s.away.map((a, k) => { const hp = s.home[s.assign[k]]; return `<div class="ct"><span class="cn">MATCH ${k + 1}<br>${esc(time(m.tees[k]))}</span><span class="pr">${a.map((x) => esc(pname(x))).join("<br>")}</span><span class="s">vs</span><span class="pr r"><span class="hpw"><button type="button" class="hpc" data-hp="${k}" aria-label="Your pairing ${s.assign[k] + 1} plays match ${k + 1}. Drag to another match to swap."><b aria-hidden="true">⠿</b><span><small>Pairing ${s.assign[k] + 1}</small>${esc(hp.some(Boolean) ? hp.map((x) => (x ? pname(x) : "–")).join(" & ") : "empty")}</span></button><span class="hpm"><button type="button" data-hp-mv="${k}:-1" aria-label="Move up" ${k === 0 ? "disabled" : ""}>▲</button><button type="button" data-hp-mv="${k}:1" aria-label="Move down" ${k === 3 ? "disabled" : ""}>▼</button></span></span></span></div>`; }).join("")}</div>` : "";
    const perm = new Set(s.assign).size === 4, ready = !!s.awayAt && sideOk(d, s.home) && perm;
    body = `${awayBlock}<h2 style="margin:22px 0 8px">Your pairings · ${esc(team(m.home).name)}</h2>${pairEditor(m, d, "home", s.home, true)}${assign}
      ${!perm && s.awayAt ? `<div class="warn r">Each home pairing can only play one match.</div>` : ""}
      <div style="margin-top:16px"><button class="btn" data-lu-act="lock" ${ready ? "" : "disabled"}>Lock lineup and set tee times</button>${!s.awayAt ? '<span class="note" style="margin-left:10px">Waiting on the away captain</span>' : ""}</div>`;
  }
  return head + sideTabs + body + "</div>";
};

V.lineups = () => {
  const d = dv(), ms = D.matches.filter((m) => m.divisionId === d.id && (lineupOpen(m) || m.status === "LOCKED")).sort(by("teeTime"));
  const stt = (m) => { const s = luOf(m); return s.locked ? ["Locked", "g"] : s.awayAt ? ["Home to set matchups", "y"] : ["Away pairings due", ""]; };
  return `<div class="pg"><p class="lab">${divLab()}</p><h1>Lineups</h1><p class="note">Upcoming matches in ${esc(divName(d))}. Away captains submit 4 pairings first (48 hours before); home captains then set theirs and pick who plays who (24 hours before).</p>
  ${can("submit") ? "" : `<div class="warn">Switch "View as" to Captain to set lineups.</div>`}
  <div class="mcards">${ms.map((m) => { const [st, cls] = stt(m); return `<a class="mcard" href="#lineup-${esc(m.id)}" style="color:var(--tx)"><div class="mh"><span>Week ${m.week} · ${esc(day(m.teeTime))} · ${esc(time(m.tees[0]))}</span><span class="pill ${cls}">${esc(st)}</span></div><div class="r">${bd(team(m.away).clubId, "sm")}<span>${esc(team(m.away).name)}</span></div><div class="r">${bd(team(m.home).clubId, "sm")}<span>@ ${esc(team(m.home).name)}</span><b style="font-size:13px;color:var(--lk)">Open →</b></div></a>`; }).join("") || `<p class="note">No upcoming matches need lineups in this division.</p>`}</div></div>`;
};

function luClick(e) {
  const mid = (location.hash.match(/^#lineup-(.+)$/) || [])[1]; if (!mid) return false;
  const m = match(mid), d = div(m.divisionId);
  const t = e.target.closest("[data-lu-side],[data-lu-slot],[data-lu-player],[data-lu-act],[data-sw],[data-sw-in],[data-sw-cancel],[data-hp-mv]"); if (!t) return false;
  const s = (LU[mid] = LU[mid] && !LU[mid].cleared ? LU[mid] : JSON.parse(JSON.stringify(luOf(m))));
  if ("sw" in t.dataset) { SWP = SWP === t.dataset.sw ? null : t.dataset.sw; keepScroll(render); if (SWP) setTimeout(() => document.querySelector(".swp")?.scrollIntoView({ block: "nearest", behavior: "smooth" }), 0); return true; }
  if ("swCancel" in t.dataset) { SWP = null; keepScroll(render); return true; }
  if (t.dataset.swIn && SWP) {
    const [side, pi, j] = SWP.split(":"), out = s[side][pi][j];
    s[side][pi][j] = t.dataset.swIn; (s.swaps = s.swaps || []).push({ at: new Date().toISOString(), side, out, in: t.dataset.swIn }); SWP = null;
    toast(`${pname(t.dataset.swIn)} is in for ${pname(out)}.`);
  } else if (t.dataset.hpMv) {
    const [k, dir] = t.dataset.hpMv.split(":").map(Number), j = k + dir; if (j < 0 || j > 3) return true;
    [s.assign[k], s.assign[j]] = [s.assign[j], s.assign[k]];
  } else if (t.dataset.luSide) { LSIDE = t.dataset.luSide; LSEL = null; }
  else if (t.dataset.luSlot) {
    const [side, i, j] = t.dataset.luSlot.split(":"); const cur = s[side][i][j];
    if (cur) { s[side][i][j] = null; LSEL = t.dataset.luSlot; } else LSEL = LSEL === t.dataset.luSlot ? null : t.dataset.luSlot;
  } else if (t.dataset.luPlayer) {
    const side = LSIDE, pairs = s[side];
    let slot = LSEL && LSEL.startsWith(side + ":") ? LSEL.split(":").slice(1).map(Number) : null;
    if (!slot) { for (let i = 0; i < 4 && !slot; i++) for (let j = 0; j < 2 && !slot; j++) if (!pairs[i][j]) slot = [i, j]; }
    if (!slot) { toast("All 8 spots are full. Tap a player in a pairing to free a spot."); return true; }
    pairs[slot[0]][slot[1]] = t.dataset.luPlayer; LSEL = null;
  } else if (t.dataset.luAct === "submit") {
    if (!sideOk(d, s.away)) return true; s.awayAt = new Date().toISOString(); LSIDE = "home"; toast("Away pairings submitted. Switched to the home captain.");
  } else if (t.dataset.luAct === "unsubmit") { s.awayAt = null; }
  else if (t.dataset.luAct === "lock") {
    if (!(s.awayAt && sideOk(d, s.home) && new Set(s.assign).size === 4)) return true;
    s.locked = true; s.lockedAt = new Date().toISOString(); toast("Lineup locked. Tee times are set.");
  } else if (t.dataset.luAct === "reset") { LU[mid] = { cleared: true }; LSIDE = "away"; LSEL = null; luSave(mid); delete LU[mid]; store("ccg3-lineups", LU); applyLineups(); keepScroll(render); return true; }
  luSave(mid); keepScroll(render); return true;
}
// drag a home pairing onto another match to swap who plays who (pointer events: mouse, touch and pen)
let HPD = null;
app.addEventListener("pointerdown", (e) => {
  const b = e.target.closest(".hpc"); if (!b || e.button > 0) return;
  HPD = { k: +b.dataset.hp, x: e.clientX, y: e.clientY, el: b, ghost: null, over: null, id: e.pointerId };
});
addEventListener("pointermove", (e) => {
  if (!HPD) return;
  if (!HPD.ghost) {
    if (Math.hypot(e.clientX - HPD.x, e.clientY - HPD.y) < 6) return;
    const r = HPD.el.getBoundingClientRect(); HPD.ghost = HPD.el.cloneNode(true); HPD.ghost.classList.add("ghost");
    Object.assign(HPD.ghost.style, { width: r.width + "px", left: r.left + "px", top: r.top + "px" }); HPD.dx = e.clientX - r.left; HPD.dy = e.clientY - r.top;
    document.body.appendChild(HPD.ghost); HPD.el.classList.add("lifting"); try { HPD.el.setPointerCapture(HPD.id); } catch {}
  }
  e.preventDefault();
  HPD.ghost.style.left = e.clientX - HPD.dx + "px"; HPD.ghost.style.top = e.clientY - HPD.dy + "px";
  const edge = e.clientY < 70 ? -1 : e.clientY > innerHeight - 70 ? 1 : 0;           // auto-scroll near the screen edges
  clearInterval(HPD.auto); if (edge) HPD.auto = setInterval(() => scrollBy(0, edge * 14), 16);
  const under = document.elementFromPoint(e.clientX, e.clientY)?.closest(".hpc:not(.ghost)");
  document.querySelectorAll(".hpc.over").forEach((x) => x.classList.remove("over"));
  HPD.over = under && under !== HPD.el ? +under.dataset.hp : null; if (HPD.over != null) under.classList.add("over");
}, { passive: false });
addEventListener("pointerup", () => {
  if (!HPD) return; const d = HPD; HPD = null; clearInterval(d.auto);
  if (!d.ghost) return; d.ghost.remove(); d.el.classList.remove("lifting");
  if (d.over == null) { keepScroll(render); return; }
  const mid = (location.hash.match(/^#lineup-(.+)$/) || [])[1]; if (!mid) return;
  const m = match(mid), s = (LU[mid] = LU[mid] && !LU[mid].cleared ? LU[mid] : JSON.parse(JSON.stringify(luOf(m))));
  [s.assign[d.k], s.assign[d.over]] = [s.assign[d.over], s.assign[d.k]];
  luSave(mid); keepScroll(render); toast(`Swapped matches ${d.k + 1} and ${d.over + 1}.`);
});
addEventListener("pointercancel", () => { clearInterval(HPD?.auto); if (HPD?.ghost) HPD.ghost.remove(); HPD?.el.classList.remove("lifting"); HPD = null; });
app.addEventListener("click", (e) => { if (luClick(e)) e.preventDefault(); });
app.addEventListener("click", (e) => { const tr = e.target.closest("tr[data-href]"); if (tr && !e.target.closest("a,button,select,input")) location.hash = tr.dataset.href; });
app.addEventListener("keydown", (e) => { const tr = e.target.closest?.("tr[data-href]"); if (tr && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); location.hash = tr.dataset.href; } });
app.addEventListener("change", (e) => {
  const sel = e.target.closest("[data-lu-assign]"); if (!sel) return;
  const mid = location.hash.slice(8), m = match(mid); const s = (LU[mid] = LU[mid] && !LU[mid].cleared ? LU[mid] : JSON.parse(JSON.stringify(luOf(m))));
  const k = +sel.dataset.luAssign, v = +sel.value, other = s.assign.indexOf(v);
  if (other >= 0 && other !== k) s.assign[other] = s.assign[k];       // swap so each home pairing plays once
  s.assign[k] = v; luSave(mid); keepScroll(render);
});

// ---------- weather & darkness controls (Rulebook 10) ----------
const WXR = { LIGHTNING: "Lightning", WEATHER: "Heavy rain / storms", CLOSURE: "Course closed (unplayable)", DARKNESS: "Darkness" };
const WXA = { POSTPONED_WEATHER: ["Postpone", "Called before tee-off. Rescheduled to a make-up date (10.2, 10.6)."], SUSPENDED_WEATHER: ["Suspend play", "Play stopped on the course. 30-minute wait, then the host club decides (10.3)."], SUSPENDED_RESUMABLE: ["Stopped before cutoff · resume later", "Not every pairing reached the cutoff. Resume from where play stopped (10.6)."], CANCELLED: ["Cancel · no make-up", "No make-up date before the playoffs. Counts as no result for both teams."] };
const SEED_WX = {
  "m-semi-adv-7-1": { status: "POSTPONED_WEATHER", stopped: "LIGHTNING", makeup: "2027-06-24T22:30:00.000Z", note: "Thunderstorms with lightning forecast all afternoon. The head pro closed the course at 8:10 AM and told both captains.", at: "2027-06-15T12:10:00.000Z", by: "League admin, on the host club's call", seed: true },
  "m-semi-adv-8-3": { status: "CANCELLED", stopped: "CLOSURE", note: "Course closed for flood repairs through the end of June. No make-up date fits before the playoffs, so the league cancelled it: no points either way.", at: "2027-06-18T14:00:00.000Z", by: "League admin", seed: true },
};
let WXO = load("ccg3-wx", null) || JSON.parse(JSON.stringify(SEED_WX));
let WXEDIT = null;
function applyWeather() {
  D.matches.forEach((m) => { const o = WXO[m.id]; if (o && !score(m)) { m.status = o.status; m.stopped = o.stopped; m.wx = o; } });
}
async function wxSave() {
  store("ccg3-wx", WXO); applyLineups(); STATS.clear();
  if (db) { try { await db.doc("ghin/weather").set({ o: WXO }); } catch { toast("Saved on this device only (league admins save for everyone)"); } }
}
function wxPanel(m) {
  if (!can("admin")) return "";
  const o = WXO[m.id], cur = o?.status || "", d = div(m.divisionId), cut = d.holes === 9 ? 7 : 9;
  const opts = Object.entries(WXA).map(([k, [l]]) => `<option value="${k}" ${cur === k ? "selected" : ""}>${esc(l)}</option>`).join("");
  return `<form class="card wxp" data-wx-form="${esc(m.id)}" style="margin-top:18px"><div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><h3 style="margin:0">League controls · weather &amp; darkness</h3><span class="pill">${o ? "Override on" : "No weather call"}</span></div>
    <p class="note" style="margin:6px 0 12px">The host club's head pro or superintendent makes the call; the league records it here so both teams and the schedule update. ${d.holes === 18 ? "An" : "A"} ${d.holes}-hole match is official once every pairing finishes ${cut} holes (<a href="#rulebook-10-4">10.4</a>).</p>
    <div class="two"><div><label class="fl" for="wxa">What happened</label><select class="fi" id="wxa" name="status">${opts}</select></div><div><label class="fl" for="wxr">Reason</label><select class="fi" id="wxr" name="reason">${Object.entries(WXR).map(([k, l]) => `<option value="${k}" ${o?.stopped === k ? "selected" : ""}>${esc(l)}</option>`).join("")}</select></div></div>
    <div class="two"><div><label class="fl" for="wxm">Make-up date and time (if any)</label><input class="fi" id="wxm" name="makeup" type="datetime-local" value="${o?.makeup ? esc(new Date(new Date(o.makeup) - new Date(o.makeup).getTimezoneOffset() * 6e4).toISOString().slice(0, 16)) : ""}"></div><div><label class="fl" for="wxn">Note to both teams</label><input class="fi" id="wxn" name="note" value="${esc(o?.note || "")}" placeholder="e.g. Head pro closed the course at 2:40 PM"></div></div>
    <div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn" type="submit">${o ? "Update" : "Record weather call"}</button>${o ? `<button class="btn o" type="button" data-wx-clear="${esc(m.id)}">Clear · back to scheduled</button>` : ""}</div></form>`;
}
function wxNotice(m) {
  const o = m.wx; if (!o) return "";
  const why = (WXR[o.stopped] || "Weather").toLowerCase();
  const head = { POSTPONED_WEATHER: `Postponed: ${why}`, SUSPENDED_WEATHER: `Play suspended: ${why}`, SUSPENDED_RESUMABLE: `Stopped before the cutoff: ${why}`, CANCELLED: `Cancelled: ${why}` }[o.status];
  const what = { POSTPONED_WEATHER: o.makeup ? `New date: <b>${esc(day(o.makeup, { weekday: "long", month: "long", day: "numeric" }))} at ${esc(time(o.makeup))}</b>. Same pairings unless a captain re-submits; lineups reopen for the new date.` : "A make-up date is being set within the make-up window before the playoffs.", SUSPENDED_WEATHER: "Everyone off the course. Play resumes only when the host club says it's safe; after 30 minutes the club decides whether the course reopens today.", SUSPENDED_RESUMABLE: o.makeup ? `Resumes <b>${esc(day(o.makeup, { weekday: "long", month: "long", day: "numeric" }))} at ${esc(time(o.makeup))}</b> from the hole each pairing reached, with scores so far.` : "Resumes on a later date from where play stopped, with the same pairings and scores so far.", CANCELLED: "No make-up date fits before the playoffs. The match counts as <b>no result</b>: no win, loss or points for either team." }[o.status];
  return `<div class="warn r wxn" style="margin-top:16px"><b>${esc(head)}.</b> ${what}${o.note ? `<div style="margin-top:6px">“${esc(o.note)}”</div>` : ""}<div class="note" style="margin-top:6px">${esc(o.by || "League admin")} · ${esc(day(o.at))} ${esc(time(o.at))} · <a href="#rulebook-10">Weather &amp; darkness policy</a></div></div>`;
}
V.weather = () => {
  if (!can("admin")) return `<div class="pg"><h1>Weather &amp; schedule</h1><div class="warn">League admins only. Switch "View as" to League admin to see this page.</div></div>`;
  const ms = D.matches.filter((m) => !score(m) || m.wx).sort(by("teeTime"));
  const wk = [...new Set(ms.map((m) => m.week))];
  return `<div class="pg"><p class="lab">League admin · ${esc(D.season)}</p><h1>Weather &amp; schedule</h1><p class="note">Record a postponement, suspension or cancellation when a host club calls it. Open a match to change it; both teams and every schedule view update.</p>
  ${Object.keys(WXO).length ? `<h2 style="margin:20px 0 8px">Weather calls on record</h2><div class="tw"><table class="stk"><thead><tr><th class="l">Match</th><th class="l">Division</th><th class="l">Call</th><th class="l">Make-up</th></tr></thead><tbody>${Object.entries(WXO).map(([id, o]) => { const m = match(id); if (!m) return ""; return `<tr data-href="match-${esc(id)}" tabindex="0"><td class="l"><b>${esc(team(m.away).short || team(m.away).name)} @ ${esc(team(m.home).short || team(m.home).name)}</b><div class="note">Week ${m.week} · ${esc(day(m.teeTime))}</div></td><td class="l">${esc(divName(div(m.divisionId)))}</td><td class="l"><span class="pill r">${esc(WXA[o.status][0])}</span> ${esc(WXR[o.stopped] || "")}</td><td class="l">${o.makeup ? esc(day(o.makeup) + " " + time(o.makeup)) : "–"}</td></tr>`; }).join("")}</tbody></table></div>` : ""}
  ${wk.map((w) => `<h2 style="margin:22px 0 8px">Week ${w}</h2><div class="tw"><table class="stk"><thead><tr><th class="l">Match</th><th class="l">Division</th><th class="l">Course</th><th class="l">Status</th></tr></thead><tbody>${ms.filter((m) => m.week === w).map((m) => { const [st, cls] = statusOf(m); return `<tr data-href="match-${esc(m.id)}" tabindex="0"><td class="l"><b>${esc(team(m.away).name)} @ ${esc(team(m.home).name)}</b><div class="note">${esc(day(m.teeTime))} · ${esc(time(m.tees[0]))}</div></td><td class="l">${esc(divName(div(m.divisionId)))}</td><td class="l">${esc(clubOfCourse(m.courseId).name)}</td><td class="l"><span class="pill ${cls}">${esc(st)}</span></td></tr>`; }).join("")}</tbody></table></div>`).join("")}
  <p class="note" style="margin-top:14px"><button class="btn o sm" data-wx-reset>Reset weather examples</button></p></div>`;
};
app.addEventListener("submit", (e) => {
  const f = e.target.closest("[data-wx-form]"); if (!f) return; e.preventDefault();
  const id = f.dataset.wxForm, fd = new FormData(f), mk = fd.get("makeup");
  WXO[id] = { status: fd.get("status"), stopped: fd.get("reason"), makeup: mk ? new Date(mk).toISOString() : null, note: String(fd.get("note") || "").trim(), at: new Date().toISOString(), by: "League admin" };
  if (WXO[id].status === "CANCELLED") WXO[id].makeup = null;
  wxSave(); toast("Weather call recorded. Both teams see it now."); keepScroll(render);
});
app.addEventListener("click", (e) => {
  const c = e.target.closest("[data-wx-clear]"); if (c) { delete WXO[c.dataset.wxClear]; wxSave(); toast("Cleared. The match is back on the schedule."); keepScroll(render); return; }
  if (e.target.closest("[data-wx-reset]")) { WXO = JSON.parse(JSON.stringify(SEED_WX)); wxSave(); keepScroll(render); }
});

// ---------- GHIN admin & watchlist (spec 5.5, Rulebook 12) ----------
let GO = load("ccg3-ghin", { players: {}, flags: {}, hist: {} });
const effSt = (p) => GO.players[p.id]?.gst ?? p.gst;
const effIdx = (p) => GO.players[p.id]?.cur ?? p.idx;
const effCur = (p) => GO.players[p.id]?.cur ?? p.cur;
const effHist = (p) => [...p.hist, ...(GO.hist[p.id] || [])].sort((a, b) => (a[0] < b[0] ? -1 : 1));
const FLAGR = { INDEX_JUMP: "Big index jump", SLR_MISMATCH: "GHIN far from league rating", DUPLICATE_GHIN: "Same GHIN on two players", POSTING_ANOMALY: "Unusual posting pattern" };
const FLAGS = { OPEN: ["Open", "r"], REVIEWING: ["Reviewing", "y"], CLEARED: ["Cleared", "g"], ACTION_TAKEN: ["Action taken", "n"] };
let GSEL = null, GCSV = "", GPREV = null; SEG.gdiv = SEG.gdiv || "all";
async function goSave() { store("ccg3-ghin", GO); if (db) { try { await db.doc("ghin/state").set(GO); } catch { toast("Saved on this device. Only the league owner can save GHIN changes for everyone."); } } }

function ghinChart(p) {
  const h = effHist(p); if (!h.length) return "";
  const W = 640, H = 200, pad = 34, xs = h.map((x) => +new Date(x[0])), ys = [...h.map((x) => x[1]), p.slr];
  const x0 = Math.min(...xs), x1 = Math.max(...xs) || x0 + 1, y0 = Math.floor(Math.min(...ys) - 1), y1 = Math.ceil(Math.max(...ys) + 1);
  const X = (t) => pad + ((t - x0) / (x1 - x0 || 1)) * (W - pad * 2), Y = (v) => H - pad + 6 - ((v - y0) / (y1 - y0)) * (H - pad * 1.6);
  const pts = h.map((x) => `${X(+new Date(x[0])).toFixed(1)},${Y(x[1]).toFixed(1)}`).join(" ");
  const reg = p.idx;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="GHIN history for ${esc(p.name)}" style="width:100%;height:auto;max-height:240px">
    ${[y0, (y0 + y1) / 2, y1].map((v) => `<line x1="${pad}" x2="${W - pad}" y1="${Y(v)}" y2="${Y(v)}" stroke="#E2E7EF"/><text x="${pad - 6}" y="${Y(v) + 4}" text-anchor="end" font-size="11" fill="#5D6A85">${fmt(v)}</text>`).join("")}
    <line x1="${pad}" x2="${W - pad}" y1="${Y(p.slr)}" y2="${Y(p.slr)}" stroke="#FFB800" stroke-width="2" stroke-dasharray="6 5"/><text x="${W - pad}" y="${Y(p.slr) - 6}" text-anchor="end" font-size="11" font-weight="700" fill="#7E5E00">League rating (SLR) ${fmt(p.slr)}</text>
    <line x1="${pad}" x2="${W - pad}" y1="${Y(reg)}" y2="${Y(reg)}" stroke="#94A3B8" stroke-dasharray="2 4"/><text x="${pad + 4}" y="${Y(reg) - 6}" font-size="11" fill="#5D6A85">At registration ${fmt(reg)}</text>
    <polyline points="${pts}" fill="none" stroke="#003AB8" stroke-width="2.5"/>${h.map((x) => `<circle cx="${X(+new Date(x[0]))}" cy="${Y(x[1])}" r="3.5" fill="${x[2] === "CSV_SYNC" ? "#003AB8" : "#001A52"}"><title>${esc(x[0])}: ${fmt(x[1])} (${esc(x[2])})</title></circle>`).join("")}
    <text x="${pad}" y="${H - 6}" font-size="11" fill="#5D6A85">${esc(h[0][0])}</text><text x="${W - pad}" y="${H - 6}" text-anchor="end" font-size="11" fill="#5D6A85">${esc(h[h.length - 1][0])}</text></svg>`;
}
function csvPreview(txt) {
  const rows = [];
  txt.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).forEach((l, i) => {
    const [num, val, at] = l.split(",").map((x) => x.trim());
    if (i === 0 && /ghin/i.test(num)) return;
    const p = D.players.find((x) => x.ghin === num), v = parseFloat(val), date = at || new Date().toISOString().slice(0, 10);
    rows.push({ num, p, v, date, err: !p ? "No player with this GHIN" : isNaN(v) ? "Index isn't a number" : "", delta: p && !isNaN(v) ? v - effCur(p) : null });
  });
  return rows;
}
V.ghin = () => {
  const d = dv();
  if (!can("admin")) return `<div class="pg"><h1>GHIN & watchlist</h1><div class="warn">League admins only. Switch "View as" to League admin to see this page.</div></div>`;
  const ps = D.players.filter((p) => SEG.gdiv === "all" || team(p.teamId).divisionId === d.id);
  const flags = D.flags.map((f) => ({ ...f, ...(GO.flags[f.id] || {}) }));
  const openN = flags.filter((f) => f.status === "OPEN" || f.status === "REVIEWING").length;
  const unv = D.players.filter((p) => !OKST.includes(effSt(p))).length;
  const sel = GSEL && pl(GSEL);
  const kpi = `<div class="segt" style="margin:14px 0 20px"><div><small>Players</small><b>${D.players.length}</b><span>all divisions</span></div><div><small>Verified</small><b>${D.players.length - unv}</b><span>can be in a lineup</span></div><div><small>Not verified</small><b style="color:${unv ? "#AE3623" : "inherit"}">${unv}</b><span>blocked from lineups</span></div><div><small>Watchlist</small><b style="color:${openN ? "#AE3623" : "inherit"}">${openN}</b><span>open or reviewing</span></div></div>`;
  const watch = `<h2 style="margin:0 0 6px">Watchlist</h2><p class="note" style="margin:0 0 12px">A flag is a prompt to look closer, never proof (<a href="#rulebook-12-3">Rulebook 12.3</a>). Tap a player to see their GHIN history.</p><div class="wl">${flags.map((f) => {
    const p = pl(f.player), [stl, stc] = FLAGS[f.status] || [f.status, ""];
    return `<div class="card wlc"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><b>${esc(FLAGR[f.reason] || f.reason)}</b><span class="pill ${stc}">${esc(stl)}</span></div>
      <button class="lnk" data-g-sel="${p.id}">${esc(p.name)}</button> <span class="note">· ${esc(team(p.teamId).name)} · GHIN ${esc(p.ghin)}</span>
      <p style="margin:6px 0">${esc(f.detail)}</p>${f.notes ? `<p class="note" style="margin:0 0 8px">Note: ${esc(f.notes)}</p>` : ""}
      <div style="display:flex;gap:6px;flex-wrap:wrap">${[["REVIEWING", "Reviewing"], ["CLEARED", "Clear"], ["ACTION_TAKEN", "Action taken"], ["OPEN", "Reopen"]].filter(([k]) => k !== f.status).map(([k, l]) => `<button class="btn o sm" data-g-flag="${f.id}" data-v="${k}">${l}</button>`).join("")}</div></div>`;
  }).join("")}</div>`;
  const hist = sel ? `<div class="card" id="ghist" style="margin-top:18px"><div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><h3 style="margin:0">${esc(sel.name)} · GHIN history</h3><button class="btn o sm" data-g-sel="">Close</button></div><p class="note">${esc(team(sel.teamId).name)} · GHIN #${esc(sel.ghin)} · registration ${fmt(sel.idx)} → now ${fmt(effCur(sel))} (${sg(effCur(sel) - sel.idx)}) · SLR ${fmt(sel.slr)}</p>${ghinChart(sel)}</div>` : "";
  const csv = `<h2 style="margin:28px 0 6px">CSV sync</h2><p class="note" style="margin:0 0 10px">Paste rows of <code>ghin_number, index_value, recorded_at</code>. You'll see every change before anything is saved. Each row is added to that player's history; nothing is pulled from the GHIN website.</p>
    <textarea class="fi" id="gcsv" rows="4" placeholder="ghin_number,index_value,recorded_at&#10;4103886,11.9,2027-05-20" style="font-family:ui-monospace,monospace">${esc(GCSV)}</textarea>
    <div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px"><button class="btn o" data-g-act="preview">Preview changes</button><button class="btn o" data-g-act="sample">Fill in a sample</button>${GPREV && GPREV.some((r) => !r.err) ? `<button class="btn" data-g-act="apply">Apply ${GPREV.filter((r) => !r.err).length} changes</button>` : ""}</div>
    ${GPREV ? `<div class="tw" style="margin-top:12px"><table class="stk"><thead><tr><th class="l">GHIN #</th><th class="l">Player</th><th>Now</th><th>New</th><th>Change</th><th class="l">Check</th></tr></thead><tbody>${GPREV.map((r) => `<tr><td class="l">${esc(r.num)}</td><td class="l">${r.p ? esc(r.p.name) : "–"}</td><td>${r.p ? fmt(effCur(r.p)) : "–"}</td><td>${isNaN(r.v) ? "–" : fmt(r.v)}</td><td>${r.delta == null ? "–" : sg(r.delta)}</td><td class="l">${r.err ? `<span class="pill r">${esc(r.err)}</span>` : Math.abs(r.delta) >= 3 ? `<span class="pill y">Jump of 3+: double-check</span>` : `<span class="pill g">OK</span>`}</td></tr>`).join("")}</tbody></table></div>` : ""}`;
  const table = `<div style="display:flex;justify-content:space-between;align-items:end;gap:10px;flex-wrap:wrap;margin:28px 0 8px"><h2 style="margin:0">Players</h2>${segBtns("gdiv", SEG.gdiv, [["all", "All divisions"], ["div", divName(d)]])}</div>
    <div class="tw"><table class="stk"><thead><tr><th class="l">Player</th><th class="l">Team</th><th>GHIN #</th>${th("At reg.", "ghin")}<th>Now</th><th>Change</th>${th("SLR", "slr")}<th class="l">Status</th><th class="l"></th></tr></thead><tbody>${ps.map((p) => {
      const st = effSt(p), [sl, sc] = GHST[st] || [st, ""], dl = effCur(p) - p.idx;
      return `<tr><td class="l"><button class="lnk" data-g-sel="${p.id}">${esc(p.name)}</button></td><td class="l">${esc(team(p.teamId).name)}</td><td>${esc(p.ghin)}</td><td>${fmt(p.idx)}</td><td>${fmt(effCur(p))}</td><td style="color:${Math.abs(dl) >= 3 ? "#AE3623" : "inherit"};font-weight:${Math.abs(dl) >= 3 ? 800 : 400}">${sg(+dl.toFixed(1))}</td><td>${fmt(p.slr)}</td><td class="l"><span class="pill ${sc}">${esc(sl)}</span></td><td class="l">${OKST.includes(st) ? `<button class="btn o sm" data-g-ver="${p.id}" data-v="PENDING">Unverify</button>` : `<button class="btn sm" data-g-ver="${p.id}" data-v="VERIFIED">Verify</button>`}</td></tr>`;
    }).join("")}</tbody></table></div>`;
  return `<div class="pg"><p class="lab">League admin · ${esc(D.season)}</p><h1>GHIN & watchlist</h1><p class="note">Every player needs a verified GHIN before they can be in a lineup (<a href="#rulebook-3-3">Rulebook 3.3</a>). Verify by checking the player's GHIN yourself, or update in bulk with a CSV. All play is gross; GHIN only decides eligibility and caps.</p>${kpi}${watch}${hist}${csv}${table}</div>`;
};
function gClick(e) {
  if (location.hash !== "#ghin") return false;
  const t = e.target.closest("[data-g-sel],[data-g-flag],[data-g-ver],[data-g-act]"); if (!t) return false;
  if ("gSel" in t.dataset) { GSEL = t.dataset.gSel || null; keepScroll(render); if (GSEL) setTimeout(() => $("#ghist")?.scrollIntoView({ behavior: "smooth", block: "center" }), 30); return true; }
  if (t.dataset.gFlag) { GO.flags[t.dataset.gFlag] = { ...(GO.flags[t.dataset.gFlag] || {}), status: t.dataset.v }; goSave(); toast("Flag marked " + FLAGS[t.dataset.v][0].toLowerCase()); }
  else if (t.dataset.gVer) { GO.players[t.dataset.gVer] = { ...(GO.players[t.dataset.gVer] || {}), gst: t.dataset.v }; goSave(); toast(t.dataset.v === "PENDING" ? "Unverified: blocked from lineups" : "Verified: can play"); }
  else if (t.dataset.gAct === "sample") { const a = D.players[0], b = D.players[5]; GCSV = `ghin_number,index_value,recorded_at\n${a.ghin},${fmt(effCur(a) + 0.4)},2027-05-20\n${b.ghin},${fmt(effCur(b) + 3.6)},2027-05-20\n9999999,12.0,2027-05-20`; GPREV = null; }
  else if (t.dataset.gAct === "preview") { GCSV = $("#gcsv").value; GPREV = csvPreview(GCSV); }
  else if (t.dataset.gAct === "apply") {
    const ok = (GPREV || []).filter((r) => !r.err);
    ok.forEach((r) => { (GO.hist[r.p.id] ||= []).push([r.date, r.v, "CSV_SYNC"]); GO.players[r.p.id] = { ...(GO.players[r.p.id] || {}), cur: r.v }; });
    goSave(); toast(`Applied ${ok.length} GHIN updates`); GPREV = null; GCSV = "";
  } else return false;
  keepScroll(render); return true;
}
app.addEventListener("click", (e) => { if (gClick(e)) e.preventDefault(); });

// ---------- post-match share card (spec 5.4: 1080x1350 PNG) ----------
function rankAt(divId, tid, cutoff, incl) {
  const keep = (m) => (incl ? m.teeTime <= cutoff : m.teeTime < cutoff);
  const rows = {};
  D.teams.filter((t) => t.divisionId === divId).forEach((t) => (rows[t.id] = { id: t.id, w: 0, t: 0, pf: 0, str: 0 }));
  scored(divId).filter(({ m }) => keep(m)).forEach(({ m, r }) => {
    const h = rows[m.home], a = rows[m.away]; h.pf += r.homePoints; a.pf += r.awayPoints; h.str += r.homeCombinedStrokes || 0; a.str += r.awayCombinedStrokes || 0;
    if (r.winner === "HOME") h.w++; else if (r.winner === "AWAY") a.w++; else { h.t++; a.t++; }
  });
  return Object.values(rows).sort((x, y) => (y.w + y.t / 2) - (x.w + x.t / 2) || y.pf - x.pf || x.str - y.str).findIndex((r) => r.id === tid) + 1;
}
const ord = (n) => n + (["th", "st", "nd", "rd"][(n % 100 > 10 && n % 100 < 14) ? 0 : n % 10] || "th");
let LOGO_IMG = null;
const logoImg = () => LOGO_IMG || (LOGO_IMG = new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = "brand/cgl.svg"; }));

async function shareCard(m) {
  const r = score(m), d = div(m.divisionId), c = clubOfCourse(m.courseId);
  try { await document.fonts.load("900 40px Montserrat"); await document.fonts.load("700 20px Montserrat"); } catch {}
  const W = 1080, H = 1350, cv = document.createElement("canvas"); cv.width = W; cv.height = H;
  const g = cv.getContext("2d"), F = (w, s) => `${w} ${s}px Montserrat, Arial, sans-serif`;
  const NV = "#001A52", Y = "#FFE700", BL = "#003AB8", MU = "#AFC0E2";
  const txt = (t, x, y, font, col, al = "left") => { g.font = font; g.fillStyle = col; g.textAlign = al; g.fillText(t, x, y); };
  const fit = (t, font, max) => { g.font = font; let s = t; while (g.measureText(s).width > max && s.length > 3) s = s.slice(0, -2); return s === t ? t : s.trimEnd() + "…"; };
  const rr = (x, y, w, h, rad, fill) => { g.beginPath(); g.roundRect(x, y, w, h, rad); g.fillStyle = fill; g.fill(); };
  // background
  g.fillStyle = NV; g.fillRect(0, 0, W, H);
  const grd = g.createLinearGradient(0, 0, W, 640); grd.addColorStop(0, "#00297A"); grd.addColorStop(1, NV); g.fillStyle = grd; g.fillRect(0, 0, W, 640);
  g.fillStyle = Y; g.fillRect(0, 0, W, 14);
  const logo = await logoImg(); if (logo) g.drawImage(logo, 64, 58, 210, 210 * (202 / 542));
  txt("FINAL", W - 64, 92, F(900, 30), Y, "right");
  txt(`Week ${m.week} · ${divName(d)}`, W - 64, 130, F(700, 24), MU, "right");
  txt(`${c.name} · ${day(m.teeTime, { month: "short", day: "numeric" })}`, W - 64, 162, F(600, 22), MU, "right");
  // teams + score
  const aw = team(m.away), hm = team(m.home), win = r.winner;
  const side = (t, x, al, label, won) => {
    txt(label, x, 236, F(800, 20), MU, al);
    const lines = []; let cur = ""; g.font = F(900, 44);
    t.name.split(" ").forEach((w) => { const tr = cur ? cur + " " + w : w; if (g.measureText(tr).width > 420 && cur) { lines.push(cur); cur = w; } else cur = tr; }); lines.push(cur);
    lines.slice(0, 2).forEach((l, i) => txt(l, x, 286 + i * 50, F(900, 44), won ? "#fff" : "#C9D3E6", al));
    txt(club(t.clubId).name, x, 286 + Math.min(lines.length, 2) * 50 + 2, F(600, 21), MU, al);
  };
  side(aw, 64, "left", "AWAY", win === "AWAY"); side(hm, W - 64, "right", "HOME", win === "HOME");
  txt(`${fmt(r.awayPoints)} – ${fmt(r.homePoints)}`, W / 2, 496, F(900, 96), "#fff", "center");
  const verdict = win === "TIE" ? "Match tied" : `${team(win === "HOME" ? m.home : m.away).name} win`;
  g.font = F(800, 24); const vw = Math.min(g.measureText(verdict).width + 44, 520);
  rr(W / 2 - vw / 2, 524, vw, 48, 24, Y); txt(fit(verdict, F(800, 24), 480), W / 2, 557, F(800, 24), NV, "center");
  txt(`of ${r.maxPoints} points${r.countThrough ? ` · shortened, scored thru hole ${r.countThrough}` : ""}`, W / 2, 604, F(600, 21), MU, "center");
  // pairing table
  const short = (l) => /front/i.test(l) ? "FRONT 9" : /back/i.test(l) ? "BACK 9" : /overall/i.test(l) ? "OVERALL" : "MATCH";
  const segs = r.matchups[0].segments.map((s) => short(s.label));
  let y = 660; rr(48, y - 20, W - 96, 470, 24, "#fff");
  const colX = [92, 470, 640, 780, 920];
  txt("MATCH", colX[0], y + 26, F(800, 18), "#5D6A85");
  segs.forEach((s, i) => txt(s, colX[2 + i] ?? colX[4], y + 26, F(800, 17), "#5D6A85", "center"));
  if (segs.length < 3) txt("TOTAL", colX[4], y + 26, F(800, 18), "#5D6A85", "center"); else txt("", 0, 0, F(800, 18), NV);
  y += 46;
  let best = null;
  r.matchups.forEach((mr, i) => {
    const inp = r.inputs[i], ap = mr.segments.reduce((a, s) => a + s.awayPoints, 0), hp = mr.segments.reduce((a, s) => a + s.homePoints, 0);
    const margin = Math.abs(hp - ap); if (!best || margin > best.margin) best = { margin, i, side: hp > ap ? "home" : hp < ap ? "away" : null, pts: Math.max(hp, ap), of: hp + ap };
    if (i) { g.fillStyle = "#E2E7EF"; g.fillRect(72, y - 8, W - 144, 2); }
    txt(`${i + 1}`, colX[0], y + 38, F(900, 30), BL);
    txt(fit(pairName(inp.awayPlayers), F(700, 22), 330), colX[0] + 44, y + 26, F(700, 22), ap > hp ? NV : "#5D6A85");
    txt(fit("vs " + pairName(inp.homePlayers), F(700, 22), 330), colX[0] + 44, y + 58, F(700, 22), hp > ap ? NV : "#5D6A85");
    mr.segments.forEach((s, si) => {
      const x = colX[2 + si] ?? colX[4], val = `${fmt(s.awayPoints)}–${fmt(s.homePoints)}`;
      const won = s.awayPoints !== s.homePoints;
      if (won) rr(x - 52, y + 14, 104, 44, 22, s.awayPoints > s.homePoints ? "#E8EEFC" : "#FFF7B8");
      txt(val, x, y + 45, F(800, 24), NV, "center");
    });
    if (mr.segments.length < 3) txt(`${fmt(ap)}–${fmt(hp)}`, colX[4], y + 45, F(900, 24), NV, "center");
    y += 94;
  });
  txt("Points shown away–home. Halved holes are dead; all scores gross.", 92, y + 4, F(600, 17), "#5D6A85");
  // footer facts
  y = 1172;
  if (best && best.side) {
    const inp = r.inputs[best.i], who = best.side === "home" ? inp.homePlayers : inp.awayPlayers;
    txt("TOP PAIRING", 64, y, F(800, 18), Y); txt(fit(`${pairName(who)} · ${fmt(best.pts)} of ${fmt(best.of)} points`, F(800, 28), 560), 64, y + 38, F(800, 28), "#fff");
  }
  const prior = scored(d.id).some(({ m: x }) => x.teeTime < m.teeTime);
  const mv = (t) => { const a = rankAt(d.id, t.id, m.teeTime, false), b = rankAt(d.id, t.id, m.teeTime, true); return `${t.name.split(" ").slice(-1)[0]} ${ord(b)}${prior && a !== b ? (b < a ? ` ▲${a - b}` : ` ▼${b - a}`) : ""}`; };
  txt("STANDINGS NOW", W - 64, y, F(800, 18), Y, "right");
  txt(fit(`${mv(aw)} · ${mv(hm)}`, F(800, 26), 440), W - 64, y + 38, F(800, 26), "#fff", "right");
  if (r.tiebreakNote) txt(fit(r.tiebreakNote, F(600, 19), W - 128), 64, y + 76, F(600, 19), MU);
  g.fillStyle = Y; g.fillRect(0, H - 78, W, 78);
  txt("CROSS CLUB GOLF LEAGUE", 64, H - 30, F(900, 24), NV);
  txt(`${D.season} · New Jersey`, W - 64, H - 30, F(700, 21), NV, "right");
  return cv;
}
const shareName = (m) => `CGL week ${m.week} ${team(m.away).name} at ${team(m.home).name}.png`.replace(/[^A-Za-z0-9 ._-]/g, "");
app.addEventListener("click", async (e) => {
  const b = e.target.closest("[data-share]"); if (!b) return;
  e.preventDefault(); const m = match(b.dataset.share); if (!m || !score(m)) return;
  b.disabled = true; b.textContent = "Making the card…";
  try {
    const cv = await shareCard(m), url = cv.toDataURL("image/png"), box = $("#sharebox");
    if (box) box.innerHTML = `<div class="card" style="margin-top:14px;max-width:460px"><img src="${url}" alt="Share card: ${esc(team(m.away).name)} ${fmt(score(m).awayPoints)}, ${esc(team(m.home).name)} ${fmt(score(m).homePoints)}" style="width:100%;border-radius:10px;display:block"><a class="btn" style="margin-top:12px;width:100%" href="${url}" download="${esc(shareName(m))}">Download PNG (1080×1350)</a><p class="note" style="margin:8px 0 0">Sized for Instagram and group chats.</p></div>`;
  } catch (err) { toast("Couldn't make the card: " + err.message); }
  b.disabled = false; b.textContent = "Make share card";
});

// ---------- boot ----------
let msgWatch = false;
function watchMsgs() { if (msgWatch || !db) return; msgWatch = true; db.collection("messages").onSnapshot((snap) => { MSGS = snap.docs.flatMap((d) => (Array.isArray(d.data().list) ? d.data().list : [])); if ((location.hash || "") === "#contact") keepScroll(render); }, () => { msgWatch = false; }); }
async function boot() {
  const res = await fetch("./data.json"); D = await res.json();
  I = { club: {}, course: {}, team: {}, player: {}, div: {}, match: {} };
  D.clubs.forEach((x) => (I.club[x.id] = x)); D.courses.forEach((x) => (I.course[x.id] = x)); D.teams.forEach((x) => (I.team[x.id] = x));
  D.players.forEach((x) => (I.player[x.id] = x)); D.divisions.forEach((x) => (I.div[x.id] = x)); D.matches.forEach((x) => (I.match[x.id] = x));
  if (!I.div[DIV]) DIV = "div-semi-adv";
  applyLineups();
  if (S.matchId && (!match(S.matchId) || S.pairs?.some((p) => [...p.home, ...p.away].some((x) => x && !pl(x))))) S = blank();
  SUBS = load(LS.subs, {}); MSGS = load(LS.msgs, []);
  saveMode = "Connecting to the league database…";
  syncSide(); render();
  window.ccgSelfTest = () => D.matches.filter((m) => m.check && !SUBS[m.id]).map((m) => { const r = score(m); return [m.id, m.check.join("-"), r && [r.homePoints, r.awayPoints].join("-")]; }).filter((x) => x[1] !== x[2]);
  window.claude?.use?.("sample").then((sm) => { sample = sm || null; }).catch(() => {});
  // Only the league owner can switch "View as"; everyone the link is shared with sees the Player view.
  const ownerCheck = window.claude?.use ? window.claude.use("user").then(async (u) => (u ? !!(await u.isOwner()) : true)).catch(() => true) : Promise.resolve(!/github\.io$/.test(location.hostname));
  ownerCheck.then((own) => { OWNER = own; document.body.classList.toggle("owner", own); if (!own) { document.querySelectorAll('option[value="admin"]').forEach((o) => o.remove()); if (role === "admin") { role = "player"; store(LS.role, role); syncSide(); render(); } } });
  try { db = window.claude?.use ? await Promise.race([window.claude.use("db"), new Promise((r) => setTimeout(() => r(null), 10000))]) : null; } catch { db = null; }
  const setMode = (t) => { saveMode = t; const el = $("#savemode"); if (el) el.textContent = t; };
  const quiet = () => { const ae = document.activeElement; return ae && /INPUT|TEXTAREA|SELECT/.test(ae.tagName); };
  if (db) {
    setMode("Scores save to the league database and update live for everyone.");
    db.collection("scorecards").onSnapshot((snap) => {
      const next = { ...load(LS.subs, {}) };
      snap.docs.forEach((d) => { const v = d.data(); if (v && v.matchId && match(v.matchId) && Array.isArray(v.card)) next[v.matchId] = v; });
      SUBS = next; STATS.clear(); if (!quiet()) keepScroll(render);
    }, () => setMode("Couldn't reach the league database; scores save on this phone for now."));
    db.collection("live").onSnapshot((snap) => {
      const next = {};
      snap.docs.forEach((d) => { const v = d.data(); if (v && v.matchId && match(v.matchId) && Array.isArray(v.card)) next[v.matchId] = v; });
      LIVE = next;
      const h = location.hash || "";
      if (!quiet() && !(h === "#submit" && S.step === 3)) keepScroll(render);
    }, () => {});
    db.collection("lineups").onSnapshot((snap) => {
      const next = { ...LU };
      snap.docs.forEach((d) => { const v = d.data(); if (!match(d.id)) return; if (!v || v.cleared) delete next[d.id]; else next[d.id] = v; });
      LU = next; store("ccg3-lineups", LU); applyLineups(); STATS.clear(); if (!quiet()) keepScroll(render);
    }, () => {});
    db.collection("ghin").onSnapshot((snap) => {
      const w = snap.docs.find((d) => d.id === "weather")?.data(); if (w && w.o) { WXO = w.o; store("ccg3-wx", WXO); applyLineups(); STATS.clear(); }
      const v = snap.docs.find((d) => d.id === "state")?.data(); if (v && v.players) { GO = { players: v.players || {}, flags: v.flags || {}, hist: v.hist || {} }; store("ccg3-ghin", GO); if (!quiet()) keepScroll(render); }
    }, () => {});
    if (role === "admin") watchMsgs();
  } else setMode(window.claude ? "Scores save on this device in this view. Open the shared link signed in to go live for everyone." : "Demo site: anything you enter saves on this device only.");
}
const start = (data) => { if (data && data.step) S = data; boot().catch((e) => { app.innerHTML = `<div class="pg"><h2>Could not load the league data</h2><p class="note">${esc(e.message)}</p></div>`; }); };
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? null);
}
