import os
import shutil
import pandas as pd

PATH_BPS_KAB_LATIHAN = os.path.join('2_Source_Code_Latihan', 'referensi_bps.csv')
PATH_BPS_KAB_DASHBOARD = os.path.join('3_Output_Dashboard', 'data_dashboard', 'referensi_bps.csv')
PATH_BPS_KEC_LATIHAN = os.path.join('2_Source_Code_Latihan', 'bps_penduduk_kecamatan.csv')
PATH_BPS_KEC_DASHBOARD = os.path.join('3_Output_Dashboard', 'data_dashboard', 'bps_penduduk_kecamatan.csv')

def main():
    if not os.path.exists(PATH_BPS_KEC_LATIHAN):
        raise FileNotFoundError(f"File tidak ditemukan: {PATH_BPS_KEC_LATIHAN}")

    df_kec = pd.read_csv(PATH_BPS_KEC_LATIHAN)
    df_kec['kabupaten'] = df_kec['kabupaten'].str.strip().str.title()
    df_kec['kecamatan'] = df_kec['kecamatan'].str.strip().str.title()
    df_kec['tahun'] = df_kec['tahun'].astype(int)
    df_kec['kepadatan_penduduk_km2'] = (
        df_kec['jumlah_penduduk_jiwa'] / df_kec['luas_wilayah_km2']
    ).round(2)

    df_kec.to_csv(PATH_BPS_KEC_LATIHAN, index=False)
    if os.path.exists(os.path.dirname(PATH_BPS_KEC_DASHBOARD)):
        shutil.copyfile(PATH_BPS_KEC_LATIHAN, PATH_BPS_KEC_DASHBOARD)

    df_ref = pd.read_csv(PATH_BPS_KAB_LATIHAN)
    df_ref = df_ref[~df_ref['variabel'].isin(['jumlah_penduduk', 'kepadatan_penduduk'])].copy()

    agg_kab = df_kec.groupby(['kabupaten', 'tahun'], as_index=False).agg(
        total_penduduk=('jumlah_penduduk_jiwa', 'sum'),
        total_luas=('luas_wilayah_km2', 'sum')
    )
    agg_kab['kepadatan'] = (agg_kab['total_penduduk'] / agg_kab['total_luas']).round(2)

    rows_baru = []
    for _, row in agg_kab.iterrows():
        kab = row['kabupaten']
        thn = int(row['tahun'])
        slug = kab.lower()
        url_bps = f"https://{slug}kab.bps.go.id"
        sumber_bps = f"BPS Kabupaten {kab} Dalam Angka {thn + 1}"

        rows_baru.append({
            'kabupaten': kab,
            'tahun': thn,
            'variabel': 'jumlah_penduduk',
            'nilai': int(row['total_penduduk']),
            'satuan': 'jiwa',
            'sumber': sumber_bps,
            'url': url_bps,
            'catatan': 'Agregasi penduduk tingkat kecamatan BPS'
        })
        rows_baru.append({
            'kabupaten': kab,
            'tahun': thn,
            'variabel': 'kepadatan_penduduk',
            'nilai': float(row['kepadatan']),
            'satuan': 'jiwa/km2',
            'sumber': sumber_bps,
            'url': url_bps,
            'catatan': 'Rasio total penduduk terhadap luas wilayah administratif'
        })

    df_ref_updated = pd.concat([df_ref, pd.DataFrame(rows_baru)], ignore_index=True)
    df_ref_updated.to_csv(PATH_BPS_KAB_LATIHAN, index=False)
    if os.path.exists(os.path.dirname(PATH_BPS_KAB_DASHBOARD)):
        df_ref_updated.to_csv(PATH_BPS_KAB_DASHBOARD, index=False)

    print("Berhasil menormalisasi bps_penduduk_kecamatan.csv dan memperbarui referensi_bps.csv!")
    print("\nRingkasan agregat kabupaten yang ditambahkan:")
    print(pd.DataFrame(rows_baru).head(6).to_string(index=False))

if __name__ == '__main__':
    main()