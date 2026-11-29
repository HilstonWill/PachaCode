import { useState } from 'react';
import QuipuSVG from '../components/QuipuSVG';
import { colorName, cssOf, fmt, useData } from '../lib/data';
import { MODEL_GROUPS, SERVICES } from '../lib/huanuco';

export default function Modelo() {
  const { model, results, colors } = useData();
  const [sel, setSel] = useState<number | null>(null);
  const [showBlocks, setShowBlocks] = useState(true);
  const raw = results.model.raw!;
  const svc = sel != null ? SERVICES[sel] : null;
  const l1 = model.cords.filter((c) => c[0] === 1);

  const palette = [...new Set(l1.map((c) => c[3]!))];

  return (
    <div className="page">
      <header className="page-h">
        <p className="eyebrow">Modelo etnohistórico de referencia · Alejo Rojas</p>
        <h1>El quipu de Huánuco (1549)</h1>
        <p className="lede">
          En 1549 la visita a los <b>chupaychos</b> de Huánuco registró los servicios que daban al Inca. El modelo propone que ese registro se
          organizó en <b>dos bloques</b>. Pasa el cursor por las cuerdas o haz clic en una para leer la cita de la visita.
        </p>
      </header>

      <div className="card quipu-card">
        <div className="card-tools">
          <label className="toggle"><input type="checkbox" checked={showBlocks} onChange={(e) => setShowBlocks(e.target.checked)} /> Mostrar bloques detectados por el motor</label>
        </div>
        <div className="scroll-x">
          <QuipuSVG
            rec={model}
            animate
            showValues
            len={300}
            step={22}
            block={showBlocks ? results.model.block : null}
            closing={showBlocks ? results.model.closing : null}
            selected={sel}
            onSelect={setSel}
            describe={(i) => SERVICES[i] && (
              <div className="q-tip-svc"><b>{SERVICES[i].service}</b><span>{SERVICES[i].category}</span></div>
            )}
          />
        </div>
        {svc ? (
          <div className="svc-detail">
            <div className="svc-num">{svc.order}</div>
            <div>
              <h3>{svc.service} <span className={`tag ${svc.block === 'Estatal' ? 'gold' : svc.block === 'Local' ? 'red' : ''}`}>{svc.block}</span></h3>
              <p className="svc-meta">{fmt(l1[sel!][2])} tributarios · {l1[sel!][3]} ({colorName(l1[sel!][3], colors)}) · {svc.category}</p>
              {svc.quote && <blockquote>“{svc.quote}”</blockquote>}
              {svc.note && <p className="muted">{svc.note}</p>}
            </div>
          </div>
        ) : (
          <p className="muted center">Haz clic en una cuerda para ver el servicio y la cita de la visita de 1549.</p>
        )}
      </div>

      <div className="grid2">
        <div className="card">
          <h2>La hipótesis de los dos bloques</h2>
          <div className="eq">
            <div className="eq-row gold">
              <span className="eq-name">Servicios estatales</span>
              <span className="eq-bar"><i style={{ flex: 800 }}>800</i><i style={{ flex: 700 }}>700</i><i className="close" style={{ flex: 500 }}>500</i></span>
              <b>2.000</b>
            </div>
            <div className="eq-row red">
              <span className="eq-name">Servicios locales</span>
              <span className="eq-bar"><i style={{ flex: 800 }}>800</i><i style={{ flex: 580 }}>580</i><i className="close" style={{ flex: 500 }}>500</i><i className="gap" style={{ flex: 120 }} /></span>
              <b>1.880</b>
            </div>
          </div>
          <p>
            La ficha <b>no es simétrica</b>: el tramo local suma 580, no 700. Por eso PachaCode no busca igualdades exactas, sino
            <b> equilibrio</b> (1 − |A−B|/(A+B) = {fmt(raw.balance, 3)}) y <b>subdivisión comparable</b> (800/1.500 ≈ 800/1.380). El 4.000 es una referencia
            administrativa (cuatro waranqas) y no se fuerza.
          </p>
        </div>
        <div className="card">
          <h2>Grupos del modelo</h2>
          <table className="tbl">
            <thead><tr><th>Grupo</th><th>Cuerdas</th><th>Suma</th><th>Bloque</th><th>Lectura</th></tr></thead>
            <tbody>
              {MODEL_GROUPS.map((g) => (
                <tr key={g.g}><td>G{g.g}</td><td>{g.cords}</td><td className="num">{fmt(g.sum)}</td><td><span className={`tag ${g.block === 'Estatal' ? 'gold' : g.block === 'Local' ? 'red' : ''}`}>{g.block}</span></td><td>{g.label}</td></tr>
              ))}
            </tbody>
          </table>
          <p className="muted small">El espaciado entre grupos de QU1001 es ilustrativo (2, 4, 2, 3, 6 y 2 cm), no una medida. Por eso no se usa en la firma.</p>
        </div>
      </div>

      <div className="grid2">
        <div className="card">
          <h2>Paleta del modelo</h2>
          <div className="palette">
            {palette.map((p) => (
              <div key={p} className="pal">
                <span className="pal-sw" style={{ background: cssOf(p.split(':')[0], colors), boxShadow: p.includes(':') ? `inset -14px 0 0 ${cssOf(p.split(':')[1], colors)}` : undefined }} />
                <b>{p}</b>
                <span>{colorName(p, colors)}</span>
                <span className="muted">{l1.filter((c) => c[3] === p).length} cuerdas</span>
              </div>
            ))}
          </div>
          <p className="small muted">Códigos de color Ascher; el RGB viene del diccionario <code>okr_ascher_color_dc</code> (nivel Large). Las cuerdas moteadas W:KB abren el bloque estatal y cierran el registro.</p>
        </div>
        <div className="card">
          <h2>La firma, medida sobre el modelo</h2>
          <div className="kv">
            <span>Cuerdas de nivel 1</span><b>{raw.n}</b>
            <span>Grupos</span><b>{raw.groups}</b>
            <span>Subsidiarias por cuerda</span><b>{fmt(raw.subRatio, 3)}</b>
            <span>Valores múltiplos de 10</span><b>{fmt(raw.dec10 * 100, 0)} %</b>
            <span>Cuerdas con vecino igual</span><b>{fmt(raw.rep * 100, 0)} %</b>
            <span>Mediana de valores</span><b>{fmt(raw.median)}</b>
            <span>Contraste cromático borde − interior</span><b>{fmt(raw.contrast, 2)}</b>
            <span>Equilibrio de bloques</span><b>{fmt(raw.balance, 3)}</b>
            <span>Cobertura de los bloques</span><b>{fmt(raw.coverage * 100, 1)} %</b>
          </div>
          <p className="small muted">El mismo código que puntúa el corpus da ≈100/100 al modelo. Es la referencia de cada métrica.</p>
        </div>
      </div>
    </div>
  );
}
