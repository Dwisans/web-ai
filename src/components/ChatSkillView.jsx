import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  Bot,
  Loader2,
  Mic,
  MessageSquareText,
  Paperclip,
  Send,
  Settings2,
  Trash2,
  User,
  X,
  Square
} from 'lucide-react';
import { sendChatMessage } from '../services/aiService';
import ResultToolbar from './ResultToolbar';

const QUICK_PROMPTS = [
  'Ringkas konteks terlampir menjadi 3 poin utama.',
  'Buatkan daftar langkah tindak lanjut yang praktis.',
  'Ubah isi konteks menjadi catatan belajar terstruktur.',
  'Jelaskan konsep penting dari teks ini dengan bahasa sederhana.',
];

export default function ChatSkillView({
  messages,
  setMessages,
  contextItems,
  onRemoveContext,
  onClearContext,
  tts,
  onOpenTts,
  embedded = false,
  onFileUpload,
}) {
  const [input, setInput] = useState('');
  const [systemInstruction, setSystemInstruction] = useState('');
  const [showSystemPrompt, setShowSystemPrompt] = useState(false);
  const [status, setStatus] = useState('idle'); // idle | ready | loading | success | error
  const [errorMsg, setErrorMsg] = useState('');
  const endRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, status]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, status]);

  const handleSend = async (overrideText) => {
    const text = (typeof overrideText === 'string' ? overrideText : input).trim();
    if (!text || status === 'loading') return;

    const nextMessages = [
      ...messages,
      { id: `msg-${Date.now()}-u`, role: 'user', content: text },
    ];
    setMessages(nextMessages);
    if (typeof overrideText !== 'string') {
      setInput('');
    }
    setStatus('loading');
    setErrorMsg('');

    try {
      const payloadMessages = nextMessages.map((m) => ({
        role: m.role,
        content: m.content,
      }));
      const res = await sendChatMessage({
        messages: payloadMessages,
        contextItems,
        systemInstruction,
      });

      setMessages((prev) => [
        ...prev,
        {
          id: `msg-${Date.now()}-a`,
          role: 'assistant',
          content: res.text,
        },
      ]);
      setStatus('success');
    } catch (err) {
      setStatus('error');
      setErrorMsg(err?.message || 'Gagal menghubungi layanan Chatbot LLM.');
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleResetChat = () => {
    setMessages([]);
    setStatus('idle');
    setErrorMsg('');
  };

  const handleFileAttach = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !onFileUpload) return;
    await onFileUpload(file);
    e.target.value = '';
  };

  return (
    <div
      className={`flex flex-col rounded-xl border border-slate-200 bg-white ${
        embedded ? 'h-full min-h-[600px]' : 'mx-auto max-w-4xl min-h-[620px]'
      }`}
    >
      <input 
        type="file" 
        ref={fileInputRef} 
        className="hidden" 
        onChange={handleFileAttach} 
        accept="image/*,audio/*"
      />
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
        <div className="flex items-center gap-2">
          <MessageSquareText className="h-4 w-4 text-blue-600" />
          <h2 className="text-sm font-semibold text-slate-900">Chatbot LLM</h2>
          <span className="rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
            Gemini
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
          >
            <Paperclip className="h-3.5 w-3.5" />
            <span>Lampirkan</span>
          </button>
          <button
            type="button"
            onClick={() => setShowSystemPrompt((v) => !v)}
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
              showSystemPrompt || systemInstruction
                ? 'border-blue-200 bg-blue-50 text-blue-700'
                : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Settings2 className="h-3.5 w-3.5" />
            <span>System Prompt</span>
          </button>

          {messages.length > 0 && (
            <button
              type="button"
              onClick={handleResetChat}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Bersihkan</span>
            </button>
          )}
        </div>
      </div>

      {/* Optional System Prompt Drawer */}
      {showSystemPrompt && (
        <div className="border-b border-slate-200 bg-slate-50 px-4 py-3">
          <label className="mb-1 block text-xs font-medium text-slate-700">
            Instruksi Sistem (Opsional)
          </label>
          <input
            type="text"
            value={systemInstruction}
            onChange={(e) => setSystemInstruction(e.target.value)}
            placeholder="Contoh: Jawab ringkas dengan format poin dan sertakan contoh praktis."
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-500 focus:outline-none"
          />
        </div>
      )}

      {/* Attached Context Chips */}
      {contextItems.length > 0 && (
        <div className="border-b border-slate-200 bg-blue-50/50 px-4 py-2.5">
          <div className="mb-1.5 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-800">
              <Paperclip className="h-3.5 w-3.5" />
              Konteks Terlampir ({contextItems.length})
            </span>
            <button
              type="button"
              onClick={onClearContext}
              className="text-[11px] font-medium text-slate-500 hover:text-rose-600"
            >
              Hapus semua
            </button>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {contextItems.map((item) => (
              <span
                key={item.id}
                title={item.content.slice(0, 200)}
                className="inline-flex items-center gap-1.5 rounded-md border border-blue-200 bg-white px-2 py-1 text-xs text-slate-700"
              >
                <span className="rounded bg-blue-100 px-1 py-0.5 text-[10px] font-semibold uppercase text-blue-700">
                  {item.sourceType}
                </span>
                <span className="max-w-[160px] truncate font-medium">{item.title}</span>
                <button
                  type="button"
                  onClick={() => onRemoveContext(item.id)}
                  aria-label={`Hapus konteks ${item.title}`}
                  className="text-slate-400 hover:text-rose-600"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Message List / Idle State */}
      <div className="flex-1 space-y-4 overflow-y-auto p-4">
        {messages.length === 0 ? (
          <div className="flex h-full min-h-[260px] flex-col items-center justify-center rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-6 text-center">
            <div className="mb-3 flex h-10 w-10 items-center justify-center rounded-full border border-slate-200 bg-white text-blue-600">
              <Bot className="h-5 w-5" />
            </div>
            <h3 className="text-sm font-semibold text-slate-900">
              Mulai Diskusi dengan Asisten AI
            </h3>
            <p className="mt-1 max-w-md text-xs leading-relaxed text-slate-500">
              Ajukan pertanyaan langsung atau kirim hasil dari Audio, Gambar (OCR/Caption),
              maupun Translate sebagai konteks diskusi.
            </p>
            <div className="mt-4 flex max-w-xl flex-wrap justify-center gap-2">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => handleSend(prompt)}
                  className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-left text-xs text-slate-700 transition-colors hover:border-blue-300 hover:bg-blue-50/50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex gap-3 ${isUser ? 'justify-end' : 'justify-start'}`}
              >
                {!isUser && (
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-blue-600">
                    <Bot className="h-4 w-4" />
                  </div>
                )}

                <div
                  className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed ${
                    isUser
                      ? 'border border-blue-600 bg-blue-600 text-white'
                      : 'border border-slate-200 bg-slate-50 text-slate-800'
                  }`}
                >
                  <div className="whitespace-pre-wrap break-words">{msg.content}</div>
                  {!isUser && (
                    <div className="mt-2">
                      <ResultToolbar
                        text={msg.content}
                        filenameBase="chat-omni-ai"
                        tts={tts}
                        ttsKey={msg.id}
                        onOpenTts={onOpenTts}
                        compact
                      />
                    </div>
                  )}
                </div>

                {isUser && (
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600">
                    <User className="h-4 w-4" />
                  </div>
                )}
              </div>
            );
          })
        )}

        {status === 'loading' && (
          <div className="flex items-center gap-2.5 text-xs text-slate-500">
            <div className="flex h-7 w-7 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-blue-600">
              <Loader2 className="h-4 w-4 animate-spin" />
            </div>
            <span>Sedang menyusun jawaban...</span>
          </div>
        )}

        {status === 'error' && errorMsg && (
          <div className="flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
            <div className="flex-1">
              <p className="font-semibold">Gagal memproses pesan</p>
              <p className="mt-0.5 text-rose-700">{errorMsg}</p>
            </div>
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Composer */}
      <div className="border-t border-slate-200 bg-white p-3">
        {messages.length > 0 && contextItems.length > 0 && (
          <div className="mb-2 flex gap-1.5 overflow-x-auto pb-1">
            {QUICK_PROMPTS.slice(0, 3).map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => setInput(prompt)}
                className="shrink-0 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-600 hover:border-blue-200 hover:bg-blue-50"
              >
                {prompt}
              </button>
            ))}
          </div>
        )}
        <div className="flex items-end gap-2">
          <textarea
            rows={2}
            value={input}
            onChange={(e) => {
              setInput(e.target.value);
              if (status === 'idle' && e.target.value.trim()) setStatus('ready');
            }}
            onKeyDown={handleKeyDown}
            placeholder="Tulis pesan atau pertanyaan... (Enter untuk kirim, Shift+Enter baris baru)"
            className="max-h-36 min-h-[44px] flex-1 resize-y rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-500 focus:bg-white focus:outline-none"
          />
          <button
            type="button"
            disabled={!input.trim() || status === 'loading'}
            onClick={() => handleSend()}
            className="inline-flex h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-blue-600 px-4 text-sm font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-300"
          >
            {status === 'loading' ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            <span className="hidden sm:inline">Kirim</span>
          </button>
        </div>
      </div>
    </div>
  );
}
