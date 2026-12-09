import { useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useSeason } from "../lib/data";
import { lastFinishedGw, teamById, timeAgo } from "../lib/stats";
import { Crest } from "./ui";
import { BRAND } from "../lib/brand";

const NAV = [
  { to: "/", label: "Overview", end: true },
  { to: "/standings", label: "Standings" },
  { to: "/teams", label: "Teams" },
  { to: "/players", label: "Players" },
  { to: "/matches", label: "Matches" },
  { to: "/analytics", label: "Analytics" },
];

export function Layout() {
  const s = useSeason();
  const [menu, setMenu] = useState(false);
  const [search, setSearch] = useState(false);
  const loc = useLocation();

  useEffect(() => {
    setMenu(false);
    setSearch(false);
    window.scrollTo(0, 0);
  }, [loc.pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearch(true);
      }
      if (e.key === "Escape") (setSearch(false), setMenu(false));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <a href="#main" className="skip">Skip to content</a>
      <header className="topbar">
        <div className="wrap topbar-inner">
          <Link to="/" className="brand" aria-label={`${BRAND.name} home`}>
            <span className="brand-mark">{BRAND.mark}</span>
            <span className="brand-text">
              <strong>{BRAND.name}</strong>
              <small>{BRAND.tagline} {s.season}</small>
            </span>
          </Link>
          <nav className="nav" aria-label="Main">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end}>{n.label}</NavLink>
            ))}
          </nav>
          <div className="top-actions">
            <button className="search-btn" onClick={() => setSearch(true)} aria-label="Search clubs and players">
              <SearchIcon />
              <span className="search-label">Search</span>
              <kbd>⌘K</kbd>
            </button>
            <button className="icon-btn menu-btn" aria-label="Open menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)}>
              {menu ? <CloseIcon /> : <MenuIcon />}
            </button>
          </div>
        </div>
        {menu && (
          <nav className="mobile-nav" aria-label="Main">
            {NAV.map((n) => (
              <NavLink key={n.to} to={n.to} end={n.end}>{n.label}</NavLink>
            ))}
          </nav>
        )}
      </header>
      <main id="main" className="wrap main">
        <Outlet />
      </main>
      <footer className="wrap footer">
        <p>
          Real match data for the {s.season} season, through matchweek {lastFinishedGw(s)}. Updated {timeAgo(s.updatedAt)}.
          Source: {s.source}. Expected goals (xG) are Opta figures supplied through that feed.
        </p>
        <p className="muted">{BRAND.name} is an independent fan project, not affiliated with the Premier League or any club.</p>
      </footer>
      {search && <SearchDialog onClose={() => setSearch(false)} />}
    </>
  );
}

function SearchDialog({ onClose }: { onClose: () => void }) {
  const s = useSeason();
  const teams = teamById(s);
  const nav = useNavigate();
  const [q, setQ] = useState("");
  const [active, setActive] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => input.current?.focus(), []);

  const results = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t) return [];
    const norm = (x: string) => x.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
    const clubs = s.teams
      .filter((c) => norm(c.name).includes(t) || c.short.toLowerCase() === t)
      .map((c) => ({ key: `t${c.id}`, to: `/teams/${c.id}`, label: c.name, sub: "Club", team: c }));
    const players = s.players
      .filter((p) => norm(p.name).includes(norm(t)) || norm(p.web).includes(norm(t)))
      .sort((a, b) => b.mins - a.mins)
      .slice(0, 8)
      .map((p) => ({ key: `p${p.id}`, to: `/players?focus=${p.id}`, label: p.name, sub: `${p.pos} · ${teams[p.team].name} · ${p.g} G, ${p.a} A`, team: teams[p.team] }));
    return [...clubs, ...players];
  }, [q, s, teams]);

  const go = (to: string) => (nav(to), onClose());

  return (
    <div className="overlay" onMouseDown={onClose}>
      <div className="dialog" role="dialog" aria-modal="true" aria-label="Search" onMouseDown={(e) => e.stopPropagation()}>
        <div className="dialog-input">
          <SearchIcon />
          <input
            ref={input}
            value={q}
            placeholder="Search clubs and players"
            onChange={(e) => (setQ(e.target.value), setActive(0))}
            onKeyDown={(e) => {
              if (e.key === "ArrowDown") (e.preventDefault(), setActive((a) => Math.min(results.length - 1, a + 1)));
              if (e.key === "ArrowUp") (e.preventDefault(), setActive((a) => Math.max(0, a - 1)));
              if (e.key === "Enter" && results[active]) go(results[active].to);
            }}
          />
          <button className="icon-btn" onClick={onClose} aria-label="Close search"><CloseIcon /></button>
        </div>
        <ul className="results">
          {q && !results.length && <li className="muted empty">No clubs or players match “{q}”.</li>}
          {!q && <li className="muted empty">Type a club or player name, e.g. “Arsenal” or “Haaland”.</li>}
          {results.map((r, i) => (
            <li key={r.key}>
              <button className={i === active ? "on" : ""} onMouseEnter={() => setActive(i)} onClick={() => go(r.to)}>
                <Crest team={r.team} size={28} />
                <span>
                  <strong>{r.label}</strong>
                  <small>{r.sub}</small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

const SearchIcon = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
);
const MenuIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
);
const CloseIcon = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
);
