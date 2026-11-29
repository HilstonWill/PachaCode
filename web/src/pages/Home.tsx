import { useMemo } from 'react';
import QuipuSVG from '../components/QuipuSVG';
import { fmt, fmtP, useData } from '../lib/data';
import { Q_MAX, rankAll, selectTop5 } from '../lib/state';
import { DEFAULT_WEIGHTS } from '../engine/signature';

export default function Home() {
  const data = useData();
  const { results, model, byId } = data;
  const ranked = useMemo(() => rankAll(data, DEFAULT_WEIGHTS), [data]);
  const top5 = selectTop5(ranked);
  const sig = ranked.filter((r) => (r.q ?? 1) <= Q_MAX);
  const nullMean = results.corpus.nullAbove.reduce((a, b) => a + b, 0) / results.corpus.nullAbove.length;
  const nCords = data.corpus.reduce((a, r) => a + r.cords.length, 0);

  return (
    <>
      <section className="hero">
        <div className="hero-text">
          <p className="eyebrow">Hackatón Global del Quipu 2026 · Descifrando el Quipu</p>
          <h1>
            ¿Qué quipus del corpus <em>comparten la firma</em> del quipu de Huánuco?
          </h1>
          <p className="lede">
            PachaCode convierte el modelo etnohistórico de Huánuco (1549) en una <b>firma computacional</b> de 16 métricas sobre
            <b> color</b>, <b>valor de los nudos</b> y <b>posición</b> de cada cuerda. Después la busca en {fmt(results.corpus.total)} fichas arqueológicas
            y verifica, con {fmt(results.permutations)} permutaciones por ficha, que las coincidencias <b>no son azar</b>.
          </p>
          <div className="cta">
            <a className="btn primary" href="#/top5">Ver los 5 candidatos</a>
            <a className="btn" href="#/modelo">Explorar el modelo</a>
            <a className="btn ghost" href="#/validacion">¿Y si es casualidad?</a>
          </div>
        </div>
        <div className="hero-quipu">
          <QuipuSVG rec={model} animate len={250} step={15} block={results.model.block} closing={results.model.closing} />
          <p className="caption">Quipu de Huánuco (reconstrucción). Bloque estatal <b>800 + 700</b> y bloque local <b>800 + 580</b>, cerrados por <b>500 + 500</b>. Los nudos están dibujados a partir de los valores.</p>
        </div>
      </section>

      <section className="stats">
        <div><b>{fmt(results.corpus.total)}</b><span>fichas de quipu</span></div>
        <div><b>{fmt(nCords)}</b><span>cuerdas analizadas</span></div>
        <div><b>{fmt(results.corpus.evaluable)}</b><span>fichas evaluables</span></div>
        <div><b>16</b><span>métricas de la firma</span></div>
        <div><b>{fmt(results.permutations * results.corpus.evaluable)}</b><span>quipus mezclados de control</span></div>
      </section>

      <section className="answers">
        <a className="answer" href="#/explorar">
          <span className="lvl">Nivel 1 · Reconocimiento</span>
          <h3>{sig.length} fichas compatibles</h3>
          <p>
            tienen una firma estructural, numérica y cromática más parecida a Huánuco de lo que explica su propio azar
            (FDR ≤ {Q_MAX * 100} %). Además se puntúan y se ordenan las {fmt(results.corpus.evaluable)} fichas evaluables.
          </p>
        </a>
        <a className="answer" href="#/top5">
          <span className="lvl">Nivel 2 · Representatividad</span>
          <h3>5 candidatos con evidencia</h3>
          <ol>
            {top5.map((r) => {
              const q = byId.get(r.id)!;
              return <li key={r.id}><b>{r.id}</b> · {q.prov ?? q.museum?.split(',')[0] ?? 's/d'} · {fmt(r.score, 1)}</li>;
            })}
          </ol>
        </a>
        <a className="answer" href="#/validacion">
          <span className="lvl">Nivel 3 · Validación</span>
          <h3>{results.corpus.realAbove} vs {fmt(nullMean, 1)}</h3>
          <p>
            fichas superan {results.corpus.threshold} puntos con su orden real frente a la media con las cuerdas mezcladas.
            Control positivo: el propio Huánuco obtiene p = {fmtP(results.model.p)}. Con quipus sintéticos, el máximo es {fmt(Math.max(...results.corpus.synthetic), 1)}.
          </p>
        </a>
      </section>

      <section className="pillars">
        <h2>Tres hilos, una firma</h2>
        <div className="pillar-grid">
          <div className="pillar"><span className="dot" style={{ background: '#e8b04a' }} /><h4>Valor de los nudos</h4><p>Dos bloques contiguos que suman lo mismo (1.500 ≈ 1.380) con subdivisión comparable, un par de cierre (500 + 500), base decimal, repeticiones (400-400, 40-40-40) y escala. Un vacío nunca es un cero.</p></div>
          <div className="pillar"><span className="dot" style={{ background: '#d9644a' }} /><h4>Color</h4><p>Los colores se comparan por <i>roles</i> (dominante, segundo, …), por la secuencia alineada con Needleman–Wunsch y por contraste entre grupos. No se supone que un color sea un servicio.</p></div>
          <div className="pillar"><span className="dot" style={{ background: '#a99bd8' }} /><h4>Posición</h4><p>Se respeta el orden registrado: perfil posicional de valores, bloques al inicio y cierre al final. Las métricas que dependen del orden (⟲) se ponen a prueba al mezclar las cuerdas.</p></div>
          <div className="pillar"><span className="dot" style={{ background: '#7fb3a8' }} /><h4>Estructura</h4><p>Número de cuerdas y de grupos, perfil de tamaños de grupo (2-4-6-9-3-1-1) y proporción de subsidiarias.</p></div>
        </div>
      </section>
    </>
  );
}
