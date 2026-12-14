import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  FileAudio,
  Loader2,
  Mic,
  Square,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  MAX_RECORDING_SECONDS,
  formatFileSize,
  transcribeAudio,
  validateAudioFile,
} from '../services/aiService';
import ResultToolbar from './ResultToolbar';

function formatTimer(seconds) {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function AudioSkillView({
  tts,
  onSendToChat,
  onOpenTts,
  onTranslateText,
  embedded = false,
}) {
  const [audioFile, setAudioFile] = useState(null);
  const [audioUrl, setAudioUrl] = useState('');
  const [language, setLanguage] = useState('auto');
  const [isRecording, setIsRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [status, setStatus] = useState('idle'); // idle | ready | loading | success | error
  const [resultText, setResultText] = useState('');
  const [detectedLang, setDetectedLang] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const fileInputRef = useRef(null);
  const mediaRecorderRef = useRef(null);
  const streamRef = useRef(null);
  const timerRef = useRef(null);
  const chunksRef = useRef([]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
      }
      if (audioUrl) URL.revokeObjectURL(audioUrl);
    };
  }, [audioUrl]);

  const setStagedFile = (file) => {
    const validationErr = validateAudioFile(file);
    if (validationErr) {
      setStatus('error');
      setErrorMsg(validationErr);
      return;
    }

    if (audioUrl) URL.revokeObjectURL(audioUrl);
    const nextUrl = URL.createObjectURL(file);
    setAudioFile(file);
    setAudioUrl(nextUrl);
    setResultText('');
    setDetectedLang('');
    setErrorMsg('');
    setStatus('ready');
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setStagedFile(file);
    }
    e.target.value = '';
  };

  const stopRecording = () => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const startRecording = async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      setStatus('error');
      setErrorMsg('Browser Anda tidak mendukung perekaman mikrofon.');
      return;
    }

    setErrorMsg('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const preferredTypes = [
        'audio/webm;codecs=opus',
        'audio/webm',
        'audio/ogg;codecs=opus',
        'audio/mp4',
      ];
      const mimeType =
        preferredTypes.find((type) => MediaRecorder.isTypeSupported?.(type)) || '';

      const recorder = mimeType
        ? new MediaRecorder(stream, { mimeType })
        : new MediaRecorder(stream);

      chunksRef.current = [];
      mediaRecorderRef.current = recorder;

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        streamRef.current = null;

        const actualMime = recorder.mimeType || mimeType || 'audio/webm';
        const ext = actualMime.includes('mp4')
          ? 'mp4'
          : actualMime.includes('ogg')
          ? 'ogg'
          : 'webm';
        const blob = new Blob(chunksRef.current, { type: actualMime });
        const recordedFile = new File([blob], `rekaman-${Date.now()}.${ext}`, {
          type: actualMime,
        });
        setStagedFile(recordedFile);
      };

      recorder.start();
      setIsRecording(true);
      setRecordSeconds(0);

      timerRef.current = setInterval(() => {
        setRecordSeconds((prev) => {
          if (prev + 1 >= MAX_RECORDING_SECONDS) {
            stopRecording();
            return MAX_RECORDING_SECONDS;
          }
          return prev + 1;
        });
      }, 1000);
    } catch {
      setStatus('error');
      setErrorMsg(
        'Izin mikrofon ditolak atau perangkat audio tidak ditemukan. Anda tetap dapat mengunggah berkas audio.'
      );
    }
  };

  const handleTranscribe = async () => {
    if (!audioFile || status === 'loading') return;
    setStatus('loading');
    setErrorMsg('');

    try {
      const res = await transcribeAudio({ file: audioFile, language });
      setResultText(res.text || '');
      setDetectedLang(res.language || '');
      setStatus('success');
    } catch (err) {
      setStatus('error');
      setErrorMsg(err?.message || 'Gagal melakukan transkripsi audio.');
    }
  };

  const handleReset = () => {
    if (isRecording) stopRecording();
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioFile(null);
    setAudioUrl('');
    setResultText('');
    setDetectedLang('');
    setErrorMsg('');
    setRecordSeconds(0);
    setStatus('idle');
  };

  const containerClass = embedded
    ? 'space-y-4'
    : 'mx-auto grid max-w-5xl gap-5 lg:grid-cols-12';

  const inputCardClass = embedded
    ? 'space-y-4 rounded-xl border border-slate-200 bg-white p-4'
    : 'space-y-4 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5';

  const outputCardClass = embedded
    ? 'flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4'
    : 'flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7';

  return (
    <div className={containerClass}>
      {/* Input Card */}
      <div className={inputCardClass}>
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <Mic className="h-4 w-4 text-blue-600" />
            <h2 className="text-sm font-semibold text-slate-900">Audio to Text</h2>
          </div>
          <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
            Groq / Gemini • Maks 4 MB
          </span>
        </div>

        {/* Recording & Upload Actions */}
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={isRecording ? stopRecording : startRecording}
            disabled={status === 'loading'}
            className={`inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-xs font-semibold transition-colors ${
              isRecording
                ? 'border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100'
                : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-blue-300 hover:bg-blue-50'
            }`}
          >
            {isRecording ? (
              <>
                <Square className="h-3.5 w-3.5 fill-rose-600 text-rose-600" />
                <span>Stop ({formatTimer(recordSeconds)})</span>
              </>
            ) : (
              <>
                <Mic className="h-4 w-4 text-blue-600" />
                <span>Rekam Mikrofon</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={isRecording || status === 'loading'}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs font-semibold text-slate-800 transition-colors hover:border-slate-300 hover:bg-slate-50 disabled:opacity-50"
          >
            <Upload className="h-4 w-4 text-slate-600" />
            <span>Unggah Berkas Audio</span>
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept=".webm,.mp3,.mpeg,.mp4,.m4a,.wav,.ogg,audio/*"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        <p className="text-[11px] leading-relaxed text-slate-500">
          Format didukung: WebM, MP3, MP4/M4A, WAV, OGG. Batas unggahan 4 MB dan durasi
          rekaman langsung maksimal 3 menit.
        </p>

        {isRecording && (
          <div className="flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
            <span className="inline-flex items-center gap-2 font-medium">
              <span className="h-2 w-2 animate-pulse rounded-full bg-rose-500" />
              Merekam suara...
            </span>
            <span className="font-mono font-semibold">
              {formatTimer(recordSeconds)} / {formatTimer(MAX_RECORDING_SECONDS)}
            </span>
          </div>
        )}

        {/* Staged Audio Preview */}
        {audioFile && !isRecording && (
          <div className="space-y-2.5 rounded-lg border border-slate-200 bg-slate-50 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-2">
                <FileAudio className="h-4 w-4 shrink-0 text-blue-600" />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-slate-800">
                    {audioFile.name}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {formatFileSize(audioFile.size)}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleReset}
                aria-label="Hapus audio"
                className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            {audioUrl && (
              <audio controls src={audioUrl} className="h-9 w-full" />
            )}
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Bahasa Audio (Opsional)
          </label>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
          >
            <option value="auto">Deteksi Otomatis</option>
            <option value="id">Bahasa Indonesia (id)</option>
            <option value="en">English (en)</option>
            <option value="ja">Jepang (ja)</option>
            <option value="ko">Korea (ko)</option>
            <option value="ar">Arab (ar)</option>
          </select>
        </div>

        <button
          type="button"
          disabled={!audioFile || isRecording || status === 'loading'}
          onClick={handleTranscribe}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {status === 'loading' ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Mentranskripsi Audio...</span>
            </>
          ) : (
            <span>Transkripsi ke Teks</span>
          )}
        </button>
      </div>

      {/* Output Card */}
      <div className={outputCardClass}>
        <div className="space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-semibold text-slate-900">Hasil Transkripsi</h3>
            {detectedLang && status === 'success' && (
              <span className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                Bahasa: {detectedLang}
              </span>
            )}
          </div>

          {status === 'idle' && (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center">
              <FileAudio className="mx-auto h-8 w-8 text-slate-400" />
              <p className="mt-2 text-xs font-medium text-slate-700">
                Belum ada audio dipilih
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Rekam suara lewat mikrofon atau unggah berkas audio untuk mulai transkripsi.
              </p>
            </div>
          )}

          {status === 'ready' && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-5 text-center">
              <p className="text-xs font-semibold text-blue-900">Audio siap diproses</p>
              <p className="mt-1 text-xs text-blue-700">
                Tekan tombol &ldquo;Transkripsi ke Teks&rdquo; untuk mengubah suara menjadi teks.
              </p>
            </div>
          )}

          {status === 'loading' && (
            <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-8 text-center">
              <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
              <p className="mt-2 text-xs font-medium text-slate-700">
                Sedang mentranskripsi audio menjadi teks...
              </p>
            </div>
          )}

          {status === 'error' && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <div>
                <p className="font-semibold">Transkripsi gagal</p>
                <p className="mt-1 text-rose-700">{errorMsg}</p>
              </div>
            </div>
          )}

          {status === 'success' && (
            <div className="space-y-3">
              <textarea
                rows={embedded ? 5 : 9}
                value={resultText}
                onChange={(e) => setResultText(e.target.value)}
                className="w-full rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm leading-relaxed text-slate-800 focus:border-blue-500 focus:bg-white focus:outline-none"
              />
              {onTranslateText && (
                <button
                  type="button"
                  onClick={() => onTranslateText(resultText)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:border-blue-300 hover:bg-blue-50"
                >
                  Terjemahkan Hasil Ini
                </button>
              )}
            </div>
          )}
        </div>

        {status === 'success' && resultText && (
          <div className="mt-4">
            <ResultToolbar
              text={resultText}
              filenameBase="transkripsi-omni-ai"
              sourceType="audio"
              sourceTitle={audioFile?.name || 'Transkripsi Audio'}
              tts={tts}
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
