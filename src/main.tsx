import { StrictMode, useEffect } from "react";
import { createRoot } from "react-dom/client";
import { HashRouter, Route, Routes, useLocation } from "react-router-dom";
import { Layout } from "./components/Layout";
import { BRAND } from "./lib/brand";
import { DataProvider } from "./lib/data";
import Analytics from "./pages/Analytics";
import MatchDetail from "./pages/MatchDetail";
import Matches from "./pages/Matches";
import NotFound from "./pages/NotFound";
import Overview from "./pages/Overview";
import Players from "./pages/Players";
import Standings from "./pages/Standings";
import TeamDetail from "./pages/TeamDetail";
import Teams from "./pages/Teams";
import "./styles.css";

const TITLES: Record<string, string> = {
  "": "Overview",
  standings: "League table",
  teams: "Teams",
  players: "Players",
  matches: "Matches",
  analytics: "Analytics",
};

function TitleSync() {
  const { pathname } = useLocation();
  useEffect(() => {
    const t = TITLES[pathname.split("/")[1] ?? ""];
    document.title = `${t ?? "Stats"} · ${BRAND.name}`;
  }, [pathname]);
  return null;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <DataProvider>
      <HashRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <TitleSync />
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Overview />} />
            <Route path="standings" element={<Standings />} />
            <Route path="teams" element={<Teams />} />
            <Route path="teams/:id" element={<TeamDetail />} />
            <Route path="players" element={<Players />} />
            <Route path="matches" element={<Matches />} />
            <Route path="matches/:id" element={<MatchDetail />} />
            <Route path="analytics" element={<Analytics />} />
            <Route path="*" element={<NotFound />} />
          </Route>
        </Routes>
      </HashRouter>
    </DataProvider>
  </StrictMode>,
);
