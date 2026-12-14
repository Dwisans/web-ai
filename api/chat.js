import {
  ApiError,
  MAX_CHAT_MESSAGE_CHARS,
  MAX_CHAT_MESSAGES,
  MAX_CONTEXT_CHARS,
  MAX_CONTEXT_ITEMS,
  MAX_TRANSLATE_CHARS,
  callGemini,
  ensurePost,
  getConfig,
  handleRouteError,
  readJsonBody,
  sendJson,
} from './_shared.js';

const LANGUAGE_LABELS = {
  auto: 'deteksi otomatis',
  id: 'Bahasa Indonesia',
  en: 'Bahasa Inggris (English)',
  ja: 'Bahasa Jepang (Japanese)',
  ko: 'Bahasa Korea (Korean)',
  zh: 'Bahasa Mandarin (Chinese)',
  ar: 'Bahasa Arab (Arabic)',
  fr: 'Bahasa Prancis (French)',
  de: 'Bahasa Jerman (German)',
  es: 'Bahasa Spanyol (Spanish)',
  jv: 'Bahasa Jawa',
  su: 'Bahasa Sunda',
};

const TONE_INSTRUCTIONS = {
  natural: 'alami, luwes, dan mudah dipahami',
  formal: 'formal, sopan, dan profesional',
  casual: 'santai, akrab, dan komunikatif',
  academic: 'akademis, presisi, dan terstruktur',
};

function sanitizeContextItems(contextItems) {
  if (!Array.isArray(contextItems) || contextItems.length === 0) {
    return [];
  }

  return contextItems
    .slice(-MAX_CONTEXT_ITEMS)
    .filter((item) => item && typeof item.content === 'string' && item.content.trim())
    .map((item, idx) => {
      const title =
        typeof item.title === 'string' && item.title.trim()
          ? item.title.trim().slice(0, 120)
          : `Konteks ${idx + 1}`;
      const sourceType =
        typeof item.sourceType === 'string' && item.sourceType.trim()
          ? item.sourceType.trim().slice(0, 40)
          : 'skill';
      const content = item.content.trim().slice(0, MAX_CONTEXT_CHARS);
      return { title, sourceType, content };
    });
}

function buildChatContents(messages) {
  if (!Array.isArray(messages) || messages.length === 0) {
    throw new ApiError(
      400,
      'BAD_REQUEST',
      'Daftar pesan percakapan (messages) tidak boleh kosong.'
    );
  }

  const normalized = [];
  for (const msg of messages.slice(-MAX_CHAT_MESSAGES)) {
    if (!msg || typeof msg.content !== 'string' || !msg.content.trim()) {
      continue;
    }
    const role = msg.role === 'assistant' || msg.role === 'model' ? 'model' : 'user';
    const text = msg.content.trim().slice(0, MAX_CHAT_MESSAGE_CHARS);

    const last = normalized[normalized.length - 1];
    if (last && last.role === role) {
      last.parts[0].text += `\n\n${text}`;
    } else {
      normalized.push({
        role,
        parts: [{ text }],
      });
    }
  }

  if (normalized.length === 0 || normalized[normalized.length - 1].role !== 'user') {
    throw new ApiError(
      400,
      'BAD_REQUEST',
      'Pesan terakhir harus berasal dari pengguna dan tidak boleh kosong.'
    );
  }

  return normalized;
}

async function handleChatMode(body) {
  const contents = buildChatContents(body.messages);
  const contextItems = sanitizeContextItems(body.contextItems);
  const extraInstruction =
    typeof body.systemInstruction === 'string' ? body.systemInstruction.trim().slice(0, 2000) : '';

  const instructionParts = [
    'Anda adalah asisten AI di Omni AI Studio. Jawablah dengan jelas, terstruktur, akurat, dan gunakan bahasa yang sama dengan pengguna kecuali diminta sebaliknya.',
  ];

  if (extraInstruction) {
    instructionParts.push(`Instruksi tambahan pengguna:\n${extraInstruction}`);
  }

  if (contextItems.length > 0) {
    const contextText = contextItems
      .map(
        (item, index) =>
          `[Konteks #${index + 1} | Sumber: ${item.sourceType} | Judul: ${item.title}]\n${item.content}`
      )
      .join('\n\n---\n\n');
    instructionParts.push(
      `Gunakan konteks lampiran berikut sebagai referensi utama jika relevan dengan pertanyaan pengguna:\n\n${contextText}`
    );
  }

  const { geminiModel } = getConfig();
  const text = await callGemini({
    model: geminiModel,
    contents,
    systemInstruction: instructionParts.join('\n\n'),
    generationConfig: {
      temperature: 0.7,
    },
  });

  return {
    ok: true,
    mode: 'chat',
    text,
    provider: 'gemini',
  };
}

async function handleTranslateMode(body) {
  if (typeof body.text !== 'string' || !body.text.trim()) {
    throw new ApiError(400, 'BAD_REQUEST', 'Teks yang akan diterjemahkan tidak boleh kosong.');
  }
  if (typeof body.targetLang !== 'string' || !body.targetLang.trim()) {
    throw new ApiError(400, 'BAD_REQUEST', 'Bahasa target (targetLang) wajib dipilih.');
  }

  const inputText = body.text.trim();
  if (inputText.length > MAX_TRANSLATE_CHARS) {
    throw new ApiError(
      413,
      'PAYLOAD_TOO_LARGE',
      `Teks terlalu panjang (maksimum ${MAX_TRANSLATE_CHARS.toLocaleString('id-ID')} karakter).`
    );
  }

  const sourceCode =
    typeof body.sourceLang === 'string' && body.sourceLang.trim()
      ? body.sourceLang.trim().toLowerCase()
      : 'auto';
  const targetCode = body.targetLang.trim().toLowerCase();
  const toneCode =
    typeof body.tone === 'string' && body.tone.trim()
      ? body.tone.trim().toLowerCase()
      : 'natural';

  const sourceLabel = LANGUAGE_LABELS[sourceCode] || sourceCode;
  const targetLabel = LANGUAGE_LABELS[targetCode] || body.targetLang.trim();
  const toneDesc = TONE_INSTRUCTIONS[toneCode] || TONE_INSTRUCTIONS.natural;

  const systemInstruction = [
    'Anda adalah penerjemah profesional multibahasa.',
    `Terjemahkan teks dari bahasa sumber (${sourceLabel}) ke bahasa target (${targetLabel}).`,
    `Gaya bahasa yang diharapkan: ${toneDesc}.`,
    'Pertahankan format paragraf, daftar, tanda baca, dan istilah teknis penting.',
    'Berikan HANYA hasil terjemahan akhir tanpa kata pengantar, catatan tambahan, atau tanda kutip pembungkus.',
  ].join(' ');

  const { geminiModel } = getConfig();
  const text = await callGemini({
    model: geminiModel,
    contents: [
      {
        role: 'user',
        parts: [{ text: inputText }],
      },
    ],
    systemInstruction,
    generationConfig: {
      temperature: 0.3,
    },
  });

  return {
    ok: true,
    mode: 'translate',
    text,
    provider: 'gemini',
  };
}

export default async function handler(req, res) {
  if (!ensurePost(req, res)) {
    return;
  }

  try {
    const body = await readJsonBody(req);
    const mode = body?.mode;

    if (mode === 'chat') {
      const result = await handleChatMode(body);
      return sendJson(res, 200, result);
    }

    if (mode === 'translate') {
      const result = await handleTranslateMode(body);
      return sendJson(res, 200, result);
    }

    throw new ApiError(
      400,
      'BAD_REQUEST',
      'Parameter mode tidak dikenali. Gunakan "chat" atau "translate".'
    );
  } catch (err) {
    return handleRouteError(res, err);
  }
}
