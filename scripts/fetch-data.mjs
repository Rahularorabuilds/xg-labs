// Pulls the live Premier League season from the public Fantasy Premier League
// feed and writes one compact file, public/data/season.json, for the site.
// Run with: npm run data
import { writeFile, mkdir } from "node:fs/promises";

const BASE = "https://fantasy.premierleague.com/api";
const HEADERS = { "User-Agent": "Mozilla/5.0 (eleven-stats-suite data refresh)" };
const OUT = new URL("../public/data/season.json", import.meta.url);

async function get(path, tries = 3) {
  for (let i = 1; i <= tries; i++) {
    try {
      const res = await fetch(`${BASE}${path}`, { headers: HEADERS });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      if (i === tries) throw new Error(`${path} failed: ${err.message}`);
      await new Promise((r) => setTimeout(r, 1500 * i));
    }
  }
}

const round = (n, d = 2) => Math.round(n * 10 ** d) / 10 ** d;
const num = (v) => Number(v) || 0;

const boot = await get("/bootstrap-static/");
const rawFixtures = await get("/fixtures/");

const POS = Object.fromEntries(boot.element_types.map((t) => [t.id, t.singular_name_short]));
const playerTeam = Object.fromEntries(boot.elements.map((p) => [p.id, p.team]));
const playerName = Object.fromEntries(boot.elements.map((p) => [p.id, p.web_name]));

// Gameweeks with at least one started match need their per-player live stats,
// which is the only place per-match expected goals (xG) live.
const startedGws = [...new Set(rawFixtures.filter((f) => f.started && f.event).map((f) => f.event))].sort((a, b) => a - b);
const xgByFixture = {}; // fixtureId -> { [teamId]: xG }
const appsByPlayer = {}; // playerId -> matches with minutes > 0

for (const gw of startedGws) {
  const live = await get(`/event/${gw}/live/`);
  for (const el of live.elements) {
    const team = playerTeam[el.id];
    const fixtures = (el.explain || []).map((x) => ({
      id: x.fixture,
      mins: num(x.stats.find((s) => s.identifier === "minutes")?.value),
    }));
    const totalMins = fixtures.reduce((s, f) => s + f.mins, 0);
    if (totalMins > 0) appsByPlayer[el.id] = (appsByPlayer[el.id] || 0) + fixtures.filter((f) => f.mins > 0).length;
    const xg = num(el.stats.expected_goals);
    if (!team || !xg || !totalMins) continue;
    // A double gameweek reports one combined xG, so split it by minutes played.
    for (const f of fixtures) {
      if (!f.mins) continue;
      xgByFixture[f.id] ??= {};
      xgByFixture[f.id][team] = (xgByFixture[f.id][team] || 0) + (xg * f.mins) / totalMins;
    }
  }
}

const statList = (fx, key, side) =>
  (fx.stats.find((s) => s.identifier === key)?.[side] || []).map((s) => ({
    p: playerName[s.element] || "Unknown",
    n: s.value,
  }));

const fixtures = rawFixtures
  .filter((f) => f.event)
  .map((f) => {
    const xg = xgByFixture[f.id] || {};
    const done = f.finished || f.finished_provisional;
    const base = {
      id: f.id,
      gw: f.event,
      ko: f.kickoff_time,
      h: f.team_h,
      a: f.team_a,
      status: done ? "FT" : f.started ? "LIVE" : "SCHEDULED",
    };
    if (!f.started) return base;
    return {
      ...base,
      hs: f.team_h_score ?? 0,
      as: f.team_a_score ?? 0,
      min: f.minutes,
      hxg: round(xg[f.team_h] || 0),
      axg: round(xg[f.team_a] || 0),
      ev: {
        goals: { h: statList(f, "goals_scored", "h"), a: statList(f, "goals_scored", "a") },
        og: { h: statList(f, "own_goals", "h"), a: statList(f, "own_goals", "a") },
        assists: { h: statList(f, "assists", "h"), a: statList(f, "assists", "a") },
        yc: { h: statList(f, "yellow_cards", "h"), a: statList(f, "yellow_cards", "a") },
        rc: { h: statList(f, "red_cards", "h"), a: statList(f, "red_cards", "a") },
        saves: { h: statList(f, "saves", "h"), a: statList(f, "saves", "a") },
      },
    };
  })
  .sort((x, y) => (x.ko || "").localeCompare(y.ko || "") || x.id - y.id);

const players = boot.elements
  .filter((p) => p.minutes > 0)
  .map((p) => ({
    id: p.id,
    name: `${p.first_name} ${p.second_name}`.trim(),
    web: p.web_name,
    team: p.team,
    pos: POS[p.element_type],
    apps: appsByPlayer[p.id] || 0,
    starts: p.starts,
    mins: p.minutes,
    g: p.goals_scored,
    a: p.assists,
    xg: round(num(p.expected_goals)),
    xa: round(num(p.expected_assists)),
    cs: p.clean_sheets,
    sv: p.saves,
    yc: p.yellow_cards,
    rc: p.red_cards,
    dc: p.defensive_contribution ?? 0,
  }));

const events = boot.events.map((e) => ({ id: e.id, deadline: e.deadline_time, finished: e.finished, current: e.is_current, next: e.is_next }));

const data = {
  updatedAt: new Date().toISOString(),
  season: "2026/27",
  source: "Fantasy Premier League public data",
  teams: boot.teams.map((t) => ({ id: t.id, name: t.name, short: t.short_name })),
  events,
  fixtures,
  players,
};

await mkdir(new URL("../public/data/", import.meta.url), { recursive: true });
await writeFile(OUT, JSON.stringify(data));
const played = fixtures.filter((f) => f.status === "FT").length;
console.log(`Saved season.json: ${data.teams.length} clubs, ${played}/${fixtures.length} matches played, ${players.length} players.`);
