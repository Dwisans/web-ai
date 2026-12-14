import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Captions,
  Image as ImageIcon,
  Loader2,
  ScanText,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  analyzeVision,
  formatFileSize,
  normalizeMimeType,
  readFileAsDataUrl,
  validateImageFile,
} from '../services/aiService';
import ResultToolbar from './ResultToolbar';

const CAPTION_STYLES = [
  { value: 'informatif', label: 'Informatif' },
  { value: 'santai', label: 'Santai & Hangat' },
  { value: 'profesional', label: 'Profesional (LinkedIn)' },
  { value: 'promosi', label: 'Promosi / Marketing' },
  { value: 'puitis', label: 'Estetik & Ringkas' },
];

export default function VisionSkillView({
  initialMode = 'ocr',
  allowModeSwitch = false,
  tts,
  onSendToChat,
  onOpenTts,
  onTranslateText,
  embedded = false,
}) {
  const [visionMode, setVisionMode] = useState(initialMode);
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState('');
  const [prompt, setPrompt] = useState('');
  const [style, setStyle] = useState('informatif');
  const [status, setStatus] = useState('idle'); // idle | ready | loading | success | error
  const [resultText, setResultText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const fileInputRef = useRef(null);

  useEffect(() => {
    setVisionMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const handleSelectFile = async (file) => {
    const validationErr = validateImageFile(file);
    if (validationErr) {
      setStatus('error');
      setErrorMsg(validationErr);
      return;
    }

    try {
      const dataUrl = await readFileAsDataUrl(file);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      setPreviewUrl(URL.createObjectURL(file));
      setImageDataUrl(dataUrl);
      setImageFile(file);
      setResultText('');
      setErrorMsg('');
      setStatus('ready');
    } catch (err) {
      setStatus('error');
      setErrorMsg(err?.message || 'Gagal membaca berkas gambar.');
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      handleSelectFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    const file = e.dataTransfer?.files?.[0];
    if (file) {
      handleSelectFile(file);
    }
  };

  const handleAnalyze = async () => {
    if (!imageFile || !imageDataUrl || status === 'loading') return;
    setStatus('loading');
    setErrorMsg('');

    try {
      const mimeType = normalizeMimeType(imageFile.type) || 'image/jpeg';
      const res = await analyzeVision({
        mode: visionMode,
        imageBase64: imageDataUrl,
        mimeType,
        prompt,
        style,
      });
      setResultText(res.text || '');
      setStatus('success');
    } catch (err) {
      setStatus('error');
      setErrorMsg(err?.message || 'Gagal memproses gambar.');
    }
  };

  const handleReset = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    setImageFile(null);
    setPreviewUrl('');
    setImageDataUrl('');
    setResultText('');
    setErrorMsg('');
    setStatus('idle');
  };

  const isOcr = visionMode === 'ocr';

  const containerClass = embedded
    ? 'space-y-4'
    : 'mx-auto grid max-w-5xl gap-5 lg:grid-cols-12';

  const leftClass = embedded
    ? 'space-y-4 rounded-xl border border-slate-200 bg-white p-4'
    : 'space-y-4 rounded-xl border border-slate-200 bg-white p-5 lg:col-span-5';

  const rightClass = embedded
    ? 'flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-4'
    : 'flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 lg:col-span-7';

  return (
    <div className={containerClass}>
      {/* Left: Image Upload & Controls */}
      <div className={leftClass}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            {isOcr ? (
              <ScanText className="h-4 w-4 text-blue-600" />
            ) : (
              <Captions className="h-4 w-4 text-blue-600" />
            )}
            <h2 className="text-sm font-semibold text-slate-900">
              {isOcr ? 'Image to Text (OCR)' : 'Auto Caption'}
            </h2>
          </div>
          <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
            Gemini Vision • Maks 4 MB
          </span>
        </div>

        {allowModeSwitch && (
          <div className="grid grid-cols-2 gap-1.5 rounded-lg border border-slate-200 bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setVisionMode('ocr')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-colors ${
                isOcr
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <ScanText className="h-3.5 w-3.5" />
              <span>Image to Text</span>
            </button>
            <button
              type="button"
              onClick={() => setVisionMode('caption')}
              className={`inline-flex items-center justify-center gap-1.5 rounded-md py-1.5 text-xs font-medium transition-colors ${
                !isOcr
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Captions className="h-3.5 w-3.5" />
              <span>Auto Caption</span>
            </button>
          </div>
        )}

        {/* Dropzone / Preview */}
        {!imageFile ? (
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            onClick={() => fileInputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') fileInputRef.current?.click();
            }}
            className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center transition-colors hover:border-blue-400 hover:bg-blue-50/40"
          >
            <Upload className="h-7 w-7 text-slate-400" />
            <p className="mt-2 text-xs font-semibold text-slate-800">
              Pilih atau seret gambar ke sini
            </p>
            <p className="mt-1 text-[11px] text-slate-500">
              JPEG, PNG, atau WebP • Maksimum 4 MB
            </p>
          </div>
        ) : (
          <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="truncate text-xs font-semibold text-slate-800">
                  {imageFile.name}
                </p>
                <p className="text-[11px] text-slate-500">
                  {formatFileSize(imageFile.size)}
                </p>
              </div>
              <button
                type="button"
                onClick={handleReset}
                aria-label="Hapus gambar"
                className="rounded p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            {previewUrl && (
              <img
                src={previewUrl}
                alt="Pratinjau gambar"
                className="max-h-56 w-full rounded-lg border border-slate-200 bg-white object-contain"
              />
            )}
          </div>
        )}

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          className="hidden"
        />

        {!isOcr && (
          <div>
            <label className="mb-1 block text-xs font-medium text-slate-700">
              Gaya Caption
            </label>
            <select
              value={style}
              onChange={(e) => setStyle(e.target.value)}
              className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 focus:border-blue-500 focus:outline-none"
            >
              {CAPTION_STYLES.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </div>
        )}

        <div>
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Arahan Tambahan (Opsional)
          </label>
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder={
              isOcr
                ? 'Misal: Ubah tabel ke format Markdown'
                : 'Misal: Untuk unggahan Instagram peluncuran produk'
            }
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
          />
        </div>

        <button
          type="button"
          disabled={!imageFile || status === 'loading'}
          onClick={handleAnalyze}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
        >
          {status === 'loading' ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Memproses Gambar...</span>
            </>
          ) : (
            <span>{isOcr ? 'Ekstrak Teks & Ringkas' : 'Buat Variasi Caption'}</span>
          )}
        </button>
      </div>

      {/* Right: Output */}
      <div className={rightClass}>
        <div className="space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="text-sm font-semibold text-slate-900">
              {isOcr ? 'Hasil Ekstraksi Gambar' : 'Rekomendasi Caption'}
            </h3>
            {status === 'success' && (
              <span className="rounded bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                Selesai
              </span>
            )}
          </div>

          {status === 'idle' && (
            <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center">
              <ImageIcon className="mx-auto h-8 w-8 text-slate-400" />
              <p className="mt-2 text-xs font-medium text-slate-700">
                Belum ada gambar diunggah
              </p>
              <p className="mt-1 text-xs text-slate-500">
                {isOcr
                  ? 'Unggah foto catatan, dokumen, tabel, atau slide untuk mengekstrak teks.'
                  : 'Unggah foto atau ilustrasi untuk menghasilkan beberapa opsi caption.'}
              </p>
            </div>
          )}

          {status === 'ready' && (
            <div className="rounded-xl border border-blue-200 bg-blue-50/50 p-5 text-center">
              <p className="text-xs font-semibold text-blue-900">Gambar siap diproses</p>
              <p className="mt-1 text-xs text-blue-700">
                Tekan tombol proses di sebelah kiri untuk memulai analisis visual.
              </p>
            </div>
          )}

          {status === 'loading' && (
            <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-slate-50 p-8 text-center">
              <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
              <p className="mt-2 text-xs font-medium text-slate-700">
                Menganalisis gambar dengan Gemini Vision...
              </p>
            </div>
          )}

          {status === 'error' && (
            <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <div>
                <p className="font-semibold">Analisis gambar gagal</p>
                <p className="mt-1 text-rose-700">{errorMsg}</p>
              </div>
            </div>
          )}

          {status === 'success' && (
            <div className="space-y-3">
              <pre
                className={`max-h-[380px] overflow-y-auto whitespace-pre-wrap break-words rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-sm leading-relaxed text-slate-800 ${
                  isOcr ? 'font-mono text-xs' : 'font-sans'
                }`}
              >
                {resultText}
              </pre>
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
              filenameBase={isOcr ? 'ocr-omni-ai' : 'caption-omni-ai'}
              sourceType={visionMode}
              sourceTitle={
                imageFile?.name || (isOcr ? 'Ekstraksi Gambar' : 'Auto Caption')
              }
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
