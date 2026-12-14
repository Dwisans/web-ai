# Product Requirements Document (PRD): Omni AI Studio

## 1. Ringkasan Produk
**Omni AI Studio** adalah aplikasi web berbasis kecerdasan buatan yang dirancang untuk dikerjakan secara **individu dalam waktu 3 minggu**, dapat di-*deploy* gratis ke **Vercel**, serta dapat dijalankan secara mandiri menggunakan **Docker** (`Dockerfile` + `server.js`).

Aplikasi ini menyediakan **All-in-One Workspace** (ruang kerja terpadu untuk merangkai konteks antar-fitur) sekaligus **pilihan mode per skill** agar pengguna dapat memakai satu kemampuan secara mandiri maupun menghubungkannya dengan percakapan LLM.

## 2. Target Pengguna & Skenario Utama
* **Mahasiswa / Peneliti:** Mengubah rekaman suara atau foto catatan/dokumen menjadi teks, menerjemahkannya, dan mendiskusikannya bersama asisten LLM.
* **Kreator Konten / Penulis:** Menghasilkan *caption* otomatis dari gambar, menyusun draf ide lewat LLM, menerjemahkan teks, dan menguji pembacaan suara.
* **Pengguna Sehari-hari:** Menerjemahkan teks lintas bahasa, mengekstrak informasi gambar, atau berdiskusi cepat tanpa berpindah banyak aplikasi.

## 3. Cakupan Fitur (Scope 3 Minggu)

### Fitur Inti & Mode Pilihan
Pengguna dapat memilih mode **All-in-One Workspace** atau langsung masuk ke salah satu skill berikut:
1. **Chatbot LLM (Wajib):** Percakapan tanya-jawab multi-turn dengan *system prompt* terarah, *quick prompt* siap pakai, dan dukungan konteks hasil skill lain.
2. **Audio to Text:** Merekam suara melalui mikrofon atau mengunggah berkas audio singkat, mengubahnya menjadi teks, lalu menyalin, menerjemahkan, atau mengirimnya ke Chatbot LLM.
3. **Text to Audio:** Mengonversi teks input atau hasil AI menjadi suara langsung di *browser* dengan pilihan bahasa/suara serta kontrol putar/hentikan.
4. **Translate Multi Language:** Menerjemahkan teks lintas bahasa (bahasa sumber ke bahasa target) dengan opsi mendengarkan hasil atau mengirimnya ke chat.
5. **Image to Text:** Mengunggah gambar (foto catatan, dokumen, tabel, atau *slide*) untuk mengekstrak teks (OCR) dan ringkasan isi gambar.
6. **Auto Caption:** Mengunggah gambar untuk menghasilkan beberapa variasi *caption* sesuai gaya bahasa atau tujuan unggahan.

### Fitur Pendukung Lintas Skill
* **Kirim ke Chat (`Send to Context`):** Tombol pada hasil *Audio to Text*, *Image to Text*, *Auto Caption*, dan *Translate* untuk menyisipkan hasil ke ruang diskusi LLM.
* **Salin & Unduh Hasil:** Menyalin teks ke *clipboard* atau mengunduhnya sebagai berkas `.txt` / `.md`.
* **Penanganan Batas Gratis & Kesalahan:** Informasi jelas saat terjadi *rate limit* (`429`), ukuran berkas berlebih, atau kegagalan jaringan.

## 4. Batasan Scope (Out of Scope)
* Pembuatan *image generation* berat berbasis API eksternal berbayar atau antrean panjang tidak dijadikan kewajiban inti agar stabilitas demo terjaga.
* Autentikasi pengguna penuh, penyimpanan *database* eksternal jangka panjang, dan fitur kolaborasi tim multi-user tidak masuk *scope* 3 minggu.
* *Backend* Python (`.py`) tidak digunakan agar *stack* tetap seragam pada React.js + Tailwind CSS + Node.js.

## 5. Kriteria Keberhasilan (Definition of Done)
* Seluruh 6 skill dan mode *All-in-One Workspace* berfungsi end-to-end dengan API gratis.
* *API key* tidak pernah terekspos ke kode sisi klien (*frontend*).
* Aplikasi berhasil di-*build* dan dijalankan lewat `Dockerfile` (`docker build` & `docker run`) serta ter-*deploy* di **Vercel**.