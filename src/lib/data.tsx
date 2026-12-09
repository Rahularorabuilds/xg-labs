import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import type { Season } from "./types";

const DataContext = createContext<Season | null>(null);

export function DataProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<Season | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("./data/season.json", { cache: "no-cache" })
      .then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.json();
      })
      .then(setData)
      .catch((e) => setError(String(e.message || e)));
  }, []);

  if (error)
    return (
      <div className="state">
        <h1>Couldn't load the season data</h1>
        <p className="muted">{error}. Refresh the page to try again.</p>
      </div>
    );
  if (!data)
    return (
      <div className="state" aria-busy="true">
        <div className="spinner" />
        <p className="muted">Loading the latest numbers…</p>
      </div>
    );
  return <DataContext.Provider value={data}>{children}</DataContext.Provider>;
}

export function useSeason(): Season {
  const s = useContext(DataContext);
  if (!s) throw new Error("useSeason outside DataProvider");
  return s;
}
