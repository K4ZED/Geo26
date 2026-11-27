"""Menyiapkan data untuk website dashboard (website/data/).

Membaca hasil notebook 02 (folder dashboard/ dan raster data/klasifikasi_s2_*.tif) lalu menulis:
  data/data.js            : statistik, batas wilayah (GeoJSON), dan grid 200 m untuk pencarian lokasi
  data/peta_<tahun>.png   : peta klasifikasi akhir per tahun (EPSG:3857, 40 m) untuk overlay
Jalankan dari folder proyek setelah notebook 02:  .venv/Scripts/python.exe website/siapkan_data.py
"""
import base64
import glob
import json
import os

import geopandas as gpd
import numpy as np
import pandas as pd
import rasterio
from PIL import Image
from rasterio.features import rasterize
from rasterio.merge import merge
from rasterio.warp import calculate_default_transform, reproject, Resampling, transform_bounds

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DASH = os.path.join(ROOT, 'dashboard')
DATA = os.path.join(ROOT, 'data')
OUT = os.path.join(ROOT, 'website', 'data')
os.makedirs(OUT, exist_ok=True)

ring = json.load(open(os.path.join(DASH, 'ringkasan.json'), encoding='utf-8'))
KELAS, WARNA, TAHUN, KAB = ring['kelas'], ring['warna'], ring['tahun'], ring['kabupaten']
# Palet tampilan website: diturunkan dari warna lahan sebenarnya (air sungai, padi menguning, tanah tegalan, kanopi, atap genteng).
WARNA =['#3d7fb8', '#e0b43a', '#b88a57', '#2f6a44', '#b04a3c']
CRS = 'EPSG:32749'
SEL = 200  # ukuran sel grid pencarian (m)


def tabel(nama):
    df = pd.read_csv(os.path.join(DASH, nama))
    return json.loads(df.to_json(orient='records', force_ascii=False))


def b64(arr):
    return base64.b64encode(np.ascontiguousarray(arr).tobytes()).decode('ascii')


# ---------- batas wilayah
kab = gpd.read_file(os.path.join(DATA, 'batas_kabupaten.geojson')).to_crs(CRS)
kec = gpd.read_file(os.path.join(DATA, 'batas_kecamatan.geojson')).to_crs(CRS)
kec = kec.sort_values(['Kabupaten', 'Kecamatan']).reset_index(drop=True)
kec['id'] = np.arange(1, len(kec) + 1)


def geojson(gdf, cols, tol):
    g = gdf[cols + ['geometry']].copy()
    g['geometry'] = g.geometry.simplify(tol)
    js = json.loads(g.to_crs('EPSG:4326').to_json())
    for f in js['features']:  # bulatkan koordinat (5 desimal = sekitar 1 m)
        def rnd(c):
            return [rnd(x) for x in c] if isinstance(c[0], list) else [round(c[0], 5), round(c[1], 5)]
        f['geometry']['coordinates'] = rnd(f['geometry']['coordinates'])
        f.pop('id', None)
    return js


geo_kab = geojson(kab.rename(columns={'ADM2_NAME': 'nama'}), ['nama'], 30)
geo_kec = geojson(kec.rename(columns={'Kecamatan': 'nama', 'Kabupaten': 'kab'}), ['id', 'nama', 'kab'], 25)

# ---------- grid 200 m: kelas dominan dan persen sawah per tahun, kabupaten dan kecamatan
peta = {(k, t): os.path.join(DATA, f'klasifikasi_s2_{k}_{t}.tif') for k in KAB for t in TAHUN}
bnd = []
for p in peta.values():
    with rasterio.open(p) as s:
        bnd.append(s.bounds)
X0 = np.floor(min(b.left for b in bnd) / SEL) * SEL
X1 = np.ceil(max(b.right for b in bnd) / SEL) * SEL
Y1 = np.ceil(max(b.top for b in bnd) / SEL) * SEL
Y0 = np.floor(min(b.bottom for b in bnd) / SEL) * SEL
NX, NY = int((X1 - X0) / SEL), int((Y1 - Y0) / SEL)
gtr = rasterio.transform.from_origin(X0, Y1, SEL, SEL)

g_kec = rasterize(zip(kec.geometry, kec.id), out_shape=(NY, NX), transform=gtr, fill=0, dtype='uint8')
g_kab = rasterize(zip(kab.geometry, range(1, len(kab) + 1)), out_shape=(NY, NX), transform=gtr, fill=0, dtype='uint8')
nama_kab = list(kab.ADM2_NAME)

grid_cls, grid_saw = {}, {}
for t in TAHUN:
    cnt = np.zeros((NY * NX, 5), dtype='int32')
    for k in KAB:
        with rasterio.open(peta[(k, t)]) as s:
            mp = s.read(1); tr = s.transform
        r, c = np.nonzero(mp != 255)
        x = tr.c + (c + 0.5) * tr.a
        y = tr.f + (r + 0.5) * tr.e
        ix = ((x - X0) // SEL).astype(int)
        iy = ((Y1 - y) // SEL).astype(int)
        idx = iy * NX + ix
        for kl in range(5):
            m = mp[r, c] == kl
            cnt[:, kl] += np.bincount(idx[m], minlength=NY * NX)
        del mp, r, c, x, y
    n = cnt.sum(1)
    cls = np.where(n >= 10, cnt.argmax(1), 255).astype('uint8')
    saw = np.where(n >= 10, np.round(100 * cnt[:, 1] / np.maximum(n, 1)), 255).astype('uint8')
    grid_cls[str(t)] = b64(cls)
    grid_saw[str(t)] = b64(saw)
    print(f'grid {t}: {int((n >= 10).sum()):,} sel 200 m terisi')

# ---------- overlay peta klasifikasi per tahun (gabungan 3 kabupaten, EPSG:3857, 40 m)
overlay = []
lut = np.zeros((256, 4), dtype='uint8')
for i, h in enumerate(WARNA):
    lut[i] = [int(h[1:3], 16), int(h[3:5], 16), int(h[5:7], 16), 230]
for t in TAHUN:
    src = [rasterio.open(peta[(k, t)]) for k in KAB]
    arr, tr = merge(src, nodata=255)
    [s.close() for s in src]
    arr = arr[0]
    h, w = arr.shape
    left, top = tr.c, tr.f
    right, bottom = left + w * tr.a, top + h * tr.e
    dtr, dw, dh = calculate_default_transform(CRS, 'EPSG:3857', w, h, left, bottom, right, top, resolution=40)
    dst = np.full((dh, dw), 255, dtype='uint8')
    reproject(arr, dst, src_transform=tr, src_crs=CRS, src_nodata=255, dst_transform=dtr, dst_crs='EPSG:3857',
              dst_nodata=255, resampling=Resampling.mode)
    Image.fromarray(lut[dst], 'RGBA').save(os.path.join(OUT, f'peta_{t}.png'), optimize=True)
    b = transform_bounds('EPSG:3857', 'EPSG:4326', dtr.c, dtr.f + dh * dtr.e, dtr.c + dw * dtr.a, dtr.f)
    overlay.append({'tahun': t, 'png': f'data/peta_{t}.png', 'bounds': [[round(b[1], 6), round(b[0], 6)], [round(b[3], 6), round(b[2], 6)]]})
    print(f'overlay {t}: {dw}x{dh} px')

data = {
    'dibuat': ring['dibuat'], 'kelas': KELAS, 'warna': WARNA, 'tahun': TAHUN, 'kabupaten': KAB,
    'ringkasan': ring,
    'luas_kelas': tabel('luas_kelas.csv'),
    'validasi_bps': tabel('validasi_bps.csv'),
    'perubahan_lahan': tabel('perubahan_lahan.csv'),
    'akurasi_model': tabel('akurasi_model.csv'),
    'akurasi_per_kelas': tabel('akurasi_per_kelas.csv'),
    'confusion_matrix': tabel('confusion_matrix.csv'),
    'moran_lisa': tabel('moran_lisa.csv'),
    'ringkasan_kecamatan': tabel('ringkasan_kecamatan.csv'),
    'luas_kecamatan': tabel('luas_kecamatan.csv'),
    'referensi_bps': tabel('referensi_bps.csv'),
    'kecamatan': [{'id': int(r.id), 'nama': r.Kecamatan, 'kab': r.Kabupaten} for r in kec.itertuples()],
    'geo_kab': geo_kab, 'geo_kec': geo_kec,
    'grid': {'crs': CRS, 'x0': X0, 'y1': Y1, 'sel': SEL, 'nx': NX, 'ny': NY, 'nama_kab': nama_kab,
             'kab': b64(g_kab), 'kec': b64(g_kec), 'kelas': grid_cls, 'sawah': grid_saw},
    'overlay': overlay,
}
js = 'window.SAWAH = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n'
open(os.path.join(OUT, 'data.js'), 'w', encoding='utf-8').write(js)
print('data.js', round(len(js) / 1e6, 2), 'MB;', len(kec), 'kecamatan; grid', NX, 'x', NY)
