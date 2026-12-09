import { Link } from "react-router-dom";
import { LineChart } from "../components/LineChart";
import { MatchCard } from "../components/MatchCard";
import { Crest, FormPills, SectionHead, TeamLink } from "../components/ui";
import { SERIES } from "../lib/colors";
import { useSeason } from "../lib/data";
import { buildTable, fmt1, lastFinishedGw, nextGw, played, pointsByGw, teamById } from "../lib/stats";

export default function Overview() {
  const s = useSeason();
  const teams = teamById(s);
  const gw = lastFinishedGw(s);
  const next = nextGw(s);
  const table = buildTable(s);
  const done = played(s);
  const goals = done.reduce((t, f) => t + f.hs! + f.as!, 0);
  const leader = table[0];
  const second = table[1];

  const formPts = (r: (typeof table)[number]) => r.form.reduce((t, x) => t + (x.r === "W" ? 3 : x.r === "D" ? 1 : 0), 0);
  const hottest = [...table].sort((a, b) => formPts(b) - formPts(a) || b.gd - a.gd)[0];
  const meanest = [...table].sort((a, b) => a.ga - b.ga || b.pts - a.pts)[0];
  const cleanSheets = (id: number) => done.filter((f) => (f.h === id ? f.as === 0 : f.a === id ? f.hs === 0 : false)).length;

  const cum = pointsByGw(s, gw);
  const top5 = table.slice(0, 5);
  const latest = done.filter((f) => f.gw === gw);
  const upcoming = next ? s.fixtures.filter((f) => f.gw === next && f.status !== "FT") : [];
  const nextEvent = s.events.find((e) => e.id === next);
  const scorers = [...s.players].sort((a, b) => b.g - a.g || a.mins - b.mins).slice(0, 5);

  return (
    <>
      <section className="hero">
        <div>
          <div className="eyebrow">Season {s.season} · {gw} of 38 matchweeks played</div>
          <h1>The season, decoded.</h1>
          <p className="lede">
            Every Premier League result, expected goal and form swing from {s.season}, updated from live match data.
          </p>
        </div>
        <Link to={`/teams/${leader.team.id}`} className="leader-chip">
          <Crest team={leader.team} size={44} />
          <span>
            <small className="eyebrow">Top of the table</small>
            <strong>{leader.team.name} · {leader.pts} pts</strong>
          </span>
        </Link>
      </section>

      <section className="kpis" aria-label="Season at a glance">
        <div className="card kpi">
          <div className="eyebrow">Title race gap</div>
          <div className="kpi-sub">{leader.team.name} lead {second.team.name}</div>
          <div className="kpi-num">{leader.pts - second.pts}<span> pts</span></div>
          <div className="muted small">{leader.pts} vs {second.pts} after {gw} matchweeks</div>
        </div>
        <div className="card kpi">
          <div className="eyebrow">Goals scored</div>
          <div className="kpi-sub">{fmt1(goals / Math.max(1, done.length))} per match</div>
          <div className="kpi-num">{goals}</div>
          <div className="muted small">Across {done.length} matches played</div>
        </div>
        <div className="card kpi">
          <div className="eyebrow">Best recent form</div>
          <div className="kpi-sub">{hottest.team.name}</div>
          <div className="kpi-num">{formPts(hottest)}<span> of 15 pts</span></div>
          <FormPills form={hottest.form} teams={teams} />
        </div>
        <div className="card kpi">
          <div className="eyebrow">Meanest defence</div>
          <div className="kpi-sub">{meanest.team.name}</div>
          <div className="kpi-num">{meanest.ga}<span> conceded</span></div>
          <div className="muted small">{cleanSheets(meanest.team.id)} clean sheets in {meanest.p} matches</div>
        </div>
      </section>

      <section className="card">
        <SectionHead eyebrow="Title race" title="Points by matchweek — current top five" sub="How the leading clubs have built their totals week by week." />
        <LineChart series={top5.map((r, i) => ({ label: r.team.short, color: SERIES[i], values: cum[r.team.id] }))} />
      </section>

      <div className="grid-2">
        <section className="card">
          <SectionHead eyebrow="Standings" title="Top of the table" action={<Link className="link" to="/standings">Full table →</Link>} />
          <table className="table compact">
            <thead>
              <tr><th className="num">#</th><th>Club</th><th className="num">P</th><th className="num">GD</th><th className="num">Pts</th><th className="hide-sm">Form</th></tr>
            </thead>
            <tbody>
              {table.slice(0, 8).map((r, i) => (
                <tr key={r.team.id}>
                  <td className="num">{i + 1}</td>
                  <td><TeamLink team={r.team} /></td>
                  <td className="num">{r.p}</td>
                  <td className="num">{r.gd > 0 ? `+${r.gd}` : r.gd}</td>
                  <td className="num strong">{r.pts}</td>
                  <td className="hide-sm"><FormPills form={r.form} teams={teams} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="card">
          <SectionHead eyebrow="Golden boot" title="Top scorers" action={<Link className="link" to="/players">All players →</Link>} />
          <ol className="rank-list">
            {scorers.map((p, i) => (
              <li key={p.id}>
                <span className="rank">{i + 1}</span>
                <Crest team={teams[p.team]} size={28} />
                <span className="grow">
                  <strong>{p.name}</strong>
                  <small className="muted">{teams[p.team].name} · {fmt1(p.xg)} xG</small>
                </span>
                <span className="big-num">{p.g}</span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      <section>
        <SectionHead eyebrow={`Matchweek ${gw}`} title="Latest results" action={<Link className="link" to={`/matches?gw=${gw}`}>Match centre →</Link>} />
        <div className="match-grid">
          {latest.map((f) => <MatchCard key={f.id} f={f} teams={teams} />)}
        </div>
      </section>

      {next && upcoming.length > 0 && (
        <section>
          <SectionHead
            eyebrow={`Matchweek ${next}`}
            title="Coming up"
            sub={nextEvent ? `Starts ${new Date(nextEvent.deadline).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}. Times shown in your time zone.` : undefined}
            action={<Link className="link" to={`/matches?gw=${next}`}>All fixtures →</Link>}
          />
          <div className="match-grid">
            {upcoming.map((f) => <MatchCard key={f.id} f={f} teams={teams} />)}
          </div>
        </section>
      )}
    </>
  );
}
