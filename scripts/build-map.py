"""Dissolve Survey of India 2011 district polygons (from the sibling `india` civ-map project) into
current state/UT outlines and write them as SVG paths for the static site.
Boundary source: Survey of India index map via DataMeet (CC BY 4.0), official depiction of India.
Usage: /Users/batman/code/india/.venv/bin/python -I scripts/build-map.py"""
import json, re, sys
CIV = "/Users/batman/code/india/scripts/pipeline"
sys.path.insert(0, CIV)
import numpy as np
import shapely
from shapely.ops import unary_union
from shapely.geometry import MultiPolygon, Polygon
import geo, common

def slug(n):
    n = n.lower().replace("&", "and")
    return re.sub(r"[^a-z]+", "-", n).strip("-")

SLUG_FIX = {"andaman-and-nicobar-islands": "andaman-nicobar", "dadra-and-nagar-haveli-and-daman-and-diu": "dnh-dd",
            "jammu-and-kashmir": "jammu-kashmir"}
juris = {j["slug"] for j in json.load(open("scripts/jurisdictions.json"))}

ds = geo.load_districts()
geo.assign_unenumerated_state(ds)
by = {}
for d in ds:
    if d["state"]:
        by.setdefault(d["state"], []).append(d["ll"])
    else:  # un-enumerated areas: attach each part to the nearest state (decided in world space above)
        for part_world, st in d["parts_state"]:
            # recover the matching lon/lat part by index order
            pass
# parts for un-enumerated polygon, in lon/lat, aligned with parts_state order
for d in ds:
    if d["state"] is None:
        parts_ll = list(getattr(d["ll"], "geoms", [d["ll"]]))
        for p, (_, st) in zip(parts_ll, d["parts_state"]):
            by.setdefault(st, []).append(p)

def to_xy(geom):
    def f(c):
        x, y = common.project(c[:, 0], c[:, 1])
        return np.column_stack([np.asarray(x), -np.asarray(y)])
    return shapely.transform(geom, f)

shapes = {}
for st, geoms in by.items():
    g = unary_union([x.buffer(0) for x in geoms])
    shapes[st] = to_xy(g).simplify(1.2, preserve_topology=True)
allg = unary_union(list(shapes.values()))
minx, miny, maxx, maxy = allg.bounds
pad = 10

def path(g):
    polys = list(g.geoms) if isinstance(g, MultiPolygon) else [g]
    out = []
    for p in polys:
        if p.area < 4: continue  # drop specks under ~4 km2
        for ring in [p.exterior, *p.interiors]:
            pts = [f"{x - minx + pad:.1f} {y - miny + pad:.1f}" for x, y in ring.coords[:-1]]
            out.append("M" + "L".join(pts) + "Z")
    return "".join(out)

res = []
for st, g in sorted(shapes.items()):
    s = slug(st); s = SLUG_FIX.get(s, s)
    c = g.representative_point()
    res.append({"slug": s, "name": st, "known": s in juris, "cx": round(c.x - minx + pad, 1), "cy": round(c.y - miny + pad, 1), "d": path(g)})
out = {"viewBox": [0, 0, round(maxx - minx + 2 * pad, 1), round(maxy - miny + 2 * pad, 1)],
       "source": "Survey of India 2011 district index map via DataMeet (CC BY 4.0); official depiction incl. all of J&K and Ladakh; districts regrouped to current states",
       "states": res}
json.dump(out, open("data/processed/map-states.json", "w"), separators=(",", ":"))
print(len(res), "shapes; viewBox", out["viewBox"], "; unmatched slugs:", [r["slug"] for r in res if not r["known"]])
print("missing:", sorted(juris - {r["slug"] for r in res} - {"central"}))
