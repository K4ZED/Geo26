# Catatan Pembicara

Slide dibuat di Canva (14 slide). File: `Presentasi_Sawah_Soloraya.pptx` dan `.pdf`.
Edit di Canva: https://canva.link/w66k5virb2fs4h8

Semua angka di bawah sudah tercantum di slide. Kolom kanan berisi poin yang diucapkan saat presentasi.

| Slide | Judul | Yang diucapkan / angka pendukung |
|---|---|---|
| 1 | Pemetaan Sawah Soloraya 2023–2025 | Perkenalan tim dan topik. |
| 2 | Data resmi tertinggal | Data luas lahan sawah BPS per kabupaten terakhir 2019–2022. Tujuan: peta 5 kelas (Air, Sawah, Tegalan/ladang, Vegetasi pohon, Lahan terbangun), luas sawah per kabupaten dan kecamatan 2023–2025, validasi BPS, dashboard. |
| 3 | Tiga kabupaten, satu sistem observasi | Sumber data: Sentinel-2 L2A 20 m (awan dimasking Cloud Score+), ESA WorldCover 2021, Copernicus DEM 30 m, BPS, batas geoBoundaries (3 kabupaten, 57 kecamatan). Tahun tanam = November sampai Oktober. |
| 4 | Empat tahap dari piksel ke keputusan | GEE → Notebook 01 → Notebook 02 → Dashboard website. |
| 5 | Komposit tahunan di GEE | Komposit median tiga musim: MT1 Nov–Feb, MT2 Mar–Jun, MT3 Jul–Okt. Indeks NDVI, LSWI, NDWI, NDBI, frekuensi genangan, persentil, ketinggian, lereng: 42 band. |
| 6 | Fenologi tiga tahun menjadi label sawah | Aturan: lereng < 5°, puncak NDVI > 0,6, ada fase terbuka/tergenang (NDVI p10 < 0,35). Ambang dikalibrasi ke BPS (MAPE 8,6%). Fitur pembentuk label dibuang dari model. 13.500 titik latih. |
| 7 | Random Forest | Spatial block CV 5 km: OA 0,944, Kappa 0,931. Antar kabupaten 0,89–0,95, antar tahun 0,89–0,94. Pembanding koordinat saja (kNN, kriging) 0,51–0,54. F1 sawah 0,945. |
| 8 | Konsistensi antar tahun | Klasifikasi mentah turun 11–26% karena cuaca; peta akhir memakai rata-rata probabilitas tiga tahun. |
| 9 | Luas sawah 2025 | Boyolali 22.352 ha (BPS 22.704, −1,6%), Klaten 27.946 ha (BPS 31.705, −11,9%), Sukoharjo 21.105 ha (BPS 20.514, +2,9%). Selisih rata-rata 5,4%. |
| 10 | Dua kali tanam, perubahan terukur | IP implisit 2,0–2,3. Sawah menjadi lahan terbangun: Boyolali 6,6 ha, Klaten 11,6 ha, Sukoharjo 15,7 ha. |
| 11 | Sawah membentuk klaster kuat | Moran's I 0,694 (p = 0,001). Klaster HH terbanyak di Klaten (287 sel) dan Sukoharjo (211 sel). |
| 12 | Dashboard website | Demo langsung: pilih kabupaten → kecamatan (contoh Delanggu, Klaten: 979 ha, 47,7%), lalu cari lokasi -7.5500, 110.6900 (Banyudono, Boyolali, sawah 72%). |
| 13 | Keterbatasan | Akurasi diukur terhadap label aturan (belum uji lapangan); data sawah BPS terbaru 2019–2022; Klaten konsisten ~12% di bawah BPS; batas kecamatan 2019 (Boyolali 19 kecamatan). |
| 14 | Kesimpulan | Selisih 5,4% terhadap BPS, akurasi spasial 0,944, hasil per kabupaten, kecamatan, dan titik koordinat. |

Tidak ada slide khusus per kecamatan; bagian ini bisa ditunjukkan saat demo dashboard (slide 12).

## Slide Tambahan: Faktor Pendorong, Efek Tetangga, & Proyeksi Penyusutan Sawah (2026–2030)

### Poin Utama yang Disampaikan
- **Transisi dari Deskriptif ke Prediktif:** Menjawab masukan evaluasi sebelumnya, analisis kini tidak hanya memetakan luas tutupan lahan, tetapi memusatkan perhatian pada interaksi antara **Sawah** dan **Lahan Terbangun**, mengukur faktor penyebab penyusutan, serta memproyeksikan luas sawah hingga tahun 2030.
- **Faktor Penyebab Utama:** Dari hasil regresi spasial dan *Random Forest*, **ekspansi lahan terbangun baru** adalah pendorong terbesar dengan kontribusi **45,9%** ($p < 0,001$), disusul luas bangunan eksisting (**23,0%**) dan laju pertumbuhan kepadatan penduduk (**11,1%**).
- **Efek Limpahan Antar-Kabupaten (*Spatial Spillover*):** Melalui matriks ketetanggaan lintas batas Boyolali–Klaten–Sukoharjo, terbukti bahwa tekanan kepadatan penduduk wilayah tetangga berpengaruh signifikan ($p = 0,0197$). Di Boyolali dan Klaten, laju penyusutan sawah di kecamatan yang berbatasan langsung antar-kabupaten jauh lebih tinggi dibandingkan kecamatan di bagian tengah—menunjukkan bahwa ekspansi urban di koridor perbatasan Solo–Kartasura–Boyolali–Klaten merembet melampaui batas administratif.
- **Proyeksi 2026–2030:** Jika tren pertumbuhan penduduk dan ekspansi bangunan berlanjut tanpa pengendalian tata ruang yang ketat, total luas sawah di ketiga kabupaten diproyeksikan menyusut sebesar **203,66 hektare** pada tahun 2030 (Klaten turun 77,48 ha, Boyolali turun 68,51 ha, dan Sukoharjo turun 57,67 ha).