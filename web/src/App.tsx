import { useEffect, useState } from 'react';
import type { AppData } from './lib/data';
import { DataCtx, loadData } from './lib/data';
import { interceptarEnlaces, useRoute, WeightsCtx } from './lib/state';
import type { Weights } from './lib/state';
import { DEFAULT_WEIGHTS } from './engine/signature';
import Home from './pages/Home';
import Modelo from './pages/Modelo';
import Explorar from './pages/Explorar';
import Ficha from './pages/Ficha';
import Top5 from './pages/Top5';
import Validacion from './pages/Validacion';
import Mapa from './pages/Mapa';
import Metodo from './pages/Metodo';
import Laboratorio from './pages/Laboratorio';
import ServerWake from './components/ServerWake';
import Guia, { abrirGuia } from './components/Guia';
import { startWake } from './lib/apiStatus';

const NAV: [string, string, string][] = [
  ['', 'Inicio', ''],
  ['modelo', 'Modelo Huánuco', ''],
  ['explorar', 'Corpus', 'Nivel 1'],
  ['top5', 'Top 5', 'Nivel 2'],
  ['validacion', 'Validación', 'Nivel 3'],
  ['laboratorio', 'Trae tu quipu', 'API'],
  ['mapa', 'Mapa', ''],
  ['metodo', 'Método', ''],
];

export default function App() {
  const [data, setData] = useState<AppData | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [weights, setWeights] = useState<Weights>(DEFAULT_WEIGHTS);
  const [route] = useRoute();
  const page = route[0] ?? '';
  const [menu, setMenu] = useState(false);
  useEffect(() => { setMenu(false); }, [route.join('/')]);

  useEffect(() => { startWake(); loadData().then(setData).catch((e) => setErr(String(e))); }, []);
  useEffect(() => interceptarEnlaces(), []);

  if (err) return <div className="loading">Error cargando datos: {err}</div>;
  if (!data) return (
    <div className="loading">
      <div className="loader">{Array.from({ length: 9 }, (_, i) => <span key={i} style={{ animationDelay: `${i * 90}ms` }} />)}</div>
      <p>Anudando 52 706 cuerdas…</p>
    </div>
  );

  let body;
  switch (page) {
    case 'modelo': body = <Modelo />; break;
    case 'explorar': body = <Explorar />; break;
    case 'ficha': body = <Ficha id={route.slice(1).join('/')} />; break;
    case 'top5': body = <Top5 />; break;
    case 'validacion': body = <Validacion />; break;
    case 'mapa': body = <Mapa />; break;
    case 'metodo': body = <Metodo />; break;
    case 'laboratorio': body = <Laboratorio />; break;
    default: body = <Home />;
  }

  return (
    <DataCtx.Provider value={data}>
      <WeightsCtx.Provider value={{ weights, setWeights }}>
        <header className="topbar">
          <a href="/" className="brand">
            <svg viewBox="0 0 64 64" width="30" height="30" aria-hidden><path d="M8 16h48" stroke="#e8b04a" strokeWidth="5" strokeLinecap="round" /><g strokeWidth="4" strokeLinecap="round"><path d="M16 16v38" stroke="#f4f0e6" /><path d="M26 16v30" stroke="#a8653f" /><path d="M36 16v40" stroke="#c8402c" /><path d="M46 16v26" stroke="#f4f0e6" /></g><g fill="#e8b04a"><circle cx="16" cy="30" r="3" /><circle cx="36" cy="26" r="3" /><circle cx="36" cy="34" r="3" /><circle cx="46" cy="30" r="3" /></g></svg>
            <span>Pacha<b>Code</b></span>
          </a>
          <button className="guia-btn" onClick={abrirGuia} aria-label="Guía de esta pantalla" title="Guía de esta pantalla">?</button>
          <button className="menu-btn" aria-expanded={menu} aria-controls="nav" aria-label="Menú" onClick={() => setMenu(!menu)}>
            <span /><span /><span />
          </button>
          <nav id="nav" className={menu ? 'open' : ''}>
            {NAV.map(([p, label, tag]) => (
              <a key={p} href={`/${p}`} className={page === p || (page === 'ficha' && p === 'explorar') ? 'on' : ''}>
                {label}{tag && <small>{tag}</small>}
              </a>
            ))}
          </nav>
        </header>
        <main key={page + route.join('/')}>{body}</main>
        <ServerWake />
        <Guia page={page} />
        <footer className="foot">
          <div className="tocapu" aria-hidden />
          <p>
            PachaCode · Hackatón Global del Quipu 2026 · Datos: Open Quipu (MIT), basado en Open Khipu Repository 2.1.0 ·
            Modelo etnohistórico: Alejo Rojas. Una coincidencia es evidencia de estructura compatible, <b>no una traducción</b>. · <a href="/metodo/glosario">¿Qué significan los términos?</a>
          </p>
        </footer>
      </WeightsCtx.Provider>
    </DataCtx.Provider>
  );
}
