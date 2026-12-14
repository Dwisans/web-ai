import React from 'react';
import {
  AudioLines,
  Captions,
  Languages,
  LayoutGrid,
  MessageSquareText,
  Mic,
  ScanText,
  Sparkles,
} from 'lucide-react';

export const MODES = [
  {
    id: 'workspace',
    label: 'All-in-One',
    shortLabel: 'Workspace',
    description: 'Workspace terpadu dengan Chat LLM dan dukungan lampiran file.',
    icon: LayoutGrid,
    badge: 'Terpadu',
  },
  {
    id: 'audio',
    label: 'Audio to Text',
    shortLabel: 'Audio',
    description: 'Rekam mikrofon atau unggah audio singkat untuk transkripsi.',
    icon: Mic,
  },
  {
    id: 'tts',
    label: 'Text to Audio',
    shortLabel: 'Suara',
    description: 'Bacakan teks menjadi suara langsung di browser tanpa kuota API.',
    icon: AudioLines,
  },
  {
    id: 'translate',
    label: 'Translate',
    shortLabel: 'Translate',
    description: 'Terjemahan multibahasa dengan pilihan gaya bahasa alami hingga formal.',
    icon: Languages,
  },
  {
    id: 'ocr',
    label: 'Image to Text',
    shortLabel: 'OCR',
    description: 'Ekstrak teks dan ringkasan dari foto catatan, dokumen, atau slide.',
    icon: ScanText,
  },
  {
    id: 'caption',
    label: 'Auto Caption',
    shortLabel: 'Caption',
    description: 'Buat variasi caption dan tagar media sosial otomatis dari gambar.',
    icon: Captions,
  },
];

export default function ModeSelector({ activeMode, onSelectMode, contextCount = 0 }) {
  const current = MODES.find((m) => m.id === activeMode) || MODES[0];

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto max-w-7xl px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-blue-200 bg-blue-50 text-blue-600">
              <Sparkles className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold tracking-tight text-slate-900 sm:text-lg">
                  Omni AI Studio
                </h1>
                <span className="hidden rounded-md border border-slate-200 bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 sm:inline-block">
                  Mode: {current.label}
                </span>
              </div>
              <p className="text-xs text-slate-500">{current.description}</p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 font-medium text-slate-700">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              Konteks aktif: {contextCount}
            </span>
          </div>
        </div>

        <nav
          aria-label="Pilihan Mode AI"
          className="-mx-1 flex items-center gap-1.5 overflow-x-auto pb-3 pt-0.5"
        >
          {MODES.map((mode) => {
            const Icon = mode.icon;
            const isActive = mode.id === activeMode;
            return (
              <button
                key={mode.id}
                type="button"
                onClick={() => onSelectMode(mode.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors sm:text-sm ${
                  isActive
                    ? 'border-blue-600 bg-blue-600 text-white'
                    : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                }`}
              >
                <Icon className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" />
                <span>{mode.label}</span>
                {mode.badge && (
                  <span
                    className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                      isActive ? 'bg-blue-500 text-white' : 'bg-blue-50 text-blue-700'
                    }`}
                  >
                    {mode.badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
