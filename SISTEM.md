# Spesifikasi Sistem & Arsitektur: Omni AI Studio

## 1. Stack Teknologi
* **Frontend:** React.js + Tailwind CSS (dibangun dengan Vite).
* **Backend / Serverless Layer:** Node.js (ES Modules / CommonJS konsisten) melalui *endpoint* di folder `api/` dan *server* produksi `server.js`.
* **AI & Speech Providers:**
  * **Gemini API (`GEMINI_API_KEY`):** Chatbot LLM, Image to Text, Auto Caption, dan Translate Multi Language.
  * **Groq API (`GROQ_API_KEY`):** Audio to Text (transkripsi suara) serta opsi pelengkap teks/translasi bila diperlukan.
  * **Web Speech API (`speechSynthesis`):** Text to Audio langsung di *browser* tanpa kuota API eksternal.
* **Deployment & Containerization:** `vercel.json` untuk Vercel Hobby dan `Dockerfile` (*multi-stage build* Node.js Alpine) untuk kontainer lokal/server.

## 2. Struktur Folder
```text
omni-ai-studio/
├── api/
│   ├── chat.js              # Handler Chatbot LLM & Translate Multi Language
│   ├── vision.js            # Handler Image to Text & Auto Caption
│   └── transcribe.js        # Handler Audio to Text
├── src/
│   ├── components/
│   │   ├── ModeSelector.jsx         # Switcher All-in-One + 6 skill
│   │   ├── WorkspaceView.jsx        # Tampilan terpadu 2 panel
│   │   ├── ChatSkillView.jsx        # Mode Chatbot LLM mandiri
│   │   ├── AudioSkillView.jsx       # Mode Audio to Text mandiri
│   │   ├── TtsSkillView.jsx         # Mode Text to Audio mandiri
│   │   ├── TranslateSkillView.jsx   # Mode Translate Multi Language mandiri
│   │   ├── VisionSkillView.jsx      # Mode Image to Text & Auto Caption mandiri
│   │   └── ResultToolbar.jsx        # Tombol Salin, Unduh, Putar Suara, Kirim ke Chat
│   ├── hooks/
│   │   └── useSpeechTts.js          # Wrapper Web Speech API
│   ├── services/
│   │   └── aiService.js             # Wrapper fetch ke /api/* dengan normalisasi error
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css
├── server.js                # Entry point HTTP server untuk Docker / lokal produksi
├── Dockerfile
├── .dockerignore
├── vercel.json
├── .env.example
└── package.json