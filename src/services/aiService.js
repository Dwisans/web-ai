export const MAX_FILE_BYTES = 4 * 1024 * 1024; // 4 MB
export const MAX_RECORDING_SECONDS = 180; // 3 menit

export const ALLOWED_IMAGE_MIMES = ['image/jpeg', 'image/png', 'image/webp'];
export const ALLOWED_AUDIO_MIMES = [
  'audio/webm',
  'audio/mp4',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/ogg',
];

export const LANGUAGES = [
  { code: 'auto', label: 'Deteksi Otomatis' },
  { code: 'id', label: 'Bahasa Indonesia' },
  { code: 'en', label: 'English (Inggris)' },
  { code: 'ja', label: '日本語 (Jepang)' },
  { code: 'ko', label: '한국어 (Korea)' },
  { code: 'zh', label: '中文 (Mandarin)' },
  { code: 'ar', label: 'العربية (Arab)' },
  { code: 'fr', label: 'Français (Prancis)' },
  { code: 'de', label: 'Deutsch (Jerman)' },
  { code: 'es', label: 'Español (Spanyol)' },
  { code: 'jv', label: 'Basa Jawa' },
  { code: 'su', label: 'Basa Sunda' },
];

export class AiServiceError extends Error {
  constructor(message, code = 'UPSTREAM_ERROR', status = 500) {
    super(message);
    this.name = 'AiServiceError';
    this.code = code;
    this.status = status;
  }
}

export function formatFileSize(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return '0 B';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function normalizeMimeType(rawMime) {
  if (!rawMime || typeof rawMime !== 'string') return '';
  const base = rawMime.split(';')[0].trim().toLowerCase();
  if (base === 'audio/x-wav' || base === 'audio/wave') return 'audio/wav';
  if (base === 'audio/x-m4a' || base === 'audio/m4a') return 'audio/mp4';
  if (base === 'video/webm') return 'audio/webm';
  return base;
}

export function validateImageFile(file) {
  if (!file) {
    return 'Pilih berkas gambar terlebih dahulu.';
  }
  const mime = normalizeMimeType(file.type);
  if (!ALLOWED_IMAGE_MIMES.includes(mime)) {
    return 'Format gambar tidak didukung. Gunakan berkas JPEG, PNG, atau WebP.';
  }
  if (file.size > MAX_FILE_BYTES) {
    return `Ukuran gambar (${formatFileSize(file.size)}) melebihi batas maksimum 4 MB.`;
  }
  return null;
}

export function validateAudioFile(file) {
  if (!file) {
    return 'Pilih atau rekam audio terlebih dahulu.';
  }
  const mime = normalizeMimeType(file.type);
  const extMatch = /\.(webm|mp3|mpeg|mp4|m4a|wav|ogg)$/i.test(file.name || '');
  if (!ALLOWED_AUDIO_TYPES_OR_EXT(mime, extMatch)) {
    return 'Format audio tidak didukung. Gunakan webm, mp3, mpeg, mp4, wav, atau ogg.';
  }
  if (file.size > MAX_FILE_BYTES) {
    return `Ukuran berkas audio (${formatFileSize(file.size)}) melebihi batas maksimum 4 MB.`;
  }
  return null;
}

function ALLOWED_AUDIO_TYPES_OR_EXT(mime, extMatch) {
  if (ALLOWED_AUDIO_MIMES.includes(mime)) return true;
  if (!mime && extMatch) return true;
  return false;
}

export function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () =>
      reject(new AiServiceError('Gagal membaca berkas dari perangkat.', 'BAD_REQUEST', 400));
    reader.readAsDataURL(file);
  });
}

async function parseApiResponse(response) {
  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok || !payload?.ok) {
    const code = payload?.code || (response.status === 429 ? 'RATE_LIMIT' : 'UPSTREAM_ERROR');
    const fallbackMessage =
      response.status === 429
        ? 'Batas permintaan API gratis tercapai. Tunggu sebentar sebelum mencoba lagi.'
        : response.status === 413
        ? 'Ukuran data terlalu besar (maksimum 4 MB).'
        : 'Permintaan gagal diproses oleh server.';
    throw new AiServiceError(
      payload?.error || fallbackMessage,
      code,
      response.status || 500
    );
  }

  return payload;
}

async function requestJson(url, body) {
  let response;
  try {
    response = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
  } catch {
    throw new AiServiceError(
      'Tidak dapat terhubung ke server. Periksa koneksi internet atau status server.',
      'UPSTREAM_ERROR',
      503
    );
  }
  return parseApiResponse(response);
}

export async function sendChatMessage({ messages, contextItems = [], systemInstruction = '' }) {
  return requestJson('/api/chat', {
    mode: 'chat',
    messages,
    contextItems,
    systemInstruction,
  });
}

export async function translateText({ text, sourceLang = 'auto', targetLang = 'en', tone = 'natural' }) {
  return requestJson('/api/chat', {
    mode: 'translate',
    text,
    sourceLang,
    targetLang,
    tone,
  });
}

export async function analyzeVision({
  mode = 'ocr',
  imageBase64,
  mimeType,
  prompt = '',
  style = 'informatif',
}) {
  return requestJson('/api/vision', {
    mode,
    imageBase64,
    mimeType,
    prompt,
    style,
  });
}

export async function transcribeAudio({ file, language = 'auto' }) {
  const formData = new FormData();
  formData.append('audio', file, file.name || 'recording.webm');
  if (language && language !== 'auto') {
    formData.append('language', language);
  }

  let response;
  try {
    response = await fetch('/api/transcribe', {
      method: 'POST',
      body: formData,
    });
  } catch {
    throw new AiServiceError(
      'Tidak dapat terhubung ke server saat mengunggah audio.',
      'UPSTREAM_ERROR',
      503
    );
  }

  return parseApiResponse(response);
}

export async function generateTtsAudio({ text, voiceName = 'Kore' }) {
  return requestJson('/api/tts', {
    text,
    voiceName,
  });
}
