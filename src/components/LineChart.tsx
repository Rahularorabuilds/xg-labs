import { useState } from "react";

export interface Series {
  label: string;
  color: string;
  values: number[];
}

/** Responsive SVG line chart with end labels and a hover/tap readout per x step. */
export function LineChart({ series, xLabel = (i: number) => `MW${i + 1}`, height = 300, unit = "pts" }: { series: Series[]; xLabel?: (i: number) => string; height?: number; unit?: string }) {
  const [hover, setHover] = useState<number | null>(null);
  const W = 720;
  const H = height;
  const longest = Math.max(...series.map((s) => `${s.label} · ${s.values[s.values.length - 1] ?? 0}`.length));
  const pad = { l: 34, r: 24 + longest * 7.6, t: 12, b: 28 };
  const n = Math.max(...series.map((s) => s.values.length), 1);
  const max = Math.max(1, ...series.flatMap((s) => s.values));
  // Round gridline steps (e.g. 0.5, 1, 2, 5, 10) so axis labels read cleanly.
  const raw = max / 4;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((v) => v >= raw)!;
  const niceMax = Math.ceil(max / step) * step;
  const x = (i: number) => pad.l + (n === 1 ? 0 : (i / (n - 1)) * (W - pad.l - pad.r));
  const y = (v: number) => H - pad.b - (v / niceMax) * (H - pad.t - pad.b);
  const ticks = Array.from({ length: Math.round(niceMax / step) + 1 }, (_, i) => +(i * step).toFixed(2));

  // Spread end labels so they never overlap.
  const ends = series
    .map((s, i) => ({ i, y: y(s.values[s.values.length - 1] ?? 0) }))
    .sort((a, b) => a.y - b.y);
  for (let k = 1; k < ends.length; k++) if (ends[k].y - ends[k - 1].y < 15) ends[k].y = ends[k - 1].y + 15;
  const endY = Object.fromEntries(ends.map((e) => [e.i, e.y]));

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - box.left) / box.width) * W;
    const i = Math.round(((px - pad.l) / (W - pad.l - pad.r)) * (n - 1));
    setHover(Math.max(0, Math.min(n - 1, i)));
  };

  return (
    <div className="chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Line chart: ${series.map((s) => s.label).join(", ")}`} onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={W - pad.r} y1={y(t)} y2={y(t)} className="grid" />
            <text x={pad.l - 8} y={y(t) + 4} textAnchor="end" className="axis">{t}</text>
          </g>
        ))}
        {Array.from({ length: n }, (_, i) =>
          i % Math.ceil(n / 10) === 0 || i === n - 1 ? (
            <text key={i} x={x(i)} y={H - 8} textAnchor="middle" className="axis">{xLabel(i)}</text>
          ) : null,
        )}
        {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={H - pad.b} className="cursor" />}
        {series.map((s, si) => (
          <g key={s.label}>
            <polyline fill="none" stroke={s.color} strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" points={s.values.map((v, i) => `${x(i)},${y(v)}`).join(" ")} />
            <circle cx={x(s.values.length - 1)} cy={y(s.values[s.values.length - 1] ?? 0)} r={4} fill={s.color} />
            <text x={W - pad.r + 10} y={endY[si] + 4} className="end-label" fill={s.color}>
              {s.label} · {s.values[s.values.length - 1] ?? 0}
            </text>
            {hover !== null && s.values[hover] !== undefined && <circle cx={x(hover)} cy={y(s.values[hover])} r={4.5} fill={s.color} stroke="var(--bg)" strokeWidth={2} />}
          </g>
        ))}
      </svg>
      <div className="chart-readout" aria-live="polite">
        {hover === null ? (
          <span className="muted">Hover or tap the chart to compare a matchweek.</span>
        ) : (
          <>
            <strong>{xLabel(hover)}</strong>
            {[...series]
              .sort((a, b) => (b.values[hover] ?? 0) - (a.values[hover] ?? 0))
              .map((s) => (
                <span key={s.label}>
                  <i style={{ background: s.color }} /> {s.label} {s.values[hover]} {unit}
                </span>
              ))}
          </>
        )}
      </div>
    </div>
  );
}
