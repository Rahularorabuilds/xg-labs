import { Link } from "react-router-dom";
import { inkOn, kit } from "../lib/colors";
import type { Fixture, Result, Team } from "../lib/types";

export function Crest({ team, size = 32 }: { team: Team; size?: number }) {
  const [c1, c2] = kit(team.short);
  return (
    <span
      className="crest"
      aria-hidden="true"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.3,
        background: c1,
        boxShadow: `inset 0 0 0 ${Math.max(2, size * 0.08)}px ${c2}, 0 2px 6px rgba(0,0,0,0.3)`,
        color: inkOn(c1),
      }}
    >
      {team.short}
    </span>
  );
}

export function TeamLink({ team, short = false, size = 28 }: { team: Team; short?: boolean; size?: number }) {
  return (
    <Link to={`/teams/${team.id}`} className="team-link">
      <Crest team={team} size={size} />
      <span className="team-name">{short ? team.short : team.name}</span>
    </Link>
  );
}

const RESULT_LABEL: Record<Result, string> = { W: "Win", D: "Draw", L: "Loss" };

export function FormPills({ form, teams, linked = true }: { form: { r: Result; f: Fixture }[]; teams?: Record<number, Team>; linked?: boolean }) {
  return (
    <span className="form" aria-label={`Last ${form.length}: ${form.map((x) => RESULT_LABEL[x.r]).join(", ")}`}>
      {form.map(({ r, f }) => {
        const title = teams
          ? `MW${f.gw}: ${teams[f.h].short} ${f.hs}–${f.as} ${teams[f.a].short}`
          : RESULT_LABEL[r];
        if (!linked)
          return (
            <span key={f.id} className={`pill pill-${r}`} title={title}>
              {r}
            </span>
          );
        return (
          <Link key={f.id} to={`/matches/${f.id}`} className={`pill pill-${r}`} title={title}>
            {r}
          </Link>
        );
      })}
    </span>
  );
}

export function SectionHead({ eyebrow, title, sub, action }: { eyebrow?: string; title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="section-head">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h2>{title}</h2>
        {sub && <p className="muted">{sub}</p>}
      </div>
      {action}
    </div>
  );
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string }) {
  return (
    <div className="segmented" role="tablist" aria-label={label}>
      {options.map((o) => (
        <button key={o.value} role="tab" aria-selected={value === o.value} className={value === o.value ? "on" : ""} onClick={() => onChange(o.value)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Bar({ value, max, tone = "accent" }: { value: number; max: number; tone?: "accent" | "green" | "red" }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <span className="bar" aria-hidden="true">
      <span className={`bar-fill tone-${tone}`} style={{ width: `${pct}%` }} />
    </span>
  );
}
