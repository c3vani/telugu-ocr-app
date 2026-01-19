import React, { useState, useRef, useEffect } from 'react';
import Tesseract from 'tesseract.js';
import * as pdfjsLib from 'pdfjs-dist';
import { Upload, Play, Pause, Download, FileText, Image, File, Loader2, CheckCircle2, AlertCircle, Volume2, Settings } from 'lucide-react';

// Set up PDF.js worker
pdfjsLib.GlobalWorkerOptions.workerSrc = `https://cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`;

export default function TeluguOCRApp() {
  const [file, setFile] = useState(null);
  const [fileType, setFileType] = useState(null);
  const [preview, setPreview] = useState(null);
  const [extractedText, setExtractedText] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false);
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState('');
  const [audioUrl, setAudioUrl] = useState(null);
  const [apiKey, setApiKey] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [voiceGender, setVoiceGender] = useState('FEMALE');
  const fileInputRef = useRef(null);
  const audioRef = useRef(null);

  // Load API key from localStorage
  useEffect(() => {
    const savedKey = localStorage.getItem('googleCloudTTSKey');
    if (savedKey) setApiKey(savedKey);
  }, []);

  const handleFileUpload = async (e) => {
    const uploadedFile = e.target.files[0];
    if (!uploadedFile) return;

    setError('');
    setExtractedText('');
    setAudioUrl(null);
    setFile(uploadedFile);

    const fileExtension = uploadedFile.name.split('.').pop().toLowerCase();
    
    if (fileExtension === 'pdf') {
      setFileType('pdf');
      await handlePDFPreview(uploadedFile);
    } else if (['png', 'jpg', 'jpeg', 'webp', 'gif'].includes(fileExtension)) {
      setFileType('image');
      const reader = new FileReader();
      reader.onload = (event) => setPreview(event.target.result);
      reader.readAsDataURL(uploadedFile);
    } else {
      setError('Unsupported file format. Please upload PDF or image files.');
      setFile(null);
    }
  };

  const handlePDFPreview = async (pdfFile) => {
    try {
      const arrayBuffer = await pdfFile.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      const page = await pdf.getPage(1);
      
      const scale = 1.5;
      const viewport = page.getViewport({ scale });
      
      const canvas = document.createElement('canvas');
      const context = canvas.getContext('2d');
      canvas.height = viewport.height;
      canvas.width = viewport.width;
      
      await page.render({ canvasContext: context, viewport }).promise;
      setPreview(canvas.toDataURL());
    } catch (err) {
      console.error('PDF preview error:', err);
      setError('Failed to preview PDF');
    }
  };

  const extractTextFromPDF = async (pdfFile) => {
    try {
      const arrayBuffer = await pdfFile.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      let fullText = '';
      
      const totalPages = pdf.numPages;
      
      for (let i = 1; i <= totalPages; i++) {
        setProgress(Math.round((i / totalPages) * 50));
        const page = await pdf.getPage(i);
        
        const scale = 2;
        const viewport = page.getViewport({ scale });
        
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        canvas.height = viewport.height;
        canvas.width = viewport.width;
        
        await page.render({ canvasContext: context, viewport }).promise;
        
        const imageData = canvas.toDataURL('image/png');
        
        const result = await Tesseract.recognize(imageData, 'tel', {
          logger: (m) => {
            if (m.status === 'recognizing text') {
              setProgress(Math.round(50 + (i / totalPages) * (m.progress * 50)));
            }
          }
        });
        
        fullText += result.data.text + '\n\n';
      }
      
      return fullText;
    } catch (err) {
      console.error('PDF extraction error:', err);
      throw new Error('Failed to extract text from PDF');
    }
  };

  const extractText = async () => {
    if (!file) {
      setError('Please upload a file first');
      return;
    }

    setIsProcessing(true);
    setError('');
    setProgress(0);

    try {
      let text = '';
      
      if (fileType === 'pdf') {
        text = await extractTextFromPDF(file);
      } else {
        const result = await Tesseract.recognize(preview, 'tel', {
          logger: (m) => {
            if (m.status === 'recognizing text') {
              setProgress(Math.round(m.progress * 100));
            }
          }
        });
        text = result.data.text;
      }

      setExtractedText(text.trim());
      setIsProcessing(false);
      setProgress(0);
    } catch (err) {
      setError(err.message || 'Failed to extract text. Please try again.');
      setIsProcessing(false);
      console.error(err);
    }
  };

  const generateAudio = async () => {
    if (!extractedText) {
      setError('No text to convert to speech');
      return;
    }

    if (!apiKey) {
      setError('Please add your Google Cloud API key in settings');
      setShowSettings(true);
      return;
    }

    setIsGeneratingAudio(true);
    setError('');

    try {
      const response = await fetch(
        `https://texttospeech.googleapis.com/v1/text:synthesize?key=${apiKey}`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            input: { text: extractedText },
            voice: {
              languageCode: 'te-IN',
              name: `te-IN-Standard-${voiceGender === 'FEMALE' ? 'A' : 'B'}`,
              ssmlGender: voiceGender
            },
            audioConfig: {
              audioEncoding: 'MP3',
              pitch: 0,
              speakingRate: 0.9
            }
          })
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error?.message || 'Failed to generate audio');
      }

      const data = await response.json();
      const audioBlob = base64ToBlob(data.audioContent, 'audio/mp3');
      const url = URL.createObjectURL(audioBlob);
      
      setAudioUrl(url);
      setIsGeneratingAudio(false);
    } catch (err) {
      setError(err.message || 'Failed to generate audio. Check your API key.');
      setIsGeneratingAudio(false);
      console.error(err);
    }
  };

  const base64ToBlob = (base64, mimeType) => {
    const byteCharacters = atob(base64);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    return new Blob([byteArray], { type: mimeType });
  };

  const togglePlayPause = () => {
    if (!audioRef.current) return;
    
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  const downloadAudio = () => {
    if (!audioUrl) return;
    const a = document.createElement('a');
    a.href = audioUrl;
    a.download = 'telugu-audio.mp3';
    a.click();
  };

  const saveApiKey = () => {
    localStorage.setItem('googleCloudTTSKey', apiKey);
    setShowSettings(false);
  };

  const clearAll = () => {
    setFile(null);
    setFileType(null);
    setPreview(null);
    setExtractedText('');
    setAudioUrl(null);
    setError('');
    setProgress(0);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-orange-50 to-amber-50">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Crimson+Pro:wght@300;400;600;700&family=Work+Sans:wght@400;500;600;700&display=swap');
        
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        
        body {
          font-family: 'Work Sans', sans-serif;
          -webkit-font-smoothing: antialiased;
          -moz-osx-font-smoothing: grayscale;
        }
        
        .heading-font {
          font-family: 'Crimson Pro', serif;
        }
        
        .card-shadow {
          box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05), 
                      0 2px 4px -1px rgba(0, 0, 0, 0.03);
        }
        
        .card-shadow-lg {
          box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.08), 
                      0 10px 10px -5px rgba(0, 0, 0, 0.04);
        }
        
        .btn-primary {
          background: linear-gradient(135deg, #f97316 0%, #ea580c 100%);
          transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }
        
        .btn-primary:hover:not(:disabled) {
          transform: translateY(-2px);
          box-shadow: 0 10px 20px -5px rgba(249, 115, 22, 0.4);
        }
        
        .btn-primary:disabled {
          opacity: 0.6;
          cursor: not-allowed;
        }
        
        .text-gradient {
          background: linear-gradient(135deg, #f97316 0%, #ea580c 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        
        .upload-zone {
          border: 2px dashed #fb923c;
          transition: all 0.3s ease;
        }
        
        .upload-zone:hover {
          border-color: #f97316;
          background: rgba(249, 115, 22, 0.02);
        }
        
        .progress-bar {
          transition: width 0.3s ease;
        }
        
        @keyframes slideUp {
          from {
            opacity: 0;
            transform: translateY(20px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }
        
        .animate-slide-up {
          animation: slideUp 0.5s ease-out;
        }
        
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
        
        .animate-spin {
          animation: spin 1s linear infinite;
        }
        
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.5; }
        }
        
        .animate-pulse {
          animation: pulse 2s cubic-bezier(0.4, 0, 0.6, 1) infinite;
        }

        .telugu-text {
          font-size: 1.125rem;
          line-height: 1.8;
          letter-spacing: 0.01em;
        }
        
        .settings-modal {
          backdrop-filter: blur(8px);
          background: rgba(0, 0, 0, 0.4);
        }
      `}</style>

      {/* Header */}
      <header className="bg-white/80 backdrop-blur-md border-b border-orange-100 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-amber-600 rounded-lg flex items-center justify-center">
              <FileText className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="heading-font text-2xl font-bold text-slate-800">తెలుగు OCR Studio</h1>
              <p className="text-xs text-slate-500">Professional Document Processing</p>
            </div>
          </div>
          <button
            onClick={() => setShowSettings(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 transition-colors"
          >
            <Settings className="w-4 h-4 text-slate-600" />
            <span className="text-sm font-medium text-slate-700">Settings</span>
          </button>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-6 py-12">
        <div className="grid lg:grid-cols-2 gap-8">
          
          {/* Left Column - Upload & Preview */}
          <div className="space-y-6">
            {/* Upload Section */}
            <div className="bg-white rounded-2xl p-8 card-shadow-lg animate-slide-up">
              <h2 className="heading-font text-2xl font-semibold text-slate-800 mb-6">
                Upload Document
              </h2>
              
              <div className="upload-zone rounded-xl p-12 text-center cursor-pointer">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".pdf,.png,.jpg,.jpeg,.webp,.gif"
                  onChange={handleFileUpload}
                  className="hidden"
                  id="file-upload"
                />
                <label htmlFor="file-upload" className="cursor-pointer block">
                  <div className="flex justify-center mb-4">
                    <div className="w-16 h-16 bg-orange-100 rounded-2xl flex items-center justify-center">
                      <Upload className="w-8 h-8 text-orange-600" />
                    </div>
                  </div>
                  <h3 className="text-lg font-semibold text-slate-700 mb-2">
                    Choose a file or drag it here
                  </h3>
                  <p className="text-sm text-slate-500 mb-4">
                    PDF, PNG, JPG up to 10MB
                  </p>
                  <div className="flex items-center justify-center gap-6 text-xs text-slate-400">
                    <div className="flex items-center gap-2">
                      <File className="w-4 h-4" />
                      <span>PDF Documents</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Image className="w-4 h-4" />
                      <span>Image Files</span>
                    </div>
                  </div>
                </label>
              </div>

              {file && (
                <div className="mt-4 flex items-center justify-between p-4 bg-slate-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    {fileType === 'pdf' ? (
                      <File className="w-5 h-5 text-red-500" />
                    ) : (
                      <Image className="w-5 h-5 text-blue-500" />
                    )}
                    <div>
                      <p className="text-sm font-medium text-slate-700">{file.name}</p>
                      <p className="text-xs text-slate-500">
                        {(file.size / 1024 / 1024).toFixed(2)} MB
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={clearAll}
                    className="text-xs text-red-600 hover:text-red-700 font-medium"
                  >
                    Remove
                  </button>
                </div>
              )}
            </div>

            {/* Preview Section */}
            {preview && (
              <div className="bg-white rounded-2xl p-8 card-shadow-lg animate-slide-up">
                <h2 className="heading-font text-2xl font-semibold text-slate-800 mb-6">
                  Preview
                </h2>
                <div className="rounded-xl overflow-hidden bg-slate-100 border-2 border-slate-200">
                  <img
                    src={preview}
                    alt="Document preview"
                    className="w-full h-auto"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Right Column - Results & Actions */}
          <div className="space-y-6">
            {/* Actions */}
            <div className="bg-white rounded-2xl p-8 card-shadow-lg animate-slide-up">
              <h2 className="heading-font text-2xl font-semibold text-slate-800 mb-6">
                Process Document
              </h2>

              <div className="space-y-3">
                <button
                  onClick={extractText}
                  disabled={!file || isProcessing}
                  className="w-full btn-primary text-white py-4 px-6 rounded-xl font-semibold flex items-center justify-center gap-3 disabled:transform-none"
                >
                  {isProcessing ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>Extracting Text... {progress}%</span>
                    </>
                  ) : (
                    <>
                      <FileText className="w-5 h-5" />
                      <span>Extract Telugu Text</span>
                    </>
                  )}
                </button>

                <button
                  onClick={generateAudio}
                  disabled={!extractedText || isGeneratingAudio}
                  className="w-full bg-gradient-to-r from-emerald-500 to-teal-600 text-white py-4 px-6 rounded-xl font-semibold flex items-center justify-center gap-3 hover:shadow-lg hover:-translate-y-0.5 transition-all disabled:opacity-60 disabled:cursor-not-allowed disabled:transform-none"
                >
                  {isGeneratingAudio ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      <span>Generating Audio...</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="w-5 h-5" />
                      <span>Generate Speech</span>
                    </>
                  )}
                </button>
              </div>

              {/* Progress Bar */}
              {isProcessing && (
                <div className="mt-6">
                  <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                    <div
                      className="progress-bar h-full bg-gradient-to-r from-orange-500 to-amber-600 rounded-full"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                  <p className="text-xs text-slate-500 mt-2 text-center">
                    Processing your document...
                  </p>
                </div>
              )}

              {/* Error Message */}
              {error && (
                <div className="mt-6 flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
                  <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-red-700">{error}</p>
                </div>
              )}

              {/* Success Message */}
              {extractedText && !error && (
                <div className="mt-6 flex items-center gap-3 p-4 bg-emerald-50 border border-emerald-200 rounded-lg">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <p className="text-sm text-emerald-700">Text extracted successfully!</p>
                </div>
              )}
            </div>

            {/* Audio Player */}
            {audioUrl && (
              <div className="bg-white rounded-2xl p-8 card-shadow-lg animate-slide-up">
                <h2 className="heading-font text-2xl font-semibold text-slate-800 mb-6">
                  Audio Playback
                </h2>

                <div className="bg-gradient-to-br from-emerald-50 to-teal-50 rounded-xl p-6 border-2 border-emerald-200">
                  <audio
                    ref={audioRef}
                    src={audioUrl}
                    onEnded={() => setIsPlaying(false)}
                    className="hidden"
                  />

                  <div className="flex items-center justify-center gap-4">
                    <button
                      onClick={togglePlayPause}
                      className="w-16 h-16 bg-gradient-to-br from-emerald-500 to-teal-600 text-white rounded-full flex items-center justify-center hover:shadow-xl hover:scale-105 transition-all"
                    >
                      {isPlaying ? (
                        <Pause className="w-7 h-7" />
                      ) : (
                        <Play className="w-7 h-7 ml-1" />
                      )}
                    </button>

                    <button
                      onClick={downloadAudio}
                      className="flex items-center gap-2 px-6 py-3 bg-white border-2 border-emerald-200 text-emerald-700 rounded-lg hover:bg-emerald-50 transition-colors font-medium"
                    >
                      <Download className="w-4 h-4" />
                      <span>Download MP3</span>
                    </button>
                  </div>

                  <p className="text-center text-sm text-emerald-600 mt-4">
                    {isPlaying ? 'Playing...' : 'Ready to play'}
                  </p>
                </div>
              </div>
            )}

            {/* Extracted Text Display */}
            {extractedText && (
              <div className="bg-white rounded-2xl p-8 card-shadow-lg animate-slide-up">
                <h2 className="heading-font text-2xl font-semibold text-slate-800 mb-6">
                  Extracted Text
                </h2>

                <div className="bg-slate-50 rounded-xl p-6 border border-slate-200 max-h-96 overflow-y-auto">
                  <p className="telugu-text text-slate-800 whitespace-pre-wrap">
                    {extractedText}
                  </p>
                </div>

                <div className="mt-4 flex justify-end">
                  <button
                    onClick={() => navigator.clipboard.writeText(extractedText)}
                    className="text-sm text-orange-600 hover:text-orange-700 font-medium"
                  >
                    Copy to clipboard
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Info Section */}
        <div className="mt-12 bg-white rounded-2xl p-8 card-shadow-lg">
          <div className="max-w-3xl mx-auto">
            <h2 className="heading-font text-3xl font-bold text-center text-slate-800 mb-4">
              How It Works
            </h2>
            <p className="text-center text-slate-600 mb-8">
              Professional Telugu OCR and Text-to-Speech powered by Google Cloud
            </p>

            <div className="grid md:grid-cols-3 gap-6">
              <div className="text-center">
                <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <Upload className="w-6 h-6 text-orange-600" />
                </div>
                <h3 className="font-semibold text-slate-800 mb-2">Upload</h3>
                <p className="text-sm text-slate-600">
                  Upload PDF documents or images containing Telugu text
                </p>
              </div>

              <div className="text-center">
                <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <FileText className="w-6 h-6 text-blue-600" />
                </div>
                <h3 className="font-semibold text-slate-800 mb-2">Extract</h3>
                <p className="text-sm text-slate-600">
                  Advanced OCR extracts Telugu text with high accuracy
                </p>
              </div>

              <div className="text-center">
                <div className="w-12 h-12 bg-emerald-100 rounded-xl flex items-center justify-center mx-auto mb-4">
                  <Volume2 className="w-6 h-6 text-emerald-600" />
                </div>
                <h3 className="font-semibold text-slate-800 mb-2">Listen</h3>
                <p className="text-sm text-slate-600">
                  Natural-sounding Telugu speech synthesis using Google Cloud
                </p>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 settings-modal flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl p-8 max-w-md w-full card-shadow-lg animate-slide-up">
            <h2 className="heading-font text-2xl font-bold text-slate-800 mb-6">
              API Settings
            </h2>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Google Cloud API Key
                </label>
                <input
                  type="password"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="Enter your API key"
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                />
                <p className="text-xs text-slate-500 mt-2">
                  Get your API key from{' '}
                  <a
                    href="https://console.cloud.google.com/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-orange-600 hover:underline"
                  >
                    Google Cloud Console
                  </a>
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-2">
                  Voice Gender
                </label>
                <select
                  value={voiceGender}
                  onChange={(e) => setVoiceGender(e.target.value)}
                  className="w-full px-4 py-3 border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                >
                  <option value="FEMALE">Female Voice</option>
                  <option value="MALE">Male Voice</option>
                </select>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowSettings(false)}
                className="flex-1 px-6 py-3 border border-slate-300 text-slate-700 rounded-lg hover:bg-slate-50 transition-colors font-medium"
              >
                Cancel
              </button>
              <button
                onClick={saveApiKey}
                className="flex-1 btn-primary text-white px-6 py-3 rounded-lg font-medium"
              >
                Save Settings
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
