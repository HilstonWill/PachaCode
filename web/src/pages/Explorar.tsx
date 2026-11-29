import { useMemo, useState } from 'react';
import QuipuSVG from '../components/QuipuSVG';
import { fmt, fmtP, useData } from '../lib/data';
import { fichaHref, go, isDefault, P_MAX, Q_MAX, useRanking, useWeights } from '../lib/state';
import type { Ranked } from '../lib/state';
import Term from '../components/Term';

function Volcano({ rows }: { rows: Ranked[] }) {
  const W = 760, H = 300, pad = { l: 44, r: 16, t: 16, b: 38 };
  const maxY = 3.1;
  const xs = rows.map((r) => r.score);
  const lo = Math.floor(Math.min(...xs) / 10) * 10, hi = Math.ceil(Math.max(...xs, 70) / 10) * 10;
  const X = (v: number) => pad.l + ((v - lo) / (hi - lo)) * (W - pad.l - pad.r);
  const Y = (p: number) => pad.t + (1 - Math.min(maxY, -Math.log10(p)) / maxY) * (H - pad.t - pad.b);
  const [hov, setHov] = useState<Ranked | null>(null);
  return (
    <div className="volcano">
      <svg viewBox={`0 0 ${W} ${H}`} className="chart">
        <line x1={pad.l} x2={W - pad.r} y1={Y(P_MAX)} y2={Y(P_MAX)} className="thr" />
        <text x={W - pad.r} y={Y(P_MAX) - 5} textAnchor="end" className="tick">p = 0,05</text>
        {[0, 1, 2, 3].map((t) => <text key={t} x={pad.l - 8} y={Y(10 ** -t) + 4} textAnchor="end" className="tick">{t}</text>)}
        {Array.from({ length: (hi - lo) / 10 + 1 }, (_, k) => lo + k * 10).map((v) => <text key={v} x={X(v)} y={H - pad.b + 16} textAnchor="middle" className="tick">{v}</text>)}
        <text x={(W) / 2} y={H - 4} textAnchor="middle" className="tick lab">Puntaje de firma (0–100)</text>
        <text x={12} y={H / 2} transform={`rotate(-90 12 ${H / 2})`} textAnchor="middle" className="tick lab">−log₁₀ p (permutación)</text>
        {rows.map((r) => (
          <circle
            key={r.id}
            cx={X(r.score)}
            cy={Y(Math.max(r.p ?? 1, 0.0009))}
            r={(r.q ?? 1) <= Q_MAX ? 6 : 3.6}
            className={(r.q ?? 1) <= Q_MAX ? 'dot sig' : (r.p ?? 1) <= P_MAX ? 'dot half' : 'dot'}
            onMouseEnter={() => setHov(r)}
            onMouseLeave={() => setHov(null)}
            onClick={() => go(`ficha/${r.id}`)}
          />
        ))}
      </svg>
      {hov && <div className="vol-tip">{hov.id} · {fmt(hov.score, 1)} pts · p {fmtP(hov.p)} · q {fmtP(hov.q)}</div>}
    </div>
  );
}

export default function Explorar() {
  const data = useData();
  const { weights } = useWeights();
  const ranked = useRanking(data);
  const [query, setQuery] = useState('');
  const [onlySig, setOnlySig] = useState(false);
  const [sort, setSort] = useState<'score' | 'p' | 'n'>('score');
  const [page, setPage] = useState(0);
  const [showEx, setShowEx] = useState(false);
  const PER = 20;

  const rows = useMemo(() => {
    const q = query.toLowerCase();
    let r = ranked.filter((x) => {
      if (onlySig && (x.q ?? 1) > Q_MAX) return false;
      if (!q) return true;
      const rec = data.byId.get(x.id)!;
      return [x.id, rec.alias, rec.prov, rec.museum].some((s) => s?.toLowerCase().includes(q));
    });
    if (sort === 'p') r = [...r].sort((a, b) => (a.p ?? 1) - (b.p ?? 1) || b.score - a.score);
    if (sort === 'n') r = [...r].sort((a, b) => b.n - a.n);
    return r;
  }, [ranked, query, onlySig, sort, data]);

  const excluded = data.results.records.filter((r) => !r.evaluable);
  const sigCount = ranked.filter((r) => (r.q ?? 1) <= Q_MAX).length;
  const pageRows = rows.slice(page * PER, page * PER + PER);

  return (
    <div className="page">
      <header className="page-h">
        <p className="eyebrow">Nivel 1 · Reconocimiento y validación del modelo</p>
        <h1>¿Qué quipus son compatibles con Huánuco?</h1>
        <p className="lede">
          Cada punto es una ficha del corpus. A la derecha están las más parecidas al modelo y arriba las que menos se explican por azar.
          <b> {sigCount}</b> fichas resultan compatibles con FDR ≤ {Q_MAX * 100} % (Benjamini–Hochberg sobre {ranked.length} pruebas de permutación).
          {!isDefault(weights) && <span className="warn"> Usas pesos personalizados: el puntaje se recalcula, pero p y q siguen siendo los de los pesos por defecto.</span>}
        </p>
      </header>

      <div className="card"><Volcano rows={ranked} /></div>

      <div className="toolbar">
        <input placeholder="Buscar QU, KH, procedencia, museo…" value={query} onChange={(e) => { setQuery(e.target.value); setPage(0); }} />
        <label className="toggle"><input type="checkbox" checked={onlySig} onChange={(e) => { setOnlySig(e.target.checked); setPage(0); }} /> Sólo compatibles (<Term id="q">q</Term> ≤ {Q_MAX})</label>
        <select value={sort} onChange={(e) => setSort(e.target.value as 'score')}>
          <option value="score">Ordenar por puntaje</option>
          <option value="p">Ordenar por p-valor</option>
          <option value="n">Ordenar por nº de cuerdas</option>
        </select>
        <span className="muted">{rows.length} fichas</span>
      </div>

      <div className="list">
        {pageRows.map((r) => {
          const rec = data.byId.get(r.id)!;
          const sig = (r.q ?? 1) <= Q_MAX;
          return (
            <a key={r.id} className={`row ${sig ? 'sig' : ''}`} href={fichaHref(r.id)}>
              <span className="row-rank">#{r.rank}</span>
              <span className="row-id"><b>{r.id}</b><small>{rec.alias}</small></span>
              <span className="row-prov">{rec.prov ?? <i className="muted">procedencia s/d</i>}<small>{rec.museum?.split(',')[0]}</small></span>
              <span className="row-mini"><QuipuSVG rec={rec} compact maxCords={70} block={r.block} /></span>
              <span className="row-num">{r.n}<small>cuerdas · {r.groups} gr.</small></span>
              <span className="row-num">{fmt(r.known * 100)}%<small>valores</small></span>
              <span className="row-score"><b>{fmt(r.score, 1)}</b><small>p {fmtP(r.p)} · q {fmtP(r.q)}</small></span>
            </a>
          );
        })}
      </div>
      <div className="pager">
        <button disabled={page === 0} onClick={() => setPage(page - 1)}>←</button>
        <span>{page + 1} / {Math.max(1, Math.ceil(rows.length / PER))}</span>
        <button disabled={(page + 1) * PER >= rows.length} onClick={() => setPage(page + 1)}>→</button>
      </div>

      <div className="card">
        <h2>Fichas que no se pudieron evaluar ({excluded.length})</h2>
        <p className="muted">El criterio se declaró antes de recorrer el corpus: al menos 6 cuerdas de nivel 1 y al menos 50 % de valores registrados (un vacío no es un cero).</p>
        <ul>{data.results.corpus.excluded.map((e) => <li key={e.reason}><b>{e.count}</b> · {e.reason}</li>)}</ul>
        <button className="btn ghost" onClick={() => setShowEx(!showEx)}>{showEx ? 'Ocultar' : 'Ver'} lista</button>
        {showEx && <p className="small mono">{excluded.map((e) => e.id).join(' · ')}</p>}
      </div>
    </div>
  );
}
