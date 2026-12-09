import { useState } from "react";
import { Link } from "react-router-dom";
import { Bar, Crest, SectionHead, TeamLink } from "../components/ui";
import { useSeason } from "../lib/data";
import { buildTable, fmt1, fmt2, played, powerRankings, signed } from "../lib/stats";
import type { Fixture, Team } from "../lib/types";

/** Expected points from a match's xG, treating each side's goals as Poisson. */
function expectedPoints(xgFor: number, xgAg: number) {
  const pois = (k: number, l: number) => (Math.exp(-l) * l ** k) / fact(k);
  let win = 0, draw = 0;
  for (let i = 0; i <= 10; i++)
    for (let j = 0; j <= 10; j++) {
      const p = pois(i, xgFor) * pois(j, xgAg);
      if (i > j) win += p;
      else if (i === j) draw += p;
    }
  return 3 * win + draw;
}
const fact = (n: number): number => (n <= 1 ? 1 : n * fact(n - 1));

export default function Analytics() {
  const s = useSeason();
  const table = buildTable(s);
  const power = powerRankings(s);
  const done = played(s);

  const xpts = new Map<number, number>();
  const add = (id: number, v: number) => xpts.set(id, (xpts.get(id) ?? 0) + v);
  done.forEach((f: Fixture) => {
    add(f.h, expectedPoints(f.hxg ?? 0, f.axg ?? 0));
    add(f.a, expectedPoints(f.axg ?? 0, f.hxg ?? 0));
  });
  const luck = table
    .map((r) => ({ r, xp: xpts.get(r.team.id) ?? 0, diff: r.pts - (xpts.get(r.team.id) ?? 0) }))
    .sort((a, b) => b.diff - a.diff);
  const maxLuck = Math.max(...luck.map((l) => Math.abs(l.diff)), 1);

  const home = buildTable(s, "home");
  const away = buildTable(s, "away");
  const venue = table
    .map((r) => {
      const hr = home.find((x) => x.team.id === r.team.id)!;
      const ar = away.find((x) => x.team.id === r.team.id)!;
      return { team: r.team, hppg: hr.p ? hr.pts / hr.p : 0, appg: ar.p ? ar.pts / ar.p : 0 };
    })
    .sort((a, b) => b.hppg - b.appg - (a.hppg - a.appg));

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Deep dive</div>
          <h1>League analytics</h1>
          <p className="muted">Beyond the table: who's really playing best, who's riding their luck, and who depends on home advantage.</p>
        </div>
      </div>

      <section className="card">
        <SectionHead eyebrow="Power rankings" title="Who's actually playing best" sub="A 0–100 rating built from points per game (35%), last-five form (25%), xG difference per game (25%) and goal difference per game (15%). Arrows compare with league position." />
        <ol className="rank-list power">
          {power.map((p, i) => {
            const move = p.tablePos - (i + 1);
            return (
              <li key={p.row.team.id}>
                <span className="rank">{i + 1}</span>
                <TeamLink team={p.row.team} />
                <span className={`move ${move > 0 ? "up" : move < 0 ? "down" : ""}`} title={`${p.tablePos} in the table`}>
                  {move > 0 ? `▲${move}` : move < 0 ? `▼${-move}` : "–"}
                </span>
                <Bar value={p.score} max={100} />
                <strong className="score-num">{p.score}</strong>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="card">
        <SectionHead eyebrow="Luck meter" title="Points vs expected points" sub="Expected points (xPts) estimate what each club would usually earn from the chances created and conceded in each game. Above zero: more points than the chances deserved." />
        <div className="luck">
          {luck.map(({ r, xp, diff }) => (
            <div key={r.team.id} className="luck-row">
              <TeamLink team={r.team} short />
              <div className="diverge" aria-hidden="true">
                <span className={diff >= 0 ? "pos" : "neg"} style={{ width: `${(Math.abs(diff) / maxLuck) * 50}%` }} />
              </div>
              <span className="luck-num">
                <strong className={diff >= 0 ? "good" : "bad"}>{signed(diff, 1)}</strong>
                <small className="muted">{r.pts} pts · {fmt1(xp)} xPts</small>
              </span>
            </div>
          ))}
        </div>
      </section>

      <div className="grid-2">
        <section className="card">
          <SectionHead eyebrow="Attack vs defence" title="Chance quality map" sub="xG created per game (right is better) against xG conceded per game (up is better)." />
          <Scatter rows={table.map((r) => ({ team: r.team, x: r.p ? r.xg / r.p : 0, y: r.p ? r.xga / r.p : 0 }))} />
        </section>
        <section className="card">
          <SectionHead eyebrow="Venue" title="Home comfort" sub="Points per game at home minus away. The top of the list relies most on home advantage." />
          <table className="table compact">
            <thead><tr><th>Club</th><th className="num">Home</th><th className="num">Away</th><th className="num">Gap</th></tr></thead>
            <tbody>
              {venue.map((v) => (
                <tr key={v.team.id}>
                  <td><TeamLink team={v.team} /></td>
                  <td className="num">{fmt2(v.hppg)}</td>
                  <td className="num">{fmt2(v.appg)}</td>
                  <td className="num strong">{signed(v.hppg - v.appg, 2)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      <p className="muted small">Based on {done.length} matches. <Link className="link" to="/players">Player-level xG is on the Players page →</Link></p>
    </>
  );
}

function Scatter({ rows }: { rows: { team: Team; x: number; y: number }[] }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 460, H = 380, pad = 40;
  const xs = rows.map((r) => r.x), ys = rows.map((r) => r.y);
  const [x0, x1] = [Math.min(...xs) - 0.15, Math.max(...xs) + 0.15];
  const [y0, y1] = [Math.min(...ys) - 0.15, Math.max(...ys) + 0.15];
  const sx = (v: number) => pad + ((v - x0) / (x1 - x0)) * (W - 2 * pad);
  const sy = (v: number) => pad + ((v - y0) / (y1 - y0)) * (H - 2 * pad); // low xGA at top
  const mx = xs.reduce((a, b) => a + b, 0) / xs.length;
  const my = ys.reduce((a, b) => a + b, 0) / ys.length;
  const h = hover !== null ? rows[hover] : null;
  return (
    <div className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Scatter of xG for and against per game for each club">
        <line x1={sx(mx)} x2={sx(mx)} y1={pad / 2} y2={H - pad / 2} className="grid" />
        <line x1={pad / 2} x2={W - pad / 2} y1={sy(my)} y2={sy(my)} className="grid" />
        <text x={W - pad / 2} y={pad / 2 + 4} textAnchor="end" className="quad">Strong both ends</text>
        <text x={pad / 2} y={H - pad / 2 + 12} className="quad">Struggling</text>
        <text x={W / 2} y={H - 4} textAnchor="middle" className="axis">xG for per game →</text>
        <text x={12} y={H / 2} textAnchor="middle" className="axis" transform={`rotate(-90 12 ${H / 2})`}>← xG against per game (fewer is higher)</text>
        {rows.map((r, i) => (
          <g key={r.team.id} transform={`translate(${sx(r.x)},${sy(r.y)})`} onPointerEnter={() => setHover(i)} onPointerLeave={() => setHover(null)} style={{ cursor: "pointer" }}>
            <circle r={hover === i ? 15 : 13} className="dot-bg" />
            <text textAnchor="middle" y={3.5} className="dot-label">{r.team.short}</text>
          </g>
        ))}
      </svg>
      <div className="chart-readout">
        {h ? (
          <span><Crest team={h.team} size={20} /> <strong>{h.team.name}</strong> {fmt2(h.x)} xG for · {fmt2(h.y)} xG against per game</span>
        ) : (
          <span className="muted">Hover a club for its numbers. Lines mark the league average.</span>
        )}
      </div>
    </div>
  );
}
