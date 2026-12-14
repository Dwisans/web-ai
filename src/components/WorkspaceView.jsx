import React, { useState } from 'react';
import ChatSkillView from './ChatSkillView';
import { 
  analyzeVision, 
  validateImageFile, 
  validateAudioFile,
  readFileAsDataUrl, 
  normalizeMimeType,
  transcribeAudio
} from '../services/aiService';

export default function WorkspaceView({
  messages,
  setMessages,
  contextItems,
  onAddContext,
  onRemoveContext,
  onClearContext,
  tts,
  onOpenTts,
}) {
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  const [fileError, setFileError] = useState('');

  const handleFileUpload = async (file) => {
    setFileError('');
    
    // Check if it's image or audio
    const isImage = file.type.startsWith('image/');
    const isAudio = file.type.startsWith('audio/');

    if (isImage) {
      const validationErr = validateImageFile(file);
      if (validationErr) {
        setFileError(validationErr);
        return;
      }
    } else if (isAudio) {
      const validationErr = validateAudioFile(file);
      if (validationErr) {
        setFileError(validationErr);
        return;
      }
    } else {
      setFileError('Format file tidak didukung.');
      return;
    }

    setIsProcessingFile(true);
    try {
      if (isImage) {
        const dataUrl = await readFileAsDataUrl(file);
        const mimeType = normalizeMimeType(file.type) || 'image/jpeg';
        
        const res = await analyzeVision({
          mode: 'ocr',
          imageBase64: dataUrl,
          mimeType,
          prompt: 'Ekstrak semua teks dari gambar ini secara akurat.',
        });

        onAddContext({
          sourceType: 'ocr',
          title: file.name,
          content: res.text || '[Gambar dilampirkan tanpa teks]',
        });
      } else {
        // Audio
        const res = await transcribeAudio({ file });
        
        onAddContext({
          sourceType: 'audio',
          title: file.name,
          content: res.text || '[Audio dilampirkan tanpa transkrip]',
        });
      }
    } catch (err) {
      setFileError(err?.message || 'Gagal memproses file yang dilampirkan.');
    } finally {
      setIsProcessingFile(false);
    }
  };

  return (
    <div className="h-full flex flex-col space-y-3">
      {fileError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-800">
          <p className="font-semibold">Gagal melampirkan file</p>
          <p className="mt-0.5">{fileError}</p>
        </div>
      )}

      {isProcessingFile && (
        <div className="rounded-xl border border-blue-200 bg-blue-50 p-3 text-xs text-blue-800 flex items-center gap-2">
          <div className="h-4 w-4 animate-spin rounded-full border-2 border-blue-600 border-t-transparent" />
          <span>Memproses file yang dilampirkan dengan OCR AI...</span>
        </div>
      )}

      <div className="flex-1">
        <ChatSkillView
          messages={messages}
          setMessages={setMessages}
          contextItems={contextItems}
          onRemoveContext={onRemoveContext}
          onClearContext={onClearContext}
          tts={tts}
          onOpenTts={onOpenTts}
          embedded
          onFileUpload={handleFileUpload}
        />
      </div>
    </div>
  );
}
