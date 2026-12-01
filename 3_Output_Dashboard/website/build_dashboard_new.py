import json
import os
import shutil
import pandas as pd

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
DASH_CSV = os.path.join(ROOT, '3_Output_Dashboard', 'data_dashboard')
WEB_DIR = os.path.join(ROOT, '3_Output_Dashboard', 'website')
DOCS_DIR = os.path.join(ROOT, 'docs')

def baca_csv(nama):
    path = os.path.join(DASH_CSV, nama)
    df = pd.read_csv(path)
    return json.loads(df.to_json(orient='records', force_ascii=False))

def main():
    data_js_path = os.path.join(WEB_DIR, 'data', 'data.js')
    with open(data_js_path, 'r', encoding='utf-8') as f:
        raw = f.read().strip()

    # Ekstrak JSON dari window.SAWAH = {...};
    prefix = 'window.SAWAH = '
    if raw.startswith(prefix):
        raw = raw[len(prefix):]
    if raw.endswith(';'):
        raw = raw[:-1]

    data = json.loads(raw)

    # Suntikkan 4 dataset baru hasil Tahap 2
    data['fokus_sawah_terbangun'] = baca_csv('fokus_sawah_terbangun.csv')
    data['faktor_penyusutan'] = baca_csv('faktor_penyusutan.csv')
    data['spillover_spasial'] = baca_csv('spillover_spasial.csv')
    data['proyeksi_sawah'] = baca_csv('proyeksi_sawah_2026_2030.csv')
    data['referensi_bps'] = baca_csv('referensi_bps.csv')
    data['kualitas_citra'] = baca_csv('kualitas_s2_multitahun.csv')
    data['quality_gate'] = baca_csv('quality_gate_s2.csv')

    # Grid 1 km untuk halaman Analisis Spasial (Moran's I dan LISA)
    grid = json.load(open(os.path.join(DASH_CSV, 'grid_sawah_1km.geojson'), encoding='utf-8'))['features']
    kab = ['Boyolali', 'Klaten', 'Sukoharjo']; kode = {'Tidak signifikan': 0, 'HH': 1, 'LL': 2, 'LH': 3, 'HL': 4}
    sel = {}
    for f in grid:
        p = f['properties']; c = sel.setdefault((p['gx'], p['gy']), {'kab': kab.index(p['kabupaten']), 'lintas': int(bool(p['lintas_kab'])), 'pct': {}, 'lisa': {}})
        c['pct'][p['tahun']] = round(p['pct_sawah'], 1); c['lisa'][p['tahun']] = kode[p['lisa']]
    ks = sorted(sel); th = sorted({t for c in sel.values() for t in c['pct']})
    data['grid_lisa'] = {'kode_lisa': list(kode), 'kabupaten': kab, 'sel_m': 1000, 'gx': [k[0] for k in ks], 'gy': [k[1] for k in ks],
                         'kab': [sel[k]['kab'] for k in ks], 'lintas': [sel[k]['lintas'] for k in ks],
                         'pct': {str(t): [sel[k]['pct'][t] for k in ks] for t in th}, 'lisa': {str(t): ''.join(str(sel[k]['lisa'][t]) for k in ks) for t in th}}

    js_out = 'window.SAWAH = ' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n'
    with open(data_js_path, 'w', encoding='utf-8') as f:
        f.write(js_out)

    # Salin ke docs/data/data.js untuk GitHub Pages
    os.makedirs(os.path.join(DOCS_DIR, 'data'), exist_ok=True)
    shutil.copyfile(data_js_path, os.path.join(DOCS_DIR, 'data', 'data.js'))
    print(f"Berhasil menyuntikkan 4 tabel analisis baru ke data.js ({round(len(js_out)/1e6, 2)} MB) dan menyinkronkan ke docs/.")

if __name__ == '__main__':
    main()