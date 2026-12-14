### 2. `KEAMANAN_BATAS.md`

```markdown
# Aturan Keamanan, Batas Data & Ketahanan Operasional: Omni AI Studio

## 1. Keamanan Kredensial & Rahasia
* **Larangan di Frontend:** Jangan pernah menyimpan `GEMINI_API_KEY` atau `GROQ_API_KEY` di berkas `src/`, `.env` dengan awalan `VITE_`, komentar kode, atau tangkapan layar dokumentasi.
* **Akses Server Saja:** Variabel lingkungan dibaca hanya di dalam kode *server* (`api/*.js` dan `server.js`).
* **Perlindungan Git & Docker:** Pastikan `.env`, `.env.*`, `node_modules/`, dan `dist/` tercantum di `.gitignore` dan `.dockerignore`. Gunakan `.env.example` berisi *placeholder* kosong/contoh saja.
* **Pesan Error Aman:** Saat terjadi kegagalan konfigurasi atau *error upstream*, kembalikan pesan yang informatif bagi pengguna tanpa membocorkan *stack trace* internal, *path* sistem berkas, atau nilai *environment variable*.

## 2. Validasi Input & Sanitasi Data
* **Validasi Sisi Klien & Server:** Periksa keberadaan *field* wajib, tipe data, dan `mode` yang diizinkan sebelum mengirim atau memproses *request*.
* **Whitelist Tipe Berkas:**
  * Gambar: hanya izinkan `image/jpeg`, `image/png`, dan `image/webp`. Tolak tipe berkas lain dengan kode `BAD_REQUEST` (`400`).
  * Audio: hanya izinkan format audio umum yang didukung *endpoint* transkripsi (`webm`, `mp3`, `mpeg`, `mp4`, `wav`, `ogg`).
* **Pembersihan Data Input:** Jika string `imageBase64` menyertakan prefix `data:image/...;base64,`, bersihkan prefix tersebut secara konsisten sebelum dikirim ke API.
* **Panjang Riwayat Chat:** Batasi jumlah pesan riwayat (`messages`) dan panjang item konteks (`contextItems`) yang dikirim ke `/api/chat` agar ukuran *payload* tetap ringan dan tidak menghabiskan kuota token *free tier* dalam satu panggilan.

## 3. Batas Ukuran Payload & Durasi Penggunaan
* **Batas Ukuran Request / Berkas:** Tetapkan batas ukuran unggahan gambar dan audio maksimum **4 MB** (di bawah batas aman *request body* standar *serverless* Vercel sekitar 4,5 MB).
* **Peringatan Sebelum Unggah:** Tampilkan batas ukuran berkas secara jelas di UI input gambar dan audio, serta blokir unggahan yang melebihi batas sebelum dikirim ke *server*.
* **Durasi Rekaman Mikrofon:** Berikan batas durasi rekaman langsung (misalnya maksimal 2–3 menit per klip) dan indikator waktu berjalan agar ukuran berkas audio tetap wajar.

## 4. Strategi Free Tier, Rate Limit (`429`) & Timeout
* **Penanganan `429`:** Pemakaian *free tier* Gemini dan Groq memiliki batas *rate limit* per menit/hari. Jika API mengembalikan status `429`, petakan ke kode `RATE_LIMIT` dan tampilkan pesan yang menyarankan pengguna menunggu beberapa saat sebelum mengirim ulang.
* **Timeout & AbortController:** Gunakan batas waktu (*timeout*) wajar pada panggilan *fetch* ke API eksternal agar *request* tidak menggantung tanpa batas jika jaringan atau *upstream* lambat.
* **Isolasi Text to Audio:** Fitur **Text to Audio** memakai Web Speech API (`speechSynthesis`) di *browser* sehingga tidak memotong kuota token/request API eksternal dan tetap bekerja meski batas API teks/audio sedang penuh.

## 5. Checklist Pemeriksaan Sebelum Commit & Deploy
1. Tidak ada `API_KEY` atau *secret* di kode `src/` maupun di *file* yang ter-*track* Git.
2. Semua *endpoint* di `api/*.js` memvalidasi `method === 'POST'`, ukuran input, dan tipe data.
3. `npm run build` sukses tanpa *warning* kritis atau *error*.
4. *Build* dan jalankan `Dockerfile` (`docker build` dan `docker run`) untuk memastikan `server.js` melayani `dist/` dan rute `/api/*` dengan benar.
5. Seluruh *environment variable* (`GEMINI_API_KEY`, `GROQ_API_KEY`) sudah diisi di *dashboard* Vercel sebelum *deploy* produksi.