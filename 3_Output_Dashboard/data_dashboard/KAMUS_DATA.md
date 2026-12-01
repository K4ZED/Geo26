# Kamus data dashboard

Semua file di folder ini adalah produk akhir yang lolos quality gate (notebook 02 bagian 13).
Luas dalam hektare, koordinat dalam EPSG:4326, kode kelas: 0 Air, 1 Sawah, 2 Tegalan/ladang, 3 Vegetasi pohon, 4 Lahan terbangun (255 = nodata di GeoTIFF).

| File | Isi | Kolom |
|---|---|---|
| ringkasan.json | KPI untuk kartu angka dan metadata metode | sawah_total_ha, sawah_per_kabupaten_ha, akurasi_spatial_cv, validasi_bps, keyakinan_rata_rata, moran_i, catatan_data, quality_gate |
| luas_kelas.csv | Luas tiap kelas per kabupaten-tahun | kabupaten, tahun, kelas_id, kelas, luas_ha, persen, warna |
| validasi_bps.csv | Sawah model vs BPS, tegalan vs tegal/kebun BPS, IP implisit, tren | sawah_model_ha, sawah_bps_ha, tahun_data_bps, selisih_sawah_pct, tegalan_model_ha, tegal_kebun_bps_ha, luas_panen_bps_ha, produksi_padi_bps_ton, ip_implisit_model, ip_implisit_bps, status_validasi, perubahan_sawah_vs_awal_pct |
| perubahan_lahan.csv | Matriks transisi tahun awal ke akhir (long) | kabupaten, tahun_awal, tahun_akhir, dari_kelas, ke_kelas, luas_ha, berubah |
| akurasi_model.csv | OA/Kappa/F1 per skema evaluasi | kelompok, skema, oa, kappa, f1_makro |
| akurasi_per_kelas.csv | Precision/recall/F1 per kelas (spatial CV) | kelas_id, kelas, precision, recall, f1, jumlah_sampel |
| confusion_matrix.csv | Confusion matrix spatial CV (long) | aktual, prediksi, jumlah |
| moran_lisa.csv | Moran's I global dan jumlah sel klaster HH per kabupaten | tahun, kabupaten, moran_i_global, p_value, jumlah_sel_global, sel_hh, sel_hh_perbatasan |
| grid_sawah_1km.geojson | Grid 1 km: % sawah dan klaster LISA | tahun, kabupaten, gx, gy, pct_sawah, lisa, lintas_kab |
| batas_kabupaten.geojson | Batas kabupaten | kabupaten |
| peta_index.csv + peta/ | Peta akhir: PNG transparan + GeoTIFF (EPSG:32749, 20 m) dengan batas lat/lon untuk overlay | kabupaten, tahun, png, tif, lon_min, lat_min, lon_max, lat_max |
| referensi_bps.csv | Data rujukan BPS/Kementan beserta sumber dan URL | kabupaten, tahun, variabel, nilai, satuan, sumber, url, catatan |
| bps_penduduk_kecamatan.csv | Data jumlah penduduk, luas wilayah, dan kepadatan penduduk BPS per kecamatan (2023–2025) | kabupaten, kecamatan, tahun, jumlah_penduduk_jiwa, luas_wilayah_km2, kepadatan_penduduk_km2 |
| fokus_sawah_terbangun.csv | Panel dinamika khusus Sawah vs. Lahan Terbangun, rasio tekanan urbanisasi, dan variabel lag spasial tetangga per kecamatan | kabupaten, kecamatan, tahun, luas_sawah_ha, luas_terbangun_ha, jumlah_penduduk_jiwa, luas_wilayah_km2, kepadatan_penduduk_km2, perubahan_sawah_ha, penyusutan_sawah_ha, tambahan_terbangun_ha, tambahan_kepadatan, rasio_terbangun_sawah, lag_kepadatan_tetangga, lag_terbangun_tetangga_ha, lag_penyusutan_tetangga_ha, berbatasan_lintas_kabupaten |
| faktor_penyusutan.csv | Hasil regresi spasial (OLS standar) & Random Forest Feature Importance untuk faktor pendorong penyusutan sawah | kode_variabel, nama_faktor, koefisien_standar_beta, p_value, signifikan_95pct, kontribusi_rf_pct, r_squared_model |
| spillover_spasial.csv | Ringkasan efek limpahan spasial (Spatial Spillover) lintas batas Boyolali–Klaten–Sukoharjo | kabupaten_terdampak, korelasi_kepadatan_lokal, korelasi_kepadatan_tetangga_W, korelasi_bangunan_tetangga_W, rerata_susut_kec_perbatasan_ha_thn, rerata_susut_kec_internal_ha_thn |
| proyeksi_sawah_2026_2030.csv | Seri historis (2023–2025) dan proyeksi model spasial luas sawah & penyusutan tahunan (2026–2030) per kecamatan | kabupaten, kecamatan, tahun, status, proyeksi_sawah_ha, proyeksi_terbangun_ha, proyeksi_kepadatan_km2, penyusutan_tahunan_ha |
| kualitas_s2_multitahun.csv | Kualitas citra per kabupaten-tahun: luas poligon vs resmi, rata-rata pengamatan bebas awan per piksel (setahun dan per musim), porsi piksel yang diisi median tahunan, outlier | kabupaten, tahun, luas poligon batas (ha), luas resmi (ha), piksel valid (ha), obs bebas awan/tahun, obs MT1–MT3, MT1–MT3 diisi median tahunan (%), outlier refl (%), outlier indeks (%), selisih poligon vs resmi (%) |
| quality_gate_s2.csv | Hasil quality gate per kabupaten-tahun sebelum data dipakai dashboard | kabupaten, tahun, cakupan, status_validasi, keyakinan, ubah_sawah_pct_per_tahun, lubang_batas_ha, lolos_cakupan, lolos_validasi, lolos_keyakinan, lolos_stabilitas, layak_dashboard |
| hotspot_gi_grid.csv | Hotspot Getis-Ord Gi* persen sawah pada grid 1 km (bobot Queen, 999 permutasi), dibuat oleh website/hitung_spasial.py | tahun, gx, gy, kabupaten, pct_sawah, gi_z, gi_p, gi_kelas |
| spasial_kecamatan.csv | Nilai dan klaster LISA per kecamatan untuk 4 variabel (persen sawah, kepadatan, tambahan terbangun, proyeksi susut) | kabupaten, kecamatan, <variabel>, lisa_<variabel>, jumlah_tetangga |
| moran_variabel.csv | Moran's I global tingkat kecamatan untuk 4 variabel | kode, nama, satuan, moran_i, p_value, z, jumlah_hh, jumlah_ll |

Catatan:
- Peta akhir konsisten antar tahun: kelas dasar dari probabilitas rata-rata semua tahun, dan perubahan hanya dihitung ke lahan terbangun yang menetap. Fluktuasi tahunan karena cuaca tidak ditampilkan sebagai perubahan lahan.
- Batas kabupaten dari geoBoundaries ADM2 (ekspor GEE November 2026). Luas poligon 5-7% di atas luas wilayah resmi BPS; batas GAUL 2015 memberi selisih serupa, jadi perbedaan itu berasal dari angka luas resmi, bukan dari batas. Lubang batas di atas 50 ha dicatat di catatan_data pada ringkasan.json.
- Luas lahan sawah BPS per kabupaten terakhir tersedia 2019-2022 (kolom tahun_data_bps). Ambang label dikalibrasi terhadap angka itu, jadi IP implisit (memakai luas panen tahun berjalan) adalah cek yang lebih independen.
