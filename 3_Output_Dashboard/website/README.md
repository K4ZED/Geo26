# Website Dashboard Sawah Soloraya

Dashboard luas sawah Kabupaten Boyolali, Klaten, dan Sukoharjo 2023-2025 dari citra Sentinel-2.

## Fitur

- **Pilih wilayah**: semua kabupaten, satu kabupaten, atau satu kecamatan (57 kecamatan). Angka dan grafik ikut menyesuaikan.
- **Pilih tahun tanam**: 2023, 2024, 2025 (November tahun sebelumnya sampai Oktober).
- **Peta interaktif**: persen sawah per kecamatan, peta klasifikasi 20 m, atau peta dasar saja. Klik kecamatan untuk memilihnya.
- **Cari lokasi**: ketik latitude dan longitude (atau klik peta) untuk melihat kabupaten, kecamatan, kelas lahan, persen sawah, dan riwayat kelas 2023-2025 di sel 200 m titik itu.
- **Per kecamatan**: peringkat luas sawah dan tabel yang bisa diurutkan.
- **Validasi BPS**: luas sawah model dibanding BPS, produksi padi, indeks pertanaman.
- **Perubahan lahan**: alih fungsi ke lahan terbangun dan matriks perubahan.
- **Model & metode**: akurasi, F1 per kelas, confusion matrix, alur pengolahan, keterbatasan.

## Cara membuka

- **Langsung**: dobel klik `index.html` (butuh internet untuk peta dasar, font, dan library).
- **Server lokal**: dari folder proyek jalankan `python -m http.server 8765 --directory website`, lalu buka http://localhost:8765.

## Hosting gratis (supaya bisa dibuka lewat tautan)

**GitHub Pages**: buat repository, unggah isi folder `website/` (index.html, style.css, app.js, folder data/), lalu Settings > Pages > Deploy from branch. Tautan: `https://<username>.github.io/<repo>/`.

**Netlify Drop**: buka https://app.netlify.com/drop dan seret folder `website/` ke halaman itu.

## Memperbarui data

Setelah notebook `02_processing_s2.ipynb` dijalankan ulang:

```bash
.venv/Scripts/python.exe website/siapkan_data.py
```

Skrip ini menulis ulang `data/data.js` dan `data/peta_<tahun>.png` dari folder `dashboard/` dan raster klasifikasi. Naikkan angka `?v=4` di `index.html` supaya browser memuat data baru.

## Sumber data

Copernicus Sentinel-2, ESA WorldCover 2021, Copernicus DEM, BPS (luas lahan sawah, luas panen, produksi padi), geoBoundaries (batas kabupaten ADM2 dan kecamatan OCHA/BPS 2019), peta dasar OpenStreetMap.
