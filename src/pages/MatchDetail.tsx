import { Link, useParams } from "react-router-dom";
import { Crest } from "../components/ui";
import { useSeason } from "../lib/data";
import { buildTable, formatKickoff, teamById } from "../lib/stats";
import type { StatEntry } from "../lib/types";
import NotFound from "./NotFound";

const names = (list: StatEntry[]) => list.map((e) => (e.n > 1 ? `${e.p} ×${e.n}` : e.p));

export default function MatchDetail() {
  const { id } = useParams();
  const s = useSeason();
  const teams = teamById(s);
  const f = s.fixtures.find((x) => x.id === Number(id));
  if (!f) return <NotFound />;
  const h = teams[f.h];
  const a = teams[f.a];
  const started = f.status !== "SCHEDULED";
  const ev = f.ev;

  // Table positions going into this match.
  const before = buildTable(s, "all", f.gw - 1);
  const posBefore = (tid: number) => before.findIndex((r) => r.team.id === tid) + 1;
  const prior = (tid: number) => before.find((r) => r.team.id === tid)!;

  // Own goals count for the other side.
  const scorers = ev
    ? {
        h: [...names(ev.goals.h), ...names(ev.og.a).map((n) => `${n} (OG)`)],
        a: [...names(ev.goals.a), ...names(ev.og.h).map((n) => `${n} (OG)`)],
      }
    : null;

  const rows: { label: string; h: string[]; a: string[] }[] = ev
    ? [
        { label: "Assists", h: names(ev.assists.h), a: names(ev.assists.a) },
        { label: "Yellow cards", h: names(ev.yc.h), a: names(ev.yc.a) },
        { label: "Red cards", h: names(ev.rc.h), a: names(ev.rc.a) },
        { label: "Goalkeeper saves", h: ev.saves.h.map((x) => `${x.p} (${x.n})`), a: ev.saves.a.map((x) => `${x.p} (${x.n})`) },
      ]
    : [];

  const totalXg = (f.hxg ?? 0) + (f.axg ?? 0);

  return (
    <>
      <Link to={`/matches?gw=${f.gw}`} className="link back">← Matchweek {f.gw}</Link>
      <section className="card scoreboard">
        <div className="eyebrow center-text">Matchweek {f.gw} · {formatKickoff(f.ko)} · {f.status === "FT" ? "Full time" : f.status === "LIVE" ? `Live · ${f.min}′` : "Upcoming"}</div>
        <div className="score-row">
          <Link to={`/teams/${h.id}`} className="score-team"><Crest team={h} size={64} /><strong>{h.name}</strong><small className="muted">Home</small></Link>
          <div className="score-big">{started ? <>{f.hs}<span>–</span>{f.as}</> : <span className="vs">vs</span>}</div>
          <Link to={`/teams/${a.id}`} className="score-team"><Crest team={a} size={64} /><strong>{a.name}</strong><small className="muted">Away</small></Link>
        </div>
        {scorers && (
          <div className="scorers">
            <ul>{scorers.h.map((n, i) => <li key={i}>⚽ {n}</li>)}</ul>
            <ul className="right">{scorers.a.map((n, i) => <li key={i}>{n} ⚽</li>)}</ul>
          </div>
        )}
      </section>

      {started && (
        <section className="card">
          <div className="eyebrow">Expected goals</div>
          <div className="xg-row">
            <strong>{f.hxg?.toFixed(2)}</strong>
            <div className="xg-bar" role="img" aria-label={`xG ${h.name} ${f.hxg} versus ${a.name} ${f.axg}`}>
              <span style={{ width: `${totalXg ? ((f.hxg ?? 0) / totalXg) * 100 : 50}%` }} />
            </div>
            <strong>{f.axg?.toFixed(2)}</strong>
          </div>
          <p className="muted small">
            {totalXg === 0
              ? "No expected-goals data for this match yet."
              : verdict(h.name, a.name, f.hs!, f.as!, f.hxg ?? 0, f.axg ?? 0)}
          </p>
        </section>
      )}

      {ev && (
        <section className="card flush">
          <table className="table events">
            <thead><tr><th>{h.short}</th><th className="center-text">Event</th><th className="right-text">{a.short}</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.label}>
                  <td>{r.h.join(", ") || <span className="muted">—</span>}</td>
                  <td className="center-text muted small">{r.label}</td>
                  <td className="right-text">{r.a.join(", ") || <span className="muted">—</span>}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {f.gw > 1 && (
        <section className="card">
          <div className="eyebrow">Going into this match</div>
          <div className="pre-match">
            {[h, a].map((t) => {
              const r = prior(t.id);
              return (
                <div key={t.id}>
                  <strong>{t.name}</strong>
                  <span className="muted">{ordinal(posBefore(t.id))} · {r.pts} pts from {r.p} · GD {r.gd > 0 ? "+" : ""}{r.gd}</span>
                </div>
              );
            })}
          </div>
        </section>
      )}
    </>
  );
}

function verdict(h: string, a: string, hs: number, as: number, hxg: number, axg: number) {
  const better = hxg > axg ? h : a;
  const gap = Math.abs(hxg - axg);
  const won = hs > as ? h : as > hs ? a : null;
  if (gap < 0.4) return `An even game on chances — very little separated the sides in expected goals.`;
  if (won === better) return `${better} created the better chances and got the result to match.`;
  if (!won) return `${better} created the better chances but had to settle for a draw.`;
  return `${won} won despite ${better} creating the better chances — an upset on the underlying numbers.`;
}

function ordinal(n: number) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}
