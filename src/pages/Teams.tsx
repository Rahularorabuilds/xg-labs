import { Link } from "react-router-dom";
import { Crest, FormPills } from "../components/ui";
import { useSeason } from "../lib/data";
import { buildTable, fmt1, teamById } from "../lib/stats";

export default function Teams() {
  const s = useSeason();
  const teams = teamById(s);
  const table = buildTable(s);

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">{s.season} · {s.teams.length} clubs</div>
          <h1>Teams</h1>
          <p className="muted">Pick a club for its results, fixtures, top players and expected-goals trend.</p>
        </div>
      </div>
      <div className="team-grid">
        {table.map((r, i) => {
          const top = s.players.filter((p) => p.team === r.team.id).sort((a, b) => b.g - a.g || b.a - a.a)[0];
          return (
            <Link key={r.team.id} to={`/teams/${r.team.id}`} className="card team-card">
              <div className="team-card-head">
                <Crest team={r.team} size={44} />
                <div className="grow">
                  <strong>{r.team.name}</strong>
                  <small className="muted">{r.w}W · {r.d}D · {r.l}L</small>
                </div>
                <span className="team-pos" aria-label={`Position ${i + 1}`}>{i + 1}</span>
              </div>
              <div className="team-card-row">
                <FormPills form={r.form} teams={teams} linked={false} />
                <strong>{r.pts} pts</strong>
              </div>
              <div className="tags">
                <span className="tag">{r.gf} scored · {r.ga} conceded</span>
                <span className="tag">xG {fmt1(r.xg)} – {fmt1(r.xga)}</span>
                {top && top.g > 0 && <span className="tag">Top scorer: {top.web} ({top.g})</span>}
              </div>
            </Link>
          );
        })}
      </div>
    </>
  );
}
