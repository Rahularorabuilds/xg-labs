import { Link } from "react-router-dom";
import { formatKickoff } from "../lib/stats";
import type { Fixture, Team } from "../lib/types";
import { Crest } from "./ui";

export function MatchCard({ f, teams }: { f: Fixture; teams: Record<number, Team> }) {
  const h = teams[f.h];
  const a = teams[f.a];
  const started = f.status !== "SCHEDULED";
  const winner = started ? (f.hs! > f.as! ? "h" : f.as! > f.hs! ? "a" : null) : null;
  return (
    <Link to={`/matches/${f.id}`} className="card match-card">
      <div className="match-meta">
        <span>MW{f.gw} · {formatKickoff(f.ko)}</span>
        <span className={`status status-${f.status}`}>{f.status === "SCHEDULED" ? "Upcoming" : f.status === "LIVE" ? "Live" : "Full time"}</span>
      </div>
      {[["h", h, f.hs, f.hxg] as const, ["a", a, f.as, f.axg] as const].map(([side, t, score, xg]) => (
        <div key={side} className={`match-row ${winner && winner !== side ? "faded" : ""}`}>
          <Crest team={t} size={26} />
          <span className="grow">{t.name}</span>
          {started && <span className="xg" title="Expected goals">{xg?.toFixed(1)} xG</span>}
          <span className="score">{started ? score : ""}</span>
        </div>
      ))}
    </Link>
  );
}
