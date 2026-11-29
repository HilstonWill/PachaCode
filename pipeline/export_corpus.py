"""
PachaCode · Exportador del corpus Open Quipu (nivel Medium) a JSON compacto.

Uso:
    python -I pipeline/export_corpus.py --medium "<ruta a quipus.sqlite (Medium)>" \
        --large "<ruta a quipus.sqlite (Large)>" --model archivos-de-fichas --out web/public/data

- Una "ficha" = (quipu_id, record_index) -> código KH en quipu.okr_ids[record_index-1].
- Se conservan los vacíos como null: un campo vacío NO es cero.
- Cuerdas de nivel 1 ordenadas por recorded_order (desempate por rowid);
  las subsidiarias se enlazan por parent_cord_id.
- Del nivel Large sólo se lee el diccionario de colores Ascher (RGB) para dibujar.
"""
import argparse
import csv
import json
import os
import sqlite3

VSTAT = {"available": 0, "no_knots": 1, "omitted_knots": 2, "invalid_contribution": 3}


def export_corpus(medium_path):
    con = sqlite3.connect(medium_path)
    con.row_factory = sqlite3.Row
    quipus = {r["quipu_id"]: dict(r) for r in con.execute("SELECT * FROM quipu")}
    rows = con.execute(
        """SELECT rowid AS rid, * FROM cord
           ORDER BY quipu_id, record_index, okr_level, recorded_order, rowid"""
    ).fetchall()

    by_rec = {}
    for r in rows:
        by_rec.setdefault((r["quipu_id"], r["record_index"]), []).append(r)

    records = []
    for (qid, ri), cords in sorted(by_rec.items()):
        q = quipus[qid]
        okr_ids = json.loads(q["okr_ids"] or "[]")
        kh = okr_ids[ri - 1] if ri - 1 < len(okr_ids) else None

        # nivel 1 primero (en orden registrado), luego el resto
        l1 = [c for c in cords if c["okr_level"] == 1]
        rest = [c for c in cords if c["okr_level"] != 1]
        ordered = l1 + rest
        index = {c["cord_id"]: i for i, c in enumerate(ordered)}

        # índice de grupo normalizado por ficha (orden de aparición en nivel 1)
        gmap = {}
        for c in l1:
            g = c["okr_group_id"]
            if g is not None and g not in gmap:
                gmap[g] = len(gmap)

        out = []
        for c in ordered:
            out.append([
                c["okr_level"],
                c["recorded_order"],
                c["total_value"],
                c["color_pattern"].strip() if c["color_pattern"] else None,
                index.get(c["parent_cord_id"], -1) if c["parent_cord_id"] else -1,
                gmap.get(c["okr_group_id"], -1),
                c["group_spacing_cm"],
                VSTAT.get(c["value_status"], 0),
                c["okr_classification"],
            ])
        records.append({
            "id": f"{qid}/{kh}" if kh else f"{qid}/{ri}",
            "q": qid,
            "kh": kh,
            "ri": ri,
            "alias": q["alias"],
            "museum": q["museum"],
            "prov": q["provenance"],
            "img": q["image_url"],
            "cords": out,
        })
    con.close()
    return records


def export_colors(large_path):
    con = sqlite3.connect(large_path)
    colors = {}
    for code, descr, r, g, b in con.execute(
        "SELECT AS_COLOR_CD, COLOR_DESCR, R_DEC, G_DEC, B_DEC FROM okr_ascher_color_dc"
    ):
        colors[code.strip()] = {
            "name": descr,
            "rgb": [round(r * 255), round(g * 255), round(b * 255)],
        }
    con.close()
    return colors


def export_model(model_dir):
    """Lee la reconstrucción moderna de Huánuco (QU1001) desde los CSV oficiales."""
    with open(os.path.join(model_dir, "cords.csv"), encoding="utf-8-sig") as f:
        cords = list(csv.DictReader(f))
    with open(os.path.join(model_dir, "model_group_spacing.csv"), encoding="utf-8-sig") as f:
        groups = list(csv.DictReader(f))

    def gidx(order):
        for g in groups:
            if int(g["first_order"]) <= order <= int(g["last_order"]):
                return int(g["model_group"]) - 1
        return -1

    l1 = [c for c in cords if c["okr_level"] == "1"]
    rest = [c for c in cords if c["okr_level"] != "1"]
    ordered = l1 + rest
    index = {c["cord_id"]: i for i, c in enumerate(ordered)}
    out = []
    for c in ordered:
        lvl = int(c["okr_level"])
        order = int(c["recorded_order"])
        out.append([
            lvl,
            order,
            int(c["total_value"]) if c["total_value"] else None,
            c["color_pattern"] or None,
            index.get(c["parent_cord_id"], -1) if c["parent_cord_id"] else -1,
            gidx(order) if lvl == 1 else -1,
            float(c["group_spacing_cm"]) if c["group_spacing_cm"] else None,
            VSTAT.get(c["value_status"], 0),
            c["okr_classification"] or None,
        ])
    return {
        "id": "QU1001/Huánuco",
        "q": "QU1001",
        "kh": None,
        "ri": 1,
        "alias": "Huánuco (reconstrucción moderna, 1549)",
        "museum": None,
        "prov": "Huánuco (modelo etnohistórico)",
        "img": None,
        "cords": out,
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--medium", required=True)
    ap.add_argument("--large", required=True)
    ap.add_argument("--model", required=True)
    ap.add_argument("--out", required=True)
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)

    records = export_corpus(a.medium)
    with open(os.path.join(a.out, "corpus.json"), "w", encoding="utf-8") as f:
        json.dump(records, f, ensure_ascii=False, separators=(",", ":"))
    with open(os.path.join(a.out, "colors.json"), "w", encoding="utf-8") as f:
        json.dump(export_colors(a.large), f, ensure_ascii=False, indent=0)
    with open(os.path.join(a.out, "huanuco.json"), "w", encoding="utf-8") as f:
        json.dump(export_model(a.model), f, ensure_ascii=False, indent=0)

    n_cords = sum(len(r["cords"]) for r in records)
    n_l1 = sum(1 for r in records for c in r["cords"] if c[0] == 1)
    print(f"fichas={len(records)} cuerdas={n_cords} nivel1={n_l1}")


if __name__ == "__main__":
    main()
