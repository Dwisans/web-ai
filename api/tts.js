import {
  ApiError,
  ensurePost,
  fetchWithTimeout,
  getConfig,
  handleRouteError,
  mapUpstreamError,
  readJsonBody,
  sendJson,
} from './_shared.js';

const MAX_TTS_CHARS = 5000;
const ALLOWED_VOICES = new Set(['Kore', 'Puck', 'Charon', 'Fenrir', 'Aoede']);

function buildWavBuffer(pcmBuffer, sampleRate = 24000, numChannels = 1, bitsPerSample = 16) {
  const byteRate = (sampleRate * numChannels * bitsPerSample) / 8;
  const blockAlign = (numChannels * bitsPerSample) / 8;
  const dataSize = pcmBuffer.length;
  const header = Buffer.alloc(44);

  header.write('RIFF', 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write('WAVE', 8);
  header.write('fmt ', 12);
  header.writeUInt32LE(16, 16); // PCM subchunk size
  header.writeUInt16LE(1, 20); // AudioFormat = 1 (PCM)
  header.writeUInt16LE(numChannels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bitsPerSample, 34);
  header.write('data', 36);
  header.writeUInt32LE(dataSize, 40);

  return Buffer.concat([header, pcmBuffer]);
}

function parseSampleRate(mimeType) {
  const match = String(mimeType || '').match(/rate=(\d+)/i);
  const parsed = match ? Number(match[1]) : 24000;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 24000;
}

export default async function handler(req, res) {
  if (!ensurePost(req, res)) {
    return;
  }

  try {
    const body = await readJsonBody(req);
    const text = typeof body?.text === 'string' ? body.text.trim() : '';

    if (!text) {
      throw new ApiError(400, 'BAD_REQUEST', 'Teks untuk diubah menjadi audio tidak boleh kosong.');
    }

    if (text.length > MAX_TTS_CHARS) {
      throw new ApiError(
        413,
        'PAYLOAD_TOO_LARGE',
        `Teks terlalu panjang untuk diunduh sebagai audio (maksimum ${MAX_TTS_CHARS.toLocaleString('id-ID')} karakter).`
      );
    }

    const requestedVoice = typeof body?.voiceName === 'string' ? body.voiceName.trim() : 'Kore';
    const voiceName = ALLOWED_VOICES.has(requestedVoice) ? requestedVoice : 'Kore';

    const { geminiApiKey, geminiTtsModel, timeoutMs } = getConfig();
    if (!geminiApiKey) {
      throw new ApiError(
        500,
        'CONFIG_ERROR',
        'GEMINI_API_KEY belum dikonfigurasi di server.'
      );
    }

    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      geminiTtsModel
    )}:generateContent`;

    const response = await fetchWithTimeout(
      endpoint,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': geminiApiKey,
        },
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text }] }],
          generationConfig: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName },
              },
            },
          },
        }),
      },
      timeoutMs
    );

    if (!response.ok) {
      throw mapUpstreamError(response.status, 'Gemini TTS');
    }

    let data;
    try {
      data = await response.json();
    } catch {
      throw new ApiError(502, 'UPSTREAM_ERROR', 'Respons audio dari Gemini tidak dapat dibaca.');
    }

    const parts = data?.candidates?.[0]?.content?.parts || [];
    const audioPart = parts.find((p) => p?.inlineData?.data);
    const inlineData = audioPart?.inlineData;

    if (!inlineData?.data) {
      throw new ApiError(
        502,
        'UPSTREAM_ERROR',
        'Layanan Gemini TTS tidak mengembalikan data audio. Coba ubah atau persingkat teks.'
      );
    }

    const pcmBuffer = Buffer.from(inlineData.data, 'base64');
    const mimeType = String(inlineData.mimeType || '').toLowerCase();

    let outputBuffer = pcmBuffer;
    let outputMime = 'audio/wav';

    if (mimeType.includes('audio/wav') || mimeType.includes('audio/x-wav')) {
      outputMime = 'audio/wav';
    } else if (mimeType.includes('audio/mpeg') || mimeType.includes('audio/mp3')) {
      outputMime = 'audio/mpeg';
    } else {
      const sampleRate = parseSampleRate(mimeType);
      outputBuffer = buildWavBuffer(pcmBuffer, sampleRate, 1, 16);
      outputMime = 'audio/wav';
    }

    return sendJson(res, 200, {
      ok: true,
      audioBase64: outputBuffer.toString('base64'),
      mimeType: outputMime,
      voiceName,
      provider: 'gemini',
    });
  } catch (err) {
    return handleRouteError(res, err);
  }
}
