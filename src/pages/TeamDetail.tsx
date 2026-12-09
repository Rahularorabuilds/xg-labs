import { Link, useParams } from "react-router-dom";
import { LineChart } from "../components/LineChart";
import { MatchCard } from "../components/MatchCard";
import { Crest, FormPills, SectionHead } from "../components/ui";
import { useSeason } from "../lib/data";
import { buildTable, fmt1, fmt2, resultFor, teamById, teamFixtures } from "../lib/stats";
import NotFound from "./NotFound";

export default function TeamDetail() {
  const { id } = useParams();
  const s = useSeason();
  const teams = teamById(s);
  const team = teams[Number(id)];
  if (!team) return <NotFound />;

  const table = buildTable(s);
  const pos = table.findIndex((r) => r.team.id === team.id) + 1;
  const row = table[pos - 1];
  const home = buildTable(s, "home").find((r) => r.team.id === team.id)!;
  const away = buildTable(s, "away").find((r) => r.team.id === team.id)!;
  const fx = teamFixtures(s, team.id);
  const results = fx.filter((f) => f.status === "FT");
  const upcoming = fx.filter((f) => f.status !== "FT").slice(0, 4);
  const squad = s.players.filter((p) => p.team === team.id);
  const scorers = [...squad].sort((a, b) => b.g + b.a - (a.g + a.a) || b.xg - a.xg).slice(0, 6);
  const minutes = [...squad].sort((a, b) => b.mins - a.mins).slice(0, 6);

  // Rolling 5-match xG for and against, to smooth single-match noise.
  const roll = (vals: number[]) => vals.map((_, i) => {
    const w = vals.slice(Math.max(0, i - 4), i + 1);
    return Math.round((w.reduce((t, v) => t + v, 0) / w.length) * 100) / 100;
  });
  const xgFor = results.map((f) => (f.h === team.id ? f.hxg! : f.axg!));
  const xgAg = results.map((f) => (f.h === team.id ? f.axg! : f.hxg!));

  return (
    <>
      <Link to="/teams" className="link back">← All teams</Link>
      <section className="team-hero card">
        <Crest team={team} size={72} />
        <div className="grow">
          <h1>{team.name}</h1>
          <p className="muted">{ordinal(pos)} in the table · {row.pts} pts from {row.p} matches</p>
          <FormPills form={row.form} teams={teams} />
        </div>
        <div className="hero-stats">
          <Stat label="Goals" value={`${row.gf}–${row.ga}`} />
          <Stat label="xG" value={`${fmt1(row.xg)}–${fmt1(row.xga)}`} />
          <Stat label="Pts / game" value={row.p ? fmt2(row.pts / row.p) : "–"} />
        </div>
      </section>

      <div className="grid-2">
        <section className="card">
          <SectionHead eyebrow="Venue split" title="Home vs away" />
          <table className="table compact">
            <thead><tr><th></th><th className="num">P</th><th className="num">W-D-L</th><th className="num">Goals</th><th className="num">xG</th><th className="num">Pts</th></tr></thead>
            <tbody>
              {[["Home", home], ["Away", away]].map(([label, r]) => {
                const t = r as typeof home;
                return (
                  <tr key={label as string}>
                    <td>{label as string}</td>
                    <td className="num">{t.p}</td>
                    <td className="num">{t.w}-{t.d}-{t.l}</td>
                    <td className="num">{t.gf}–{t.ga}</td>
                    <td className="num">{fmt1(t.xg)}–{fmt1(t.xga)}</td>
                    <td className="num strong">{t.pts}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
        <section className="card">
          <SectionHead eyebrow="Squad" title="Goal involvements" />
          <ol className="rank-list">
            {scorers.map((p) => (
              <li key={p.id}>
                <span className="pos-tag">{p.pos}</span>
                <span className="grow"><strong>{p.name}</strong><small className="muted">{p.mins} mins · {fmt1(p.xg)} xG · {fmt1(p.xa)} xA</small></span>
                <span className="big-num small-num">{p.g}G {p.a}A</span>
              </li>
            ))}
          </ol>
        </section>
      </div>

      {results.length > 1 && (
        <section className="card">
          <SectionHead eyebrow="Underlying numbers" title="Expected goals trend" sub="Five-match rolling average of xG created and conceded. A widening gap above the red line means the team is controlling games." />
          <LineChart unit="xG" series={[{ label: "xG for", color: "#0e9f6e", values: roll(xgFor) }, { label: "xG against", color: "#db2777", values: roll(xgAg) }]} xLabel={(i) => `MW${results[i]?.gw ?? i + 1}`} height={240} />
        </section>
      )}

      {upcoming.length > 0 && (
        <section>
          <SectionHead eyebrow="Fixtures" title="Next up" />
          <div className="match-grid">{upcoming.map((f) => <MatchCard key={f.id} f={f} teams={teams} />)}</div>
        </section>
      )}

      <section className="card flush">
        <div className="pad"><SectionHead eyebrow="Results" title="Every match so far" /></div>
        <table className="table">
          <thead><tr><th className="num">MW</th><th>Opponent</th><th className="num hide-sm">Venue</th><th className="num">Score</th><th className="num hide-sm">xG</th><th className="num">Result</th></tr></thead>
          <tbody>
            {[...results].reverse().map((f) => {
              const isHome = f.h === team.id;
              const opp = teams[isHome ? f.a : f.h];
              const r = resultFor(f, team.id);
              return (
                <tr key={f.id}>
                  <td className="num">{f.gw}</td>
                  <td><Link to={`/matches/${f.id}`} className="team-link"><Crest team={opp} size={24} /><span className="team-name">{opp.name}</span></Link></td>
                  <td className="num hide-sm">{isHome ? "H" : "A"}</td>
                  <td className="num">{isHome ? `${f.hs}–${f.as}` : `${f.as}–${f.hs}`}</td>
                  <td className="num hide-sm">{fmt1(isHome ? f.hxg! : f.axg!)}–{fmt1(isHome ? f.axg! : f.hxg!)}</td>
                  <td className="num"><span className={`pill pill-${r}`}>{r}</span></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <section className="card">
        <SectionHead eyebrow="Squad" title="Most minutes" />
        <div className="tags">{minutes.map((p) => <span key={p.id} className="tag">{p.web} · {p.mins}′</span>)}</div>
      </section>
    </>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="stat"><small className="eyebrow">{label}</small><strong>{value}</strong></div>
  );
}

function ordinal(n: number) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
