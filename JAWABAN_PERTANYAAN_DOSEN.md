# Jawaban Pertanyaan Dosen

Semua angka di bawah diambil dari kode dan model yang tersimpan (`01_preprocessing_s2.ipynb`, `02_processing_s2.ipynb`, `data/rf_sawah_s2_multitahun.joblib`).

## 1. Apa y dan apa x?

**y bukan luas sawah secara langsung.** Model kami adalah **klasifikasi per piksel**: setiap piksel 20 m × 20 m diberi satu dari 5 kelas.

| | Isi |
|---|---|
| **y (target)** | Kelas tutupan lahan per piksel: 0 Air, 1 Sawah, 2 Tegalan/ladang, 3 Vegetasi pohon, 4 Lahan terbangun |
| **x (prediktor)** | 38 fitur citra per piksel (rincian di bawah) |
| **Luas sawah** | Dihitung **setelah** prediksi: jumlah piksel kelas Sawah × 0,04 ha (20 m × 20 m = 400 m²) |

### 38 variabel x

| Kelompok | Variabel | Jumlah |
|---|---|---|
| Reflektan Sentinel-2 per musim | B2 (biru), B3 (hijau), B4 (merah), B8 (inframerah dekat), B11 dan B12 (inframerah gelombang pendek), masing-masing untuk MT1 (Nov–Feb), MT2 (Mar–Jun), MT3 (Jul–Okt) | 18 |
| Indeks spektral per musim | NDVI (kehijauan), LSWI (kebasahan tanah/tanaman), NDWI (air), NDBI (bangunan), × 3 musim | 12 |
| Statistik setahun | LSWI persentil 10 dan 90, NDVI maksimum, NDVI minimum, amplitudo NDVI (maks − min), rata-rata NDVI maksimum tetangga 5×5 piksel | 6 |
| Topografi | Ketinggian dan kemiringan lereng (Copernicus DEM 30 m) | 2 |

Rumus indeks:
- NDVI = (B8 − B4) / (B8 + B4)
- LSWI = (B8 − B11) / (B8 + B11)
- NDWI = (B3 − B8) / (B3 + B8)
- NDBI = (B11 − B8) / (B11 + B8)

**Yang sengaja tidak dipakai sebagai x:**
- Jumlah pengamatan citra (`nobs`), karena hanya ukuran kualitas data.
- Fitur yang dipakai untuk membuat label: frekuensi genangan, NDVI persentil 10 dan 90, rentang NDVI. Kalau tetap dipakai, model hanya menyalin aturan label (kebocoran label).

### 10 variabel x paling berpengaruh (MDI Random Forest)

| Variabel | Kepentingan |
|---|---|
| B12 MT2 (SWIR musim tanam 2) | 8,2% |
| LSWI persentil 90 | 7,5% |
| B11 MT2 | 6,7% |
| Kemiringan lereng | 6,6% |
| NDWI MT2 | 5,3% |
| NDWI MT3 | 4,8% |
| B8 MT2 | 4,1% |
| B11 MT3 | 4,1% |
| NDVI maks tetangga 5×5 | 3,4% |
| NDVI minimum | 3,3% |

Kesimpulannya, model paling mengandalkan **kebasahan** (SWIR, LSWI, NDWI) dan **lereng**. Ini sesuai sifat sawah: lahan datar yang tergenang lalu menghijau.

## 2. Data apa yang dipakai?

| Data | Sumber | Fungsi |
|---|---|---|
| Citra Sentinel-2 Level-2A | Google Earth Engine, 2022-11 s.d. 2025-10 | Sumber semua variabel x |
| Cloud Score+ | Google Earth Engine | Menyaring awan (piksel dipakai jika cs_cdf ≥ 0,6) |
| Copernicus DEM GLO-30 | Google Earth Engine | Ketinggian dan lereng |
| ESA WorldCover 2021 | Google Earth Engine | Label awal kelas (bukan x) |
| Luas lahan sawah, luas panen, produksi padi | BPS | Kalibrasi aturan label dan validasi hasil |
| Batas kabupaten dan kecamatan | geoBoundaries | Batas wilayah dan agregasi luas |

**Data latih:** 13.500 titik, 2.700 per kelas, diambil acak berimbang dari 3 kabupaten × 3 tahun.

**Model:** Random Forest, 300 pohon, `class_weight='balanced'`.

**Uji akurasi:** spatial block CV 5 km, dengan OA 0,944 dan Kappa 0,931.

## 3. Bagaimana air dan sawah dihitung?

Ada dua tahap: membuat **label latih** (y), lalu **memprediksi** seluruh piksel.

### Air

- **Label:** piksel yang di ESA WorldCover berkelas 80 (perairan permanen) diberi label Air.
- **Prediksi:** Random Forest mengenali air dari ciri spektralnya: NDWI tinggi, B8/B11/B12 sangat rendah (air menyerap inframerah), dan LSWI tinggi.
- **Luas:** jumlah piksel Air × 0,04 ha. Hasil 2025 sekitar 1.315 ha di tiga kabupaten, terutama waduk dan sungai besar.

### Sawah

**Label** diberikan dengan aturan fenologi padi selama 3 tahun (2023–2025 digabung). Piksel dilabeli Sawah jika:
1. lereng < 5° (lahan datar),
2. NDVI persentil 90 > 0,6 (pernah hijau lebat saat padi tua), **dan**
3. NDVI persentil 10 < 0,35 (pernah terbuka atau tergenang saat olah tanah dan panen), **dan**
4. amplitudo NDVI > 0,2 untuk piksel cropland WorldCover, atau > 0,45 untuk piksel vegetasi WorldCover.

Atau, sebagai jalur kedua: piksel tergenang ≥ 2 kali (LSWI + 0,05 ≥ NDVI) dan NDVI persentil 90 > 0,6.

Ambang di atas dipilih dari beberapa kombinasi sampai luas sawah label paling dekat dengan luas lahan sawah BPS (MAPE 8,6%).

**Prediksi:** Random Forest memprediksi kelas setiap piksel tiap tahun memakai 38 variabel x. Probabilitas tiga tahun dirata-rata supaya peta stabil terhadap cuaca. Perubahan hanya diizinkan menjadi lahan terbangun.

**Luas:** jumlah piksel Sawah × 0,04 ha. Hasil per wilayah:
- Per kabupaten: Boyolali 22.352 ha, Klaten 27.946 ha, Sukoharjo 21.105 ha; total 71.403 ha.
- Per kecamatan: piksel dihitung di dalam batas tiap kecamatan.

**Validasi:** dibandingkan dengan luas lahan sawah BPS. Selisihnya −1,6% untuk Boyolali, −11,9% untuk Klaten, dan +2,9% untuk Sukoharjo (rata-rata 5,4%).

## Kalimat singkat untuk presentasi

> Model kami mengklasifikasikan setiap piksel 20 meter menjadi 5 kelas lahan. Variabel x-nya 38 fitur dari Sentinel-2: enam band reflektan dan empat indeks (NDVI, LSWI, NDWI, NDBI) untuk tiga musim tanam, ditambah statistik NDVI dan LSWI setahun, ketinggian, dan lereng. Variabel y-nya kelas lahan, dengan label dari WorldCover yang diperhalus aturan fenologi padi dan dikalibrasi ke data BPS. Luas sawah dan air didapat dengan menghitung jumlah piksel hasil prediksi dikali 0,04 hektare.
