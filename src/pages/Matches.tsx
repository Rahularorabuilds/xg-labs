import { useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { MatchCard } from "../components/MatchCard";
import { useSeason } from "../lib/data";
import { lastFinishedGw, teamById } from "../lib/stats";

export default function Matches() {
  const s = useSeason();
  const teams = teamById(s);
  const [params, setParams] = useSearchParams();
  const total = s.events.length || 38;
  const fallback = Math.max(1, lastFinishedGw(s));
  const gw = Math.min(total, Math.max(1, Number(params.get("gw")) || fallback));
  const fixtures = s.fixtures.filter((f) => f.gw === gw);
  const ev = s.events.find((e) => e.id === gw);
  const strip = useRef<HTMLDivElement>(null);

  useEffect(() => {
    strip.current?.querySelector<HTMLElement>(".on")?.scrollIntoView({ inline: "center", block: "nearest" });
  }, [gw]);

  const setGw = (n: number) => setParams({ gw: String(n) }, { replace: true });
  const status = ev?.finished ? "All matches played" : fixtures.some((f) => f.status !== "SCHEDULED") ? "In progress" : "Upcoming";
  const days = [...new Set(fixtures.map((f) => (f.ko ? new Date(f.ko).toDateString() : "TBC")))];

  return (
    <>
      <div className="page-head">
        <div>
          <div className="eyebrow">{s.season} · matchweek {gw} · {status}</div>
          <h1>Fixtures & results</h1>
          <p className="muted">Pick a matchweek, then open any match for scorers, cards and expected goals. Kick-off times are in your time zone.</p>
        </div>
      </div>

      <div className="gw-picker">
        <button className="icon-btn" onClick={() => setGw(gw - 1)} disabled={gw <= 1} aria-label="Previous matchweek">‹</button>
        <div className="gw-strip" ref={strip}>
          {Array.from({ length: total }, (_, i) => i + 1).map((n) => (
            <button key={n} className={n === gw ? "chip on" : n <= fallback ? "chip" : "chip future"} onClick={() => setGw(n)} aria-pressed={n === gw}>
              MW{n}
            </button>
          ))}
        </div>
        <button className="icon-btn" onClick={() => setGw(gw + 1)} disabled={gw >= total} aria-label="Next matchweek">›</button>
      </div>

      {days.map((d) => (
        <section key={d}>
          <h3 className="day-head">{d === "TBC" ? "Date to be confirmed" : new Date(d).toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}</h3>
          <div className="match-grid">
            {fixtures.filter((f) => (f.ko ? new Date(f.ko).toDateString() : "TBC") === d).map((f) => <MatchCard key={f.id} f={f} teams={teams} />)}
          </div>
        </section>
      ))}
      {!fixtures.length && <p className="muted">No fixtures scheduled for this matchweek yet.</p>}
    </>
  );
}
