import { useId } from "react";

interface Series {
  data: number[];
  color: string;
}

interface Props {
  series: Series[];
  max?: number;
  height?: number;
  grid?: boolean;
}

/** Smooth area chart; data is resampled to fit `points` across the width. */
function path(data: number[], max: number, w: number, h: number) {
  if (data.length < 2) return { line: "", area: "" };
  const pts = data.map((v, i) => [(i / (data.length - 1)) * w, h - (Math.min(v, max) / max) * (h - 4) - 2]);
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) {
    const [x0, y0] = pts[i - 1];
    const [x1, y1] = pts[i];
    const mx = (x0 + x1) / 2;
    d += ` C${mx},${y0} ${mx},${y1} ${x1},${y1}`;
  }
  return { line: d, area: `${d} L${w},${h} L0,${h} Z` };
}

export function Chart({ series, max = 100, height = 56, grid = false }: Props) {
  const uid = useId().replace(/:/g, "");
  const w = 600;
  return (
    <svg className="chart" viewBox={`0 0 ${w} ${height}`} preserveAspectRatio="none" style={{ height }}>
      <defs>
        {series.map((s, i) => (
          <linearGradient key={i} id={`${uid}-${i}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor={s.color} stopOpacity=".28" />
            <stop offset="1" stopColor={s.color} stopOpacity="0" />
          </linearGradient>
        ))}
      </defs>
      {grid &&
        [0.25, 0.5, 0.75].map((f) => (
          <line key={f} x1="0" x2={w} y1={height * f} y2={height * f} className="grid-line" vectorEffect="non-scaling-stroke" />
        ))}
      {series.map((s, i) => {
        const p = path(s.data, max, w, height);
        return (
          <g key={i}>
            <path d={p.area} fill={`url(#${uid}-${i})`} />
            <path d={p.line} fill="none" stroke={s.color} strokeWidth="1.75" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
          </g>
        );
      })}
    </svg>
  );
}
