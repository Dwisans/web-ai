import React, { useState } from 'react';
import {
  Check,
  Copy,
  Download,
  MessageSquarePlus,
  Square,
  Volume2,
} from 'lucide-react';

export default function ResultToolbar({
  text = '',
  filenameBase = 'omni-ai-hasil',
  sourceType = 'skill',
  sourceTitle = 'Hasil Skill',
  tts,
  ttsLang = 'id-ID',
  ttsKey = '',
  onSendToChat,
  onOpenTts,
  compact = false,
}) {
  const [copied, setCopied] = useState(false);

  if (!text || !text.trim()) {
    return null;
  }

  const uniqueKey = ttsKey || `${filenameBase}-${text.slice(0, 30)}`;
  const isSpeakingThis = tts?.isSpeakingFor ? tts.isSpeakingFor(uniqueKey) : tts?.isSpeaking;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    }
  };

  const handleDownload = (ext) => {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filenameBase}.${ext}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleSpeakToggle = () => {
    if (!tts) return;
    if (isSpeakingThis) {
      tts.stop();
    } else {
      tts.speak(text, { lang: ttsLang, key: uniqueKey });
    }
  };

  const btnBase =
    'inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:border-slate-300 hover:bg-slate-50';

  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-slate-200 pt-3">
      <button type="button" onClick={handleCopy} className={btnBase}>
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-emerald-600" />
            <span className="text-emerald-700">Tersalin</span>
          </>
        ) : (
          <>
            <Copy className="h-3.5 w-3.5" />
            <span>Salin</span>
          </>
        )}
      </button>

      {!compact && (
        <>
          <button type="button" onClick={() => handleDownload('txt')} className={btnBase}>
            <Download className="h-3.5 w-3.5" />
            <span>Unduh .txt</span>
          </button>
          <button type="button" onClick={() => handleDownload('md')} className={btnBase}>
            <Download className="h-3.5 w-3.5" />
            <span>Unduh .md</span>
          </button>
        </>
      )}

      {tts?.isSupported && (
        <button type="button" onClick={handleSpeakToggle} className={btnBase}>
          {isSpeakingThis ? (
            <>
              <Square className="h-3.5 w-3.5 text-rose-600" />
              <span className="text-rose-700">Hentikan Suara</span>
            </>
          ) : (
            <>
              <Volume2 className="h-3.5 w-3.5" />
              <span>Dengarkan</span>
            </>
          )}
        </button>
      )}

      {onOpenTts && (
        <button type="button" onClick={() => onOpenTts(text)} className={btnBase}>
          <Volume2 className="h-3.5 w-3.5 text-slate-500" />
          <span>Buka di Text to Audio</span>
        </button>
      )}

      {onSendToChat && (
        <button
          type="button"
          onClick={() =>
            onSendToChat({
              sourceType,
              title: sourceTitle,
              content: text,
            })
          }
          className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 transition-colors hover:border-blue-300 hover:bg-blue-100"
        >
          <MessageSquarePlus className="h-3.5 w-3.5" />
          <span>Kirim ke Chat</span>
        </button>
      )}
    </div>
  );
}
