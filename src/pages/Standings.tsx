import { useState } from "react";
import { FormPills, Segmented, TeamLink } from "../components/ui";
import { useSeason } from "../lib/data";
import { buildTable, fmt1, lastFinishedGw, teamById, type Venue } from "../lib/stats";

type Sort = "pts" | "xg" | "xga" | "xgd";

export default function Standings() {
  const s = useSeason();
  const teams = teamById(s);
  const [venue, setVenue] = useState<Venue>("all");
  const [sort, setSort] = useState<Sort>("pts");
  const base = buildTable(s, venue);
  const rows =
    sort === "pts"
      ? base
      : [...base].sort((a, b) =>
          sort === "xg" ? b.xg - a.xg : sort === "xga" ? a.xga - b.xga : b.xg - b.xga - (a.xg - a.xga),
        );
  const n = rows.length;
  const zone = (pos: number) => (sort !== "pts" || venue !== "all" ? "" : pos <= 4 ? "zone-top" : pos > n - 3 ? "zone-drop" : "");

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">Season {s.season} · after matchweek {lastFinishedGw(s)}</div>
          <h1>League table</h1>
          <p className="muted">Points, goal difference and expected goals. Switch to home or away form, or re-rank by xG.</p>
        </div>
        <Segmented label="Venue" value={venue} onChange={setVenue} options={[{ value: "all", label: "Overall" }, { value: "home", label: "Home" }, { value: "away", label: "Away" }]} />
      </div>

      <div className="toolbar">
        <span className="muted small">Rank by</span>
        <Segmented label="Rank by" value={sort} onChange={setSort} options={[{ value: "pts", label: "Points" }, { value: "xgd", label: "xG difference" }, { value: "xg", label: "xG for" }, { value: "xga", label: "xG against" }]} />
      </div>

      <div className="card flush">
        <table className="table standings">
          <thead>
            <tr>
              <th className="num">#</th>
              <th>Club</th>
              <th className="num">P</th>
              <th className="num hide-sm">W</th>
              <th className="num hide-sm">D</th>
              <th className="num hide-sm">L</th>
              <th className="num hide-md">GF</th>
              <th className="num hide-md">GA</th>
              <th className="num">GD</th>
              <th className="num hide-sm" title="Expected goals for">xG</th>
              <th className="num hide-sm" title="Expected goals against">xGA</th>
              <th className="num">Pts</th>
              <th className="hide-md">Last 5</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r, i) => (
              <tr key={r.team.id} className={zone(i + 1)}>
                <td className="num pos">{i + 1}</td>
                <td><TeamLink team={r.team} /></td>
                <td className="num">{r.p}</td>
                <td className="num hide-sm">{r.w}</td>
                <td className="num hide-sm">{r.d}</td>
                <td className="num hide-sm">{r.l}</td>
                <td className="num hide-md">{r.gf}</td>
                <td className="num hide-md">{r.ga}</td>
                <td className="num">{r.gd > 0 ? `+${r.gd}` : r.gd}</td>
                <td className="num hide-sm">{fmt1(r.xg)}</td>
                <td className="num hide-sm">{fmt1(r.xga)}</td>
                <td className="num strong">{r.pts}</td>
                <td className="hide-md"><FormPills form={r.form} teams={teams} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {sort === "pts" && venue === "all" && (
        <p className="legend">
          <span><i className="dot zone-top-dot" /> Top four</span>
          <span><i className="dot zone-drop-dot" /> Relegation zone</span>
          <span className="muted">Ties are split by goal difference, then goals scored.</span>
        </p>
      )}
    </>
  );
}
