import { useMemo } from 'react';
import QuipuSVG from '../components/QuipuSVG';
import LivePerm from '../components/LivePerm';
import { MetricBars, Radar, ScoreRing } from '../components/Charts';
import { cssOf, fmt, fmtP, parsePattern, useData } from '../lib/data';
import { useRanking, useWeights, Q_MAX } from '../lib/state';
import { analyzeL1, buildModelRef, level1 } from '../engine/signature';
import { evidenceFor } from '../lib/evidence';
import { SERVICES } from '../lib/huanuco';
import Term from '../components/Term';
// Fichas sin página en el catálogo de la Khipu Field Guide (comprobado el 2026-11-29).
const KFG_SIN_PAGINA = new Set(['KH0483']);

const KIND_LABEL = { num: 'Valor', color: 'Color', pos: 'Posición', struct: 'Estructura', missing: 'Faltantes' };

export default function Ficha({ id }: { id: string }) {
  const data = useData();
  const { weights } = useWeights();
  const ranked = useRanking(data);
  const rec = data.byId.get(id);
  const res = data.resById.get(id);
  const ref = useMemo(() => buildModelRef(data.model), [data.model]);
  const detail = useMemo(() => (rec ? analyzeL1(level1(rec.cords), ref, true) : null), [rec, ref]);

  if (!rec || !res) return <div className="page"><h1>Ficha no encontrada</h1><a href="#/explorar">Volver al corpus</a></div>;

  const rk = ranked.find((r) => r.id === id);
  const path = detail?.alignment ?? [];
  const candAligned = new Set(path.filter((j) => j >= 0));
  const modelAligned = new Set(path.map((j, i) => (j >= 0 ? i : -1)).filter((i) => i >= 0));
  const modelL1 = data.model.cords.filter((c) => c[0] === 1);
  const candL1 = rec.cords.filter((c) => c[0] === 1);
  const sig = (res.q ?? 1) <= Q_MAX;

  return (
    <div className="page">
      <a href="#/explorar" className="back">← Corpus</a>
      <header className="ficha-h">
        <div>
          <p className="eyebrow">{rec.q} · ficha {rec.kh ?? rec.ri} · {rec.alias}</p>
          <h1>{rec.id}</h1>
          <p className="muted">{rec.prov ?? 'Procedencia sin dato'} · {rec.museum ?? 'museo sin dato'}</p>
          <div className="chips">
            {res.evaluable ? (
              <>
                {sig ? <span className="tag gold">Compatible (q ≤ {Q_MAX})</span> : (res.p ?? 1) <= 0.05 ? <span className="tag">p ≤ 0,05</span> : <span className="tag dim">No significativa</span>}
                {rk && <span className="tag dim">Puesto #{rk.rank} de {ranked.length}</span>}
                <span className="tag dim">{res.n} cuerdas · {res.groups} grupos · {fmt(res.known * 100)} % valores</span>
              </>
            ) : <span className="tag red">No evaluable: {res.reason}</span>}
            {rec.kh && !KFG_SIN_PAGINA.has(rec.kh) && <a className="tag link" href={`https://www.khipufieldguide.com/catalog/${rec.kh}.html`} target="_blank" rel="noreferrer">Khipu Field Guide ↗</a>}
            {rec.img && <a className="tag link" href={rec.img} target="_blank" rel="noreferrer">Imagen de la ficha ↗</a>}
          </div>
        </div>
        {res.evaluable && rk && (
          <div className="ficha-score">
            <ScoreRing value={rk.score} size={120} label="firma" />
            <div className="kv small">
              <span><Term id="p">p (permutación)</Term></span><b>{fmtP(res.p)}</b>
              <span><Term id="q">q (FDR)</Term></span><b>{fmtP(res.q)}</b>
              <span><Term id="z">z frente al azar</Term></span><b>{fmt(res.z, 2)}</b>
              <span><Term id="media">media nula</Term></span><b>{fmt(res.nullMean, 1)}</b>
            </div>
          </div>
        )}
      </header>

      <div className="card compare">
        <h2>Comparador: Huánuco frente a {rec.id}</h2>
        <p className="muted small">Brillan las cuerdas que el alineamiento de roles cromáticos empareja. Recuadro dorado = bloque A; rojo = bloque B; línea discontinua = subdivisión; anillo = par de cierre.</p>
        <div className="cmp-label">Modelo · Huánuco 1549</div>
        <div className="scroll-x"><QuipuSVG rec={data.model} len={180} step={20} block={data.results.model.block} closing={data.results.model.closing} aligned={modelAligned} showValues describe={(i) => SERVICES[i] && <div className="q-tip-svc"><b>{SERVICES[i].service}</b></div>} /></div>
        <div className="cmp-label">Candidato · {rec.id}</div>
        <div className="scroll-x"><QuipuSVG rec={rec} len={180} step={20} block={res.block} closing={res.closing} aligned={candAligned} showValues animate /></div>
      </div>

      {res.evaluable && res.metrics && (
        <>
          <div className="grid2">
            <div className="card">
              <h2>Evidencia para el arqueólogo</h2>
              <ul className="evid">
                {evidenceFor(rec, res).map((e, i) => <li key={i} className={`ev-${e.kind}`}><span>{KIND_LABEL[e.kind]}</span>{e.text}</li>)}
              </ul>
            </div>
            <div className="card center">
              <h2>Firma (amarillo) frente al modelo (contorno)</h2>
              <Radar metrics={res.metrics} compare={data.results.model.metrics} size={330} />
            </div>
          </div>
          <div className="grid2">
            <div className="card">
              <h2>Las 16 métricas</h2>
              <p className="muted small">⟲ = depende del orden; son las que la prueba de permutación pone a prueba. Pasa el cursor para ver la fórmula.</p>
              <MetricBars metrics={res.metrics} weights={weights} />
            </div>
            <div className="card">
              <h2>Correspondencia cromática</h2>
              <p className="muted small">Pares que forma el alineamiento semiglobal de roles. Es una correspondencia estructural, <b>no una traducción</b>: no implica que el servicio sea el mismo.</p>
              <div className="align-tbl">
                {path.map((j, i) => {
                  const m = modelL1[i];
                  const c = j >= 0 ? candL1[j] : null;
                  return (
                    <div key={i} className="al-row">
                      <span className="al-n">{i + 1}</span>
                      <span className="sw" style={{ background: cssOf(parsePattern(m[3]).parts[0] ?? null, data.colors) }} />
                      <span className="al-v">{m[2]}</span>
                      <span className="al-s">{SERVICES[i]?.service}</span>
                      <span className="al-arrow">→</span>
                      {c ? (
                        <>
                          <span className="sw" style={{ background: cssOf(parsePattern(c[3]).parts[0] ?? null, data.colors) }} />
                          <span className="al-v">{c[2] ?? '∅'}</span>
                          <span className="al-s">cuerda {j + 1} · {c[3] ?? '—'}</span>
                        </>
                      ) : <span className="muted">hueco</span>}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          <div className="card">
            <LivePerm rec={rec} initial={res.nullScores} initialReal={res.nullScores ? res.total : undefined} />
          </div>
        </>
      )}
    </div>
  );
}
