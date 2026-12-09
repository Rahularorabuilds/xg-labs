// Primary and secondary kit colours per club short code, used for the
// crest-style chips. Unknown clubs (e.g. after promotion) fall back to grey.
const KIT: Record<string, [string, string]> = {
  ARS: ["#e2231a", "#ffffff"],
  AVL: ["#7a1e48", "#9ad1f5"],
  BOU: ["#d71920", "#111111"],
  BRE: ["#e30613", "#ffffff"],
  BHA: ["#0057b8", "#ffffff"],
  BUR: ["#6c1d45", "#99d6ea"],
  CHE: ["#034694", "#ffffff"],
  COV: ["#5ab4e5", "#ffffff"],
  CRY: ["#1b458f", "#c4122e"],
  EVE: ["#003399", "#ffffff"],
  FUL: ["#f5f5f5", "#111111"],
  HUL: ["#f5a12d", "#111111"],
  IPS: ["#2a5caa", "#ffffff"],
  LEE: ["#f2f2f2", "#1d428a"],
  LEI: ["#003090", "#fdbe11"],
  LIV: ["#c8102e", "#ffffff"],
  MCI: ["#6cabdd", "#ffffff"],
  MUN: ["#da291c", "#fbe122"],
  NEW: ["#241f20", "#ffffff"],
  NFO: ["#dd0000", "#ffffff"],
  SHU: ["#ee2737", "#ffffff"],
  SOU: ["#d71920", "#ffffff"],
  SUN: ["#eb172b", "#ffffff"],
  TOT: ["#f5f5f5", "#132257"],
  WHU: ["#7a263a", "#1bb1e7"],
  WOL: ["#fdb913", "#231f20"],
};

export function kit(short: string): [string, string] {
  return KIT[short] ?? ["#4b5563", "#ffffff"];
}

/** A text colour that stays readable on the club's primary colour. */
export function inkOn(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 160 ? "#111318" : "#ffffff";
}

/** Distinct, colour-blind-friendly line colours for multi-series charts. */
export const SERIES = ["#5b21b6", "#db2777", "#0e9f6e", "#d97706", "#2563eb", "#64748b"];
