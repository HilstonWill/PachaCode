import { useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import type { BlockFit, ClosingPair, QRecord } from '../engine/types';
import { colorName, cssOf, fmt, parsePattern, useData } from '../lib/data';

const VSTAT = ['registrado', 'sin nudos', 'nudos omitidos', 'contribución inválida'];

export interface QuipuProps {
  rec: QRecord;
  len?: number;
  step?: number;
  compact?: boolean;
  animate?: boolean;
  block?: BlockFit | null;
  closing?: ClosingPair | null;
  aligned?: Set<number>;
  maxCords?: number;
  showValues?: boolean;
  describe?: (l1Index: number) => ReactNode;
  onSelect?: (l1Index: number) => void;
  selected?: number | null;
  className?: string;
  /** Ajusta el dibujo al ancho del contenedor (móvil, portada). */
  fit?: boolean;
}

interface Pend {
  i: number; // índice L1
  idx: number; // índice en rec.cords
  x: number;
  v: number | null;
  c: string | null;
  vstat: number;
  g: number;
  order: number | null;
  subs: { v: number | null; c: string | null }[];
}

/** Nudos según el sistema decimal posicional: unidades = nudo largo (1 = figura de ocho),
 *  decenas/centenas/millares = nudos simples agrupados. Derivados de total_value. */
function Knots({ value, x, top, len, s }: { value: number; x: number; top: number; len: number; s: number }) {
  if (value <= 0) return null;
  const digits = String(Math.floor(value)).split('').reverse().map(Number);
  const posY = [0.87, 0.67, 0.5, 0.34, 0.2, 0.09];
  const out: ReactNode[] = [];
  digits.forEach((d, k) => {
    if (!d || k >= posY.length) return;
    const cy = top + len * posY[k];
    if (k === 0) {
      if (d === 1) {
        out.push(
          <g key={k} className="knot">
            <circle cx={x} cy={cy - 2.6 * s} r={2.3 * s} />
            <circle cx={x} cy={cy + 2.6 * s} r={2.3 * s} />
          </g>,
        );
      } else {
        const h = (4 + d * 2.4) * s;
        out.push(
          <g key={k} className="knot long">
            <rect x={x - 3.2 * s} y={cy - h / 2} width={6.4 * s} height={h} rx={3 * s} />
            {Array.from({ length: d - 1 }, (_, t) => (
              <line key={t} x1={x - 3.2 * s} x2={x + 3.2 * s} y1={cy - h / 2 + ((t + 1) * h) / d} y2={cy - h / 2 + ((t + 1) * h) / d} />
            ))}
          </g>,
        );
      }
    } else {
      const gap = 5.4 * s;
      const y0 = cy - ((d - 1) * gap) / 2;
      out.push(
        <g key={k} className="knot">
          {Array.from({ length: d }, (_, t) => <circle key={t} cx={x} cy={y0 + t * gap} r={2.5 * s} />)}
        </g>,
      );
    }
  });
  return <>{out}</>;
}

function Strand({ x1, y1, x2, y2, pattern, w, faded }: { x1: number; y1: number; x2: number; y2: number; pattern: string | null; w: number; faded?: boolean }) {
  const { colors } = useData();
  const { parts, kind } = parsePattern(pattern);
  const a = cssOf(parts[0] ?? null, colors);
  const b = parts[1] ? cssOf(parts[1], colors) : null;
  const d = `M${x1},${y1} L${x2},${y2}`;
  return (
    <g opacity={faded ? 0.45 : 1}>
      <path d={d} stroke="rgba(255,240,220,.16)" strokeWidth={w + 1.6} strokeLinecap="round" />
      <path d={d} stroke={a} strokeWidth={w} strokeLinecap="round" strokeDasharray={kind === 'none' ? '3 3' : undefined} />
      {b && (
        <path d={d} stroke={b} strokeWidth={w} strokeDasharray={kind === 'barber' ? '5 5' : '1.6 2.6'} />
      )}
    </g>
  );
}

export default function QuipuSVG(p: QuipuProps) {
  const { colors } = useData();
  const compact = !!p.compact;
  const len = p.len ?? (compact ? 70 : 270);
  const step = p.step ?? (compact ? 4.5 : 17);
  const s = compact ? 0.45 : 1;
  const top = compact ? 8 : 60;
  const [hover, setHover] = useState<{ i: number; x: number } | null>(null);

  const { pends, width, groupsX } = useMemo(() => {
    const cords = p.rec.cords;
    const subs = new Map<number, { v: number | null; c: string | null }[]>();
    cords.forEach((c) => {
      if (c[0] === 2 && c[4] >= 0) {
        const arr = subs.get(c[4]) ?? [];
        arr.push({ v: c[2], c: c[3] });
        subs.set(c[4], arr);
      }
    });
    const out: Pend[] = [];
    const groupsX: { g: number; x0: number; x1: number }[] = [];
    let x = compact ? 6 : 44;
    let li = 0;
    let prevG: number | null = null;
    let prevSpacing: number | null = null;
    const limit = p.maxCords ?? Infinity;
    for (let idx = 0; idx < cords.length && li < limit; idx++) {
      const c = cords[idx];
      if (c[0] !== 1) continue;
      if (prevG !== null && c[5] !== prevG) {
        const sp = prevSpacing;
        x += compact ? 3 + Math.min(sp ?? 1.5, 8) * 0.8 : 10 + Math.min(sp ?? 2, 10) * 4;
      }
      if (!groupsX.length || groupsX[groupsX.length - 1].g !== c[5] || prevG !== c[5]) groupsX.push({ g: c[5], x0: x, x1: x });
      groupsX[groupsX.length - 1].x1 = x;
      out.push({ i: li, idx, x, v: c[2], c: c[3], vstat: c[7], g: c[5], order: c[1], subs: subs.get(idx) ?? [] });
      prevG = c[5];
      prevSpacing = c[6];
      x += step;
      li++;
    }
    return { pends: out, width: x + (compact ? 4 : 30), groupsX };
  }, [p.rec, compact, step, p.maxCords]);

  const height = top + len + (compact ? 6 : p.showValues ? 64 : 30);
  const total = p.rec.cords.filter((c) => c[0] === 1).length;
  const xOf = (i: number) => pends[i]?.x ?? 0;

  // ancho aproximado de una etiqueta de bloque (px) para evitar que A y B se encimen
  const labelW = (sum: number, sub: number) => `Bloque A · ${fmt(sum)} (${fmt(sub)} + ${fmt(sum - sub)})`.length * 6.4 + 10;
  const raiseB = !!p.block && !compact &&
    xOf(p.block.bStart) - xOf(p.block.aStart) < labelW(p.block.sumA, p.block.subA1);

  const blockRect = (start: number, mid: number, end: number, sum: number, sub: number, label: string, cls: string, raise = false) => {
    if (start >= pends.length) return null;
    const e = Math.min(end, pends.length - 1);
    const x0 = xOf(start) - step / 2 - 2, x1 = xOf(e) + step / 2 + 2;
    return (
      <g className={`blk ${cls}`}>
        <rect x={x0} y={top - (compact ? 4 : 30)} width={x1 - x0} height={len + (compact ? 8 : 36)} rx={compact ? 2 : 8} />
        {mid < e && <line x1={xOf(mid) + step / 2} x2={xOf(mid) + step / 2} y1={top + 4} y2={top + len} className="blk-mid" />}
        {!compact && (
          <text x={x0 + 4} y={top - (raise ? 34 : 14)} className="blk-label">
            {label} · {fmt(sum)} <tspan className="blk-sub">({fmt(sub)} + {fmt(sum - sub)})</tspan>
          </text>
        )}
      </g>
    );
  };

  const hp = hover ? pends[hover.i] : null;
  // ancho total: incluye el final de las etiquetas de bloque para que no se corten a la derecha
  const labelEnd = (start: number, sum: number, sub: number) => (start < pends.length ? xOf(start) - step / 2 + 2 + labelW(sum, sub) : 0);
  const svgW = Math.max(width, p.block && !compact ? Math.max(labelEnd(p.block.aStart, p.block.sumA, p.block.subA1), labelEnd(p.block.bStart, p.block.sumB, p.block.subB1)) : 0);
  const wrapRef = useRef<HTMLDivElement>(null);
  const scale = p.fit && wrapRef.current ? wrapRef.current.clientWidth / svgW : 1;

  return (
    <div ref={wrapRef} className={`quipu-wrap ${p.fit ? 'fit' : ''} ${p.className ?? ''}`} onMouseLeave={() => setHover(null)}>
      <svg width={p.fit ? '100%' : svgW} height={p.fit ? undefined : height} viewBox={`0 0 ${svgW} ${height}`} className={`quipu ${p.animate ? 'animate' : ''} ${compact ? 'compact' : ''}`}>
        {!compact && groupsX.map((g, k) => (
          <line key={k} x1={g.x0 - 4} x2={g.x1 + 4} y1={top - 8} y2={top - 8} className="group-tick" />
        ))}
        {p.block && blockRect(p.block.aStart, p.block.aMid, p.block.aEnd, p.block.sumA, p.block.subA1, 'Bloque A', 'a')}
        {p.block && blockRect(p.block.bStart, p.block.bMid, p.block.bEnd, p.block.sumB, p.block.subB1, 'Bloque B', 'b', raiseB)}

        {/* cuerda principal */}
        <path d={`M${compact ? 2 : 10},${top} L${width - (compact ? 2 : 10)},${top}`} className="primary" strokeWidth={compact ? 3 : 7} />
        {!compact && <path d={`M10,${top} L${width - 10},${top}`} className="primary-twist" />}

        {pends.map((pd) => {
          const faded = pd.v == null;
          const isSel = p.selected === pd.i;
          const isAl = p.aligned?.has(pd.i);
          const isClose = p.closing && (p.closing.i === pd.i || p.closing.j === pd.i);
          return (
            <g
              key={pd.i}
              className={`pend ${isSel ? 'sel' : ''} ${isAl ? 'aligned' : ''}`}
              style={p.animate ? { animationDelay: `${Math.min(pd.i * 22, 1400)}ms` } : undefined}
              onMouseEnter={() => setHover({ i: pd.i, x: pd.x })}
              onClick={() => p.onSelect?.(pd.i)}
            >
              <rect x={pd.x - step / 2} y={top} width={step} height={len + 20} fill="transparent" />
              {(isAl || isSel) && <path d={`M${pd.x},${top} L${pd.x},${top + len}`} className="glow" strokeWidth={compact ? 4 : 10} />}
              <Strand x1={pd.x} y1={top} x2={pd.x} y2={top + len} pattern={pd.c} w={compact ? 1.8 : 4} faded={faded} />
              {pd.subs.map((sb, k) => {
                const ya = top + (compact ? 10 : 26) + k * (compact ? 5 : 14);
                const sl = len * 0.55;
                return (
                  <g key={k}>
                    <Strand x1={pd.x} y1={ya} x2={pd.x + step * 0.5} y2={ya + sl} pattern={sb.c} w={compact ? 1 : 2.4} faded={sb.v == null} />
                    {!compact && sb.v != null && sb.v > 0 && <Knots value={sb.v} x={pd.x + step * 0.5 - (step * 0.5 * 0.15)} top={ya + sl * 0.15} len={sl * 0.85} s={0.6} />}
                  </g>
                );
              })}
              {pd.v != null && pd.v > 0 && <Knots value={pd.v} x={pd.x} top={top} len={len} s={s} />}
              {isClose && !compact && <circle cx={pd.x} cy={top} r={8} className="closing-ring" />}
              {p.showValues && !compact && (
                <>
                  <text x={pd.x} y={top + len + 18} textAnchor="middle" className="v-label">{pd.v == null ? '·' : pd.v}</text>
                  <text x={pd.x} y={top + len + 32} textAnchor="middle" className="o-label">{pd.i + 1}</text>
                </>
              )}
              {pd.v == null && !compact && <text x={pd.x} y={top + len + 12} textAnchor="middle" className="null-mark">?</text>}
            </g>
          );
        })}
      </svg>
      {p.maxCords != null && total > p.maxCords && <div className="trunc">+{total - p.maxCords} cuerdas</div>}
      {hp && !compact && (
        <div className="q-tip" style={{ left: Math.max(0, Math.min(hp.x * scale + 14, svgW * scale - 250)), top: 60 * scale }}>
          <div className="q-tip-h">
            <span className="swatch" style={{ background: cssOf(parsePattern(hp.c).parts[0] ?? null, colors) }} />
            Cuerda {hp.i + 1}{hp.order != null && hp.order !== hp.i + 1 ? ` (orden registrado ${hp.order})` : ''}
          </div>
          <div className="q-tip-v">{hp.v == null ? <em>valor vacío · no es cero</em> : <b>{fmt(hp.v)}</b>}</div>
          <div className="q-tip-row">{hp.c ?? '—'} · {colorName(hp.c, colors)}</div>
          <div className="q-tip-row">grupo {hp.g + 1} · {VSTAT[hp.vstat]}{hp.subs.length ? ` · ${hp.subs.length} subsidiaria(s): ${hp.subs.map((x) => x.v ?? '∅').join(', ')}` : ''}</div>
          {p.describe?.(hp.i)}
        </div>
      )}
    </div>
  );
}
