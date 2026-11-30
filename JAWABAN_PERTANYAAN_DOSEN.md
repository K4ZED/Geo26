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

## Evaluasi Lanjutan: Faktor Penyusutan Sawah, Efek Tetangga (Spillover), & Proyeksi 2026–2030

### 1. Mengapa fokus analisis difokuskan pada Sawah dan Lahan Terbangun (Building), bukan Air dan Ladang?
- Kelas **Air** (sungai/waduk permanen) dan **Tegalan/Ladang** memiliki fluktuasi musiman yang dipengaruhi curah hujan, sedangkan ancaman struktural permanen terhadap ketahanan pangan di koridor Soloraya berasal dari **konversi sawah menjadi lahan terbangun (*urban encroachment*)**.
- Oleh karena itu, model kausalitas dan proyeksi memusatkan perhatian pada rasio tekanan lahan terbangun terhadap sawah serta laju ekspansi bangunan tahunan.

### 2. Faktor apa yang paling signifikan menyebabkan luas sawah menyusut setiap tahunnya?
Berdasarkan pemodelan regresi spasial dan *Random Forest Feature Importance* pada tingkat kecamatan (60 kecamatan di Boyolali, Klaten, dan Sukoharjo periode 2023–2025):
1. **Ekspansi Lahan Terbangun Baru (`ha/tahun`)** merupakan pendorong paling dominan dengan kontribusi **45,90%** ($\beta = +0,2853$, $p = 0,0000$, sangat signifikan pada taraf kepercayaan 99%).
2. **Luas Lahan Terbangun Eksisting (`ha`)** berkontribusi sebesar **23,01%** (wilayah yang sudah memiliki aglomerasi bangunan tinggi cenderung menarik ekspansi lanjutan di pinggirannya).
3. **Pertumbuhan Kepadatan Penduduk Tahunan (`jiwa/km²/tahun`)** berkontribusi sebesar **11,09%** ($\beta = +0,1873$, $p = 0,0781$), yang mencerminkan tekanan kebutuhan hunian dan fasilitas komersial baru.

### 3. Apakah kenaikan kepadatan penduduk di satu kabupaten (misal Boyolali) memengaruhi penyusutan sawah di kabupaten tetangga (Klaten & Sukoharjo)?
**Ya, terbukti secara empiris melalui analisis *Spatial Lag* (matriks ketetanggaan spasial lintas batas kabupaten):**
- **Signifikansi Efek Tetangga:** Variabel *Spatial Lag* Kepadatan Penduduk Tetangga berpengaruh signifikan terhadap penyusutan sawah dengan nilai **$p = 0,0197$** ($p < 0,05$, $\beta = +0,1052$).
- **Bukti Lintas Kabupaten:**
  - **Boyolali:** Korelasi penyusutan sawah terhadap kepadatan penduduk wilayah tetangga mencapai **$r = 0,4887$** (lebih kuat dibanding korelasi kepadatan lokalnya sendiri sebesar $0,4692$). Rata-rata penyusutan sawah di kecamatan yang berbatasan langsung lintas kabupaten (**0,59 ha/tahun**) hampir **6 kali lebih cepat** dibanding kecamatan di bagian dalam Boyolali (**0,10 ha/tahun**).
  - **Klaten:** Korelasi penyusutan sawah terhadap kepadatan penduduk wilayah tetangga (**$r = 0,0809$**) jauh melampaui korelasi kepadatan lokal (**$r = 0,0029$**), dengan laju penyusutan di kecamatan perbatasan (**0,27 ha/tahun**) lebih tinggi daripada kecamatan internal (**0,21 ha/tahun**).
  - **Sukoharjo:** Sebagai wilayah penyangga langsung Kota Surakarta (Kartasura, Grogol, Baki, Mojolaban), tekanan penyusutan terjadi merata baik di kecamatan perbatasan (**0,66 ha/tahun**) maupun internal (**0,64 ha/tahun**).

### 4. Berapa proyeksi penurunan luas sawah di masa depan (2026–2030)?
Dengan mengintegrasikan laju historis konversi sawah-ke-terbangun, pertumbuhan kepadatan penduduk BPS, dan efek limpahan tetangga (*Spatial Lag*), model memproyeksikan penyusutan sawah dalam 5 tahun ke depan (2025 $\rightarrow$ 2030) sebesar **203,66 ha** di seluruh wilayah studi:
- **Kabupaten Boyolali:** menyusut dari **22.316,08 ha** (2025) menjadi **22.247,57 ha** (2030) atau berkurang **68,51 ha**.
- **Kabupaten Klaten:** menyusut dari **27.930,80 ha** (2025) menjadi **27.853,32 ha** (2030) atau berkurang **77,48 ha**.
- **Kabupaten Sukoharjo:** menyusut dari **21.088,36 ha** (2025) menjadi **21.030,69 ha** (2030) atau berkurang **57,67 ha**.