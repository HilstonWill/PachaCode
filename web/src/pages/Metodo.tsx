import { AXIS_COLOR } from '../components/Charts';
import { DEFAULT_WEIGHTS, METRIC_INFO, METRIC_KEYS } from '../engine/signature';
import { useEffect } from 'react';
import { fmt, useData } from '../lib/data';
import { GLOSARIO } from '../lib/glosario';

export default function Metodo() {
  const { results, corpus } = useData();
  const c = results.corpus;
  const nCords = corpus.reduce((a, r) => a + r.cords.length, 0);
  const nL1 = corpus.reduce((a, r) => a + r.cords.filter((x) => x[0] === 1).length, 0);

  // /metodo/glosario: baja directo al glosario (viene de los «?» de la plataforma)
  useEffect(() => {
    if (!window.location.pathname.includes('glosario')) return;
    const t = window.setTimeout(() => document.getElementById('glosario')?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 800);
    return () => window.clearTimeout(t);
  }, []);

  return (
    <div className="page">
      <header className="page-h">
        <p className="eyebrow">Transparencia · reproducibilidad · uso del corpus</p>
        <h1>Método</h1>
        <p className="lede">Las reglas, supuestos y límites están a la vista. Todo el análisis se reproduce con dos comandos y una semilla fija.</p>
      </header>

      <div className="card">
        <h2>Flujo</h2>
        <div className="flow">
          {[
            ['1', 'Formalizar el modelo', 'Leemos QU1001 (cords.csv) y medimos su firma con el mismo código que se aplica al corpus.'],
            ['2', 'Exportar el corpus', 'pipeline/export_corpus.py lee Open Quipu Medium (SQLite) y escribe JSON. Los vacíos se guardan como null.'],
            ['3', 'Medir 16 métricas', 'Estructura, valor, color y posición, cada una como similitud 0–1 con el modelo.'],
            ['4', 'Permutar', `${fmt(results.permutations)} mezclas por ficha dentro de la ficha, con semilla ${results.seed}. Se calcula p empírico y q por Benjamini–Hochberg.`],
            ['5', 'Seleccionar', 'Top 5 = q ≤ 0,10 ordenados por puntaje. Se prueba la robustez perturbando los pesos.'],
          ].map(([n, t, d]) => (
            <div key={n} className="flow-step"><span>{n}</span><b>{t}</b><p>{d}</p></div>
          ))}
        </div>
      </div>

      <div className="card">
        <h2>Las 16 métricas de la firma</h2>
        <table className="tbl metrics-tbl">
          <thead><tr><th>Clave</th><th>Eje</th><th>Métrica</th><th>Definición</th><th>⟲ orden</th><th>Peso</th></tr></thead>
          <tbody>
            {METRIC_KEYS.map((k) => (
              <tr key={k}>
                <td><b style={{ color: AXIS_COLOR[METRIC_INFO[k].axis] }}>{k}</b></td>
                <td>{METRIC_INFO[k].axis}</td>
                <td>{METRIC_INFO[k].name}</td>
                <td className="small">{METRIC_INFO[k].desc}</td>
                <td className="center">{METRIC_INFO[k].positional ? '⟲' : ''}</td>
                <td className="num">{DEFAULT_WEIGHTS[k]}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="small muted">Puntaje = 100 · Σ wᵢ·mᵢ / Σ wᵢ. Huánuco obtiene ≈100 por construcción. Las metas (26 cuerdas, 7 grupos, equilibrio 0,958…) no se escribieron a mano: se miden sobre el modelo.</p>
      </div>

      <div className="grid2">
        <div className="card">
          <h2>Uso del corpus</h2>
          <div className="kv">
            <span>Fuente</span><b>Open Quipu · Medium (SQLite)</b>
            <span>Fichas (QU + KH)</span><b>{fmt(c.total)}</b>
            <span>Cuerdas totales</span><b>{fmt(nCords)}</b>
            <span>Cuerdas de nivel 1</span><b>{fmt(nL1)}</b>
            <span>Fichas evaluables</span><b>{fmt(c.evaluable)}</b>
            {c.excluded.map((e) => (<span key={e.reason} style={{ display: 'contents' }}><span>Excluidas: {e.reason}</span><b>{e.count}</b></span>))}
            <span>Muestreo</span><b>Ninguno: se recorren todas las fichas</b>
            <span>Nivel Large</span><b>Sólo el diccionario RGB de colores Ascher</b>
          </div>
          <p className="small muted">Las cuerdas de nivel 1 se ordenan por <code>recorded_order</code> dentro de cada ficha. Las subsidiarias se enlazan por <code>parent_cord_id</code> y los grupos son corridas contiguas de <code>okr_group_id</code>.</p>
        </div>
        <div className="card">
          <h2>Cómo se dibujan los nudos</h2>
          <p>La base Medium registra el <b>valor total</b> de cada cuerda, no la posición física de cada nudo. Por eso dibujamos los nudos con la convención decimal posicional (Locke): las unidades van abajo como nudo largo (el 1 como nudo en ocho) y las decenas, centenas y millares van más arriba como grupos de nudos simples. Los vacíos aparecen como cuerda tenue con “?”.</p>
          <h2>Reproducir</h2>
          <pre className="code">{`python -I pipeline/export_corpus.py \\
  --medium "recursos/medium/quipus (2).sqlite" \\
  --large  "recursos/large/quipus (3).sqlite" \\
  --model  archivos-de-fichas --out web/public/data
cd web && npm install
npm run analyze -- ${results.permutations}   # escribe results.json
npm run dev`}</pre>
        </div>
      </div>

      <div className="card" id="glosario">
        <h2>Glosario</h2>
        <p className="muted">Los términos técnicos de la plataforma, en palabras simples. En cada vista, el «?» junto a un término muestra esta misma explicación.</p>
        <div className="scroll-x">
          <table className="tbl glos">
            <thead><tr><th>Término</th><th>Qué significa</th><th>Ejemplo en PachaCode</th></tr></thead>
            <tbody>
              {GLOSARIO.map((g) => (
                <tr key={g.id}><td><b>{g.termino}</b></td><td>{g.simple}</td><td className="muted">{g.ejemplo}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card">
        <h2>Declaración de uso de IA</h2>
        <p>
          Usamos <b>Claude Code (Anthropic, modelo Claude Opus)</b> como asistente de programación para generar el andamiaje de la aplicación React, el
          motor de métricas en TypeScript, el exportador en Python, los gráficos SVG y los textos de la interfaz. El equipo definió el enfoque
          (firma de 16 métricas, prueba de permutación según las bases, regla de selección del Top 5), revisó el código y puede explicar cada módulo.
          Ningún resultado numérico fue escrito a mano: todos salen de <code>npm run analyze</code>.
        </p>
      </div>
    </div>
  );
}
