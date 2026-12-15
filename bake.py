"""Bake Carleton University map.json from an OSM extract and a Terrarium tile.

Geography from OSM. Named building heights, floor counts, and materials
are then overlaid from building-facts.json (City of Ottawa 2020 LiDAR LOD1
and survey notes compiled in https://github.com/tobiasr247/carleton-campus).
Names, façade choices, and gameplay live in campus.js.

Requires: Python 3, Pillow, Shapely.
  curl the bbox in CAMPUS to carleton.osm (or let this script download it)
  and the Terrarium tile, then: python bake.py
"""
import json, math, re, urllib.request
import xml.etree.ElementTree as ET
from pathlib import Path
from PIL import Image
from shapely.geometry import Polygon, LineString, Point, box as shp_box, MultiPolygon, MultiLineString
from shapely.ops import linemerge, unary_union, nearest_points

# Requested campus centre, confirmed against the Carleton university outline.
LAT0, LON0 = 45.3876, -75.6960
MINLON, MINLAT, MAXLON, MAXLAT = -75.7060, 45.3785, -75.6875, 45.3960
MPLAT = 111120
MPLON = 111320 * math.cos(math.radians(LAT0))
TILE = (13, 2373, 2934)  # zoom, x, y — this one tile covers the bbox
OSM_URL = f"https://api.openstreetmap.org/api/0.6/map?bbox={MINLON},{MINLAT},{MAXLON},{MAXLAT}"
UA = "carleton-campus-simulator/1.0 (educational fan project; local map bake)"

ROOT = Path(__file__).resolve().parent
OSM_PATH = ROOT / "carleton.osm"
TILE_PATH = ROOT / "terrain" / f"{TILE[1]}-{TILE[2]}.png"

def xy(lon, lat):
    return (round((lon - LON0) * MPLON, 1), round((LAT0 - lat) * MPLAT, 1))

def apply_building_facts(buildings, directory):
    path = ROOT / "building-facts.json"
    if not path.exists():
        return
    facts = json.loads(path.read_text())
    n = 0
    for b in buildings:
        name = b[0]
        f = facts.get(name)
        if not f:
            continue
        if f.get("height"):
            b[1] = float(f["height"])
        if f.get("material"):
            b[4] = f["material"]
        if f.get("levels"):
            b[5] = int(f["levels"])
        n += 1
    for row in directory:
        b = buildings[row[0]]
        row[2] = b[5]
    print("applied building-facts.json to", n, "named footprints")

def download(url, dest):
    dest.parent.mkdir(parents=True, exist_ok=True)
    if dest.exists() and dest.stat().st_size > 1000:
        print("cached", dest.name)
        return
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    dest.write_bytes(urllib.request.urlopen(req, timeout=180).read())
    print("downloaded", dest.name, dest.stat().st_size)

def lines_of(geom):
    if geom.is_empty:
        return []
    if isinstance(geom, LineString):
        return [geom]
    if isinstance(geom, MultiLineString):
        return list(geom.geoms)
    if hasattr(geom, "geoms"):
        out = []
        for g in geom.geoms:
            out.extend(lines_of(g))
        return out
    return []

def ring_coords(poly):
    pts = [(round(x, 1), round(z, 1)) for x, z in poly.exterior.coords]
    if pts[0] == pts[-1]:
        pts = pts[:-1]
    holes = []
    for h in poly.interiors:
        hole = [(round(x, 1), round(z, 1)) for x, z in h.coords]
        if hole and hole[0] == hole[-1]:
            hole = hole[:-1]
        if len(hole) > 2:
            holes.append(hole)
    return pts, holes

def clip_river(bank_lines, islet, bbox_ll):
    """Close the Rideau's real bank lines where they cross the map edge."""
    window = shp_box(*bbox_ll)
    pieces = []
    for line in bank_lines:
        for bit in lines_of(line.intersection(window)):
            if bit.length > 0.0004:
                pieces.append(bit)
    if len(pieces) < 2:
        return None
    # Connect each bank fragment's endpoints along the bbox border to its
    # nearest other endpoint, producing a closed bank ring from real vertices.
    segs = list(pieces)
    coords = []
    used = set()
    # Greedy chain of the two longest banks plus short edge closures.
    segs.sort(key=lambda g: g.length, reverse=True)
    ring_pts = list(segs[0].coords)
    used.add(0)
    guard = 0
    while len(used) < len(segs) and guard < 12:
        guard += 1
        end = Point(ring_pts[-1])
        best_i, best_d, flip = None, 1e9, False
        for i, seg in enumerate(segs):
            if i in used:
                continue
            d0 = end.distance(Point(seg.coords[0]))
            d1 = end.distance(Point(seg.coords[-1]))
            if d0 < best_d:
                best_i, best_d, flip = i, d0, False
            if d1 < best_d:
                best_i, best_d, flip = i, d1, True
        if best_i is None or best_d > 0.02:
            break
        used.add(best_i)
        nxt = list(segs[best_i].coords)
        if flip:
            nxt.reverse()
        ring_pts.extend(nxt)
    if ring_pts[0] != ring_pts[-1]:
        ring_pts.append(ring_pts[0])
    try:
        poly = Polygon(ring_pts)
        if not poly.is_valid:
            poly = poly.buffer(0)
        poly = poly.intersection(window)
        if islet is not None:
            hole = islet.intersection(window)
            if not hole.is_empty:
                poly = poly.difference(hole)
        if poly.is_empty or poly.area < 1e-6:
            return None
        return poly
    except Exception as err:
        print("river clip failed", err)
        return None

def main():
    download(OSM_URL, OSM_PATH)
    zoom, tx, ty = TILE
    download(f"https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{zoom}/{tx}/{ty}.png", TILE_PATH)
    root = ET.parse(OSM_PATH).getroot()

    def tags(n):
        return {t.get("k"): t.get("v") for t in n.findall("tag")}

    ll = {}
    for n in root.findall("node"):
        ll[n.get("id")] = (float(n.get("lon")), float(n.get("lat")))
    nodes = {i: xy(*p) for i, p in ll.items()}

    def way_ll(w):
        return [ll[n.get("ref")] for n in w.findall("nd") if n.get("ref") in ll]

    def way_xy(w):
        return [nodes[n.get("ref")] for n in w.findall("nd") if n.get("ref") in nodes]

    trees = [xy(float(n.get("lon")), float(n.get("lat"))) for n in root.findall("node") if tags(n).get("natural") == "tree"]
    ways = {w.get("id"): way_xy(w) for w in root.findall("way")}
    ways_ll = {w.get("id"): way_ll(w) for w in root.findall("way")}

    campus = None
    for w in root.findall("way"):
        t = tags(w)
        if t.get("amenity") == "university" and t.get("name") == "Carleton University":
            campus = Polygon(ways_ll[w.get("id")])
            break
    if campus is None or not campus.is_valid:
        raise SystemExit("Carleton campus outline was not in the extract")
    campus_m = Polygon([xy(x, y) for x, y in campus.exterior.coords])

    river_banks, islet = [], None
    rel = root.find("relation[@id='222633']")
    if rel is not None:
        for m in rel.findall("member"):
            if m.get("type") != "way" or m.get("ref") not in ways_ll:
                continue
            pts = ways_ll[m.get("ref")]
            if len(pts) < 2:
                continue
            if m.get("role") == "inner" and pts[0] == pts[-1]:
                islet = Polygon(pts)
            elif m.get("role") == "outer":
                river_banks.append(LineString(pts))
    river = clip_river(river_banks, islet, (MINLON, MINLAT, MAXLON, MAXLAT))
    if river is not None:
        campus_overlap = river.intersection(campus).area / campus.area
        print(f"Rideau polygon {river.area * MPLON * MPLAT:.0f} m², campus overlap {campus_overlap:.1%}")
        if campus_overlap > 0.25:
            print("River polygon swallowed the campus — dropping it")
            river = None

    buildings, metadata, parts = [], [], []
    ground, fixtures, tunnels, rails = [], [], [], []
    platforms = []
    entries = [xy(float(n.get("lon")), float(n.get("lat"))) for n in root.findall("node") if tags(n).get("entrance") in ("main", "yes")]
    window = shp_box(-1400, -1400, 1400, 1400)

    def add_poly_ground(kind, poly):
        if poly.is_empty:
            return
        geoms = poly.geoms if isinstance(poly, MultiPolygon) else [poly]
        for g in geoms:
            if g.area < 3 or not isinstance(g, Polygon):
                continue
            pts, holes = ring_coords(g)
            if len(pts) < 3:
                continue
            ground.append([kind, 0, pts, *([holes] if holes else [])])

    def add(t, p, holes=()):
        if len(p) < 2 or t.get("indoor") or t.get("location") == "underground":
            return
        # Pedestrian tunnels are exported on their own. Rail tunnels stay on the railway list.
        if t.get("tunnel") == "yes" and t.get("highway") in ("footway", "path", "pedestrian", "corridor", "steps"):
            line = LineString(p)
            if line.length > 4:
                tunnels.append([t.get("name") or "Tunnel", list(line.simplify(0.4).coords), "osm"])
            return
        if t.get("tunnel") == "yes" and not t.get("bridge"):
            if t.get("railway") not in ("light_rail", "rail", "subway"):
                return
        name = t.get("name", "")
        if p[0] == p[-1] and len(p) > 3:
            try:
                poly = Polygon(p, holes).buffer(0)
            except Exception:
                return
            if not isinstance(poly, Polygon) or poly.area < 3:
                return
            c = poly.centroid
            if not (-1400 < c.x < 1400 and -1400 < c.y < 1400):
                return
            poly = poly.simplify(0.14)
            if not isinstance(poly, Polygon) or poly.area < 3:
                return
            pts, inner = ring_coords(poly)
            if t.get("railway") == "platform":
                platforms.append(poly)
                return
            if "building:part" in t or t.get("building") == "roof":
                canopy = t.get("building") == "roof" or t.get("building:part") == "roof"
                if canopy or "height" in t or "building:levels" in t:
                    top = float(t.get("height", float(t.get("building:levels", 1)) * 3.6))
                    parts.append([pts, top, top - 0.32 if canopy else float(t.get("min_height", t.get("building:min_level", 0) if False else t.get("building:min_level", 0))) * 3.6, t.get("building:material", ""), canopy])
                return
            if "building" in t:
                h = re.search(r"[\d.]+", t.get("height", ""))
                default = {"garage": 1, "detached": 2, "semidetached_house": 2, "terrace": 2, "house": 2, "barn": 1, "shed": 1, "garages": 1, "roof": 1}.get(t["building"], 3)
                h = float(h[0]) if h else float(t.get("building:levels", default)) * 3.8 + 1
                if t["building"] in ("garage", "garages", "shed") and "height" not in t:
                    h = 3
                floors = max(1, round(float(t.get("building:levels", max(h, 3.8) / 3.8))))
                buildings.append([name, round(h, 1), pts, t["building"], t.get("building:material", ""), floors, inner])
                metadata.append((poly, t["building"], floors))
                return
            kind = (
                "water" if t.get("natural") == "water" or t.get("amenity") == "fountain" else
                "woods" if t.get("natural") in ("wood", "scrub") or t.get("landuse") in ("forest", "orchard") else
                "grass" if t.get("landuse") in ("grass", "meadow", "recreation_ground", "village_green", "greenfield") or t.get("leisure") in ("park", "garden", "nature_reserve") else
                "paved" if t.get("amenity") == "parking" or t.get("area:highway") or (t.get("area") == "yes" and "highway" in t) else
                "pitch" if t.get("leisure") in ("pitch", "track", "stadium") else
                None
            )
            if kind == "water":
                poly = poly.intersection(shp_box(-1200, -1200, 1200, 1200))
                add_poly_ground("water", poly)
            elif kind:
                ground.append([kind, 0, pts, *([inner] if inner else [])])
            return
        if t.get("railway") in ("light_rail", "rail", "subway"):
            line = LineString(p).simplify(0.6)
            rails.append([t.get("name", ""), list(line.coords), t.get("tunnel") == "yes", t.get("bridge") == "yes"])
            ground.append(["rail", 3.4, list(line.coords), "rail", 1, False, t.get("name", ""), "", "yes" if t.get("bridge") == "yes" else ""])
            return
        road = t.get("highway")
        if road and road not in ("construction", "proposed", "elevator", "corridor", "platform"):
            path = road in ("footway", "steps", "path", "pedestrian", "cycleway")
            one = t.get("oneway") in ("yes", "1", "-1")
            lanes = int(t["lanes"]) if str(t.get("lanes", "")).isdigit() else (1 if one or road == "service" else 2)
            width = {"service": 3.7 if t.get("service") == "parking_aisle" else 5, "footway": 2.7, "path": 2, "pedestrian": 6, "steps": 3, "cycleway": 2.6}.get(road, lanes * 3.3 + 1)
            if re.fullmatch(r"\d+(\.\d+)?", t.get("width", "")):
                width = float(t["width"])
            bridge = "yes" if t.get("bridge") in ("yes", "viaduct", "aqueduct") else ""
            ground.append(["path" if path else "road", width, list(LineString(p).simplify(0.15).coords), road, lanes, one, t.get("name", ""), t.get("surface", ""), bridge])
            if not path:
                for i, pt in enumerate(p):
                    if pt in crossings:
                        a, b = p[max(0, i - 1)], p[min(i + 1, len(p) - 1)]
                        fixtures.append(["crossing", *pt, math.atan2(b[1] - a[1], b[0] - a[0]), width])
                        crossings.discard(pt)

    crossings = {xy(float(n.get("lon")), float(n.get("lat"))) for n in root.findall("node") if tags(n).get("highway") == "crossing" and tags(n).get("crossing") != "unmarked"}
    for n in root.findall("node"):
        t = tags(n)
        kind = t.get("highway") or t.get("amenity")
        if kind in ("street_lamp", "bench", "bicycle_parking", "waste_basket", "bus_stop", "recycling") and not t.get("indoor") and not t.get("level"):
            fixtures.append([kind, *xy(float(n.get("lon")), float(n.get("lat")))])

    for w in root.findall("way"):
        add(tags(w), ways[w.get("id")])
    for r in root.findall("relation"):
        t = tags(r)
        if t.get("type") != "multipolygon" or t.get("natural") == "water" and t.get("name") == "Rideau River":
            continue
        if t.get("type") != "multipolygon":
            continue
        lines = [ways[m.get("ref")] for m in r.findall("member") if m.get("role") == "outer" and m.get("ref") in ways and len(ways[m.get("ref")]) > 1]
        if not lines:
            continue
        try:
            line = linemerge(lines)
        except Exception:
            continue
        hole_lines = [ways[m.get("ref")] for m in r.findall("member") if m.get("role") == "inner" and m.get("ref") in ways]
        for l in getattr(line, "geoms", [line]):
            holes = []
            if "building" in t:
                try:
                    shell = Polygon(l)
                    holes = [h for h in hole_lines if len(h) > 3 and shell.contains(Point(h[0]))]
                except Exception:
                    holes = []
            add(t, list(l.coords), holes)

    river_local = None
    if river is not None:
        geoms = river.geoms if isinstance(river, MultiPolygon) else [river]
        for g in geoms:
            if not isinstance(g, Polygon):
                continue
            local = Polygon([xy(x, y) for x, y in g.exterior.coords], [[xy(x, y) for x, y in h.coords] for h in g.interiors])
            local = local.buffer(0).intersection(shp_box(-1200, -1200, 1200, 1200))
            add_poly_ground("water", local)
            river_local = local
            print("river part", round(local.area), "m²")

    # Station: real platform polygons, one venue. Mesh stays platform-low; interiors use 2 floors.
    if platforms:
        station = unary_union(platforms).buffer(0.6)
        if isinstance(station, MultiPolygon):
            station = max(station.geoms, key=lambda g: g.area)
        station = station.simplify(0.2)
        pts, holes = ring_coords(station)
        buildings.append(["Carleton Station", 1.6, pts, "train_station", "concrete", 2, holes])
        metadata.append((station, "train_station", 2))
        print("Carleton Station platform", round(station.area), "m²", "centroid", tuple(round(v, 1) for v in station.centroid.coords[0]))

    # Match tunnel centerlines to campus buildings. 28 m is the cutoff for a door;
    # nothing beyond that is invented to complete the official map.
    tunnel_links = []
    tunnel_lines = []
    for name, pts, confidence in tunnels:
        if len(pts) < 2:
            continue
        tunnel_lines.append((name, LineString(pts), confidence))
    for index, (poly, kind, floors) in enumerate(metadata):
        bname = buildings[index][0]
        if not bname or kind in ("garage", "shed", "garages", "roof"):
            continue
        if not campus_m.intersects(poly) and bname != "Carleton Station":
            continue
        best = None
        for tname, line, confidence in tunnel_lines:
            dist = poly.distance(line)
            if best is None or dist < best[0]:
                best = (dist, tname, line, confidence)
        if best and best[0] <= 28:
            dist, tname, line, confidence = best
            near = nearest_points(poly, line)[1]
            tunnel_links.append({
                "building": bname,
                "tunnel": tname,
                "x": round(near.x, 2),
                "z": round(near.y, 2),
                "distance": round(dist, 1),
                "confidence": "osm" if dist <= 18 else "approx",
            })

    directory = []
    obstacles = [p for p, _, _ in metadata] + [Polygon(pts).buffer(0) for item in ground if item[0] == "water" for pts in [item[2]]]
    for index, (poly, kind, floors) in enumerate(metadata):
        name = buildings[index][0]
        if kind in ("garage", "detached", "semidetached_house", "terrace", "shed", "garages", "roof") or poly.is_empty:
            continue
        on_campus = campus_m.buffer(12).intersects(poly) or name == "Carleton Station"
        if not on_campus:
            continue
        if not name and poly.area < 80:
            continue
        nearby = [p for p in obstacles if p.distance(poly) < 9]
        pts = buildings[index][2]
        candidates = []
        for a, b in zip(pts, pts[1:] + pts[:1]):
            length = math.dist(a, b)
            if length < 2.3:
                continue
            nx, nz = (a[1] - b[1]) / length, (b[0] - a[0]) / length
            if poly.contains(Point((a[0] + b[0]) / 2 + nx * 0.1, (a[1] + b[1]) / 2 + nz * 0.1)):
                nx, nz = -nx, -nz
            samples = [(.5, 0), (.25, -1), (.75, -1)]
            for x, z in entries:
                u = ((x - a[0]) * nz - (z - a[1]) * nx) / length
                if -0.02 <= u <= 1.02 and abs((x - a[0]) * nx + (z - a[1]) * nz) < 1.6:
                    samples.append((u, 100))
            for u, bonus in samples:
                u = min(1 - 1.1 / length, max(1.1 / length, u))
                x = a[0] + u * (b[0] - a[0])
                z = a[1] + u * (b[1] - a[1])
                outward = LineString([(x + nx * 0.65, z + nz * 0.65), (x + nx * 5, z + nz * 5)])
                if not nearby:
                    clearance = 9
                else:
                    clearance = min(p.distance(outward) for p in nearby)
                if clearance < 0.35:
                    continue
                candidates.append((bonus + min(length, 28) / 4 + clearance, x, z, nx, nz))
        if not candidates:
            print("No clear entrance", name or index, kind)
            continue
        score, x, z, nx, nz = max(candidates)
        corners = list(poly.minimum_rotated_rectangle.exterior.coords)
        dims = sorted(round(math.dist(a, b), 1) for a, b in zip(corners, corners[1:]))
        dims = [dims[0], dims[-1]]
        directory.append([index, kind, floors, round(x, 2), round(z, 2), round(math.atan2(nx, nz), 4), dims, score > 90])

    # River lookout: campus edge closest to the Rideau bank polygon, nudged inland.
    lookout = None
    waters = [river_local] if river_local is not None and not river_local.is_empty else []
    if waters and campus_m.is_valid:
        water_u = unary_union(waters)
        edge = campus_m.exterior
        best = None
        coords = list(edge.coords)
        for i in range(0, len(coords), 2):
            p = Point(coords[i])
            d = p.distance(water_u)
            if best is None or d < best[0]:
                best = (d, p)
        if best and best[0] < 80:
            p = best[1]
            inland = campus_m.centroid
            step = LineString([p, inland]).interpolate(16)
            # step off any building
            for _ in range(8):
                if any(poly.contains(step) for poly, _, _ in metadata):
                    step = LineString([step, inland]).interpolate(8)
                else:
                    break
            if campus_m.contains(step) and not water_u.contains(step):
                lookout = [round(step.x, 1), round(step.y, 1)]
                print("River lookout", lookout, "dist", round(best[0], 1))

    # Elevation grid covering the bbox, sampled from the Terrarium tile.
    pad = 40
    xs = [p[0] for b in buildings for p in b[2]] or [0]
    zs = [p[1] for b in buildings for p in b[2]] or [0]
    x0 = math.floor((min(xs) - pad) / 20) * 20
    x1 = math.ceil((max(xs) + pad) / 20) * 20
    z0 = math.floor((min(zs) - pad) / 20) * 20
    z1 = math.ceil((max(zs) + pad) / 20) * 20
    # Keep the atlas centred on the origin (±1280 m).
    x0, x1 = max(x0, -1240), min(x1, 1240)
    z0, z1 = max(z0, -1240), min(z1, 1240)
    cols = int(round((x1 - x0) / 20)) + 1
    rows = int(round((z1 - z0) / 20)) + 1
    tile = Image.open(TILE_PATH).convert("RGB")
    n = 2 ** zoom

    def elev_at(x, zm):
        lon = LON0 + x / MPLON
        lat = LAT0 - zm / MPLAT
        gx = (lon + 180) / 360 * n * 256
        gy = (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * n * 256
        u = int(round(gx - tx * 256))
        v = int(round(gy - ty * 256))
        u = min(max(u, 0), 255)
        v = min(max(v, 0), 255)
        a, b, c = tile.getpixel((u, v))
        return a * 256 + b + c / 256 - 32768

    dem = []
    campus_elev = []
    for j in range(rows):
        zm = z0 + j * 20
        for i in range(cols):
            x = x0 + i * 20
            h = elev_at(x, zm)
            dem.append(round(h, 1))
            lon = LON0 + x / MPLON
            lat = LAT0 - zm / MPLAT
            if campus.contains(Point(lon, lat)):
                campus_elev.append(h)
    base = round(sorted(campus_elev)[len(campus_elev) // 2], 1) if campus_elev else round(sorted(dem)[len(dem) // 2], 1)
    print(f"DEM {cols}x{rows} elev {min(dem):.1f}–{max(dem):.1f} campus base {base} campus range {min(campus_elev):.1f}–{max(campus_elev):.1f}")

    for part in parts:
        shape = Polygon(part[0]).buffer(0)
        matches = [(shape.intersection(poly).area, i) for i, (poly, _, _) in enumerate(metadata) if poly.intersects(shape)]
        area, index = max(matches, default=(0, -1))
        part.append(index if area > shape.area * 0.5 else -1)

    apply_building_facts(buildings, directory)

    named = sorted({buildings[d[0]][0] for d in directory if buildings[d[0]][0]})
    print("Directory", len(directory), "buildings", len(buildings), "ground", len(ground), "trees", len(trees), "tunnels", len(tunnels), "links", len(tunnel_links), "rails", len(rails))
    print("Venues:", ", ".join(named))
    link_names = sorted({l["building"] for l in tunnel_links})
    print("Tunnel doors:", ", ".join(link_names))
    approx = [l for l in tunnel_links if l["confidence"] != "osm"]
    print("Approximate tunnel links", len(approx), [(l["building"], l["distance"]) for l in approx])

    meta = {
        "id": "carleton",
        "name": "Carleton University",
        "place": "Carleton Campus",
        "city": "Ottawa, ON",
        "origin": {"lat": LAT0, "lon": LON0},
        "metersPerDegLon": round(MPLON, 2),
        "bounds": {"x0": x0 + 30, "x1": x1 - 30, "z0": z0 + 30, "z1": z1 - 30},
        "dem": {"x0": x0, "z0": z0, "step": 20, "cols": cols, "rows": rows, "base": base},
        "lookout": lookout,
        "map": "carleton-data.json",
        "attribution": "© OpenStreetMap contributors, ODbL 1.0. Elevation: Mapzen Terrarium. Building heights: City of Ottawa 2020 LiDAR (OGL).",
    }
    payload = dict(
        meta=meta, buildings=buildings, ground=ground, trees=trees, dem=dem,
        directory=directory, fixtures=fixtures, parts=parts, tunnels=tunnels,
        tunnelLinks=tunnel_links, rails=rails,
    )
    data = json.dumps(payload, separators=(",", ":"), ensure_ascii=False)
    (ROOT / "map.json").write_text(data)
    (ROOT / "public" / "carleton-data.json").write_text(data)
    print("wrote map.json", len(data))

if __name__ == "__main__":
    main()
