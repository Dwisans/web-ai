# Kontrak API & Integrasi Backend: Omni AI Studio

## 1. Prinsip Kompatibilitas Ganda (Vercel + Docker)
* Seluruh *handler* di folder `api/` (`api/chat.js`, `api/vision.js`, `api/transcribe.js`) wajib ditulis dengan tanda tangan standar Node.js `(req, res)`.
* **Di Vercel:** Setiap berkas di `api/*.js` berjalan sebagai *serverless function* sesuai aturan `vercel.json`.
* **Di Docker (`server.js`):** Server HTTP Node.js wajib mengimpor *handler* yang sama dan memanggilnya pada rute `/api/chat`, `/api/vision`, dan `/api/transcribe`, sambil menyajikan aset statis dari folder `dist/`.
* **Format Respons Seragam:** Setiap *endpoint* wajib mengembalikan JSON dengan properti `ok: true` saat berhasil atau `ok: false` beserta `error` (pesan ramah dalam bahasa Indonesia) dan `code` saat gagal.

## 2. Kode Error Standar
| Kode | HTTP Status | Arti & Penanganan di Frontend |
| :--- | :--- | :--- |
| `BAD_REQUEST` | `400` | Parameter wajib kosong, `mode` tidak dikenali, atau tipe berkas tidak valid. Tampilkan panduan input yang jelas. |
| `PAYLOAD_TOO_LARGE` | `413` | Ukuran *request* atau berkas gambar/audio melebihi batas aman. Minta pengguna memperkecil berkas atau memendekkan input. |
| `RATE_LIMIT` | `429` | Batas *requests per minute* / kuota gratis penyedia API tercapai. Tampilkan informasi jeda sebelum mencoba lagi. |
| `CONFIG_ERROR` | `500` | *Environment variable* API key belum diatur di *server*. Tampilkan pesan konfigurasi *server* tanpa membocorkan detail sensitif. |
| `UPSTREAM_ERROR` | `502` / `503` | Penyedia API eksternal (Gemini / Groq) sedang bermasalah atau *timeout*. Izinkan pengguna menekan coba ulang. |

## 3. Spesifikasi Endpoint

### A. `POST /api/chat` (Chatbot LLM & Translate Multi Language)
Menangani percakapan multi-turn dengan konteks opsional serta penerjemahan lintas bahasa.

* **Request Headers:** `Content-Type: application/json`
* **Request Body (`mode: "chat"`):**
  ```json
  {
    "mode": "chat",
    "messages": [
      { "role": "user", "content": "Ringkas catatan ini menjadi 3 poin utama." }
    ],
    "contextItems": [
      {
        "id": "ctx-1",
        "sourceType": "ocr",
        "title": "catatan-kuliah.jpg",
        "content": "Teks hasil ekstraksi gambar..."
      }
    ],
    "systemInstruction": "Opsional instruksi tambahan singkat"
  }
Request Body (mode: "translate"):

JSON
{
  "mode": "translate",
  "text": "Teks yang akan diterjemahkan",
  "sourceLang": "auto",
  "targetLang": "en",
  "tone": "natural"
}
Response Sukses (200 OK):

JSON
{
  "ok": true,
  "mode": "chat",
  "text": "Jawaban atau hasil terjemahan dari model...",
  "provider": "gemini"
}
B. POST /api/vision (Image to Text & Auto Caption)
Menangani ekstraksi teks/analisis gambar (ocr) dan pembuatan caption otomatis (caption).

Request Headers: Content-Type: application/json

Request Body:

JSON
{
  "mode": "ocr",
  "imageBase64": "<base64_string_tanpa_atau_dengan_prefix_data_url>",
  "mimeType": "image/jpeg",
  "prompt": "Opsional arahan khusus ekstraksi atau gaya caption",
  "style": "informatif"
}
Nilai mode yang didukung: "ocr" | "caption".

Nilai mimeType yang didukung: "image/jpeg" | "image/png" | "image/webp".

Response Sukses (200 OK):

JSON
{
  "ok": true,
  "mode": "ocr",
  "text": "Hasil ekstraksi teks atau draf caption utama...",
  "provider": "gemini"
}
C. POST /api/transcribe (Audio to Text)
Menangani transkripsi rekaman mikrofon atau berkas audio singkat melalui penyedia speech-to-text (Groq Whisper).

Request: multipart/form-data dengan field berkas audio (atau JSON terstruktur jika memakai base64 kecil dengan batas ketat).

Tipe MIME Audio yang Didukung: "audio/webm", "audio/mp4", "audio/mpeg", "audio/mp3", "audio/wav", "audio/ogg".

Response Sukses (200 OK):

JSON
{
  "ok": true,
  "text": "Hasil transkripsi suara ke teks...",
  "language": "id",
  "provider": "groq"
}