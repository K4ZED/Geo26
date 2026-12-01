"""Statistik spasial tambahan untuk halaman Analisis Spasial dashboard.

1. Hotspot Getis-Ord Gi* pada grid 1 km (persen sawah) per tahun.
2. Moran's I global dan LISA tingkat kecamatan untuk 4 variabel:
   persen sawah, kepadatan penduduk BPS, tambahan lahan terbangun 2023-2025, proyeksi susut sawah 2025-2030.
3. Moran bivariat: kepadatan penduduk vs proyeksi susut di kecamatan tetangga.

Hasil disimpan ke data_dashboard/spasial_kecamatan.csv, data_dashboard/hotspot_gi_grid.csv,
data_dashboard/moran_variabel.csv, lalu disuntikkan ke data/data.js (kunci 'spasial') dan docs/data/data.js.
Jalankan: python 3_Output_Dashboard/website/hitung_spasial.py
"""
import json
import os
import shutil

import geopandas as gpd
import numpy as np
import pandas as pd
from esda.getisord import G_Local
from esda.moran import Moran, Moran_BV, Moran_Local
from libpysal.weights import Queen
from shapely.geometry import box

SEED = 42
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DASH = os.path.join(ROOT, '3_Output_Dashboard', 'data_dashboard')
WEB = os.path.join(ROOT, '3_Output_Dashboard', 'website')
DOCS = os.path.join(ROOT, 'docs')
DATA_JS = os.path.join(WEB, 'data', 'data.js')
TIPE = {1: 'HH', 2: 'LH', 3: 'LL', 4: 'HL'}


def baca_datajs():
    raw = open(DATA_JS, encoding='utf-8').read().strip()
    return json.loads(raw[len('window.SAWAH = '):].rstrip(';'))


def kelas_gi(z, p):
    if p < 0.01: tingkat = 99
    elif p < 0.05: tingkat = 95
    elif p < 0.10: tingkat = 90
    else: return 'Tidak signifikan'
    return f"{'Hotspot' if z > 0 else 'Coldspot'} {tingkat}%"


def main():
    d = baca_datajs()

    # ---------- 1. Gi* grid 1 km
    grid = gpd.read_file(os.path.join(DASH, 'grid_sawah_1km.geojson')).to_crs('EPSG:32749')
    rows_gi = []
    for t, g in grid.groupby('tahun'):
        g = g.sort_values(['gx', 'gy']).reset_index(drop=True)
        g['geometry'] = [box(x * 1000, y * 1000, (x + 1) * 1000, (y + 1) * 1000) for x, y in zip(g.gx, g.gy)]
        w = Queen.from_dataframe(g, use_index=False)
        gi = G_Local(g['pct_sawah'].values, w, star=True, permutations=999, seed=SEED)
        for i, r in g.iterrows():
            rows_gi.append({'tahun': int(t), 'gx': int(r.gx), 'gy': int(r.gy), 'kabupaten': r.kabupaten,
                            'pct_sawah': r.pct_sawah, 'gi_z': round(float(gi.Zs[i]), 3), 'gi_p': round(float(gi.p_sim[i]), 4),
                            'gi_kelas': kelas_gi(gi.Zs[i], gi.p_sim[i])})
    gi_df = pd.DataFrame(rows_gi)
    gi_df.to_csv(os.path.join(DASH, 'hotspot_gi_grid.csv'), index=False)
    print('Gi*:', gi_df[gi_df.tahun == gi_df.tahun.max()].gi_kelas.value_counts().to_dict())

    # ---------- 2. kecamatan
    kec = gpd.GeoDataFrame.from_features(d['geo_kec']['features'], crs='EPSG:4326').to_crs('EPSG:32749')
    kec = kec.rename(columns={'nama': 'kecamatan', 'kab': 'kabupaten'})[['kabupaten', 'kecamatan', 'geometry']]
    kec = kec.sort_values(['kabupaten', 'kecamatan']).reset_index(drop=True)
    t_akhir = 2025
    rk = pd.DataFrame(d['ringkasan_kecamatan'])
    rk = rk[rk.Tahun == t_akhir][['Kabupaten', 'Kecamatan', 'Persen Sawah (%)', 'Sawah (ha)']]
    rk.columns = ['kabupaten', 'kecamatan', 'persen_sawah', 'sawah_ha']
    fk = pd.DataFrame(d['fokus_sawah_terbangun'])
    pdd = fk[fk.tahun == t_akhir][['kabupaten', 'kecamatan', 'kepadatan_penduduk_km2']]
    bangun = fk.pivot_table(index=['kabupaten', 'kecamatan'], columns='tahun', values='luas_terbangun_ha').reset_index()
    bangun['tambah_terbangun_ha'] = bangun[2025] - bangun[2023]
    pr = pd.DataFrame(d['proyeksi_sawah'])
    pv = pr.pivot_table(index=['kabupaten', 'kecamatan'], columns='tahun', values='proyeksi_sawah_ha').reset_index()
    pv['susut_2030_ha'] = pv[2025] - pv[2030]
    df = (kec.merge(rk, on=['kabupaten', 'kecamatan'], how='left')
             .merge(pdd, on=['kabupaten', 'kecamatan'], how='left')
             .merge(bangun[['kabupaten', 'kecamatan', 'tambah_terbangun_ha']], on=['kabupaten', 'kecamatan'], how='left')
             .merge(pv[['kabupaten', 'kecamatan', 'susut_2030_ha']], on=['kabupaten', 'kecamatan'], how='left'))
    hilang = df[['persen_sawah', 'kepadatan_penduduk_km2', 'tambah_terbangun_ha', 'susut_2030_ha']].isna().sum()
    print('data kosong per variabel:', hilang.to_dict())
    df = df.fillna(0)
    w = Queen.from_dataframe(df, use_index=False)
    w.transform = 'r'
    VAR = [('persen_sawah', 'Persen sawah 2025', '%'), ('kepadatan_penduduk_km2', 'Kepadatan penduduk 2025', 'jiwa/km²'),
           ('tambah_terbangun_ha', 'Tambahan lahan terbangun 2023–2025', 'ha'), ('susut_2030_ha', 'Proyeksi susut sawah 2025–2030', 'ha')]
    hasil_var, out_kec = [], df[['kabupaten', 'kecamatan']].copy()
    for kode, nama, sat in VAR:
        y = df[kode].values.astype(float)
        mi = Moran(y, w, permutations=999)
        lisa = Moran_Local(y, w, permutations=999, seed=SEED)
        kls = np.where(lisa.p_sim < 0.05, pd.Series(lisa.q).map(TIPE).values, 'Tidak signifikan')
        out_kec[kode] = y; out_kec[f'lisa_{kode}'] = kls
        hasil_var.append({'kode': kode, 'nama': nama, 'satuan': sat, 'moran_i': round(float(mi.I), 4), 'p_value': round(float(mi.p_sim), 4),
                          'z': round(float(mi.z_sim), 3), 'jumlah_hh': int((kls == 'HH').sum()), 'jumlah_ll': int((kls == 'LL').sum())})
        print(f'{nama}: I={mi.I:.3f} p={mi.p_sim:.3f}')
    bv = Moran_BV(df['kepadatan_penduduk_km2'].values, df['susut_2030_ha'].values, w, permutations=999)
    bv2 = Moran_BV(df['tambah_terbangun_ha'].values, df['susut_2030_ha'].values, w, permutations=999)
    print(f'Moran bivariat kepadatan->susut: I={bv.I:.3f} p={bv.p_sim:.3f}; terbangun->susut I={bv2.I:.3f} p={bv2.p_sim:.3f}')
    out_kec['jumlah_tetangga'] = [w.cardinalities[i] for i in range(len(df))]
    out_kec.to_csv(os.path.join(DASH, 'spasial_kecamatan.csv'), index=False)
    mv = pd.DataFrame(hasil_var)
    mv.to_csv(os.path.join(DASH, 'moran_variabel.csv'), index=False)

    # ---------- 3. simpan ke data.js
    akhir = gi_df[gi_df.tahun == t_akhir].set_index(['gx', 'gy'])
    gl = d.get('grid_lisa')
    kode_gi = ['Tidak signifikan', 'Hotspot 99%', 'Hotspot 95%', 'Hotspot 90%', 'Coldspot 90%', 'Coldspot 95%', 'Coldspot 99%']
    gi_kode = {}
    for t, g in gi_df.groupby('tahun'):
        m = g.set_index(['gx', 'gy']).gi_kelas
        gi_kode[str(t)] = ''.join(str(kode_gi.index(m[(x, y)])) for x, y in zip(gl['gx'], gl['gy']))
    d['spasial'] = {
        'kode_gi': kode_gi, 'gi': gi_kode,
        'kecamatan': [{'kab': r.kabupaten, 'kec': r.kecamatan, **{k: (float(r[k]) if not k.startswith('lisa_') else r[k]) for k in out_kec.columns if k not in ('kabupaten', 'kecamatan')}} for _, r in out_kec.iterrows()],
        'variabel': hasil_var,
        'bivariat': [{'x': 'Kepadatan penduduk', 'y': 'Proyeksi susut di tetangga', 'moran_i': round(float(bv.I), 4), 'p_value': round(float(bv.p_sim), 4)},
                     {'x': 'Tambahan lahan terbangun', 'y': 'Proyeksi susut di tetangga', 'moran_i': round(float(bv2.I), 4), 'p_value': round(float(bv2.p_sim), 4)}],
        'bobot': {'jenis': 'Queen contiguity', 'rata_tetangga': round(float(np.mean(list(w.cardinalities.values()))), 2)},
    }
    js = 'window.SAWAH = ' + json.dumps(d, ensure_ascii=False, separators=(',', ':')) + ';\n'
    open(DATA_JS, 'w', encoding='utf-8').write(js)
    os.makedirs(os.path.join(DOCS, 'data'), exist_ok=True)
    shutil.copyfile(DATA_JS, os.path.join(DOCS, 'data', 'data.js'))
    print(f'data.js {len(js) / 1e6:.2f} MB')


if __name__ == '__main__':
    main()
