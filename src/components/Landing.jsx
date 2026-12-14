import React from 'react';
import { 
  Sparkles, 
  LayoutGrid, 
  MessageSquareText, 
  Mic, 
  AudioLines, 
  Languages, 
  ScanText, 
  ArrowRight,
  CheckCircle2,
  Cpu
} from 'lucide-react';

export default function Landing({ onStart }) {
  const features = [
    {
      icon: LayoutGrid,
      title: 'All-in-One Workspace',
      desc: 'Gabungkan konteks gambar, audio, dan terjemahan ke dalam diskusi LLM.'
    },
    {
      icon: MessageSquareText,
      title: 'Chatbot LLM',
      desc: 'Percakapan multi-turn dengan system prompt dan lampiran konteks.'
    },
    {
      icon: Mic,
      title: 'Audio to Text',
      desc: 'Rekam mikrofon atau unggah audio singkat untuk transkripsi.'
    },
    {
      icon: AudioLines,
      title: 'Text to Audio',
      desc: 'Bacakan teks menjadi suara langsung di browser tanpa kuota API.'
    },
    {
      icon: Languages,
      title: 'Translate',
      desc: 'Terjemahan multibahasa dengan pilihan gaya bahasa alami hingga formal.'
    },
    {
      icon: ScanText,
      title: 'Image to Text (OCR)',
      desc: 'Ekstrak teks dan ringkasan dari foto catatan, dokumen, atau slide.'
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col justify-between">
      {/* Top Bar */}
      <header className="border-b border-slate-200 bg-white/80 backdrop-blur-sm sticky top-0 z-30">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 py-4 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-blue-200 bg-blue-50 text-blue-600">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="font-bold text-slate-900 tracking-tight text-lg">Omni AI Studio</span>
          </div>
          <button
            onClick={onStart}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors"
          >
            <span>Buka Studio</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      </header>

      {/* Hero Content */}
      <main className="mx-auto max-w-7xl px-4 sm:px-6 py-12 sm:py-20 flex-1 flex flex-col justify-center">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          {/* Left: Title & CTA */}
          <div className="lg:col-span-7">
            <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3 py-1 text-xs font-medium text-blue-700 mb-6">
              <span className="h-1.5 w-1.5 rounded-full bg-blue-600" />
              Platform AI Terpadu & Ringan
            </div>
            <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-slate-900 leading-tight">
              Eksplorasi AI Tanpa Batas, Langsung dari Browser Anda.
            </h1>
            <p className="mt-6 text-base sm:text-lg text-slate-600 leading-relaxed">
              Studio kecerdasan buatan modular yang menggabungkan transkripsi audio, 
              penerjemahan, pengenalan teks gambar (OCR), dan asisten LLM dalam satu antarmuka yang bersih dan responsif.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <button
                onClick={onStart}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-blue-700 transition-colors"
              >
                <span>Mulai Sekarang</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Right: Interactive AI Illustration Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xl relative overflow-hidden">
              <div className="absolute top-0 right-0 bg-blue-50 border-b border-l border-blue-100 px-3 py-1 rounded-bl-xl text-[11px] font-semibold text-blue-600 flex items-center gap-1.5">
                <Cpu className="h-3.5 w-3.5" />
                Live Demo Preview
              </div>

              <div className="space-y-4 pt-2">
                <div className="flex items-center gap-3">
                  <div className="h-8 w-8 rounded-lg bg-blue-600 flex items-center justify-center text-white font-bold text-xs">AI</div>
                  <div>
                    <h4 className="text-xs font-bold text-slate-900">Omni Workspace Engine</h4>
                    <p className="text-[11px] text-slate-400">Siap memproses multi-modal</p>
                  </div>
                </div>

                <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 space-y-2 text-xs">
                  <div className="flex items-center justify-between text-slate-500">
                    <span>Status Modul Aktif</span>
                    <span className="text-emerald-600 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="h-3.5 w-3.5" /> 6 Aktif
                    </span>
                  </div>
                  <div className="h-1 w-full bg-slate-200 rounded-full overflow-hidden">
                    <div className="h-full bg-blue-600 w-full rounded-full"></div>
                  </div>
                </div>

                <div className="space-y-2 pt-1 text-xs">
                  <div className="p-2.5 rounded-lg border border-slate-100 bg-white flex items-center justify-between text-slate-700 shadow-sm">
                    <span className="flex items-center gap-2 font-medium">
                      <ScanText className="h-4 w-4 text-blue-600" /> OCR & Image Analysis
                    </span>
                    <span className="text-[10px] bg-slate-100 px-2 py-0.5 rounded text-slate-600">Ready</span>
                  </div>
                  <div className="p-2.5 rounded-lg border border-slate-100 bg-white flex items-center justify-between text-slate-700 shadow-sm">
                    <span className="flex items-center gap-2 font-medium">
                      <Mic className="h-4 w-4 text-blue-600" /> Speech & Audio
                    </span>
                    <span className="text-[10px] bg-slate-100 px-2 py-0.5 rounded text-slate-600">Ready</span>
                  </div>
                  <div className="p-2.5 rounded-lg border border-slate-100 bg-white flex items-center justify-between text-slate-700 shadow-sm">
                    <span className="flex items-center gap-2 font-medium">
                      <Languages className="h-4 w-4 text-blue-600" /> Translation Engine
                    </span>
                    <span className="text-[10px] bg-slate-100 px-2 py-0.5 rounded text-slate-600">Ready</span>
                  </div>
                </div>

                <button
                  onClick={onStart}
                  className="w-full mt-2 py-2.5 bg-slate-900 text-white rounded-xl text-xs font-medium hover:bg-slate-800 transition-colors flex items-center justify-center gap-2"
                >
                  <span>Coba Fitur Sekarang</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Feature Grid */}
        <div className="mt-20 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f, i) => {
            const Icon = f.icon;
            return (
              <div 
                key={i} 
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm hover:shadow-md transition-shadow flex flex-col justify-between"
              >
                <div>
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-slate-100 bg-slate-50 text-blue-600 mb-4">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="font-semibold text-slate-900 text-base">{f.title}</h3>
                  <p className="mt-2 text-sm text-slate-500 leading-relaxed">{f.desc}</p>
                </div>
              </div>
            );
          })}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-white py-6 text-center text-xs text-slate-500">
        <p>© {new Date().getFullYear()} Omni AI Studio. Dibangun untuk efisiensi dan kecepatan.</p>
      </footer>
    </div>
  );
}
