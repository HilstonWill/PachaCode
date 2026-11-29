import { useMemo } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, Tooltip } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { fmt, HUANUCO_PLACE, placeOf, useData } from '../lib/data';
import { fichaHref, Q_MAX, useRanking } from '../lib/state';
import type { Ranked } from '../lib/state';

interface Site { name: string; lat: number; lon: number; total: number; evaluated: Ranked[]; sig: Ranked[] }

export default function Mapa() {
  const data = useData();
  const ranked = useRanking(data);
  const { sites, unknown } = useMemo(() => {
    const m = new Map<string, Site>();
    let unknown = 0;
    const byId = new Map(ranked.map((r) => [r.id, r]));
    data.corpus.forEach((rec) => {
      const pl = placeOf(rec.prov);
      if (!pl) { unknown++; return; }
      const s = m.get(pl.name) ?? { ...pl, total: 0, evaluated: [], sig: [] };
      s.total++;
      const r = byId.get(rec.id);
      if (r) { s.evaluated.push(r); if ((r.q ?? 1) <= Q_MAX) s.sig.push(r); }
      m.set(pl.name, s);
    });
    m.forEach((s) => s.evaluated.sort((a, b) => b.score - a.score));
    return { sites: [...m.values()].sort((a, b) => b.total - a.total), unknown };
  }, [data, ranked]);

  return (
    <div className="page">
      <header className="page-h">
        <p className="eyebrow">Procedencia de los candidatos</p>
        <h1>¿Dónde aparece la firma de Huánuco?</h1>
        <p className="lede">
          Círculos proporcionales al número de fichas por sitio. Los dorados contienen al menos una ficha compatible (q ≤ {Q_MAX}).
          {` ${unknown}`} fichas no tienen procedencia registrada y no se ubican. Las coordenadas son aproximadas, a nivel de sitio o valle.
        </p>
      </header>
      <div className="grid-map">
        <div className="card map-card">
          <MapContainer center={[-11.5, -76]} zoom={5} scrollWheelZoom style={{ height: 560, width: '100%', borderRadius: 12 }}>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> '
              url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <CircleMarker center={[HUANUCO_PLACE.lat, HUANUCO_PLACE.lon]} radius={12} pathOptions={{ color: '#f4f0e6', fillColor: '#c8402c', fillOpacity: 0.9, weight: 3 }}>
              <Tooltip permanent direction="right">Huánuco 1549 · modelo</Tooltip>
            </CircleMarker>
            {sites.map((s) => (
              <CircleMarker key={s.name} center={[s.lat, s.lon]} radius={5 + Math.sqrt(s.total) * 2.4}
                pathOptions={{ color: s.sig.length ? '#e8b04a' : '#8a7f73', fillColor: s.sig.length ? '#e8b04a' : '#5b5249', fillOpacity: 0.55, weight: 2 }}>
                <Popup>
                  <b>{s.name}</b><br />
                  {s.total} fichas · {s.evaluated.length} evaluables · {s.sig.length} compatibles<br />
                  {s.evaluated.slice(0, 5).map((r) => (
                    <div key={r.id}><a href={fichaHref(r.id)}>{r.id}</a> · {fmt(r.score, 1)}{(r.q ?? 1) <= Q_MAX ? ' ★' : ''}</div>
                  ))}
                </Popup>
              </CircleMarker>
            ))}
          </MapContainer>
        </div>
        <div className="card">
          <h2>Sitios</h2>
          <table className="tbl">
            <thead><tr><th>Sitio</th><th>Fichas</th><th>Compat.</th><th>Mejor</th></tr></thead>
            <tbody>
              {sites.map((s) => {
                const best = s.evaluated[0];
                return (
                  <tr key={s.name}>
                    <td>{s.name}</td>
                    <td className="num">{s.total}</td>
                    <td className="num">{s.sig.length ? <b className="gold-t">{s.sig.length}</b> : 0}</td>
                    <td>{best ? <a href={fichaHref(best.id)}>{fmt(best.score, 1)}</a> : '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
