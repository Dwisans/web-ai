import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowLeftRight,
  Languages,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import { LANGUAGES, translateText } from '../services/aiService';
import ResultToolbar from './ResultToolbar';

const TONES = [
  { value: 'natural', label: 'Natural (Alami)' },
  { value: 'formal', label: 'Formal / Profesional' },
  { value: 'casual', label: 'Santai' },
  { value: 'academic', label: 'Akademis' },
];

const TTS_LANG_MAP = {
  id: 'id-ID',
  en: 'en-US',
  ja: 'ja-JP',
  ko: 'ko-KR',
  zh: 'zh-CN',
  ar: 'ar-SA',
  fr: 'fr-FR',
  de: 'de-DE',
  es: 'es-ES',
};

export default function TranslateSkillView({
  tts,
  onSendToChat,
  onOpenTts,
  initialText = '',
  embedded = false,
}) {
  const [text, setText] = useState(initialText || '');
  const [sourceLang, setSourceLang] = useState('auto');
  const [targetLang, setTargetLang] = useState('en');
  const [tone, setTone] = useState('natural');
  const [status, setStatus] = useState(initialText ? 'ready' : 'idle');
  const [resultText, setResultText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (initialText) {
      setText(initialText);
      setStatus('ready');
    }
  }, [initialText]);

  const handleSwap = () => {
    if (sourceLang === 'auto') return;
    const prevSource = sourceLang;
    setSourceLang(targetLang);
    setTargetLang(prevSource);
    if (resultText) {
      setText(resultText);
      setResultText('');
      setStatus('ready');
    }
  };

  const handleTranslate = async () => {
    const trimmed = text.trim();
    if (!trimmed || status === 'loading') return;

    setStatus('loading');
    setErrorMsg('');

    try {
      const res = await translateText({
        text: trimmed,
        sourceLang,
        targetLang,
        tone,
      });
      setResultText(res.text || '');
      setStatus('success');
    } catch (err) {
      setStatus('error');
      setErrorMsg(err?.message || 'Gagal menerjemahkan teks.');
    }
  };

  const handleReset = () => {
    setText('');
    setResultText('');
    setErrorMsg('');
    setStatus('idle');
  };

  const containerClass = embedded
    ? 'space-y-4'
    : 'mx-auto grid max-w-5xl gap-5 lg:grid-cols-12';

  const leftClass = embedded
    ? 'space-y-4 rounded-xl border border-slate-200 bg-white p-4'
    : 'space-y-4 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-6';

  const rightClass = embedded
    ? 'flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4'
    : 'flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 lg:col-span-6';

  return (
    <div className={containerClass}>
      <div className={leftClass}>
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Languages className="h-4 w-4 text-blue-600" />
            <h2 className="text-sm font-semibold text-slate-900">Translate Multi Language</h2>
          </div>
          <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
            Gemini
          </span>
        </div>

        {/* Language Row */}
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="mb-1 block text-xs font-medium text-slate-700">Dari Bahasa</label>
            <select
              value={sourceLang}
              onChange={(e) => setSourceLang(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
            >
              {LANGUAGES.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={handleSwap}
            disabled={sourceLang === 'auto'}
            title={
              sourceLang === 'auto'
                ? 'Pilih bahasa sumber spesifik untuk menukar'
                : 'Tukar bahasa'
            }
            className="inline-flex h-[34px] items-center justify-center rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ArrowLeftRight className="h-4 w-4" />
          </button>

          <div className="flex-1">
            <label className="mb-1 block text-xs font-medium text-slate-700">Ke Bahasa</label>
            <select
              value={targetLang}
              onChange={(e) => setTargetLang(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
            >
              {LANGUAGES.filter((l) => l.code !== 'auto').map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">Gaya Bahasa</label>
          <select
            value={tone}
            onChange={(e) => setTone(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
          >
            {TONES.map((t) => (
              <option key={t.value} value={t.value}>
                {t.label}
              </option>
            ))}
          </select>
        </div>

        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="text-xs font-medium text-slate-700">Teks Sumber</label>
            {text && (
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-rose-600"
              >
                <RotateCcw className="h-3 w-3" />
                <span>Reset</span>
              </button>
            )}
          </div>
          <textarea
            rows={embedded ? 4 : 7}
            value={text}
            onChange={(e) => {
              const val = e.target.value;
              setText(val);
              if (status !== 'loading') {
                setStatus(val.trim() ? 'ready' : 'idle');
              }
            }}
            placeholder="Masukkan teks yang ingin diterjemahkan..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
          />
        </div>

        <button
          type="button"
          disabled={!text.trim() || status === 'loading'}
          onClick={handleTranslate}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {status === 'loading' ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Menerjemahkan...</span>
            </>
          ) : (
            <span>Terjemahkan Teks</span>
          )}
        </button>
      </div>

      {/* Output Card */}
      <div className={rightClass}>
        <div className="space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-semibold text-slate-900">Hasil Terjemahan</h3>
            {status === 'success' && (
              <span className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                Target: {targetLang.toUpperCase()}
              </span>
            )}
          </div>

          {status === 'idle' && (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center">
              <Languages className="mx-auto h-8 w-8 text-slate-400" />
              <p className="mt-2 text-xs font-medium text-slate-700">
                Masukkan teks untuk diterjemahkan
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Pilih bahasa sumber, bahasa target, dan gaya terjemahan yang diinginkan.
              </p>
            </div>
          )}

          {status === 'ready' && !resultText && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-5 text-center">
              <p className="text-xs font-semibold text-blue-900">Teks siap diterjemahkan</p>
              <p className="mt-1 text-xs text-blue-700">
                Tekan tombol &ldquo;Terjemahkan Teks&rdquo; untuk memproses.
              </p>
            </div>
          )}

          {status === 'loading' && (
            <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-8 text-center">
              <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
              <p className="mt-2 text-xs font-medium text-slate-700">
                Menyusun terjemahan akurat...
              </p>
            </div>
          )}

          {status === 'error' && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <div>
                <p className="font-semibold">Terjemahan gagal</p>
                <p className="mt-1 text-rose-700">{errorMsg}</p>
              </div>
            </div>
          )}

          {status === 'success' && (
            <div className="rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-800 whitespace-pre-wrap break-words">
              {resultText}
            </div>
          )}
        </div>

        {status === 'success' && resultText && (
          <div className="mt-4">
            <ResultToolbar
              text={resultText}
              filenameBase={`terjemahan-${targetLang}`}
              sourceType="translate"
              sourceTitle={`Terjemahan (${targetLang.toUpperCase()})`}
              tts={tts}
              ttsLang={TTS_LANG_MAP[targetLang] || 'en-US'}
              onSendToChat={onSendToChat}
              onOpenTts={onOpenTts}
              compact={embedded}
            />
          </div>
        )}
      </div>
    </div>
  );
}
