# Naskah Rekaman Layar: Proses Mining Data Sawah Sentinel-2

Target durasi: 10-15 menit. Rekam dengan OBS Studio atau Xbox Game Bar (Win + G), resolusi 1920x1080.
Tips: tutup aplikasi lain, perbesar font editor (Ctrl + scroll), bicara pelan, jeda 1-2 detik di setiap pindah bagian.

---

## Bagian 0. Pembuka (30 detik)

**Tampilkan:** halaman judul presentasi atau folder proyek.

**Narasi:**
> Assalamu'alaikum. Kami akan menunjukkan proses mining data untuk memetakan lahan sawah di Kabupaten Boyolali, Klaten, dan Sukoharjo tahun 2023 sampai 2025, mulai dari pengambilan citra satelit di Google Earth Engine, pengolahan dan pelatihan model di Python, sampai dashboard website interaktif.

---

## Bagian 1. Pengambilan data di Google Earth Engine (2-3 menit)

**Tampilkan:** code.earthengine.google.com, buka script `sawah_export_s2_batas_baru.js`.

**Langkah dan narasi:**
1. Sorot baris `TAHUN_LIST`, `KAB`, dan batas `geoBoundaries ADM2`.
   > Wilayah studi tiga kabupaten, tahun 2023-2025. Satu tahun tanam dihitung November sampai Oktober.
2. Sorot fungsi `prep`.
   > Citra Sentinel-2 Level-2A, awan dibuang dengan Cloud Score+, lalu dihitung indeks NDVI, LSWI, NDWI, NDBI.
3. Sorot fungsi `stackTahun`.
   > Untuk setiap tahun dibuat komposit median tiga musim tanam, jumlah observasi, frekuensi genangan, persentil NDVI/LSWI, ketinggian, lereng, dan label awal WorldCover. Totalnya 42 band.
4. Klik **Run**, tunjukkan tab **Tasks** dan peta batas kabupaten.
   > Hasilnya diekspor ke Google Drive, satu file GeoTIFF per kabupaten per tahun.

---

## Bagian 2. Notebook 01: preprocessing (3-4 menit)

**Tampilkan:** VS Code / Jupyter, buka `01_preprocessing_s2.ipynb` (sudah berisi output, cukup scroll).

1. **Bagian 2-3 (baca data dan kualitas)**: tunjukkan tabel kualitas dan grafik jumlah citra bebas awan.
   > Data dicek: jumlah band, grid antar tahun, piksel kosong, outlier. Musim hujan paling sedikit citra bersihnya.
2. **Pratinjau citra**: tunjukkan warna asli, NDVI musim hujan/kemarau, frekuensi genangan.
3. **Bagian 4 (label)**: tunjukkan tabel aturan label.
   > Label sawah dibuat dari ciri fenologi padi selama tiga tahun: lahan datar, puncak NDVI tinggi, dan ada fase lahan terbuka atau tergenang.
4. **Bagian 5 (sensitivitas)**: tunjukkan heatmap MAPE dan tabel leave-one-kabupaten-out.
   > Ambang dikalibrasi terhadap luas lahan sawah BPS. Satu set ambang dipakai untuk tiga kabupaten.
5. **Bagian 7 (sampling)**: tunjukkan peta titik sampel dan profil musiman per kelas.
   > 13.500 titik latih, 300 per kelas per kabupaten per tahun.

---

## Bagian 3. Notebook 02: pelatihan model dan analisis (4-5 menit)

**Tampilkan:** `02_processing_s2.ipynb`.

1. **Bagian 2 (Random Forest)**: tunjukkan tabel CV acak vs spatial block CV dan confusion matrix.
   > Random Forest 300 pohon. Akurasi spatial CV 0,94, Kappa 0,93.
2. **Bagian 3-4**: tunjukkan uji antar kabupaten/tahun dan pembanding koordinat.
   > Model tetap akurat saat diuji di kabupaten dan tahun yang tidak dilatih. Model yang hanya pakai koordinat jauh lebih rendah, artinya fitur citra yang membuat model akurat.
3. **Bagian 6 (peta)**: tunjukkan peta klasifikasi dan grafik mentah vs konsisten.
   > Peta akhir dibuat konsisten antar tahun supaya naik turun karena cuaca tidak dianggap perubahan lahan.
4. **Bagian 7 (validasi BPS)**: tunjukkan tabel dan grafik model vs BPS.
   > Selisih rata-rata dengan BPS 5,4 persen. Indeks pertanaman implisit sekitar 2, artinya dua kali tanam per tahun.
5. **Bagian 8-9**: tunjukkan matriks perubahan dan peta LISA.
6. **Bagian 11**: jalankan sel `predict(lat, lon)` dengan satu koordinat.
   > Model juga bisa memprediksi kelas lahan di satu titik koordinat.
7. **Bagian 13-15**: tunjukkan quality gate dan daftar file dashboard serta data per kecamatan.

---

## Bagian 4. Dashboard Website (3 menit)

**Tampilkan:** buka `3_Output_Dashboard/website/index.html` di browser (atau tautan hosting bila sudah diunggah).

1. **Ringkasan**: ganti filter **Tahun**, lalu pilih satu **Kabupaten**; angka KPI, komposisi lahan, dan grafik ikut berubah.
2. **Per kecamatan**: pilih satu **Kecamatan** (contoh Delanggu, Klaten) atau klik baris di tabel kecamatan; tunjukkan peringkatnya.
3. **Peta & Cari Lokasi**: ganti lapisan peta (% sawah per kecamatan, peta klasifikasi 20 m), lalu ketik latitude/longitude (contoh -7.5500 dan 110.6900) dan tunjukkan hasilnya: kabupaten, kecamatan, kelas lahan, persen sawah, riwayat 2023-2025. Klik juga satu titik langsung di peta.
4. **Validasi BPS, Perubahan Lahan, Model & Metode**: gulir singkat, tunjukkan selisih terhadap BPS dan akurasi model.

---

## Bagian 5. Penutup (30 detik)

> Ringkasnya, dari citra Sentinel-2 kami memetakan sekitar 71 ribu hektare sawah di tiga kabupaten dengan selisih 5,4 persen terhadap BPS dan akurasi model 0,94. Keterbatasannya, akurasi masih diukur terhadap label aturan dan belum ada uji lapangan. Terima kasih.

---

## Daftar periksa sebelum merekam

- [ ] Login GEE, script sudah dibuka
- [ ] Kedua notebook sudah berisi output (tidak perlu dijalankan ulang saat rekam)
- [ ] Website dashboard sudah dibuka di browser (cek peta dasar termuat, butuh internet)
- [ ] Koordinat contoh untuk pencarian lokasi sudah disiapkan
- [ ] Mikrofon dicek
