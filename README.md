# EXO-KNN // Klasifikasi Kelayakan Huni Eksoplanet (TA-08)

Aplikasi web interaktif & pipeline Machine Learning **K-Nearest Neighbors (KNN)** untuk mengklasifikasikan zona layak huni eksoplanet berdasarkan parameter astrofisika dari katalog **Planetary Habitability Laboratory (PHL-HEC / Kaggle)**.

## Identitas Mahasiswa
- **Nama:** Sigit Miraj Permana
- **NIM:** 301240037
- **Program Studi:** Teknik Informatika - Kelas 5B (FTI UNIBBA)
- **Mata Kuliah:** Praktikum Pembelajaran Mesin (Modul 10 - TA-10)
- **Dosen Pengampu:** Mohammad Bayu Anggara, S.Kom., M.Kom.

## Fitur Utama Aplikasi
1. **Aesthetic Obsidian Space Dark-Mode UI** dengan navigasi **Right-Side Sidebar**, transisi tab halus, dan indikator status telemetri real-time.
2. **Interactive KNN Habitability Simulator:** Input 9 parameter astrofisika eksoplanet atau gunakan preset dunia nyata (*Kepler-442b*, *TRAPPIST-1e*, *HD-189733b*, *Proxima Centauri b*) serta atur nilai **K (1–40)** secara dinamis.
3. **Live Euclidean Neighbor Inspector:** Menampilkan K-tetangga terdekat beserta jarak Euclidean terstandarisasi dan voting mayoritas secara real-time.
4. **K-Optimization & Elbow Curve (K=1..40):** Grafik interaktif pemilihan parameter `K=3` dengan error rate terendah (`0.83%` / akurasi `99.17%`).
5. **Report Gallery & Lightbox Modal:** Grafik berlatar putih bersih siap cetak untuk laporan akademik TA-10.

## Struktur Direktori
```text
TA10_KNN_ExoplanetHabit_301240037/
├── app.py                     # Root Flask server & inference engine (Vercel-ready)
├── vercel.json                # Konfigurasi routing & serverless Python Vercel
├── requirements.txt           # Dependensi ringan (Flask & NumPy)
├── data/
│   └── exoplanet_habitability_kaggle.csv
├── model/
│   └── knn_artifact.json      # Parameter StandardScaler, metrik evaluasi & training index
├── notebooks/
│   └── TA10_KNN_ExoplanetHabitability_301240037.ipynb
├── static/
│   ├── css/style.css
│   ├── js/main.js
│   └── images/                # Grafik evaluasi berlatar putih untuk laporan
└── templates/
    └── index.html
```

## Cara Menjalankan Lokal
```bash
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
python app.py
```
Buka `http://127.0.0.1:5000` di browser.

## Cara Deploy ke Vercel
1. Upload folder ini ke repositori GitHub (`permana191`).
2. Buka [Vercel Dashboard](https://vercel.com/new) -> Import Repository GitHub Anda.
3. Biarkan pengaturan default (Vercel otomatis mendeteksi `vercel.json` dan `app.py`), lalu klik **Deploy**.
