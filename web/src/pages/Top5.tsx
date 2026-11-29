import { useMemo, useState } from 'react';
import QuipuSVG from '../components/QuipuSVG';
import { AXIS_COLOR, ScoreRing } from '../components/Charts';
import { fmt, fmtP, useData } from '../lib/data';
import { evidenceFor } from '../lib/evidence';
import { fichaHref, isDefault, P_MAX, Q_MAX, rankAll, selectTop5, useRanking, useWeights } from '../lib/state';
import type { Weights } from '../lib/state';
import { DEFAULT_WEIGHTS, METRIC_INFO, METRIC_KEYS, mulberry32 } from '../engine/signature';
import type { MetricKey } from '../engine/types';
import Term from '../components/Term';

const PRESETS: [string, (k: MetricKey) => number][] = [
  ['Por defecto', (k) => DEFAULT_WEIGHTS[k]],
  ['Iguales', () => 5],
  ['Sólo valor', (k) => (METRIC_INFO[k].axis === 'Número' ? DEFAULT_WEIGHTS[k] : 0)],
  ['Sólo color', (k) => (METRIC_INFO[k].axis === 'Color' ? DEFAULT_WEIGHTS[k] : 0)],
  ['Sólo posición (⟲)', (k) => (METRIC_INFO[k].positional ? DEFAULT_WEIGHTS[k] : 0)],
];

export default function Top5() {
  const data = useData();
  const { weights, setWeights } = useWeights();
  const ranked = useRanking(data);
  const top5 = selectTop5(ranked);
  const [robust, setRobust] = useState<{ id: string; f: number }[] | null>(null);

  const runRobust = () => {
    const rnd = mulberry32(2026);
    const counts = new Map<string, number>();
    const N = 1000;
    for (let t = 0; t < N; t++) {
      const w = Object.fromEntries(METRIC_KEYS.map((k) => [k, weights[k] * (0.5 + rnd())])) as Weights;
      selectTop5(rankAll(data, w)).forEach((r) => counts.set(r.id, (counts.get(r.id) ?? 0) + 1));
    }
    setRobust([...counts.entries()].map(([id, c]) => ({ id, f: c / N })).sort((a, b) => b.f - a.f).slice(0, 10));
  };

  const axes = useMemo(() => ['Estructura', 'Número', 'Color', 'Posición'] as const, []);

  return (
    <div className="page">
      <header className="page-h">
        <p className="eyebrow">Nivel 2 · Representatividad y selección de candidatos</p>
        <h1>Los cinco quipus que mejor representan el género Huánuco</h1>
        <p className="lede">
          La regla se fijó antes de mirar resultados: entre las fichas con <b>FDR ≤ {Q_MAX * 100} %</b> (completadas con p ≤ {P_MAX} si faltan), se ordenan por
          puntaje de firma. Cada candidato muestra las cuerdas, los valores, el patrón de color y los datos faltantes que sostienen su posición.
          {!isDefault(weights) && <span className="warn"> Pesos personalizados activos.</span>}
        </p>
      </header>

      <div className="top5">
        {top5.map((r, i) => {
          const rec = data.byId.get(r.id)!;
          return (
            <article key={r.id} className="cand">
              <div className="cand-h">
                <span className="cand-rank">{i + 1}</span>
                <div className="cand-t">
                  <a href={fichaHref(r.id)}><h2>{r.id}</h2></a>
                  <p className="muted">{rec.alias} · {rec.prov ?? 'procedencia s/d'} · {rec.museum?.split(',').slice(0, 2).join(',') ?? ''}</p>
                </div>
                <ScoreRing value={r.score} size={84} />
                <div className="kv small">
                  <span><Term id="p">p</Term></span><b>{fmtP(r.p)}</b>
                  <span><Term id="q">q</Term></span><b>{fmtP(r.q)}</b>
                  <span><Term id="z">z</Term></span><b>{fmt(r.z, 1)}</b>
                </div>
              </div>
              <div className="scroll-x"><QuipuSVG rec={rec} len={150} step={14} block={r.block} closing={r.closing} animate /></div>
              <div className="axis-bars">
                {axes.map((ax) => {
                  const keys = METRIC_KEYS.filter((k) => METRIC_INFO[k].axis === ax);
                  const v = keys.reduce((a, k) => a + r.metrics![k] * weights[k], 0) / Math.max(1e-9, keys.reduce((a, k) => a + weights[k], 0));
                  return (
                    <div key={ax} className="axb"><span>{ax}</span><i><b style={{ width: `${v * 100}%`, background: AXIS_COLOR[ax] }} /></i><em>{fmt(v * 100)}</em></div>
                  );
                })}
              </div>
              <ul className="evid compact">
                {evidenceFor(rec, r).map((e, k) => <li key={k} className={`ev-${e.kind}`}>{e.text}</li>)}
              </ul>
              <a className="btn ghost" href={fichaHref(r.id)}>Abrir comparador y prueba en vivo →</a>
            </article>
          );
        })}
      </div>

      <div className="grid2">
        <div className="card">
          <h2>Laboratorio de pesos</h2>
          <p className="muted small">Cambia la importancia de cada métrica; el ranking se recalcula al instante. Las métricas y su significado no cambian; sólo cambia cuánto pesa cada una.</p>
          <div className="presets">
            {PRESETS.map(([name, f]) => (
              <button key={name} className="btn ghost sm" onClick={() => setWeights(Object.fromEntries(METRIC_KEYS.map((k) => [k, f(k)])) as Weights)}>{name}</button>
            ))}
          </div>
          <div className="sliders">
            {METRIC_KEYS.map((k) => (
              <label key={k} className="slider">
                <span style={{ color: AXIS_COLOR[METRIC_INFO[k].axis] }}>{k}</span>
                <span className="sl-n">{METRIC_INFO[k].name}</span>
                <input type="range" min={0} max={20} value={weights[k]} onChange={(e) => setWeights({ ...weights, [k]: +e.target.value })} />
                <b>{weights[k]}</b>
              </label>
            ))}
          </div>
        </div>
        <div className="card">
          <h2>¿Es estable el Top 5?</h2>
          <p className="muted small">Repetimos la selección 1.000 veces y en cada una multiplicamos cada peso por un factor aleatorio entre 0,5 y 1,5. Un candidato robusto aparece casi siempre.</p>
          <button className="btn" onClick={runRobust}>Perturbar pesos 1.000 veces</button>
          {robust && (
            <div className="robust">
              {robust.map((r) => (
                <a key={r.id} className="rb" href={fichaHref(r.id)}>
                  <span>{r.id}</span>
                  <i><b style={{ width: `${r.f * 100}%` }} /></i>
                  <em>{fmt(r.f * 100)} %</em>
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
