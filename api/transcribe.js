import Busboy from 'busboy';
import {
  ApiError,
  MAX_PAYLOAD_BYTES,
  callGemini,
  ensurePost,
  fetchWithTimeout,
  getConfig,
  handleRouteError,
  mapUpstreamError,
  readJsonBody,
  sendJson,
} from './_shared.js';

const ALLOWED_AUDIO_MIMES = new Set([
  'audio/webm',
  'audio/mp4',
  'audio/mpeg',
  'audio/mp3',
  'audio/wav',
  'audio/ogg',
]);

const MIME_TO_EXT = {
  'audio/webm': 'webm',
  'audio/mp4': 'mp4',
  'audio/mpeg': 'mp3',
  'audio/mp3': 'mp3',
  'audio/wav': 'wav',
  'audio/ogg': 'ogg',
};

function normalizeAudioMime(rawMime) {
  if (typeof rawMime !== 'string') return '';
  const base = rawMime.split(';')[0].trim().toLowerCase();
  if (base === 'audio/x-wav' || base === 'audio/wave') return 'audio/wav';
  if (base === 'audio/x-m4a' || base === 'audio/m4a') return 'audio/mp4';
  if (base === 'video/webm') return 'audio/webm';
  return base;
}

function parseMultipartAudio(req) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const fail = (err) => {
      if (!settled) {
        settled = true;
        reject(err);
      }
    };

    let busboy;
    try {
      busboy = Busboy({
        headers: req.headers,
        limits: {
          files: 1,
          fileSize: MAX_PAYLOAD_BYTES,
          fields: 5,
        },
      });
    } catch {
      return fail(
        new ApiError(400, 'BAD_REQUEST', 'Header multipart/form-data tidak valid.')
      );
    }

    let fileBuffer = null;
    let fileMime = '';
    let fileName = '';
    let language = '';
    let fileTooLarge = false;

    busboy.on('field', (name, val) => {
      if (name === 'language' && typeof val === 'string') {
        language = val.trim().slice(0, 16);
      }
    });

    busboy.on('file', (fieldname, file, info) => {
      const chunks = [];
      fileMime = normalizeAudioMime(info?.mimeType || '');
      fileName = info?.filename || 'audio.webm';

      file.on('limit', () => {
        fileTooLarge = true;
        file.resume();
      });

      file.on('data', (chunk) => {
        if (!fileTooLarge) {
          chunks.push(chunk);
        }
      });

      file.on('end', () => {
        if (!fileTooLarge) {
          fileBuffer = Buffer.concat(chunks);
        }
      });
    });

    busboy.on('error', () => {
      fail(new ApiError(400, 'BAD_REQUEST', 'Gagal membaca data unggahan audio.'));
    });

    busboy.on('finish', () => {
      if (settled) return;
      settled = true;

      if (fileTooLarge) {
        return reject(
          new ApiError(
            413,
            'PAYLOAD_TOO_LARGE',
            'Ukuran berkas audio melebihi batas maksimum 4 MB.'
          )
        );
      }

      if (!fileBuffer || fileBuffer.length === 0) {
        return reject(
          new ApiError(400, 'BAD_REQUEST', 'Berkas audio tidak ditemukan atau kosong.')
        );
      }

      resolve({
        buffer: fileBuffer,
        mimeType: fileMime,
        filename: fileName,
        language,
      });
    });

    req.pipe(busboy);
  });
}

async function parseAudioInput(req) {
  const contentType = String(req.headers['content-type'] || '').toLowerCase();

  if (contentType.includes('multipart/form-data')) {
    return parseMultipartAudio(req);
  }

  if (contentType.includes('application/json')) {
    const body = await readJsonBody(req);
    if (typeof body?.audioBase64 !== 'string' || !body.audioBase64.trim()) {
      throw new ApiError(400, 'BAD_REQUEST', 'Data audio (audioBase64) tidak boleh kosong.');
    }

    let cleaned = body.audioBase64.trim();
    cleaned = cleaned.replace(/^data:[^;]+;base64,/i, '');
    const buffer = Buffer.from(cleaned, 'base64');

    if (buffer.length === 0) {
      throw new ApiError(400, 'BAD_REQUEST', 'Data audio tidak valid atau kosong.');
    }
    if (buffer.length > MAX_PAYLOAD_BYTES) {
      throw new ApiError(
        413,
        'PAYLOAD_TOO_LARGE',
        'Ukuran berkas audio melebihi batas maksimum 4 MB.'
      );
    }

    const mimeType = normalizeAudioMime(body.mimeType || 'audio/webm');
    const ext = MIME_TO_EXT[mimeType] || 'webm';
    return {
      buffer,
      mimeType,
      filename: body.filename || `recording.${ext}`,
      language: typeof body.language === 'string' ? body.language.trim().slice(0, 16) : '',
    };
  }

  throw new ApiError(
    400,
    'BAD_REQUEST',
    'Gunakan multipart/form-data untuk mengunggah berkas audio.'
  );
}

async function transcribeWithGroq({ buffer, mimeType, filename, language, config }) {
  const ext = MIME_TO_EXT[mimeType] || 'webm';
  const safeFilename = filename && /\.[a-z0-9]+$/i.test(filename) ? filename : `audio.${ext}`;

  const formData = new FormData();
  const blob = new Blob([buffer], { type: mimeType });
  formData.append('file', blob, safeFilename);
  formData.append('model', config.groqWhisperModel);
  formData.append('response_format', 'verbose_json');
  if (language && language !== 'auto') {
    formData.append('language', language);
  }

  const response = await fetchWithTimeout(
    'https://api.groq.com/openai/v1/audio/transcriptions',
    {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${config.groqApiKey}`,
      },
      body: formData,
    },
    config.timeoutMs
  );

  if (!response.ok) {
    throw mapUpstreamError(response.status, 'Groq');
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new ApiError(
      502,
      'UPSTREAM_ERROR',
      'Respons transkripsi dari Groq tidak dapat dibaca.'
    );
  }

  const text = typeof data?.text === 'string' ? data.text.trim() : '';
  if (!text) {
    throw new ApiError(
      400,
      'BAD_REQUEST',
      'Tidak ada ucapan yang terdeteksi pada rekaman audio ini.'
    );
  }

  return {
    ok: true,
    text,
    language: data?.language || language || 'auto',
    provider: 'groq',
  };
}

async function transcribeWithGemini({ buffer, mimeType, language, config }) {
  const geminiMime = mimeType === 'audio/mp3' ? 'audio/mpeg' : mimeType;
  const langInstruction =
    language && language !== 'auto'
      ? `Bahasa utama audio: ${language}. Transkripsikan ucapan dalam audio berikut.`
      : 'Deteksi bahasa secara otomatis dan transkripsikan ucapan dalam audio berikut.';

  const text = await callGemini({
    model: config.geminiModel,
    systemInstruction:
      'Anda adalah sistem speech-to-text yang presisi. Transkripsikan seluruh ucapan pada audio persis apa adanya tanpa kata pengantar, ringkasan, atau tanda kutip pembungkus. Jika tidak ada ucapan yang terdengar, balas persis dengan: [TIDAK_ADA_UCAPAN].',
    contents: [
      {
        role: 'user',
        parts: [
          { text: langInstruction },
          {
            inlineData: {
              mimeType: geminiMime,
              data: buffer.toString('base64'),
            },
          },
        ],
      },
    ],
    generationConfig: {
      temperature: 0.1,
    },
  });

  const cleaned = text.trim();
  if (!cleaned || cleaned.includes('[TIDAK_ADA_UCAPAN]')) {
    throw new ApiError(
      400,
      'BAD_REQUEST',
      'Tidak ada ucapan yang terdeteksi pada rekaman audio ini.'
    );
  }

  return {
    ok: true,
    text: cleaned,
    language: language || 'auto',
    provider: 'gemini',
  };
}

export default async function handler(req, res) {
  if (!ensurePost(req, res)) {
    return;
  }

  try {
    const config = getConfig();
    if (!config.groqApiKey && !config.geminiApiKey) {
      throw new ApiError(
        500,
        'CONFIG_ERROR',
        'GROQ_API_KEY maupun GEMINI_API_KEY belum dikonfigurasi di server.'
      );
    }

    const { buffer, mimeType, filename, language } = await parseAudioInput(req);

    if (!ALLOWED_AUDIO_MIMES.has(mimeType)) {
      throw new ApiError(
        400,
        'BAD_REQUEST',
        'Format audio tidak didukung. Gunakan webm, mp3, mpeg, mp4, wav, atau ogg.'
      );
    }

    const result = config.groqApiKey
      ? await transcribeWithGroq({ buffer, mimeType, filename, language, config })
      : await transcribeWithGemini({ buffer, mimeType, language, config });

    return sendJson(res, 200, result);
  } catch (err) {
    return handleRouteError(res, err);
  }
}
