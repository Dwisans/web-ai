import React, { useState } from 'react';
import { CheckCircle2 } from 'lucide-react';
import AudioSkillView from './components/AudioSkillView';
import ChatSkillView from './components/ChatSkillView';
import Landing from './components/Landing';
import ModeSelector from './components/ModeSelector';
import TranslateSkillView from './components/TranslateSkillView';
import TtsSkillView from './components/TtsSkillView';
import VisionSkillView from './components/VisionSkillView';
import WorkspaceView from './components/WorkspaceView';
import { useSpeechTts } from './hooks/useSpeechTts';

export default function App() {
  const [activeMode, setActiveMode] = useState('landing');
  const [messages, setMessages] = useState([]);
  const [contextItems, setContextItems] = useState([]);
  const [ttsDraft, setTtsDraft] = useState('');
  const [translateDraft, setTranslateDraft] = useState('');
  const [toast, setToast] = useState('');

  const tts = useSpeechTts();

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => {
      setToast((current) => (current === msg ? '' : current));
    }, 2600);
  };

  const handleAddContext = (item, switchToChat = false) => {
    const newItem = {
      id: `ctx-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sourceType: item.sourceType || 'skill',
      title: item.title || 'Konteks Skill',
      content: item.content || '',
    };
    setContextItems((prev) => [...prev.slice(-7), newItem]);
    showToast(`"${newItem.title}" ditambahkan ke konteks Chat LLM.`);
    if (switchToChat) {
      setActiveMode('chat');
    }
  };

  const handleRemoveContext = (id) => {
    setContextItems((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearContext = () => {
    setContextItems([]);
  };

  const handleOpenTts = (text) => {
    setTtsDraft(text);
    setActiveMode('tts');
  };

  const handleOpenTranslate = (text) => {
    setTranslateDraft(text);
    setActiveMode('translate');
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {activeMode === 'landing' ? (
        <Landing onStart={() => setActiveMode('workspace')} />
      ) : (
        <>
          <div className="bg-white border-b border-slate-200 px-6 py-2 flex justify-between items-center text-xs">
            <button 
              onClick={() => setActiveMode('landing')}
              className="font-bold tracking-widest text-black hover:underline"
            >
              ← OMNI AI
            </button>
            <span className="text-slate-400">Minimalist Studio</span>
          </div>

          <ModeSelector
            activeMode={activeMode}
            onSelectMode={setActiveMode}
            contextCount={contextItems.length}
          />

          {toast && (
            <div className="fixed bottom-4 right-4 z-50 flex items-center gap-2 rounded-lg border border-emerald-200 bg-white px-3.5 py-2.5 text-xs font-medium text-emerald-800 shadow-sm">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>{toast}</span>
            </div>
          )}

          <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
            {activeMode === 'workspace' && (
              <WorkspaceView
                messages={messages}
                setMessages={setMessages}
                contextItems={contextItems}
                onAddContext={(item) => handleAddContext(item, false)}
                onRemoveContext={handleRemoveContext}
                onClearContext={handleClearContext}
                tts={tts}
                onOpenTts={handleOpenTts}
              />
            )}

            {activeMode === 'audio' && (
              <AudioSkillView
                tts={tts}
                onSendToChat={(item) => handleAddContext(item, true)}
                onOpenTts={handleOpenTts}
                onTranslateText={handleOpenTranslate}
              />
            )}

            {activeMode === 'tts' && <TtsSkillView tts={tts} initialText={ttsDraft} />}

            {activeMode === 'translate' && (
              <TranslateSkillView
                tts={tts}
                initialText={translateDraft}
                onSendToChat={(item) => handleAddContext(item, true)}
                onOpenTts={handleOpenTts}
              />
            )}

            {activeMode === 'ocr' && (
              <VisionSkillView
                initialMode="ocr"
                tts={tts}
                onSendToChat={(item) => handleAddContext(item, true)}
                onOpenTts={handleOpenTts}
                onTranslateText={handleOpenTranslate}
              />
            )}

            {activeMode === 'caption' && (
              <VisionSkillView
                initialMode="caption"
                tts={tts}
                onSendToChat={(item) => handleAddContext(item, true)}
                onOpenTts={handleOpenTts}
                onTranslateText={handleOpenTranslate}
              />
            )}
          </main>
        </>
      )}
    </div>
  );
}
