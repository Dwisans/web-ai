import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  AudioLines,
  Download,
  FileAudio,
  Loader2,
  Pause,
  Play,
  RotateCcw,
  Square,
  Volume2,
} from 'lucide-react';
import { generateTtsAudio } from '../services/aiService';

const SAMPLE_TEXTS = [
  {
    label: 'Indonesia (Ringkasan)',
    lang: 'id-ID',
    text: 'Selamat datang di Omni AI Studio. Aplikasi ini membantu Anda mengolah teks, suara, dan gambar dalam satu ruang kerja terpadu.',
  },
  {
    label: 'English (Presentation)',
    lang: 'en-US',
    text: 'Welcome to Omni AI Studio. You can transcribe audio, extract text from images, translate languages, and listen directly in your browser.',
  },
];

const AI_VOICES = [
  { value: 'Kore', label: 'Kore (Jelas & Seimbang)' },
  { value: 'Aoede', label: 'Aoede (Hangat & Natural)' },
  { value: 'Puck', label: 'Puck (Cerah & Energik)' },
  { value: 'Charon', label: 'Charon (Dalam & Tenang)' },
  { value: 'Fenrir', label: 'Fenrir (Tegas)' },
];

function base64ToBlobUrl(base64, mimeType) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const blob = new Blob([bytes], { type: mimeType });
  return URL.createObjectURL(blob);
}

function triggerDownload(url, filename) {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export default function TtsSkillView({ tts, initialText = '' }) {
  const [text, setText] = useState(initialText || '');
  const [lang, setLang] = useState('id-ID');
  const [voiceURI, setVoiceURI] = useState('');
  const [rate, setRate] = useState(1);
  const [pitch, setPitch] = useState(1);

  const [aiVoice, setAiVoice] = useState('Kore');
  const [downloadStatus, setDownloadStatus] = useState('idle'); // idle | loading | success | error
  const [downloadError, setDownloadError] = useState('');
  const [generatedAudioUrl, setGeneratedAudioUrl] = useState('');
  const [generatedKey, setGeneratedKey] = useState('');

  useEffect(() => {
    if (initialText) {
      setText(initialText);
    }
  }, [initialText]);

  useEffect(() => {
    return () => {
      if (generatedAudioUrl) {
        URL.revokeObjectURL(generatedAudioUrl);
      }
    };
  }, [generatedAudioUrl]);

  const filteredVoices = useMemo(() => {
    if (!tts?.voices?.length) return [];
    const prefix = lang.split('-')[0].toLowerCase();
    const matching = tts.voices.filter((v) => v.lang.toLowerCase().startsWith(prefix));
    return matching.length > 0 ? matching : tts.voices;
  }, [tts?.voices, lang]);

  const uiState = useMemo(() => {
    if (!tts?.isSupported || tts?.error) return 'error';
    if (tts?.isSpeaking) return 'speaking';
    if (text.trim()) return 'ready';
    return 'idle';
  }, [tts?.isSupported, tts?.error, tts?.isSpeaking, text]);

  const handlePlay = () => {
    tts.speak(text, { lang, voiceURI, rate, pitch });
  };

  const handleDownloadAudio = async () => {
    const trimmed = text.trim();
    if (!trimmed || downloadStatus === 'loading') return;

    const currentKey = `${aiVoice}::${trimmed}`;
    if (generatedAudioUrl && generatedKey === currentKey) {
      triggerDownload(generatedAudioUrl, 'omni-ai-audio.wav');
      return;
    }

    setDownloadStatus('loading');
    setDownloadError('');

    try {
      const res = await generateTtsAudio({ text: trimmed, voiceName: aiVoice });
      if (generatedAudioUrl) {
        URL.revokeObjectURL(generatedAudioUrl);
      }
      const nextUrl = base64ToBlobUrl(res.audioBase64, res.mimeType || 'audio/wav');
      setGeneratedAudioUrl(nextUrl);
      setGeneratedKey(currentKey);
      setDownloadStatus('success');
      triggerDownload(nextUrl, 'omni-ai-audio.wav');
    } catch (err) {
      setDownloadStatus('error');
      setDownloadError(err?.message || 'Gagal membuat berkas audio.');
    }
  };

  const handleDownloadText = (ext) => {
    const trimmed = text.trim();
    if (!trimmed) return;
    const blob = new Blob([trimmed], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    triggerDownload(url, `omni-ai-teks.${ext}`);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto grid max-w-5xl gap-5 lg:grid-cols-12">
      {/* Left: Input & Voice Controls */}
      <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <AudioLines className="h-4 w-4 text-blue-600" />
            <h2 className="text-sm font-semibold text-slate-900">Text to Audio</h2>
          </div>
          <span className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
            Web Speech API (Gratis / Tanpa Kuota)
          </span>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-xs font-medium text-slate-700">Teks untuk Dibacakan</label>
            <span className="text-[11px] text-slate-400">{text.length} karakter</span>
          </div>
          <textarea
            rows={7}
            value={text}
            onChange={(e) => {
              setText(e.target.value);
              if (tts.error) tts.clearError();
              if (downloadError) setDownloadError('');
            }}
            placeholder="Ketik atau tempel teks di sini untuk diubah menjadi suara..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-500">Contoh cepat:</span>
          {SAMPLE_TEXTS.map((sample) => (
            <button
              key={sample.label}
              type="button"
              onClick={() => {
                setText(sample.text);
                setLang(sample.lang);
                setVoiceURI('');
              }}
              className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 hover:border-blue-300 hover:bg-blue-50"
            >
              {sample.label}
            </button>
          ))}
          {text && (
            <button
              type="button"
              onClick={() => {
                tts.stop();
                setText('');
                setDownloadStatus('idle');
                setDownloadError('');
              }}
              className="ml-auto inline-flex items-center gap-1 text-xs text-slate-500 hover:text-rose-600"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset</span>
            </button>
          )}
        </div>

        <div className="grid gap-3 pt-1 sm:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">Bahasa</label>
            <select
              value={lang}
              onChange={(e) => {
                setLang(e.target.value);
                setVoiceURI('');
              }}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
            >
              <option value="id-ID">Bahasa Indonesia (id-ID)</option>
              <option value="en-US">English US (en-US)</option>
              <option value="en-GB">English UK (en-GB)</option>
              <option value="ja-JP">日本語 (ja-JP)</option>
              <option value="ko-KR">한국어 (ko-KR)</option>
              <option value="ar-SA">العربية (ar-SA)</option>
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Suara Browser ({filteredVoices.length})
            </label>
            <select
              value={voiceURI}
              onChange={(e) => setVoiceURI(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
            >
              <option value="">Otomatis sesuai bahasa</option>
              {filteredVoices.map((v) => (
                <option key={v.voiceURI} value={v.voiceURI}>
                  {v.name} ({v.lang})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 rounded-lg border border-slate-200 bg-slate-50 p-3 sm:grid-cols-2">
          <div>
            <div className="mb-1 flex justify-between text-xs text-slate-700">
              <span>Kecepatan</span>
              <span className="font-mono font-medium">{rate.toFixed(1)}x</span>
            </div>
            <input
              type="range"
              min="0.6"
              max="1.6"
              step="0.1"
              value={rate}
              onChange={(e) => setRate(Number(e.target.value))}
              className="w-full accent-blue-600"
            />
          </div>
          <div>
            <div className="mb-1 flex justify-between text-xs text-slate-700">
              <span>Nada (Pitch)</span>
              <span className="font-mono font-medium">{pitch.toFixed(1)}</span>
            </div>
            <input
              type="range"
              min="0.7"
              max="1.4"
              step="0.1"
              value={pitch}
              onChange={(e) => setPitch(Number(e.target.value))}
              className="w-full accent-blue-600"
            />
          </div>
        </div>
      </div>

      {/* Right: Playback Status, Controls & Download Menu */}
      <div className="flex flex-col justify-between gap-5 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5">
        <div className="space-y-4">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Kontrol Pemutaran</h3>
            <p className="mt-1 text-xs text-slate-500">
              Pemutaran langsung memakai speech engine browser tanpa kuota API.
            </p>
          </div>

          {uiState === 'error' && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <div>
                <p className="font-semibold">Pemutaran suara tidak tersedia</p>
                <p className="mt-1 text-rose-700">
                  {tts.error || 'Browser tidak mendukung Web Speech API.'}
                </p>
              </div>
            </div>
          )}

          {uiState === 'idle' && (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-5 text-center">
              <Volume2 className="mx-auto h-7 w-7 text-slate-400" />
              <p className="mt-2 text-xs font-medium text-slate-700">
                Belum ada teks untuk dibacakan
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Isi teks di kolom kiri atau pilih salah satu contoh cepat.
              </p>
            </div>
          )}

          {uiState === 'ready' && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-center">
              <Volume2 className="mx-auto h-7 w-7 text-blue-600" />
              <p className="mt-2 text-xs font-semibold text-slate-900">Siap Dibacakan</p>
              <p className="mt-1 text-xs text-slate-500">
                {text.trim().split(/\s+/).length} kata • Bahasa {lang}
              </p>
            </div>
          )}

          {uiState === 'speaking' && (
            <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-center">
              <AudioLines className="mx-auto h-7 w-7 animate-pulse text-blue-600" />
              <p className="mt-2 text-xs font-semibold text-blue-900">
                {tts.isPaused ? 'Pemutaran Dijeda' : 'Sedang Membacakan Teks...'}
              </p>
              <p className="mt-1 text-xs text-blue-700">
                Kecepatan {rate.toFixed(1)}x • Nada {pitch.toFixed(1)}
              </p>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!text.trim() || !tts.isSupported}
              onClick={handlePlay}
              className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
            >
              <Play className="h-4 w-4" />
              <span>{tts.isSpeaking ? 'Putar Ulang' : 'Putar Suara'}</span>
            </button>

            {tts.isSpeaking && (
              <>
                <button
                  type="button"
                  onClick={tts.isPaused ? tts.resume : tts.pause}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  {tts.isPaused ? (
                    <>
                      <Play className="h-3.5 w-3.5" />
                      <span>Lanjut</span>
                    </>
                  ) : (
                    <>
                      <Pause className="h-3.5 w-3.5" />
                      <span>Jeda</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={tts.stop}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-medium text-rose-700 hover:bg-rose-100"
                >
                  <Square className="h-3.5 w-3.5" />
                  <span>Hentikan</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* Download Menu Section */}
        <div className="space-y-3 border-t border-slate-200 pt-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-1.5">
              <FileAudio className="h-4 w-4 text-slate-600" />
              <h4 className="text-xs font-semibold text-slate-900">Menu Unduh</h4>
            </div>
            <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">
              Audio (.wav) & Teks
            </span>
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-600">
              Suara AI untuk Berkas Unduhan (.wav)
            </label>
            <select
              value={aiVoice}
              onChange={(e) => setAiVoice(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
            >
              {AI_VOICES.map((v) => (
                <option key={v.value} value={v.value}>
                  {v.label}
                </option>
              ))}
            </select>
          </div>

          {downloadStatus === 'error' && downloadError && (
            <div className="flex items-start gap-2 rounded-lg border border-rose-200 bg-rose-50 p-2.5 text-[11px] text-rose-800">
              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
              <span>{downloadError}</span>
            </div>
          )}

          {generatedAudioUrl && generatedKey === `${aiVoice}::${text.trim()}` && (
            <audio controls src={generatedAudioUrl} className="h-9 w-full" />
          )}

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!text.trim() || downloadStatus === 'loading'}
              onClick={handleDownloadAudio}
              className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-2 text-xs font-semibold text-blue-700 transition-colors hover:bg-blue-100 disabled:cursor-not-allowed disabled:border-slate-200 disabled:bg-slate-100 disabled:text-slate-400"
            >
              {downloadStatus === 'loading' ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Membuat Audio...</span>
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5" />
                  <span>Unduh Audio (.wav)</span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={!text.trim()}
              onClick={() => handleDownloadText('txt')}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              <span>.txt</span>
            </button>

            <button
              type="button"
              disabled={!text.trim()}
              onClick={() => handleDownloadText('md')}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Download className="h-3.5 w-3.5" />
              <span>.md</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
