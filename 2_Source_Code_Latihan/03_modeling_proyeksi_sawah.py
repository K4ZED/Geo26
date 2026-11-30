import os
import glob
import json
import warnings
import numpy as np
import pandas as pd
import geopandas as gpd
import rasterio
from rasterio.mask import mask
from scipy import stats
from sklearn.ensemble import RandomForestRegressor
from sklearn.preprocessing import StandardScaler

warnings.filterwarnings('ignore')

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DIR_DASHBOARD = os.path.join(ROOT, '3_Output_Dashboard', 'data_dashboard')
DIR_LATIHAN = os.path.join(ROOT, '2_Source_Code_Latihan')
DIR_DATA = os.path.join(ROOT, 'data')
DATA_JS_PATH = os.path.join(ROOT, '3_Output_Dashboard', 'website', 'data', 'data.js')


def muat_gdf_kecamatan_dari_datajs():
    """Membaca GeoJSON batas kecamatan (geo_kec) yang sudah tertanam di dalam data.js."""
    if not os.path.exists(DATA_JS_PATH):
        return None
    with open(DATA_JS_PATH, 'r', encoding='utf-8') as f:
        raw = f.read().strip()
    if raw.startswith('window.SAWAH = '):
        raw = raw[len('window.SAWAH = '):]
    if raw.endswith(';'):
        raw = raw[:-1]
    d = json.loads(raw)
    if 'geo_kec' not in d:
        return None

    gdf = gpd.GeoDataFrame.from_features(d['geo_kec']['features'], crs='EPSG:4326').to_crs('EPSG:32749')
    gdf['kabupaten'] = gdf['kab'].astype(str).str.strip().str.title()
    gdf['kecamatan'] = gdf['nama'].astype(str).str.strip().str.title()
    return gdf[['kabupaten', 'kecamatan', 'geometry']]


def ekstrak_zonal_gee_47band(gdf_kec):
    """
    Membaca 5 band faktor pendorong baru (band ke-43 s.d. 47: pop_dens, ghsl_built,
    dist_built, ntl, ndbi_year) dari GeoTIFF GEE 47-band di folder data/.
    """
    tif_files = sorted(glob.glob(os.path.join(DIR_DATA, 'fitur_s2_*_202*.tif')))
    if not tif_files or gdf_kec is None or gdf_kec.empty:
        return None

    with rasterio.open(tif_files[0]) as src:
        if src.count < 47:
            print(f"Info: GeoTIFF lokal masih {src.count} band (bukan 47 band baru); melewati ekstraksi zonal raster.")
            return None

    print(f"Mengekstrak 5 band faktor pendorong dari {len(tif_files)} file GeoTIFF 47-band GEE menggunakan poligon geo_kec...")
    zonal_rows = []
    band_map = {
        43: 'gee_pop_dens',
        44: 'gee_ghsl_built',
        45: 'gee_dist_built_m',
        46: 'gee_ntl',
        47: 'gee_ndbi_year'
    }

    for tif_path in tif_files:
        fname = os.path.basename(tif_path).replace('.tif', '')
        parts = fname.split('_')
        if len(parts) < 4:
            continue
        kab_nama = parts[2].title()
        tahun_val = int(parts[3])

        sub_kec = gdf_kec[gdf_kec['kabupaten'] == kab_nama]
        if sub_kec.empty:
            continue

        with rasterio.open(tif_path) as src:
            for _, row in sub_kec.iterrows():
                try:
                    out_img, _ = mask(src, [row.geometry], crop=True, nodata=-9999)
                    rec = {'kabupaten': kab_nama, 'kecamatan': row['kecamatan'], 'tahun': tahun_val}
                    for b_idx, col_name in band_map.items():
                        arr = out_img[b_idx - 1]
                        valid = arr[(arr != -9999) & np.isfinite(arr)]
                        rec[col_name] = round(float(np.mean(valid)), 4) if len(valid) > 0 else np.nan
                    zonal_rows.append(rec)
                except Exception:
                    continue

    return pd.DataFrame(zonal_rows) if zonal_rows else None


def load_and_harmonize():
    df_luas = pd.read_csv(os.path.join(DIR_DASHBOARD, 'luas_kecamatan.csv'))
    df_pop = pd.read_csv(os.path.join(DIR_LATIHAN, 'bps_penduduk_kecamatan.csv'))

    df_luas.columns = [c.strip().lower() for c in df_luas.columns]
    df_pop.columns = [c.strip().lower() for c in df_pop.columns]

    df_luas['kabupaten'] = df_luas['kabupaten'].astype(str).str.strip().str.title()
    df_luas['kecamatan'] = df_luas['kecamatan'].astype(str).str.strip().str.title()
    df_luas['tahun'] = df_luas['tahun'].astype(int)

    df_luas['kelas_norm'] = df_luas['kelas'].astype(str).str.strip().str.lower().str.replace(' ', '_')
    df_piv = df_luas.pivot_table(
        index=['kabupaten', 'kecamatan', 'tahun'],
        columns='kelas_norm',
        values='luas (ha)',
        aggfunc='sum'
    ).reset_index()

    df_core = df_piv[['kabupaten', 'kecamatan', 'tahun', 'sawah', 'lahan_terbangun']].rename(
        columns={'sawah': 'luas_sawah_ha', 'lahan_terbangun': 'luas_terbangun_ha'}
    )

    df_pop['kabupaten'] = df_pop['kabupaten'].astype(str).str.strip().str.title()
    df_pop['kecamatan'] = df_pop['kecamatan'].astype(str).str.strip().str.title()
    df_pop['tahun'] = df_pop['tahun'].astype(int)

    df = df_core.merge(df_pop, on=['kabupaten', 'kecamatan', 'tahun'], how='inner')

    gdf_kec = muat_gdf_kecamatan_dari_datajs()
    df_gee = ekstrak_zonal_gee_47band(gdf_kec)
    if df_gee is not None and not df_gee.empty:
        df = df.merge(df_gee, on=['kabupaten', 'kecamatan', 'tahun'], how='left')

    df = df.sort_values(['kabupaten', 'kecamatan', 'tahun']).reset_index(drop=True)

    df['perubahan_sawah_ha'] = df.groupby(['kabupaten', 'kecamatan'])['luas_sawah_ha'].diff()
    df['penyusutan_sawah_ha'] = -df['perubahan_sawah_ha']
    df['tambahan_terbangun_ha'] = df.groupby(['kabupaten', 'kecamatan'])['luas_terbangun_ha'].diff()
    df['tambahan_kepadatan'] = df.groupby(['kabupaten', 'kecamatan'])['kepadatan_penduduk_km2'].diff()
    df['rasio_terbangun_sawah'] = (df['luas_terbangun_ha'] / df['luas_sawah_ha'].replace(0, np.nan)).round(4)

    return df


def build_spatial_weights_and_spillover(df):
    gdf_kec_raw = muat_gdf_kecamatan_dari_datajs()
    kec_unik = df[['kabupaten', 'kecamatan']].drop_duplicates().sort_values(['kabupaten', 'kecamatan']).reset_index(drop=True)

    if gdf_kec_raw is not None:
        print("Membangun matriks ketetanggaan spasial langsung dari poligon geo_kec (data.js)...")
        gdf_kec = kec_unik.merge(gdf_kec_raw, on=['kabupaten', 'kecamatan'], how='left')
        gdf_kec = gpd.GeoDataFrame(gdf_kec, geometry='geometry', crs='EPSG:32749')

        n = len(gdf_kec)
        W = np.zeros((n, n))
        for i in range(n):
            if gdf_kec.geometry.iloc[i] is None or gdf_kec.geometry.iloc[i].is_empty:
                continue
            geom_i = gdf_kec.geometry.iloc[i].buffer(250)
            for j in range(n):
                if i != j and gdf_kec.geometry.iloc[j] is not None and geom_i.intersects(gdf_kec.geometry.iloc[j]):
                    W[i, j] = 1.0
    else:
        raise FileNotFoundError("data.js tidak ditemukan untuk membaca poligon kecamatan.")

    row_sums = W.sum(axis=1, keepdims=True)
    W_std = np.divide(W, row_sums, out=np.zeros_like(W), where=row_sums != 0)

    lag_records = []
    for thn, grp in df.groupby('tahun'):
        merged = kec_unik.merge(grp, on=['kabupaten', 'kecamatan'], how='left').fillna(0)
        w_pop_dens = W_std @ merged['kepadatan_penduduk_km2'].values
        w_built_ha = W_std @ merged['luas_terbangun_ha'].values
        w_sawah_loss = W_std @ merged['penyusutan_sawah_ha'].fillna(0).values

        for idx, r in merged.iterrows():
            neighbors = merged.loc[W[idx] > 0, 'kabupaten'].unique().tolist()
            cross_border = sorted([k for k in neighbors if k != r['kabupaten']])
            lag_records.append({
                'kabupaten': r['kabupaten'],
                'kecamatan': r['kecamatan'],
                'tahun': int(thn),
                'lag_kepadatan_tetangga': round(float(w_pop_dens[idx]), 2),
                'lag_terbangun_tetangga_ha': round(float(w_built_ha[idx]), 2),
                'lag_penyusutan_tetangga_ha': round(float(w_sawah_loss[idx]), 2),
                'berbatasan_lintas_kabupaten': ', '.join(cross_border) if cross_border else 'Internal Kabupaten'
            })

    df_lag = pd.DataFrame(lag_records)
    df_full = df.merge(df_lag, on=['kabupaten', 'kecamatan', 'tahun'], how='left')

    spillover_summary = []
    for kab_asal in ['Boyolali', 'Klaten', 'Sukoharjo']:
        sub = df_full[(df_full['kabupaten'] == kab_asal) & (df_full['tahun'] > 2023)].copy()
        corr_own_pop = sub['penyusutan_sawah_ha'].corr(sub['kepadatan_penduduk_km2'])
        corr_neigh_pop = sub['penyusutan_sawah_ha'].corr(sub['lag_kepadatan_tetangga'])
        corr_neigh_built = sub['penyusutan_sawah_ha'].corr(sub['lag_terbangun_tetangga_ha'])

        sub_border = sub[sub['berbatasan_lintas_kabupaten'] != 'Internal Kabupaten']
        rerata_susut_perbatasan = sub_border['penyusutan_sawah_ha'].mean() if len(sub_border) > 0 else 0
        rerata_susut_internal = sub[sub['berbatasan_lintas_kabupaten'] == 'Internal Kabupaten']['penyusutan_sawah_ha'].mean()

        spillover_summary.append({
            'kabupaten_terdampak': kab_asal,
            'korelasi_kepadatan_lokal': round(float(corr_own_pop) if pd.notna(corr_own_pop) else 0.0, 4),
            'korelasi_kepadatan_tetangga_W': round(float(corr_neigh_pop) if pd.notna(corr_neigh_pop) else 0.0, 4),
            'korelasi_bangunan_tetangga_W': round(float(corr_neigh_built) if pd.notna(corr_neigh_built) else 0.0, 4),
            'rerata_susut_kec_perbatasan_ha_thn': round(float(rerata_susut_perbatasan), 2),
            'rerata_susut_kec_internal_ha_thn': round(float(rerata_susut_internal) if pd.notna(rerata_susut_internal) else 0.0, 2)
        })

    return df_full, pd.DataFrame(spillover_summary)