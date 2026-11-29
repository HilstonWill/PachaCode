import type { MetricKey, Metrics } from '../engine/types';
import { METRIC_INFO, METRIC_KEYS } from '../engine/signature';
import { fmt } from '../lib/data';

export const AXIS_COLOR: Record<string, string> = {
  Estructura: '#7fb3a8',
  Número: '#e8b04a',
  Color: '#d9644a',
  Posición: '#a99bd8',
};

/** Histograma de una distribución nula con la(s) marca(s) del valor real. */
export function Histogram({
  values, marks = [], width = 520, height = 190, bins = 30, domain, xlabel, color = '#a99bd8', integer = false,
}: {
  values: number[]; marks?: { x: number; label: string; color?: string }[]; width?: number; height?: number; bins?: number;
  domain?: [number, number]; xlabel?: string; color?: string; integer?: boolean;
}) {
  const pad = { l: 34, r: 14, t: 26, b: 34 };
  const all = [...values, ...marks.map((m) => m.x)];
  let [lo, hi] = domain ?? [Math.min(...all), Math.max(...all)];
  if (integer) { lo = Math.max(-0.5, Math.floor(lo) - 0.5); hi = Math.ceil(hi) + 0.5; bins = Math.max(1, Math.round(hi - lo)); }
  if (hi - lo < 1e-9) { hi = lo + 1; }
  const bw = (hi - lo) / bins;
  const counts = new Array(bins).fill(0);
  values.forEach((v) => { const k = Math.min(bins - 1, Math.max(0, Math.floor((v - lo) / bw))); counts[k]++; });
  const maxC = Math.max(1, ...counts);
  const W = width - pad.l - pad.r, H = height - pad.t - pad.b;
  const X = (v: number) => pad.l + ((v - lo) / (hi - lo)) * W;
  const ticks = 5;
  return (
    <svg viewBox={`0 0 ${width} ${height}`} className="chart" role="img">
      {counts.map((c, k) => (
        <rect key={k} x={pad.l + (k * W) / bins + 0.5} width={Math.max(0.5, W / bins - 1)} y={pad.t + H - (c / maxC) * H} height={(c / maxC) * H} fill={color} opacity={0.75} rx={1.5} />
      ))}
      <line x1={pad.l} x2={pad.l + W} y1={pad.t + H} y2={pad.t + H} className="axis" />
      {Array.from({ length: ticks + 1 }, (_, t) => {
        const v = lo + ((hi - lo) * t) / ticks;
        return <text key={t} x={X(v)} y={pad.t + H + 14} textAnchor="middle" className="tick">{fmt(v, integer || hi - lo > 20 ? 0 : 1)}</text>;
      })}
      {xlabel && <text x={pad.l + W / 2} y={height - 4} textAnchor="middle" className="tick lab">{xlabel}</text>}
      {marks.map((m, k) => (
        <g key={k}>
          <line x1={X(m.x)} x2={X(m.x)} y1={pad.t - 4} y2={pad.t + H} stroke={m.color ?? '#e8b04a'} strokeWidth={2.5} />
          <text x={Math.min(X(m.x), width - 60)} y={pad.t - 9 - k * 12} textAnchor="middle" className="mark-label" fill={m.color ?? '#e8b04a'}>{m.label}</text>
        </g>
      ))}
    </svg>
  );
}

/** Radar de las 16 métricas (0..1), coloreado por eje. */
export function Radar({ metrics, compare, size = 300 }: { metrics: Metrics; compare?: Metrics; size?: number }) {
  const c = size / 2, R = size / 2 - 42;
  const n = METRIC_KEYS.length;
  const pt = (k: number, v: number) => {
    const a = -Math.PI / 2 + (2 * Math.PI * k) / n;
    return [c + Math.cos(a) * R * v, c + Math.sin(a) * R * v];
  };
  const poly = (m: Metrics) => METRIC_KEYS.map((key, k) => pt(k, m[key]).join(',')).join(' ');
  return (
    <svg viewBox={`0 0 ${size} ${size}`} className="chart radar">
      {[0.25, 0.5, 0.75, 1].map((r) => (
        <polygon key={r} points={METRIC_KEYS.map((_, k) => pt(k, r).join(',')).join(' ')} className="radar-ring" />
      ))}
      {METRIC_KEYS.map((key, k) => {
        const [x, y] = pt(k, 1.16);
        const [x2, y2] = pt(k, 1);
        return (
          <g key={key}>
            <line x1={c} y1={c} x2={x2} y2={y2} className="radar-spoke" />
            <text x={x} y={y + 4} textAnchor="middle" className="radar-label" fill={AXIS_COLOR[METRIC_INFO[key].axis]}>{key}</text>
          </g>
        );
      })}
      {compare && <polygon points={poly(compare)} className="radar-model" />}
      <polygon points={poly(metrics)} className="radar-poly" />
    </svg>
  );
}

export function MetricBars({ metrics, weights }: { metrics: Metrics; weights: Record<MetricKey, number> }) {
  return (
    <div className="mbars">
      {METRIC_KEYS.map((k) => (
        <div key={k} className="mbar" title={METRIC_INFO[k].desc}>
          <span className="mbar-k" style={{ color: AXIS_COLOR[METRIC_INFO[k].axis] }}>{k}</span>
          <span className="mbar-n">{METRIC_INFO[k].name}{METRIC_INFO[k].positional ? ' ⟲' : ''}</span>
          <span className="mbar-track"><span className="mbar-fill" style={{ width: `${metrics[k] * 100}%`, background: AXIS_COLOR[METRIC_INFO[k].axis] }} /></span>
          <span className="mbar-v">{fmt(metrics[k] * 100)}</span>
          <span className="mbar-w">×{weights[k]}</span>
        </div>
      ))}
    </div>
  );
}

export function ScoreRing({ value, size = 92, label }: { value: number; size?: number; label?: string }) {
  const r = size / 2 - 7, C = 2 * Math.PI * r;
  return (
    <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} className="ring">
      <circle cx={size / 2} cy={size / 2} r={r} className="ring-bg" />
      <circle cx={size / 2} cy={size / 2} r={r} className="ring-fg" strokeDasharray={`${(C * value) / 100} ${C}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      <text x="50%" y="50%" dy="0.1em" textAnchor="middle" className="ring-v">{fmt(value, 1)}</text>
      {label && <text x="50%" y="50%" dy="1.6em" textAnchor="middle" className="ring-l">{label}</text>}
    </svg>
  );
}
