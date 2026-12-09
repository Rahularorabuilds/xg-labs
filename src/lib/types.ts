export type Side<T> = { h: T; a: T };
export type StatEntry = { p: string; n: number };

export interface Team {
  id: number;
  name: string;
  short: string;
}

export interface Fixture {
  id: number;
  gw: number;
  ko: string | null;
  h: number;
  a: number;
  status: "FT" | "LIVE" | "SCHEDULED";
  hs?: number;
  as?: number;
  min?: number;
  hxg?: number;
  axg?: number;
  ev?: {
    goals: Side<StatEntry[]>;
    og: Side<StatEntry[]>;
    assists: Side<StatEntry[]>;
    yc: Side<StatEntry[]>;
    rc: Side<StatEntry[]>;
    saves: Side<StatEntry[]>;
  };
}

export interface Player {
  id: number;
  name: string;
  web: string;
  team: number;
  pos: "GKP" | "DEF" | "MID" | "FWD";
  apps: number;
  starts: number;
  mins: number;
  g: number;
  a: number;
  xg: number;
  xa: number;
  cs: number;
  sv: number;
  yc: number;
  rc: number;
  dc: number;
}

export interface GameEvent {
  id: number;
  deadline: string;
  finished: boolean;
  current: boolean;
  next: boolean;
}

export interface Season {
  updatedAt: string;
  season: string;
  source: string;
  teams: Team[];
  events: GameEvent[];
  fixtures: Fixture[];
  players: Player[];
}

export type Result = "W" | "D" | "L";

export interface TableRow {
  team: Team;
  p: number;
  w: number;
  d: number;
  l: number;
  gf: number;
  ga: number;
  gd: number;
  pts: number;
  xg: number;
  xga: number;
  form: { r: Result; f: Fixture }[];
}
