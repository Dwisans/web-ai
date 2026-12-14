import { useCallback, useEffect, useState } from 'react';

export function useSpeechTts() {
  const isSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined';

  const [voices, setVoices] = useState([]);
  const [activeKey, setActiveKey] = useState(null);
  const [isPaused, setIsPaused] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isSupported) return;

    const loadVoices = () => {
      const list = window.speechSynthesis.getVoices() || [];
      setVoices(list);
    };

    loadVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', loadVoices);
      window.speechSynthesis.cancel();
    };
  }, [isSupported]);

  const stop = useCallback(() => {
    if (!isSupported) return;
    window.speechSynthesis.cancel();
    setActiveKey(null);
    setIsPaused(false);
  }, [isSupported]);

  const pause = useCallback(() => {
    if (!isSupported || !window.speechSynthesis.speaking) return;
    window.speechSynthesis.pause();
    setIsPaused(true);
  }, [isSupported]);

  const resume = useCallback(() => {
    if (!isSupported || !window.speechSynthesis.paused) return;
    window.speechSynthesis.resume();
    setIsPaused(false);
  }, [isSupported]);

  const speak = useCallback(
    (text, options = {}) => {
      if (!isSupported) {
        setError('Browser Anda tidak mendukung Web Speech API (Text-to-Speech).');
        return false;
      }

      const trimmed = typeof text === 'string' ? text.trim() : '';
      if (!trimmed) {
        setError('Masukkan atau pilih teks yang ingin dibacakan.');
        return false;
      }

      const key = options.key || trimmed;
      if (activeKey === key && window.speechSynthesis.speaking) {
        stop();
        return true;
      }

      setError('');
      window.speechSynthesis.cancel();

      const utterance = new window.SpeechSynthesisUtterance(trimmed);
      const { lang = 'id-ID', voiceURI = '', rate = 1, pitch = 1 } = options;

      utterance.lang = lang;
      utterance.rate = Number(rate) || 1;
      utterance.pitch = Number(pitch) || 1;

      if (voiceURI) {
        const matched = voices.find((v) => v.voiceURI === voiceURI);
        if (matched) {
          utterance.voice = matched;
          utterance.lang = matched.lang;
        }
      } else {
        const langPrefix = lang.split('-')[0].toLowerCase();
        const defaultVoice =
          voices.find((v) => v.lang.toLowerCase() === lang.toLowerCase()) ||
          voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix));
        if (defaultVoice) {
          utterance.voice = defaultVoice;
        }
      }

      utterance.onstart = () => {
        setActiveKey(key);
        setIsPaused(false);
      };

      utterance.onend = () => {
        setActiveKey(null);
        setIsPaused(false);
      };

      utterance.onerror = (event) => {
        setActiveKey(null);
        setIsPaused(false);
        if (event?.error && event.error !== 'interrupted' && event.error !== 'canceled') {
          setError('Gagal memutar suara di browser. Coba pilih suara atau bahasa lain.');
        }
      };

      window.speechSynthesis.speak(utterance);
      return true;
    },
    [isSupported, voices, activeKey, stop]
  );

  return {
    isSupported,
    voices,
    isSpeaking: activeKey !== null,
    activeKey,
    isPaused,
    error,
    clearError: () => setError(''),
    speak,
    stop,
    pause,
    resume,
    isSpeakingFor: (key) => activeKey === key,
  };
}
