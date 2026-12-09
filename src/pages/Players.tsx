import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Bar, Crest, Segmented } from "../components/ui";
import { useSeason } from "../lib/data";
import { fmt2, signed, teamById } from "../lib/stats";
import type { Player } from "../lib/types";

type Metric = "ga" | "g" | "a" | "xg" | "xa" | "over" | "per90" | "cs" | "sv";
const METRICS: { value: Metric; label: string; hint: string }[] = [
  { value: "ga", label: "Goals + assists", hint: "Total goal involvements." },
  { value: "g", label: "Goals", hint: "Goals scored (own goals not included)." },
  { value: "a", label: "Assists", hint: "Assists as recorded in the match data." },
  { value: "xg", label: "xG", hint: "Expected goals: the quality of chances a player has had." },
  { value: "xa", label: "xA", hint: "Expected assists: the quality of chances a player has created." },
  { value: "over", label: "Finishing", hint: "Goals minus xG. Positive means finishing above the chances' quality." },
  { value: "per90", label: "G+A per 90", hint: "Goal involvements per 90 minutes. Minimum 450 minutes played." },
  { value: "cs", label: "Clean sheets", hint: "Clean sheets for goalkeepers and defenders." },
  { value: "sv", label: "Saves", hint: "Saves by goalkeepers." },
];
type Pos = "ALL" | Player["pos"];

const value = (p: Player, m: Metric) =>
  m === "ga" ? p.g + p.a
  : m === "g" ? p.g
  : m === "a" ? p.a
  : m === "xg" ? p.xg
  : m === "xa" ? p.xa
  : m === "over" ? p.g - p.xg
  : m === "per90" ? ((p.g + p.a) * 90) / p.mins
  : m === "cs" ? p.cs
  : p.sv;

const show = (v: number, m: Metric) => (m === "xg" || m === "xa" || m === "per90" ? fmt2(v) : m === "over" ? signed(v, 1) : String(v));

export default function Players() {
  const s = useSeason();
  const teams = teamById(s);
  const [params, setParams] = useSearchParams();
  const focus = Number(params.get("focus")) || null;
  const [metric, setMetric] = useState<Metric>("ga");
  const [pos, setPos] = useState<Pos>("ALL");
  const [team, setTeam] = useState(0);
  const [q, setQ] = useState("");
  const [limit, setLimit] = useState(25);

  // Arriving from search: show that player in context.
  useEffect(() => {
    if (!focus) return;
    const p = s.players.find((x) => x.id === focus);
    if (p) (setQ(p.web), setPos("ALL"), setTeam(0));
  }, [focus, s.players]);

  const rows = useMemo(() => {
    const t = q.trim().toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
    return s.players
      .filter((p) => (metric === "cs" ? p.pos === "GKP" || p.pos === "DEF" : true))
      .filter((p) => (metric === "sv" ? p.pos === "GKP" : true))
      .filter((p) => (metric === "per90" ? p.mins >= 450 : true))
      .filter((p) => pos === "ALL" || p.pos === pos)
      .filter((p) => !team || p.team === team)
      .filter((p) => !t || p.name.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").includes(t) || teams[p.team].name.toLowerCase().includes(t))
      .sort((a, b) => value(b, metric) - value(a, metric) || a.mins - b.mins);
  }, [s.players, metric, pos, team, q, teams]);

  const max = Math.max(...rows.slice(0, limit).map((p) => Math.abs(value(p, metric))), 0.01);
  const hint = METRICS.find((m) => m.value === metric)!.hint;

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">{s.season} player stats</div>
          <h1>Player leaderboards</h1>
          <p className="muted">Rank every player who has featured this season. Filter by position or club, or search by name.</p>
        </div>
      </div>

      <div className="chips" role="tablist" aria-label="Metric">
        {METRICS.map((m) => (
          <button key={m.value} role="tab" aria-selected={metric === m.value} className={metric === m.value ? "chip on" : "chip"} onClick={() => setMetric(m.value)}>{m.label}</button>
        ))}
      </div>

      <div className="toolbar wrap-row">
        <Segmented label="Position" value={pos} onChange={setPos} options={[{ value: "ALL", label: "All" }, { value: "GKP", label: "GK" }, { value: "DEF", label: "DEF" }, { value: "MID", label: "MID" }, { value: "FWD", label: "FWD" }]} />
        <select className="select" value={team} onChange={(e) => setTeam(Number(e.target.value))} aria-label="Club">
          <option value={0}>All clubs</option>
          {[...s.teams].sort((a, b) => a.name.localeCompare(b.name)).map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
        </select>
        <input
          className="input"
          type="search"
          placeholder="Search player or club"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            if (focus) setParams({}, { replace: true });
          }}
          aria-label="Search player or club"
        />
      </div>
      <p className="muted small hint">{hint}</p>

      <div className="card flush">
        <table className="table players">
          <thead>
            <tr>
              <th className="num">#</th>
              <th>Player</th>
              <th className="hide-sm">Club</th>
              <th className="num hide-sm">Apps</th>
              <th className="num hide-md">Mins</th>
              <th className="num hide-sm">G</th>
              <th className="num hide-sm">A</th>
              <th className="num hide-md">xG</th>
              <th className="num hide-md">xA</th>
              <th className="metric-col">{METRICS.find((m) => m.value === metric)!.label}</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, limit).map((p, i) => {
              const v = value(p, metric);
              return (
                <tr key={p.id} className={p.id === focus ? "focus" : ""}>
                  <td className="num">{i + 1}</td>
                  <td>
                    <div className="player-cell">
                      <Crest team={teams[p.team]} size={24} />
                      <span>
                        <strong>{p.name}</strong>
                        <small className="muted"><span className="pos-tag">{p.pos}</span> <span className="show-sm">{teams[p.team].short}</span></small>
                      </span>
                    </div>
                  </td>
                  <td className="hide-sm">{teams[p.team].name}</td>
                  <td className="num hide-sm">{p.apps}</td>
                  <td className="num hide-md">{p.mins}</td>
                  <td className="num hide-sm">{p.g}</td>
                  <td className="num hide-sm">{p.a}</td>
                  <td className="num hide-md">{fmt2(p.xg)}</td>
                  <td className="num hide-md">{fmt2(p.xa)}</td>
                  <td className="metric-col">
                    <span className="metric-cell">
                      <Bar value={Math.abs(v)} max={max} tone={metric === "over" ? (v >= 0 ? "green" : "red") : "accent"} />
                      <strong>{show(v, metric)}</strong>
                    </span>
                  </td>
                </tr>
              );
            })}
            {!rows.length && (
              <tr><td colSpan={10} className="empty muted">No players match these filters.</td></tr>
            )}
          </tbody>
        </table>
      </div>
      {rows.length > limit && (
        <div className="center"><button className="btn" onClick={() => setLimit((l) => l + 25)}>Show 25 more ({rows.length - limit} left)</button></div>
      )}
    </>
  );
}
