---

### 3. `DESAIN.md`

```markdown
# Panduan Desain Antarmuka (UI/UX): Omni AI Studio

## 1. Arah Visual & Estetika
* **Gaya:** Bersih, modern, minimalis, terstruktur, dan fokus pada keterbacaan (*high legibility*).
* **Visual & Ikonografi:** Utamakan *flat 2D UI* dengan batas tipis (*subtle border*), *surface* yang tertata, dan ikon vektor bersih (seperti `lucide-react`) ketimbang mengandalkan emoji sebagai ikon navigasi atau tombol aksi.
* **Tipografi:** Gunakan *sans-serif* modern yang jelas untuk UI, *monospace* untuk *output* teks mentah/OCR/kode bila diperlukan, serta hierarki ukuran judul, subjudul, dan *body* yang tegas.

## 2. Tata Letak (Layout)
* **Header & Mode Switcher:** Menampilkan judul aplikasi, indikator status mode aktif, serta pilihan **All-in-One Workspace** dan 6 skill (**Chatbot LLM**, **Audio to Text**, **Text to Audio**, **Translate**, **Image to Text**, **Auto Caption**).
* **Mode All-in-One Workspace (Desktop):** Tata letak dua kolom proporsional. Kolom kiri menampung input multimodal (*Image*, *Audio*, *Translate*) dan daftar konteks aktif; kolom kanan menampung percakapan LLM serta *quick actions*.
* **Mode Per Skill:** Fokus pada satu alur kerja utama dengan panel input di kiri/atas dan panel hasil + *toolbar* aksi di kanan/bawah.
* **Responsivitas Mobile:** Berubah menjadi satu kolom vertikal dengan navigasi mode yang mudah dijangkau tanpa *overflow* horizontal.

## 3. State Antarmuka Wajib
Setiap fitur wajib menangani lima *state* secara eksplisit:
1. **Idle / Empty State:** Penjelasan singkat fungsi skill dan panduan input awal yang jelas.
2. **Ready / Staged Input State:** Menampilkan pratinjau gambar, durasi/nama berkas audio, atau bahasa yang dipilih sebelum diproses.
3. **Loading State:** Indikator proses yang jelas dan menonaktifkan tombol kirim ganda (*double submit*).
4. **Success State:** Menampilkan hasil rapi + aksi lanjutan (`Salin`, `Unduh`, `Dengarkan`, `Kirim ke Chat`).
5. **Error State:** Pesan bahasa Indonesia yang ramah dan spesifik (misalnya kuota/rate limit tercapai, tipe berkas tidak didukung, ukuran melebihi batas, atau *microphone* ditolak).