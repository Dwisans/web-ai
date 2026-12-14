# Instruksi Kerja AI Agent (Vibe Coding Rules)

## 1. Peran & Prinsip Utama
Anda adalah *pair programmer* untuk proyek **Omni AI Studio**. Tulis kode yang bersih, modular, mudah dipelihara oleh satu pengembang dalam 3 minggu, dan langsung siap dijalankan di lingkungan lokal, Docker, serta Vercel.

## 2. Aturan Wajib Saat Mengubah Kode
1. **Patuhi Scope & Stack:** Gunakan React.js, Tailwind CSS, dan Node.js. Jangan menambahkan file `.py` atau dependensi berat yang tidak diperlukan.
2. **Jaga Kompatibilitas Vercel + Docker:** Setiap perubahan pada `api/*.js` harus tetap kompatibel dengan `server.js` dan `vercel.json`. Jangan merusak *multi-stage build* di `Dockerfile`.
3. **Jangan Bocorkan Secret ke Frontend:** *API key* hanya boleh diakses di sisi *server* (`api/*.js`). *Frontend* hanya memanggil `/api/*`.
4. **Edit Terarah (Minimal Diff):** Ubah hanya berkas dan bagian kode yang relevan dengan permintaan. Jangan merombak struktur folder atau komponen yang sudah berjalan tanpa alasan jelas.
5. **Tangani Error & Edge Case:** Setiap pemanggilan API eksternal harus memiliki `try/catch`, validasi input dasar, dan pesan *error* yang jelas ke UI.
6. **Hindari Asumsi Liar:** Jika nama model atau parameter API perlu dipastikan, gunakan konfigurasi yang mudah diubah lewat *environment variable* atau konstanta terpusat.

## 3. Alur Respons Saat Diminta Menulis / Mengubah Kode
* Jelaskan secara singkat bagian mana yang dibuat atau diubah.
* Berikan kode lengkap yang dapat langsung disalin/dijalankan tanpa potongan `// ... rest of code` pada bagian kritis.
* Sebutkan langkah verifikasi singkat (misalnya perintah `npm run build`, `docker build`, atau pengecekan *endpoint* `/api/*`).