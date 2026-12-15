"""Stitch EOX Sentinel-2 cloudless tiles into public/ortho.jpg.

Source is CC BY 4.0: Sentinel-2 cloudless by EOX (modified Copernicus Sentinel data).
Google Maps / Earth imagery is not used — those terms forbid this kind of bake.
"""
import json, math, urllib.request
from io import BytesIO
from pathlib import Path
from PIL import Image

LAT0, LON0 = 45.3876, -75.6960
MINLON, MINLAT, MAXLON, MAXLAT = -75.7060, 45.3785, -75.6875, 45.3960
MPLAT = 111120
MPLON = 111320 * math.cos(math.radians(LAT0))
Z = 16
SPAN = 2560
SIZE = 2048
UA = "carleton-campus-simulator/1.0 (educational fan project; EOX s2cloudless CC-BY)"
ROOT = Path(__file__).resolve().parent
OUT = ROOT / "public" / "ortho.jpg"
TILE = "https://tiles.maps.eox.at/wmts/1.0.0/s2cloudless-2024_3857/default/g/{z}/{y}/{x}.jpg"


def mercator(lon, lat, z):
    n = 2 ** z
    x = n * ((lon + 180) / 360)
    lat_r = math.radians(lat)
    y = n * (1 - math.log(math.tan(lat_r) + 1 / math.cos(lat_r)) / math.pi) / 2
    return x, y


def fetch(x, y):
    url = TILE.format(z=Z, x=x, y=y)
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    return Image.open(BytesIO(urllib.request.urlopen(req, timeout=60).read())).convert("RGB")


def local_ll(x, z):
    return LON0 + x / MPLON, LAT0 - z / MPLAT

def main():
    corners = [local_ll(x, z) for x in (-SPAN / 2, SPAN / 2) for z in (-SPAN / 2, SPAN / 2)]
    xs, ys = zip(*[mercator(lon, lat, Z) for lon, lat in corners])
    x0, y0, x1, y1 = min(xs), min(ys), max(xs), max(ys)
    tx0, ty0 = int(math.floor(x0)), int(math.floor(y0))
    tx1, ty1 = int(math.ceil(x1)), int(math.ceil(y1))
    cols, rows = tx1 - tx0, ty1 - ty0
    mosaic = Image.new("RGB", (cols * 256, rows * 256))
    print(f"EOX s2cloudless z={Z} tiles {tx0}:{tx1} x {ty0}:{ty1}")
    for ty in range(ty0, ty1):
        for tx in range(tx0, tx1):
            mosaic.paste(fetch(tx, ty), ((tx - tx0) * 256, (ty - ty0) * 256))
            print(" ", tx, ty)
    out = Image.new("RGB", (SIZE, SIZE))
    pix = out.load()
    src = mosaic.load()
    mw, mh = mosaic.size
    for j in range(SIZE):
        for i in range(SIZE):
            x = (i / SIZE - 0.5) * SPAN
            z = (j / SIZE - 0.5) * SPAN
            lon = LON0 + x / MPLON
            lat = LAT0 - z / MPLAT
            mx, my = mercator(lon, lat, Z)
            px = (mx - tx0) * 256
            py = (my - ty0) * 256
            ix = min(mw - 1, max(0, int(px)))
            iy = min(mh - 1, max(0, int(py)))
            pix[i, j] = src[ix, iy]
    OUT.parent.mkdir(exist_ok=True)
    out.save(OUT, "JPEG", quality=82, optimize=True)
    print("wrote", OUT, OUT.stat().st_size)


if __name__ == "__main__":
    main()
