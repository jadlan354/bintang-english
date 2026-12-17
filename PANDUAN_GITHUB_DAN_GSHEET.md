# Panduan Menyiapkan Database Google Sheets & Hosting GitHub Pages

Aplikasi **Bintang English** sudah siap di-hosting gratis di **GitHub Pages** dan menggunakan **Google Sheets** sebagai database akun, progres belajar, serta papan peringkat antar akun.

---

## Bagian 1: Menyiapkan Database Google Sheets (Sekali Saja)

1. Buka [Google Sheets](https://sheets.google.com) dan buat spreadsheet baru (misalnya beri nama **`DB Bintang English`**).
2. Di menu atas, klik **Extensions** → **Apps Script**.
3. Hapus kode bawaan di `Code.gs`, lalu salin seluruh isi file **`apps-script/Code.gs`** dari proyek ini ke editor Apps Script tersebut, lalu tekan **Save (`Ctrl+S`)**.
4. Klik tombol **Deploy** (kanan atas) → **New deployment**.
5. Klik ikon roda gigi di samping *Select type* → pilih **Web app**.
6. Atur pengaturannya persis seperti berikut:
   - **Description**: `API Bintang English`
   - **Execute as**: **Me** *(email Google Anda)*
   - **Who has access**: **Anyone** *(wajib dipilih agar aplikasi di GitHub Pages / HP anak bisa membaca & menyimpan data tanpa harus login akun Google)*
7. Klik **Deploy** → klik **Authorize access** jika diminta izin spreadsheet → salin **Web app URL** yang berakhiran `/exec` (contoh: `https://script.google.com/macros/s/AKfycb.../exec`).

> **Catatan:** Sheet tab bernama **`Akun_Siswa`** akan dibuat dan diberi header otomatis saat pertama kali ada akun yang mendaftar atau saat koneksi diuji.

---

## Bagian 2: Menyambungkan URL ke Aplikasi

Ada 2 cara praktis untuk menghubungkan URL Web App tersebut:

### Cara A — Langsung lewat Layar Login (Paling Cepat)
1. Buka aplikasi di browser (`localhost` maupun GitHub Pages).
2. Di layar Login, klik tombol **⚙️ Sambungkan Google Sheets**.
3. Tempel URL Web App (`/exec`) lalu klik **Uji & Simpan Koneksi**.

### Cara B — Otomatis untuk Semua Perangkat (Lewat GitHub Variable)
1. Di repository GitHub Anda, buka **Settings** → **Secrets and variables** → **Actions** → tab **Variables**.
2. Klik **New repository variable**:
   - **Name**: `VITE_APPS_SCRIPT_URL`
   - **Value**: tempel URL Web App (`/exec`) Anda.
3. Dengan cara ini, saat di-build ke GitHub Pages, seluruh HP & laptop langsung terhubung otomatis tanpa perlu memasukkan URL satu per satu.

---

## Bagian 3: Hosting Gratis di GitHub Pages

1. Buat repository baru di GitHub (misal `bintang-english`).
2. Upload/push seluruh isi folder `belajar-bahasa-inggris` ke branch `main`:
   ```bash
   git init
   git add .
   git commit -m "Initial commit Bintang English"
   git branch -M main
   git remote add origin https://github.com/USERNAME_ANDA/bintang-english.git
   git push -u origin main
   ```
3. Di halaman repository GitHub, buka **Settings** → **Pages**.
4. Pada bagian **Build and deployment → Source**, pilih **GitHub Actions**.
5. File `.github/workflows/deploy.yml` akan otomatis membangun dan mempublikasikan aplikasi ke `https://USERNAME_ANDA.github.io/bintang-english/`.
