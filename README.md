# Pemetaan Sawah Boyolali, Klaten, dan Sukoharjo 2023-2025 dari Citra Sentinel-2

Mining data citra satelit untuk memetakan lima kelas tutupan lahan (Air, Sawah, Tegalan/ladang, Vegetasi pohon, Lahan terbangun) di tiga kabupaten Soloraya, lalu menampilkannya dalam dashboard website interaktif.

## Hasil utama (tahun tanam 2025)

| Kabupaten | Sawah model (ha) | Sawah BPS terbaru (ha) | Selisih | Status |
|---|---|---|---|---|
| Boyolali | 22.352 | 22.704 (2020) | -1,6% | Baik |
| Klaten | 27.946 | 31.705 (2019) | -11,9% | Cukup |
| Sukoharjo | 21.105 | 20.514 (2022) | +2,9% | Baik |

Total sawah sekitar 71.400 ha, selisih rata-rata terhadap BPS 5,4%. Akurasi Random Forest (spatial block CV 5 km): OA 0,944, Kappa 0,931.

## Isi folder

| Folder | Isi |
|---|---|
| `1_Source_Code_GEE/` | `sawah_export_s2_batas_baru.js`: script Google Earth Engine yang dipakai (Sentinel-2, Cloud Score+, komposit 3 musim tanam, 42 band, batas geoBoundaries). `riwayat/`: versi awal (batas GAUL) dan patch kota Klaten |
| `2_Source_Code_Latihan/` | `01_preprocessing_s2.ipynb` (pembersihan, label, kalibrasi BPS, sampling) dan `02_processing_s2.ipynb` (Random Forest, evaluasi, peta, validasi BPS, perubahan lahan, Moran's I/LISA, data per kecamatan, ekspor dashboard). Keduanya sudah berisi output. `requirements.txt`, `referensi_bps.csv` |
| `3_Output_Dashboard/` | `website/`: dashboard website (buka `index.html`). `data_dashboard/`: tabel hasil (CSV, GeoJSON, ringkasan.json, kamus data). `versi_tableau/`: versi Tableau Public sebelumnya |
| `4_Video/` | Naskah dan urutan rekaman layar proses mining data |
| `5_Presentasi/` | Slide presentasi |

## Fitur dashboard website

- Pilih tahun, kabupaten, dan kecamatan (57 kecamatan); semua angka dan grafik menyesuaikan.
- Peta interaktif: persen sawah per kecamatan, peta klasifikasi 20 m, peta dasar OpenStreetMap.
- Cari lokasi lewat latitude/longitude atau klik peta: kabupaten, kecamatan, kelas lahan, persen sawah, riwayat 2023-2025.
- Peringkat dan tabel kecamatan, validasi BPS (produksi padi, indeks pertanaman), perubahan lahan, akurasi model dan metode.

## Cara menjalankan ulang

1. Jalankan `sawah_export_s2_batas_baru.js` di code.earthengine.google.com, unduh 9 GeoTIFF dan `batas_kabupaten.geojson` ke folder `data/`.
2. Siapkan Python 3.11: `pip install -r requirements.txt`.
3. Jalankan `01_preprocessing_s2.ipynb`, lalu `02_processing_s2.ipynb`.
4. Jalankan `website/siapkan_data.py` untuk memperbarui data website.

Raster input (sekitar 3 GB) dan raster antara tidak disertakan karena ukurannya besar.

## Keterbatasan

- Akurasi diukur terhadap label aturan (WorldCover + fenologi padi), belum uji lapangan.
- Luas lahan sawah BPS per kabupaten terakhir tersedia 2019-2022.
- Batas kecamatan dari OCHA/BPS 2019 (Boyolali 19 kecamatan, sebelum pemekaran 2020).
