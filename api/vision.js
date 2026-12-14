import {
  ApiError,
  MAX_PAYLOAD_BYTES,
  callGemini,
  ensurePost,
  getConfig,
  handleRouteError,
  readJsonBody,
  sendJson,
} from './_shared.js';

const ALLOWED_IMAGE_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp']);

const CAPTION_STYLES = {
  informatif: 'informatif, jelas, dan menjelaskan isi gambar secara ringkas',
  santai: 'santai, hangat, dan cocok untuk media sosial sehari-hari',
  profesional: 'profesional, rapi, dan cocok untuk LinkedIn atau portofolio',
  promosi: 'persuasif, menarik perhatian, dan cocok untuk promosi produk/acara',
  puitis: 'estetik, ekspresif, dan singkat',
};

function normalizeBase64Image(rawBase64) {
  if (typeof rawBase64 !== 'string' || !rawBase64.trim()) {
    throw new ApiError(400, 'BAD_REQUEST', 'Data gambar (imageBase64) wajib diisi.');
  }

  let cleaned = rawBase64.trim();
  const dataUrlPrefix = /^data:([^;]+);base64,/i;
  if (dataUrlPrefix.test(cleaned)) {
    cleaned = cleaned.replace(dataUrlPrefix, '');
  }

  // Approximate decoded byte length from base64
  const approxBytes = Math.floor((cleaned.length * 3) / 4);
  if (approxBytes > MAX_PAYLOAD_BYTES) {
    throw new ApiError(
      413,
      'PAYLOAD_TOO_LARGE',
      'Ukuran gambar melebihi batas maksimum 4 MB. Gunakan gambar dengan resolusi lebih kecil.'
    );
  }

  if (!/^[A-Za-z0-9+/=\r\n]+$/.test(cleaned)) {
    throw new ApiError(400, 'BAD_REQUEST', 'Format base64 gambar tidak valid.');
  }

  return cleaned.replace(/\s+/g, '');
}

export default async function handler(req, res) {
  if (!ensurePost(req, res)) {
    return;
  }

  try {
    const body = await readJsonBody(req);
    const mode = body?.mode;

    if (mode !== 'ocr' && mode !== 'caption') {
      throw new ApiError(
        400,
        'BAD_REQUEST',
        'Parameter mode harus bernilai "ocr" atau "caption".'
      );
    }

    const mimeType = typeof body?.mimeType === 'string' ? body.mimeType.trim().toLowerCase() : '';
    if (!ALLOWED_IMAGE_MIMES.has(mimeType)) {
      throw new ApiError(
        400,
        'BAD_REQUEST',
        'Tipe berkas gambar tidak didukung. Gunakan JPEG, PNG, atau WebP.'
      );
    }

    const cleanBase64 = normalizeBase64Image(body.imageBase64);
    const extraPrompt =
      typeof body?.prompt === 'string' ? body.prompt.trim().slice(0, 1000) : '';
    const styleKey =
      typeof body?.style === 'string' && body.style.trim()
        ? body.style.trim().toLowerCase()
        : 'informatif';

    let systemInstruction = '';
    let userPrompt = '';

    if (mode === 'ocr') {
      systemInstruction =
        'Anda adalah asisten OCR dan analisis dokumen visual yang sangat teliti. Ekstrak seluruh teks yang terlihat pada gambar seakurat mungkin dalam format rapi, lalu sertakan ringkasan singkat isi gambar jika ada konteks penting.';
      userPrompt = extraPrompt
        ? `Ekstrak semua teks pada gambar ini dengan rapi. Instruksi tambahan: ${extraPrompt}`
        : 'Ekstrak semua teks yang terbaca pada gambar ini secara lengkap dan terstruktur (gunakan format daftar atau tabel markdown bila sesuai), lalu berikan ringkasan singkat 2-3 kalimat di bagian akhir.';
    } else {
      const styleDesc = CAPTION_STYLES[styleKey] || CAPTION_STYLES.informatif;
      systemInstruction =
        'Anda adalah copywriter media sosial dan kreator konten. Hasilkan variasi caption yang menarik, relevan dengan visual gambar, dan langsung siap pakai dalam bahasa Indonesia (kecuali diminta bahasa lain).';
      userPrompt = [
        `Buatkan 3 variasi caption untuk gambar ini dengan gaya ${styleDesc}.`,
        'Sertakan juga 5 rekomendasi tagar (#hashtag) yang relevan di bagian bawah.',
        extraPrompt ? `Konteks/arahan tambahan: ${extraPrompt}` : '',
      ]
        .filter(Boolean)
        .join('\n');
    }

    const { geminiVisionModel } = getConfig();
    const text = await callGemini({
      model: geminiVisionModel,
      systemInstruction,
      contents: [
        {
          role: 'user',
          parts: [
            { text: userPrompt },
            {
              inlineData: {
                mimeType,
                data: cleanBase64,
              },
            },
          ],
        },
      ],
      generationConfig: {
        temperature: mode === 'ocr' ? 0.2 : 0.75,
      },
    });

    return sendJson(res, 200, {
      ok: true,
      mode,
      text,
      provider: 'gemini',
    });
  } catch (err) {
    return handleRouteError(res, err);
  }
}
