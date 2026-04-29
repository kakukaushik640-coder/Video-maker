/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Clapperboard, 
  Sparkles, 
  Plus, 
  Send, 
  Download, 
  Music, 
  Type as TypeIcon,
  Loader2,
  ChevronRight,
  Play,
  Pause,
  Upload,
  Settings,
  Trash2,
  Volume2,
  Clock,
  Layers,
  Image as ImageIcon,
  CheckCircle2,
  X
} from 'lucide-react';
import { generateStoryboard } from './services/geminiService';
import { StoryboardState, Scene, Caption } from './types';

export default function App() {
  const [concept, setConcept] = useState('');
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [audioUrlInput, setAudioUrlInput] = useState('');
  const [audioInputMode, setAudioInputMode] = useState<'upload' | 'link'>('upload');
  const [audioPreview, setAudioPreview] = useState<string | null>(null);
  const [state, setState] = useState<StoryboardState>({
    title: '',
    concept: '',
    scenes: [],
    status: 'idle',
    currentSceneIndex: 0,
    settings: {
      showCaptions: true,
      captionPosition: 'bottom'
    }
  });

  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const [error, setError] = useState<string | null>(null);
  const [isFetchingLink, setIsFetchingLink] = useState(false);

  const [progress, setProgress] = useState(0);

  useEffect(() => {
    let interval: any;
    if (state.status === 'generating') {
      setProgress(0);
      interval = setInterval(() => {
        setProgress(prev => {
          if (prev >= 99) return 99;
          return prev + 1;
        });
      }, 150); // Roughly 15 seconds to 99%
    } else {
      setProgress(0);
      clearInterval(interval);
    }
    return () => clearInterval(interval);
  }, [state.status]);

  const handleAudioUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAudioFile(file);
      setError(null);
      const url = URL.createObjectURL(file);
      setAudioPreview(url);
    }
  };

  const handleGenerate = async () => {
    if (!concept.trim() && !audioFile && !audioUrlInput.trim()) {
      setError("Please provide either a concept or an audio source.");
      return;
    }
    
    setError(null);
    setState(prev => ({ ...prev, status: 'generating', concept }));
    
    try {
      let audioData;
      
      if (audioInputMode === 'upload' && audioFile) {
        const reader = new FileReader();
        const base64Promise = new Promise<string>((resolve) => {
          reader.onload = () => resolve(reader.result?.toString().split(',')[1] || '');
          reader.readAsDataURL(audioFile);
        });
        const base64 = await base64Promise;
        audioData = { base64, mimeType: audioFile.type };
      } else if (audioInputMode === 'link' && audioUrlInput) {
        setIsFetchingLink(true);
        try {
          const response = await fetch(audioUrlInput);
          if (!response.ok) throw new Error("Could not reach audio link.");
          const blob = await response.blob();
          const reader = new FileReader();
          const base64Promise = new Promise<string>((resolve) => {
            reader.onload = () => resolve(reader.result?.toString().split(',')[1] || '');
            reader.readAsDataURL(blob);
          });
          const base64 = await base64Promise;
          audioData = { base64, mimeType: blob.type || 'audio/mpeg' };
          setAudioPreview(audioUrlInput);
        } catch (e) {
          console.error("CORS or network error fetching audio link:", e);
          setError("Failed to fetch audio from link. This is usually due to security (CORS) restrictions. Try downloading the file and uploading it instead.");
          setState(prev => ({ ...prev, status: 'idle' }));
          setIsFetchingLink(false);
          return;
        } finally {
          setIsFetchingLink(false);
        }
      }

      const result = await generateStoryboard(concept, audioData);
      setState(prev => ({
        ...prev,
        ...result,
        concept,
        audioUrl: audioPreview || undefined,
        status: 'ready',
        currentSceneIndex: 0
      }));
    } catch (error) {
      console.error(error);
      setError("An error occurred while generating your storyboard. Please try again.");
      setState(prev => ({ ...prev, status: 'error' }));
    }
  };

  // Sync current scene with audio time
  useEffect(() => {
    if (state.scenes.length === 0) return;
    
    let cumulativeTime = 0;
    const sceneIndex = state.scenes.findIndex(scene => {
      cumulativeTime += scene.duration;
      return currentTime < cumulativeTime;
    });

    if (sceneIndex !== -1 && sceneIndex !== state.currentSceneIndex) {
      setState(prev => ({ ...prev, currentSceneIndex: sceneIndex }));
    }
  }, [currentTime, state.scenes]);

  const togglePlayback = () => {
    if (audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause();
      } else {
        audioRef.current.play();
      }
      setIsPlaying(!isPlaying);
    } else {
      // Manual preview if no audio
      setIsPlaying(!isPlaying);
    }
  };

  const onTimeUpdate = () => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans selection:bg-orange-500/30 overflow-hidden flex flex-col">
      {/* Background Atmosphere */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-orange-600/5 rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-blue-600/5 rounded-full blur-[120px]" />
      </div>

      {/* Navigation */}
      <nav className="relative z-10 border-b border-white/5 bg-black/40 backdrop-blur-xl">
        <div className="max-w-screen-2xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 bg-orange-500 rounded flex items-center justify-center shadow-[0_0_15px_rgba(249,115,22,0.4)]">
                <Clapperboard size={14} className="text-black" strokeWidth={2.5} />
              </div>
              <span className="font-bold tracking-tighter text-lg">SceneStudio<span className="text-orange-500">AI</span></span>
            </div>
            {state.status === 'ready' && (
              <div className="flex items-center gap-3 px-3 py-1 bg-white/5 border border-white/10 rounded-md">
                <span className="text-xs font-mono text-white/50">{state.title}</span>
                <span className="w-1 h-1 bg-white/20 rounded-full" />
                <span className="text-[10px] uppercase font-bold tracking-widest text-orange-500">Project V1</span>
              </div>
            )}
          </div>
          
          <div className="flex items-center gap-3">
            <button className="bg-white/5 hover:bg-white/10 text-white/70 px-3 py-1.5 rounded-md text-xs font-bold uppercase tracking-widest transition-all">
              Tutorial
            </button>
            <button className="bg-orange-500 text-black px-4 py-1.5 rounded-md text-xs font-bold uppercase tracking-widest hover:scale-105 active:scale-95 transition-all flex items-center gap-2 shadow-[0_0_20px_rgba(249,115,22,0.2)]">
              <Download size={14} />
              <span>Export Video</span>
            </button>
          </div>
        </div>
      </nav>

      <div className="flex-1 flex flex-col relative z-10 overflow-hidden">
        <AnimatePresence mode="wait">
          {state.status === 'idle' && (
            <motion.main 
              key="idle"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="flex-1 flex flex-col items-center justify-center max-w-4xl mx-auto w-full px-6 py-12"
            >
              <div className="text-center space-y-4 mb-12">
                <motion.div
                  initial={{ scale: 0.8, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  transition={{ delay: 0.1 }}
                  className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-500/10 border border-orange-500/20 text-orange-500 text-[10px] font-bold uppercase tracking-[0.2em]"
                >
                  <Sparkles size={10} />
                  <span>Next-Gen Production</span>
                </motion.div>
                <h1 className="text-6xl font-bold tracking-tighter leading-none mb-4">
                  From Audio to <br />
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-orange-400 to-red-500 italic">Cinematic Reality</span>
                </h1>
                <p className="text-white/40 text-lg max-w-xl mx-auto">
                  Upload an audio file or write a concept. Our AI handles the script, scenes, images, and smart captions instantly.
                </p>
              </div>

              <div className="w-full grid grid-cols-1 md:grid-cols-2 gap-6 h-[400px]">
                {/* Text Prompt */}
                <div className="bg-zinc-900/50 border border-white/5 rounded-2xl p-6 flex flex-col gap-4 relative group hover:border-orange-500/30 transition-colors">
                  <div className="flex items-center gap-2 text-white/30 mb-2">
                    <Plus size={16} />
                    <span className="text-[10px] font-bold uppercase tracking-widest">Story Concept</span>
                  </div>
                  <textarea
                    value={concept}
                    onChange={(e) => setConcept(e.target.value)}
                    placeholder="Describe your vision... (e.g., A documentary about deep sea ruins with a dramatic narrator)"
                    className="flex-1 bg-transparent border-none resize-none focus:outline-none text-lg placeholder:text-white/10"
                  />
                </div>

                {/* Audio Option Selection */}
                <div 
                  className="bg-zinc-900/50 border border-white/5 rounded-2xl flex flex-col relative overflow-hidden"
                >
                  <div className="flex border-b border-white/5">
                    <button 
                      onClick={() => setAudioInputMode('upload')}
                      className={`flex-1 py-3 text-[10px] font-bold uppercase tracking-widest transition-all ${audioInputMode === 'upload' ? 'bg-white/5 text-orange-500' : 'text-white/20 hover:text-white/40'}`}
                    >
                      File Upload
                    </button>
                    <div className="w-[1px] bg-white/5" />
                    <button 
                      onClick={() => setAudioInputMode('link')}
                      className={`flex-1 py-3 text-[10px] font-bold uppercase tracking-widest transition-all ${audioInputMode === 'link' ? 'bg-white/5 text-orange-500' : 'text-white/20 hover:text-white/40'}`}
                    >
                      Audio Link
                    </button>
                  </div>

                  {error && (
                    <div className="absolute top-12 inset-x-0 bg-red-500/10 border-b border-red-500/20 px-6 py-2 flex items-center justify-between gap-4 z-20">
                      <p className="text-[10px] text-red-500 font-bold uppercase leading-tight line-clamp-1">{error}</p>
                      <button onClick={() => setError(null)}><X size={12} className="text-red-500" /></button>
                    </div>
                  )}

                  <div className="flex-1 flex flex-col items-center justify-center p-6 text-center">
                    {audioInputMode === 'upload' ? (
                      <div 
                        onClick={() => fileInputRef.current?.click()}
                        className={`
                          w-full h-full border-2 border-dashed rounded-xl flex flex-col items-center justify-center gap-4 cursor-pointer transition-all
                          ${audioFile ? 'border-orange-500/50 bg-orange-500/5' : 'border-white/5 hover:border-white/20'}
                        `}
                      >
                        <input 
                          type="file" 
                          ref={fileInputRef} 
                          onChange={handleAudioUpload} 
                          accept="audio/*" 
                          className="hidden" 
                        />
                        {audioFile ? (
                          <div className="space-y-4">
                            <div className="w-16 h-16 rounded-2xl bg-orange-500 flex items-center justify-center mx-auto shadow-2xl">
                              <Music size={32} className="text-black" />
                            </div>
                            <div>
                              <p className="font-bold text-sm truncate max-w-[180px] mx-auto">{audioFile.name}</p>
                              <p className="text-[10px] text-white/30 uppercase tracking-widest mt-1">Ready for synthesis</p>
                            </div>
                          </div>
                        ) : (
                          <>
                            <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center border border-white/10">
                              <Upload size={20} className="text-white/30" />
                            </div>
                            <div>
                               <p className="font-bold text-sm">Drop audio file</p>
                               <p className="text-[10px] text-white/20 uppercase tracking-widest mt-1">MP3, WAV, AAC</p>
                            </div>
                          </>
                        )}
                      </div>
                    ) : (
                      <div className="w-full space-y-6">
                        <div className="w-12 h-12 rounded-xl bg-white/5 flex items-center justify-center border border-white/10 mx-auto">
                          {isFetchingLink ? <Loader2 size={20} className="text-orange-500 animate-spin" /> : <Music size={20} className="text-orange-500" />}
                        </div>
                        <div className="space-y-4">
                          <div>
                            <p className="font-bold text-sm">Direct Audio URL</p>
                            <p className="text-[10px] text-white/20 uppercase tracking-widest mt-1">Paste a link to an MP3 or WAV file</p>
                          </div>
                          <input 
                            type="text"
                            value={audioUrlInput}
                            onChange={(e) => {
                              setAudioUrlInput(e.target.value);
                              setError(null);
                            }}
                            placeholder="https://example.com/audio.mp3"
                            className="w-full bg-black/40 border border-white/10 rounded-lg px-4 py-3 text-sm focus:outline-none focus:border-orange-500/50 transition-all placeholder:text-white/10"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="mt-12 w-full flex justify-center">
                <button 
                  onClick={handleGenerate}
                  disabled={state.status === 'generating' || (!concept.trim() && !audioFile && !audioUrlInput.trim())}
                  className="bg-orange-500 text-black px-12 py-4 rounded-full font-black text-sm uppercase tracking-[0.2em] hover:scale-105 active:scale-95 disabled:opacity-50 transition-all flex items-center gap-3 shadow-[0_0_30px_rgba(249,115,22,0.3)]"
                >
                  {state.status === 'generating' ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      <span>Synthesising...</span>
                    </>
                  ) : (
                    <>
                      <Send size={18} />
                      <span>Create Video</span>
                    </>
                  )}
                </button>
              </div>
            </motion.main>
          )}

          {state.status === 'generating' && (
            <motion.div 
              key="loading"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="flex-1 flex flex-col items-center justify-center space-y-8"
            >
              <div className="relative">
                <div className="absolute inset-0 bg-orange-500 blur-3xl opacity-20 animate-pulse" />
                <Loader2 size={64} className="text-orange-500 animate-spin relative z-10" />
              </div>
              <div className="text-center space-y-3">
                <h2 className="text-3xl font-bold tracking-tighter">Architecting your vision</h2>
                <div className="flex items-center gap-2 justify-center text-white/40 font-mono text-[10px] uppercase tracking-[0.3em]">
                  <span className="animate-pulse">Analysing</span>
                  <span>•</span>
                  <span className="animate-pulse flex items-center gap-1" style={{ animationDelay: '0.2s' }}>Drafting <ChevronRight size={10} /></span>
                  <span>•</span>
                  <span className="animate-pulse" style={{ animationDelay: '0.4s' }}>Finalising</span>
                </div>
              </div>
              
              <div className="max-w-xs w-full space-y-2">
                <div className="bg-white/5 rounded-full h-1 overflow-hidden">
                  <motion.div 
                    className="h-full bg-orange-500"
                    initial={{ width: "0%" }}
                    animate={{ width: "100%" }}
                    transition={{ duration: 15, ease: "linear" }}
                  />
                </div>
                <div className="flex justify-center">
                  <span className="text-[10px] font-mono text-orange-500 font-bold uppercase tracking-widest">
                    Production Progress: {progress}% done
                  </span>
                </div>
              </div>
            </motion.div>
          )}

          {state.status === 'error' && (
            <motion.main 
              key="error"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex-1 flex flex-col items-center justify-center max-w-xl mx-auto w-full px-6 text-center space-y-6"
            >
              <div className="w-20 h-20 rounded-full bg-red-500/10 flex items-center justify-center border border-red-500/20 text-red-500">
                <X size={32} />
              </div>
              <div className="space-y-2">
                <h2 className="text-3xl font-bold tracking-tight">Production Interrupted</h2>
                <p className="text-white/40">{error || "Something went wrong while processing your request. Most often this is due to audio link CORS restrictions or AI timeout."}</p>
              </div>
              <button 
                onClick={() => setState(prev => ({ ...prev, status: 'idle' }))}
                className="px-8 py-3 rounded-full bg-white text-black font-bold uppercase tracking-widest transition-all hover:scale-105 active:scale-95"
              >
                Back to Dashboard
              </button>
            </motion.main>
          )}

          {state.status === 'ready' && (
            <motion.div 
              key="ready-state"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex-1 flex flex-col overflow-hidden"
            >
              {/* Workspace Layout */}
              <div className="flex-1 flex overflow-hidden">
                {/* Left Panel: Preview */}
                <div className="flex-[3] border-r border-white/5 bg-[#080808] relative flex flex-col">
                  {/* Aspect Ratio Container */}
                  <div className="flex-1 flex items-center justify-center p-8">
                    <div className="aspect-video w-full max-w-4xl bg-black rounded-lg shadow-2xl relative overflow-hidden group">
                      <PreviewLayer 
                        scene={state.scenes[state.currentSceneIndex]} 
                        currentTime={currentTime} 
                        isPlaying={isPlaying} 
                      />
                      
                      <div className="absolute inset-x-0 bottom-12 flex justify-center pointer-events-none px-12 z-20">
                        {state.settings.showCaptions && (
                          <div className={`w-full flex justify-center ${
                            state.settings.captionPosition === 'top' ? 'absolute top-12 bottom-auto' : 
                            state.settings.captionPosition === 'middle' ? 'absolute top-1/2 -translate-y-1/2 bottom-auto' : 'relative'
                          }`}>
                            <SmartCaptions 
                              scene={state.scenes[state.currentSceneIndex]} 
                              sceneCurrentTime={currentTime - state.scenes.slice(0, state.currentSceneIndex).reduce((acc, s) => acc + s.duration, 0)} 
                            />
                          </div>
                        )}
                      </div>

                      {/* Settings Overlays */}
                      <div className="absolute top-4 right-4 flex flex-col gap-2 opacity-40 hover:opacity-100 transition-opacity">
                        <button 
                          onClick={() => setState(prev => ({ 
                            ...prev, 
                            settings: { ...prev.settings, showCaptions: !prev.settings.showCaptions } 
                          }))}
                          className={`p-2 rounded-lg backdrop-blur-md border ${state.settings.showCaptions ? 'bg-orange-500 border-orange-400 text-black' : 'bg-black/60 border-white/10 text-white'}`}
                        >
                          <TypeIcon size={16} />
                        </button>
                      </div>

                      {/* Controls Overlay */}
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-6">
                        <button className="w-12 h-12 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center hover:scale-110 transition-all text-white">
                          <Plus size={24} />
                        </button>
                        <button 
                          onClick={togglePlayback}
                          className="w-20 h-20 rounded-full bg-orange-500 flex items-center justify-center hover:scale-105 active:scale-95 transition-all text-black"
                        >
                          {isPlaying ? <Pause size={32} fill="currentColor" /> : <Play size={32} fill="currentColor" />}
                        </button>
                        <button className="w-12 h-12 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center hover:scale-110 transition-all text-white">
                          <Settings size={24} />
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* Playback Progress */}
                  <div className="h-10 border-t border-white/5 flex items-center px-6 gap-4 font-mono text-[10px]">
                    <div className="flex items-center gap-2">
                      <Clock size={12} className="text-orange-500" />
                      <span className="text-white font-bold">{formatTime(currentTime)}</span>
                      <span className="text-white/20">/</span>
                      <span className="text-white/30">{formatTime(state.scenes.reduce((acc, s) => acc + s.duration, 0))}</span>
                    </div>
                    <div className="h-3 w-[1px] bg-white/10" />
                    <div className="flex items-center gap-2">
                      <Layers size={12} className="text-blue-500" />
                      <span className="text-white/50 lowercase">Selected: Scene {state.currentSceneIndex + 1}</span>
                    </div>
                    <div className="flex-1" />
                    <div className="flex items-center gap-4">
                      <div className="flex items-center gap-2 hover:text-orange-500 cursor-pointer transition-colors">
                        <Volume2 size={12} />
                        <span className="uppercase tracking-[0.1em]">Audio: On</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Panel: Scene List / Inspector */}
                <div className="flex-[1.2] flex flex-col bg-[#050505] overflow-hidden border-l border-white/5">
                  <div className="h-14 flex items-center justify-between px-6 border-b border-white/5">
                    <span className="text-[10px] font-bold uppercase tracking-widest text-white/50">Scene Inspector</span>
                    <button className="p-2 hover:bg-white/5 rounded-md transition-colors">
                      <Settings size={14} className="text-white/30" />
                    </button>
                  </div>
                  
                  <div className="flex-1 overflow-y-auto p-4 space-y-4">
                    {state.scenes.map((scene, i) => (
                      <div 
                        key={scene.id}
                        onClick={() => setState(prev => ({ ...prev, currentSceneIndex: i }))}
                        className={`
                          p-4 rounded-xl border transition-all cursor-pointer group
                          ${state.currentSceneIndex === i 
                            ? 'bg-zinc-900 border-orange-500/50 shadow-xl' 
                            : 'bg-zinc-900/30 border-white/5 hover:border-white/10'}
                        `}
                      >
                         <div className="flex items-start justify-between mb-3">
                          <span className={`text-[10px] font-mono ${state.currentSceneIndex === i ? 'text-orange-500' : 'text-white/20'}`}>
                            {i < 9 ? `0${i + 1}` : i + 1} / {scene.duration}s
                          </span>
                          <div className="flex gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button 
                              onClick={(e) => {
                                e.stopPropagation();
                                const newScenes = state.scenes.filter((_, idx) => idx !== i);
                                setState(prev => ({ ...prev, scenes: newScenes, currentSceneIndex: Math.max(0, i - 1) }));
                              }}
                              className="p-1 rounded hover:bg-white/10 transition-colors"
                            >
                              <Trash2 size={12} className="text-red-500/50" />
                            </button>
                          </div>
                        </div>

                        {state.currentSceneIndex === i ? (
                          <div className="space-y-4">
                            <div className="space-y-1">
                              <label className="text-[8px] font-bold uppercase tracking-widest text-white/20">Scene Duration</label>
                              <input 
                                type="number" 
                                value={scene.duration}
                                onClick={(e) => e.stopPropagation()}
                                onChange={(e) => {
                                  const val = Number(e.target.value);
                                  const newScenes = [...state.scenes];
                                  newScenes[i].duration = val;
                                  setState(prev => ({ ...prev, scenes: newScenes }));
                                }}
                                className="w-full bg-black border border-white/10 rounded px-2 py-1.5 text-xs text-orange-500 font-mono outline-none focus:border-orange-500/50"
                              />
                            </div>
                            <div className="space-y-1">
                              <label className="text-[8px] font-bold uppercase tracking-widest text-white/20">Script Description</label>
                              <textarea 
                                value={scene.description}
                                onClick={(e) => e.stopPropagation()}
                                onChange={(e) => {
                                  const newScenes = [...state.scenes];
                                  newScenes[i].description = e.target.value;
                                  setState(prev => ({ ...prev, scenes: newScenes }));
                                }}
                                className="w-full bg-black border border-white/10 rounded px-2 py-1.5 text-[10px] h-20 resize-none outline-none focus:border-orange-500/50"
                              />
                            </div>
                          </div>
                        ) : (
                          <>
                            <p className="text-xs font-medium text-white/80 line-clamp-2 leading-relaxed mb-4">{scene.description}</p>
                            <div className="space-y-3">
                              <div className="bg-black/40 rounded-lg p-2.5 border border-white/5">
                                <div className="flex items-center gap-2 mb-1.5 opacity-40">
                                  <TypeIcon size={10} />
                                  <span className="text-[8px] font-bold uppercase tracking-wider">Captions</span>
                                </div>
                                <div className="space-y-1">
                                  {scene.captions?.slice(0, 2).map((cap, idx) => (
                                    <div key={idx} className="text-[10px] text-white/60 font-serif italic truncate">"{cap.text}"</div>
                                  ))}
                                </div>
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    ))}
                  </div>

                  <div className="p-4 bg-zinc-900/50 border-t border-white/5 space-y-3">
                    <div className="flex items-center justify-between px-2">
                       <span className="text-[8px] font-bold uppercase tracking-widest text-white/30">Caption Position</span>
                       <button 
                        onClick={() => {
                          const positions: Array<'top' | 'middle' | 'bottom'> = ['top', 'middle', 'bottom'];
                          const nextIdx = (positions.indexOf(state.settings.captionPosition) + 1) % positions.length;
                          setState(prev => ({ 
                            ...prev, 
                            settings: { ...prev.settings, captionPosition: positions[nextIdx] } 
                          }));
                        }}
                        className="text-[10px] text-orange-500 font-bold uppercase"
                       >
                         {state.settings.captionPosition}
                       </button>
                    </div>
                    <button className="w-full py-3 rounded-lg border border-dashed border-white/10 text-[10px] font-bold uppercase tracking-widest text-white/30 hover:border-white/30 hover:text-white transition-all flex items-center justify-center gap-2">
                      <Plus size={14} />
                      Add Scene
                    </button>
                  </div>
                </div>
              </div>

              {/* Bottom: Timeline */}
              <div className="h-44 border-t border-white/10 bg-black/60 relative overflow-hidden flex flex-col">
                <div className="flex-1 overflow-x-auto overflow-y-hidden timeline-scrollbar">
                  <div 
                    className="h-full flex items-center px-40 relative"
                    style={{ width: `${state.scenes.length * 200 + 400}px` }}
                  >
                    {/* Time Scale */}
                    <div className="absolute top-0 inset-x-0 h-6 border-b border-white/5 flex items-end">
                      {Array.from({ length: Math.ceil(state.scenes.reduce((acc, s) => acc + s.duration, 0) / 5) + 1 }).map((_, idx) => (
                        <div key={idx} className="flex-1 flex flex-col items-center justify-end h-full">
                          <span className="text-[8px] font-mono text-white/20 mb-1">{idx * 5}s</span>
                          <div className="w-[1px] h-2 bg-white/10" />
                        </div>
                      ))}
                    </div>

                    {/* Timeline Playhead */}
                    <motion.div 
                      className="absolute top-0 bottom-0 w-px bg-orange-500 z-20 pointer-events-none"
                      animate={{ left: (currentTime / state.scenes.reduce((acc, s) => acc + s.duration, 0)) * (state.scenes.length * 200) + 40 }}
                    >
                      <div className="absolute -top-1 -left-1.5 w-3 h-3 bg-orange-500 rotate-45" />
                    </motion.div>

                    {/* Scene Blocks */}
                    <div className="flex items-center gap-1">
                      {state.scenes.map((scene, idx) => (
                        <div 
                          key={scene.id}
                          onClick={() => {
                            const startTime = state.scenes.slice(0, idx).reduce((acc, s) => acc + s.duration, 0);
                            if (audioRef.current) audioRef.current.currentTime = startTime;
                            setCurrentTime(startTime);
                            setState(prev => ({ ...prev, currentSceneIndex: idx }));
                          }}
                          className={`
                            h-24 min-w-[200px] rounded-md border flex flex-col overflow-hidden transition-all cursor-pointer select-none
                            ${state.currentSceneIndex === idx 
                              ? 'bg-orange-500/10 border-orange-500/50 ring-1 ring-orange-500/20' 
                              : 'bg-zinc-900 border-white/5 hover:border-white/10'}
                          `}
                          style={{ width: `${scene.duration * 40}px` }}
                        >
                          <div className="flex-1 bg-black/20 flex items-center justify-center">
                            {scene.imageUrl ? (
                              <img src={scene.imageUrl} className="w-full h-full object-cover opacity-50" />
                            ) : (
                              <ImageIcon size={16} className="text-white/10" />
                            )}
                          </div>
                          <div className="h-6 flex items-center px-2 bg-black/40">
                            <span className="text-[8px] font-bold tracking-widest text-white/40 uppercase">Scene 0{idx+1}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Timeline Controls */}
                <div className="h-10 border-t border-white/5 flex items-center justify-between px-6 bg-black/40 backdrop-blur-md z-10">
                  <div className="flex items-center gap-4">
                    <div className="flex items-center gap-1 group cursor-pointer">
                      <div className="w-2 h-2 rounded-full bg-red-500 animate-pulse" />
                      <span className="text-[8px] font-bold uppercase tracking-widest text-white/40 group-hover:text-white transition-colors">Editor Mode Online</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <button className="p-1.5 hover:bg-white/5 rounded transition-colors text-white/30 hover:text-white">
                      <Trash2 size={14} />
                    </button>
                    <div className="h-4 w-[1px] bg-white/10" />
                    <span className="text-[10px] font-mono text-white/40">Auto-save Enabled</span>
                  </div>
                </div>
              </div>

              {/* Hidden Audio Element */}
              <audio 
                ref={audioRef}
                src={state.audioUrl}
                onTimeUpdate={onTimeUpdate}
                onEnded={() => setIsPlaying(false)}
                className="hidden"
              />
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Global Status Bar */}
      <footer className="h-8 border-t border-white/5 bg-black flex items-center justify-between px-6 text-[8px] font-bold uppercase tracking-widest text-white/20">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1">
             <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
             <span>Core: Gemini 3.1 Pro</span>
          </div>
          <div className="h-3 w-[1px] bg-white/10" />
          <span>Latencey: 4ms</span>
        </div>
        <div className="flex items-center gap-4">
          <span>Region: Studio Central</span>
          <div className="h-3 w-[1px] bg-white/10" />
          <p>© 2026 SceneStudio AI Labs</p>
        </div>
      </footer>
    </div>
  );
}

function PreviewLayer({ scene, currentTime, isPlaying }: { scene: Scene; currentTime: number; isPlaying: boolean }) {
  const [image, setImage] = useState<string | null>(null);
  const [visualising, setVisualising] = useState(false);

  useEffect(() => {
    if (scene && !scene.imageUrl && !image && !visualising) {
       visualise();
    } else if (scene?.imageUrl) {
       setImage(scene.imageUrl);
    }
  }, [scene]);

  const visualise = async () => {
    setVisualising(true);
    try {
      const seed = encodeURIComponent(scene.visualPrompt.slice(0, 50));
      const url = `https://picsum.photos/seed/${seed}/1280/720`;
      setImage(url);
      scene.imageUrl = url;
    } finally {
      setVisualising(false);
    }
  };

  // Determine motion based on mood
  const getMotionClass = () => {
    if (!isPlaying) return "";
    switch (scene.mood?.toLowerCase()) {
      case 'tense': return "scale-110 translate-x-2";
      case 'ethereal': return "scale-105 -translate-y-2 opacity-80";
      case 'cinematic': return "scale-[1.15] -translate-x-4";
      default: return "scale-110";
    }
  };

  return (
    <div className="w-full h-full relative overflow-hidden">
       {image ? (
         <motion.div 
           key={image}
           initial={{ scale: 1 }}
           animate={isPlaying ? { 
             scale: scene.mood === 'tense' ? 1.2 : 1.1,
             x: scene.mood === 'cinematic' ? [-10, 10] : 0,
             opacity: [0.8, 1] 
           } : { scale: 1 }}
           transition={{ duration: scene.duration, ease: "linear" }}
           className="w-full h-full"
         >
           <img 
             src={image} 
             alt="scene preview" 
             className="w-full h-full object-cover"
             referrerPolicy="no-referrer"
           />
         </motion.div>
       ) : (
         <div className="w-full h-full flex flex-col items-center justify-center p-12 text-center space-y-6">
            <div className="relative">
               <div className="absolute inset-0 bg-orange-500 blur-3xl opacity-20 animate-pulse" />
               <ImageIcon size={48} className="text-white/20 relative z-10" />
            </div>
            <div className="space-y-2">
               <h3 className="text-xl font-bold">Scene Visual Missing</h3>
               <p className="text-xs text-white/30 uppercase tracking-widest leading-relaxed">
                  Generate a visual direction using the prompt:<br />
                  <span className="text-white/60 font-mono mt-2 inline-block">"{scene?.visualPrompt.slice(0, 80)}..."</span>
               </p>
            </div>
            <button 
              onClick={visualise}
              className="px-6 py-2 rounded-full border border-orange-500/30 text-orange-500 text-[10px] font-bold uppercase tracking-widest hover:bg-orange-500 hover:text-black transition-all"
            >
              Manual Visualise
            </button>
         </div>
       )}
    </div>
  );
}

function SmartCaptions({ scene, sceneCurrentTime }: { scene: Scene; sceneCurrentTime: number }) {
  if (!scene.captions) return null;

  // Find active caption
  const activeCaption = scene.captions.find(c => 
    sceneCurrentTime >= c.start && sceneCurrentTime <= c.end
  );

  if (!activeCaption) return null;

  return (
    <motion.div 
      key={activeCaption.text}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -5 }}
      className="bg-black/60 backdrop-blur-xl px-10 py-5 rounded-3xl border border-white/10 shadow-2xl overflow-hidden relative"
    >
      <div className="absolute top-0 left-0 w-2 h-full bg-orange-500" />
      <p className="text-2xl font-serif italic text-white leading-tight">
        {activeCaption.text}
      </p>
    </motion.div>
  );
}

function formatTime(seconds: number) {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  const ms = Math.floor((seconds % 1) * 10);
  return `${mins}:${secs.toString().padStart(2, '0')}.${ms}`;
}
