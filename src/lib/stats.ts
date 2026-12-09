import type { Fixture, Result, Season, TableRow, Team } from "./types";

export type Venue = "all" | "home" | "away";

export const played = (s: Season) => s.fixtures.filter((f) => f.status === "FT");

/** Last fully finished matchweek (0 before the season starts). */
export function lastFinishedGw(s: Season): number {
  const done = s.events.filter((e) => e.finished);
  return done.length ? done[done.length - 1].id : 0;
}

export function nextGw(s: Season): number | null {
  const n = s.events.find((e) => !e.finished);
  return n ? n.id : null;
}

export function resultFor(f: Fixture, teamId: number): Result {
  const home = f.h === teamId;
  const gf = home ? f.hs! : f.as!;
  const ga = home ? f.as! : f.hs!;
  return gf > ga ? "W" : gf === ga ? "D" : "L";
}

/** League table from finished matches. Optional venue filter and matchweek cut-off. */
export function buildTable(s: Season, venue: Venue = "all", uptoGw = Infinity): TableRow[] {
  const rows = new Map<number, TableRow>();
  for (const team of s.teams)
    rows.set(team.id, { team, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, gd: 0, pts: 0, xg: 0, xga: 0, form: [] });

  for (const f of played(s)) {
    if (f.gw > uptoGw) continue;
    for (const side of ["h", "a"] as const) {
      if (venue === "home" && side === "a") continue;
      if (venue === "away" && side === "h") continue;
      const id = side === "h" ? f.h : f.a;
      const r = rows.get(id)!;
      const gf = side === "h" ? f.hs! : f.as!;
      const ga = side === "h" ? f.as! : f.hs!;
      r.p++;
      r.gf += gf;
      r.ga += ga;
      r.xg += side === "h" ? f.hxg ?? 0 : f.axg ?? 0;
      r.xga += side === "h" ? f.axg ?? 0 : f.hxg ?? 0;
      const res = resultFor(f, id);
      if (res === "W") (r.w++, (r.pts += 3));
      else if (res === "D") (r.d++, r.pts++);
      else r.l++;
      r.form.push({ r: res, f });
    }
  }

  // Premier League tie-breakers: points, goal difference, goals scored, then name.
  return [...rows.values()]
    .map((r) => ({ ...r, gd: r.gf - r.ga, form: r.form.slice(-5) }))
    .sort((a, b) => b.pts - a.pts || b.gd - a.gd || b.gf - a.gf || a.team.name.localeCompare(b.team.name));
}

/** Cumulative points per matchweek for each club: { teamId: [pts after GW1, GW2, ...] } */
export function pointsByGw(s: Season, upto: number): Record<number, number[]> {
  const out: Record<number, number[]> = {};
  const perGw: Record<number, number[]> = {};
  for (const t of s.teams) perGw[t.id] = Array(upto).fill(0);
  for (const f of played(s)) {
    if (f.gw > upto) continue;
    for (const id of [f.h, f.a]) {
      const r = resultFor(f, id);
      perGw[id][f.gw - 1] += r === "W" ? 3 : r === "D" ? 1 : 0;
    }
  }
  for (const t of s.teams) {
    let run = 0;
    out[t.id] = perGw[t.id].map((p) => (run += p));
  }
  return out;
}

export function teamFixtures(s: Season, teamId: number) {
  return s.fixtures.filter((f) => f.h === teamId || f.a === teamId);
}

/**
 * Power rating 0–100: a blend of points per game (35%), last-5 form (25%),
 * xG difference per game (25%) and goal difference per game (15%),
 * each scaled across the league so the best club in each measure scores highest.
 */
export function powerRankings(s: Season) {
  const table = buildTable(s);
  const scale = (vals: number[]) => {
    const min = Math.min(...vals);
    const max = Math.max(...vals);
    return vals.map((v) => (max === min ? 0.5 : (v - min) / (max - min)));
  };
  const ppg = scale(table.map((r) => (r.p ? r.pts / r.p : 0)));
  const form = scale(table.map((r) => r.form.reduce((t, x) => t + (x.r === "W" ? 3 : x.r === "D" ? 1 : 0), 0)));
  const xgd = scale(table.map((r) => (r.p ? (r.xg - r.xga) / r.p : 0)));
  const gd = scale(table.map((r) => (r.p ? r.gd / r.p : 0)));
  const scored = table.map((r, i) => ({
    row: r,
    tablePos: i + 1,
    score: Math.round(100 * (0.35 * ppg[i] + 0.25 * form[i] + 0.25 * xgd[i] + 0.15 * gd[i])),
  }));
  return scored.sort((a, b) => b.score - a.score || a.tablePos - b.tablePos);
}

export const teamById = (s: Season) => Object.fromEntries(s.teams.map((t) => [t.id, t])) as Record<number, Team>;

export const fmt1 = (n: number) => n.toFixed(1);
export const fmt2 = (n: number) => n.toFixed(2);
export const signed = (n: number, d = 0) => (n > 0 ? "+" : n < 0 ? "−" : "") + Math.abs(n).toFixed(d);

export function formatKickoff(ko: string | null, withDay = true) {
  if (!ko) return "Date TBC";
  const d = new Date(ko);
  const time = d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
  if (!withDay) return time;
  return `${d.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })} · ${time}`;
}

export function timeAgo(iso: string) {
  const mins = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 48) return `${hrs} h ago`;
  return `${Math.round(hrs / 24)} days ago`;
}
