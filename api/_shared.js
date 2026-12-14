export const MAX_PAYLOAD_BYTES = 4 * 1024 * 1024; // 4 MB limit (KEAMANAN.md)
export const MAX_CHAT_MESSAGES = 20;
export const MAX_CHAT_MESSAGE_CHARS = 12000;
export const MAX_CONTEXT_ITEMS = 8;
export const MAX_CONTEXT_CHARS = 6000;
export const MAX_TRANSLATE_CHARS = 20000;

export function getConfig() {
  return {
    geminiApiKey: process.env.GEMINI_API_KEY || '',
    groqApiKey: process.env.GROQ_API_KEY || '',
    geminiModel: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
    geminiVisionModel:
      process.env.GEMINI_VISION_MODEL || process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite',
    geminiTtsModel: process.env.GEMINI_TTS_MODEL || 'gemini-2.5-flash-preview-tts',
    groqWhisperModel: process.env.GROQ_WHISPER_MODEL || 'whisper-large-v3-turbo',
    timeoutMs: Number(process.env.REQUEST_TIMEOUT_MS || 30000),
  };
}

export function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(payload));
}

export function sendError(res, status, code, error) {
  return sendJson(res, status, {
    ok: false,
    code,
    error,
  });
}

export function ensurePost(req, res) {
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.setHeader('Allow', 'POST, OPTIONS');
    res.end();
    return false;
  }
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST, OPTIONS');
    sendError(res, 405, 'BAD_REQUEST', 'Metode HTTP tidak diizinkan. Gunakan POST.');
    return false;
  }
  return true;
}

export class ApiError extends Error {
  constructor(status, code, message) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

export async function readJsonBody(req, maxBytes = MAX_PAYLOAD_BYTES) {
  if (req.body && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    const approxBytes = Buffer.byteLength(JSON.stringify(req.body), 'utf8');
    if (approxBytes > maxBytes) {
      throw new ApiError(
        413,
        'PAYLOAD_TOO_LARGE',
        'Ukuran data melebihi batas maksimum 4 MB. Silakan perkecil berkas atau ringkas input.'
      );
    }
    return req.body;
  }

  if (typeof req.body === 'string') {
    if (Buffer.byteLength(req.body, 'utf8') > maxBytes) {
      throw new ApiError(
        413,
        'PAYLOAD_TOO_LARGE',
        'Ukuran data melebihi batas maksimum 4 MB. Silakan perkecil berkas atau ringkas input.'
      );
    }
    try {
      return JSON.parse(req.body || '{}');
    } catch {
      throw new ApiError(400, 'BAD_REQUEST', 'Format JSON request tidak valid.');
    }
  }

  const chunks = [];
  let totalBytes = 0;

  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    totalBytes += buf.length;
    if (totalBytes > maxBytes) {
      throw new ApiError(
        413,
        'PAYLOAD_TOO_LARGE',
        'Ukuran data melebihi batas maksimum 4 MB. Silakan perkecil berkas atau ringkas input.'
      );
    }
    chunks.push(buf);
  }

  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) {
    return {};
  }

  try {
    return JSON.parse(raw);
  } catch {
    throw new ApiError(400, 'BAD_REQUEST', 'Format JSON request tidak valid.');
  }
}

export async function fetchWithTimeout(url, options = {}, timeoutMs = 30000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, {
      ...options,
      signal: controller.signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') {
      throw new ApiError(
        504,
        'UPSTREAM_ERROR',
        'Waktu tunggu ke layanan AI habis. Silakan coba lagi.'
      );
    }
    throw new ApiError(
      502,
      'UPSTREAM_ERROR',
      'Gagal terhubung ke layanan AI eksternal. Periksa koneksi jaringan server.'
    );
  } finally {
    clearTimeout(timer);
  }
}

export function mapUpstreamError(status, providerName = 'AI') {
  if (status === 429) {
    return new ApiError(
      429,
      'RATE_LIMIT',
      `Batas kuota atau kecepatan permintaan gratis ${providerName} tercapai. Tunggu beberapa saat lalu coba lagi.`
    );
  }
  if (status === 413) {
    return new ApiError(
      413,
      'PAYLOAD_TOO_LARGE',
      'Ukuran payload ditolak karena terlalu besar oleh penyedia AI.'
    );
  }
  if (status === 400) {
    return new ApiError(
      400,
      'BAD_REQUEST',
      `Permintaan tidak dapat diproses oleh ${providerName}. Periksa format input Anda.`
    );
  }
  if (status === 404) {
    return new ApiError(
      502,
      'UPSTREAM_ERROR',
      `Model ${providerName} tidak ditemukan atau sudah tidak tersedia. Periksa konfigurasi nama model di server.`
    );
  }
  if (status === 401 || status === 403) {
    return new ApiError(
      500,
      'CONFIG_ERROR',
      `Kredensial ${providerName} tidak valid atau belum memiliki akses di server.`
    );
  }
  return new ApiError(
    502,
    'UPSTREAM_ERROR',
    `Layanan ${providerName} sedang bermasalah atau tidak merespons. Silakan coba lagi.`
  );
}

export async function callGemini({
  model,
  contents,
  systemInstruction,
  generationConfig,
}) {
  const { geminiApiKey, timeoutMs } = getConfig();
  if (!geminiApiKey) {
    throw new ApiError(
      500,
      'CONFIG_ERROR',
      'GEMINI_API_KEY belum dikonfigurasi di server.'
    );
  }

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const body = {
    contents,
  };

  if (systemInstruction) {
    body.systemInstruction = {
      parts: [{ text: systemInstruction }],
    };
  }

  if (generationConfig) {
    body.generationConfig = generationConfig;
  }

  const response = await fetchWithTimeout(
    endpoint,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': geminiApiKey,
      },
      body: JSON.stringify(body),
    },
    timeoutMs
  );

  if (!response.ok) {
    throw mapUpstreamError(response.status, 'Gemini');
  }

  let data;
  try {
    data = await response.json();
  } catch {
    throw new ApiError(
      502,
      'UPSTREAM_ERROR',
      'Respons dari Gemini tidak dapat dibaca.'
    );
  }

  const candidate = data?.candidates?.[0];
  const parts = candidate?.content?.parts || [];
  const text = parts
    .map((p) => (typeof p?.text === 'string' ? p.text : ''))
    .join('')
    .trim();

  if (!text) {
    const finishReason = candidate?.finishReason;
    if (finishReason === 'SAFETY' || finishReason === 'RECITATION') {
      throw new ApiError(
        400,
        'BAD_REQUEST',
        'Konten tidak dapat diproses karena kebijakan keamanan model. Coba ubah input Anda.'
      );
    }
    throw new ApiError(
      502,
      'UPSTREAM_ERROR',
      'Model AI tidak mengembalikan teks hasil. Silakan coba ulang.'
    );
  }

  return text;
}

export function handleRouteError(res, err) {
  if (err instanceof ApiError) {
    return sendError(res, err.status, err.code, err.message);
  }
  return sendError(
    res,
    500,
    'UPSTREAM_ERROR',
    'Terjadi kesalahan internal pada server saat memproses permintaan.'
  );
}
