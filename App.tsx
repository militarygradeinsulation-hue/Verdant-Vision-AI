

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { SceneType, DesignState, DesignIteration, DetectedObject } from './types';
import { SCENE_DESCRIPTIONS, LANDSCAPE_LIBRARY } from './constants';
import { editLandscapePhoto, generateNewScene, analyzeScene, getLandscapingAdvice, enhancePrompt } from './services/gemini';
import KnowledgeSidebar from './components/KnowledgeSidebar';


const AnimatedBackground: React.FC<{ active: boolean }> = ({ active }) => {
  const particles = useMemo(() => Array.from({ length: 25 }, (_, i) => ({
    id: i,
    left: Math.random() * 100,
    top: Math.random() * 100,
    delay: Math.random() * 5,
    duration: 6 + Math.random() * 6,
  })), []);

  if (!active) return null;

  return (
    <div className="fixed inset-0 pointer-events-none overflow-hidden z-0 bg-[#121518]">
      <div className="absolute inset-0 opacity-[0.03]" style={{ backgroundImage: 'radial-gradient(hsl(40 80% 50% / 0.5) 1px, transparent 1px)', backgroundSize: '40px 40px' }}></div>
      {Array.from({ length: 6 }).map((_, i) => (
        <div 
          key={i} 
          className="absolute w-[1px] h-full"
          style={{ 
            left: `${15 + i * 15}%`,
            background: 'linear-gradient(to bottom, transparent, hsl(40 80% 50% / 0.3), hsl(40 80% 50% / 0.6), hsl(40 80% 50% / 0.3), transparent)',
            animation: `float-line ${8 + i * 2}s ease-in-out infinite`,
            animationDelay: `${i * -1.5}s`
          }}
        />
      ))}
      <div className="absolute top-[20%] left-[10%] w-[400px] h-[400px] bg-amber-500/10 rounded-full blur-[100px] animate-[pulse-glow_8s_infinite]" />
      <div className="absolute bottom-[10%] right-[10%] w-[300px] h-[300px] bg-amber-500/10 rounded-full blur-[80px] animate-[pulse-glow_6s_infinite_reverse]" />
      {particles.map(p => (
        <div 
          key={p.id}
          className="absolute w-1 h-1 bg-amber-500 rounded-full blur-[1px]"
          style={{
            left: `${p.left}%`,
            top: `${p.top}%`,
            animation: `float-particle ${p.duration}s ease-in-out infinite`,
            animationDelay: `${p.delay}s`,
            boxShadow: '0 0 10px hsl(40 80% 50% / 0.8)'
          }}
        />
      ))}
    </div>
  );
};

const App: React.FC = () => {

  const [bgActive, setBgActive] = useState<boolean>(true);
  const [analysisFeedback, setAnalysisFeedback] = useState<string | null>(null); // New state for analysis feedback
  const [state, setState] = useState<DesignState>({
    history: [],
    currentIndex: -1,
    prompt: '',
    isProcessing: false,
    isAnalyzing: false,
    sceneType: SceneType.HOME,
    selectedMaterials: [],
    aspectRatio: "16:9",
    quality: "flash",
    imageSize: "1K"
  });

  // Consultant State
  const [consultQuery, setConsultQuery] = useState('');
  const [consultResponse, setConsultResponse] = useState<{ text: string; sources: any[] } | null>(null);
  const [isConsulting, setIsConsulting] = useState(false);
  const [isEnhancing, setIsEnhancing] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const currentIteration = state.history[state.currentIndex];



  const addToHistory = useCallback(async (imageUrl: string, prompt: string) => {
    setState(s => ({ ...s, isAnalyzing: true }));
    setAnalysisFeedback(null); // Clear previous feedback on new upload/generation
    try {
      const detected = await analyzeScene(imageUrl);
      const newIteration: DesignIteration = {
        imageUrl,
        prompt,
        detectedObjects: detected
      };
      setState(prev => {
        const newHistory = prev.history.slice(0, prev.currentIndex + 1);
        return {
          ...prev,
          history: [...newHistory, newIteration],
          currentIndex: newHistory.length,
          isAnalyzing: false
        };
      });
      // Provide feedback if no objects were detected but no error occurred
      if (detected.length === 0) {
        setAnalysisFeedback("AI analysis completed, but no specific landscaping elements were detected. Try a different angle or clearer photo.");
      }
    } catch (err: any) {
      // Set analysis feedback for errors
      setAnalysisFeedback("AI analysis failed to identify elements. Please try again or with a different image. Error: " + err.message);
      console.error("Analysis failed:", err);
      const newIteration: DesignIteration = {
        imageUrl,
        prompt,
        detectedObjects: []
      };
      setState(prev => {
        const newHistory = prev.history.slice(0, prev.currentIndex + 1);
        return {
          ...prev,
          history: [...newHistory, newIteration],
          currentIndex: newHistory.length,
          isAnalyzing: false
        };
      });
    }
  }, []);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = async (event) => {
        const url = event.target?.result as string;
        await addToHistory(url, 'Initial site capture');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleTriggerUpload = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
      fileInputRef.current.click();
    }
  };

  const handleConsult = async () => {
    if (!consultQuery.trim()) return;
    setIsConsulting(true);
    const result = await getLandscapingAdvice(consultQuery);
    setConsultResponse(result);
    setIsConsulting(false);
  };

  const handleEnhance = async () => {
    setIsEnhancing(true);
    const enhanced = await enhancePrompt(state.prompt, state.sceneType);
    setState(s => ({ ...s, prompt: enhanced }));
    setIsEnhancing(false);
  };

  const insertMaterial = (name: string) => {
    setState(s => ({ ...s, prompt: s.prompt + ` ${name} ` }));
  };

  const handleProcess = async () => {
    const activePrompt = state.prompt.trim();
    if (!activePrompt && !state.selectedMaterials.length && !currentIteration) {
      alert("Please enter a design prompt or upload an image first.");
      return;
    }
    
    setState(prev => ({ ...prev, isProcessing: true }));
    const materialList = state.selectedMaterials.length ? ' using ' + state.selectedMaterials.join(', ') : '';
    // Strengthen prompt to preserve building
    const basePrompt = `STRICT ARCHITECTURAL PRESERVATION: Do not change the building. ${activePrompt}${materialList}`;
    const sceneContext = ` Environment context: ${state.sceneType}.`;
    
    try {
      let resultUrl: string | null = null;
      if (currentIteration) {
        resultUrl = await editLandscapePhoto(currentIteration.imageUrl, basePrompt + sceneContext, state.aspectRatio, state.quality, state.imageSize);
      } else {
        resultUrl = await generateNewScene(activePrompt + materialList + sceneContext, state.aspectRatio, state.quality, state.imageSize);
      }

      if (resultUrl) {
        await addToHistory(resultUrl, activePrompt + materialList);
      }
    } catch (error: any) {
      alert("Render process failed. Neural pipeline encountered an error.");
    } finally {
      setState(prev => ({ ...prev, isProcessing: false }));
    }
  };

  const navigateHistory = (dir: 'back' | 'forward') => {
    setState(prev => ({
      ...prev,
      currentIndex: dir === 'back' 
        ? Math.max(0, prev.currentIndex - 1) 
        : Math.min(prev.history.length - 1, prev.currentIndex + 1)
    }));
  };

  const saveImage = () => {
    if (!currentIteration) return;
    const link = document.createElement('a');
    link.href = currentIteration.imageUrl;
    link.download = `aetheris-landscape-${Date.now()}.png`;
    link.click();
  };

  const onObjectClick = (label: string) => {
    setState(s => ({ ...s, prompt: s.prompt + `Update the ${label}: ` }));
  };



  return (
    <div className="flex flex-col h-screen bg-[#121518] text-white selection:bg-amber-500 selection:text-black">
      <AnimatedBackground active={bgActive} />
      
      <input type="file" id="file-upload" ref={fileInputRef} onChange={handleFileUpload} className="hidden" accept="image/*" />

      <header className="glass h-16 shrink-0 flex items-center px-6 justify-between z-50 border-b border-amber-500/10">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-amber-500 rounded-xl flex items-center justify-center text-black font-black text-xl shadow-[0_0_20px_rgba(229,163,26,0.4)]">V</div>
          <div className="hidden sm:block">
            <span className="font-bold text-white tracking-tighter text-lg font-display">VERDANT VISION</span>
            <span className="ml-2 px-1.5 py-0.5 bg-amber-500/10 text-amber-500 text-[10px] font-bold rounded border border-amber-500/20 uppercase tracking-widest">Rapid Scape v3</span>
          </div>
        </div>

        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2 bg-black/40 rounded-full px-4 py-1.5 border border-amber-500/10">
            <span className="text-[10px] font-bold text-amber-500/60 uppercase tracking-widest mr-2">Motion</span>
            <button onClick={() => setBgActive(!bgActive)} className={`w-8 h-4 rounded-full transition-all relative ${bgActive ? 'bg-amber-500' : 'bg-gray-800'}`}>
              <div className={`absolute top-0.5 w-3 h-3 rounded-full bg-white transition-all ${bgActive ? 'right-0.5' : 'left-0.5'}`} />
            </button>
          </div>

          <div className="flex items-center gap-3">
            <div className="bg-black/40 rounded-lg p-1 flex items-center gap-1 border border-amber-500/10">
              <button onClick={() => navigateHistory('back')} disabled={state.currentIndex <= 0} className="p-1.5 hover:bg-amber-500/20 hover:text-amber-500 rounded-md disabled:opacity-20 transition-all">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" /></svg>
              </button>
              <span className="text-[10px] font-mono font-bold text-amber-500 px-2">{String(state.currentIndex + 1).padStart(2, '0')}</span>
              <button onClick={() => navigateHistory('forward')} disabled={state.currentIndex >= state.history.length - 1} className="p-1.5 hover:bg-amber-500/20 hover:text-amber-500 rounded-md disabled:opacity-20 transition-all">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" /></svg>
              </button>
            </div>
            <button onClick={saveImage} disabled={!currentIteration} className="p-2 hover:bg-amber-500/20 rounded-lg transition-colors disabled:opacity-30 group">
              <svg className="w-5 h-5 text-amber-500 group-hover:scale-110 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a2 2 0 002 2h12a2 2 0 002-2v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
            </button>
            <button onClick={() => setState(s => ({ ...s, history: [], currentIndex: -1, prompt: '' }))} className="text-xs font-bold text-black bg-amber-500 px-4 py-2 hover:bg-amber-400 rounded-lg shadow-[0_0_15px_rgba(229,163,26,0.3)] transition-all active:scale-95 uppercase font-display">New Scene</button>
          </div>
        </div>
      </header>

      <div className="flex-1 flex overflow-hidden z-10">
        <main className="flex-1 overflow-y-auto relative custom-scrollbar">
          <div className="p-8 max-w-6xl mx-auto space-y-8 pb-32">
            {!currentIteration ? (
              <div className="flex flex-col items-center justify-center min-h-[70vh] text-center space-y-12">
                <div className="space-y-4">
                  <h2 className="text-5xl font-black text-white text-glow leading-none tracking-tighter font-display italic">Rapid <span className="text-amber-500 not-italic">Designer</span></h2>
                  <p className="text-amber-100/40 max-w-sm mx-auto text-sm font-medium">Ultra-fast landscaping edits. Your home architecture stays exactly the same—we only change the ground.</p>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8 w-full max-w-4xl">
                  <button 
                    onClick={handleTriggerUpload}
                    className="group glass rounded-[2.5rem] border-2 border-dashed border-amber-500/20 hover:border-amber-500/60 hover:bg-amber-500/5 transition-all flex flex-col items-center justify-center p-12 text-center"
                  >
                    <div className="w-16 h-16 bg-amber-500/10 text-amber-500 rounded-full flex items-center justify-center mb-6 group-hover:scale-110 transition-transform glow-amber">
                      <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
                    </div>
                    <span className="text-lg font-black text-white tracking-widest uppercase mb-2 font-display">Upload Photo</span>
                    <p className="text-xs text-amber-100/30">Edit ground & plants around your house</p>
                  </button>

                  <div className="group glass rounded-[2.5rem] border border-amber-500/10 hover:border-amber-500/40 p-10 flex flex-col space-y-6">
                    <div className="flex flex-col items-center text-center space-y-4">
                      <div className="w-16 h-16 bg-amber-500/10 text-amber-500 rounded-full flex items-center justify-center mb-2 group-hover:rotate-12 transition-transform glow-amber">
                        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                      </div>
                      <span className="text-lg font-black text-white tracking-widest uppercase font-display">Direct Concept</span>
                    </div>
                    <textarea 
                      value={state.prompt}
                      onChange={(e) => setState(s => ({ ...s, prompt: e.target.value }))}
                      className="bg-black/40 border border-amber-500/10 rounded-xl p-4 text-xs font-medium text-amber-50 outline-none focus:border-amber-500/40 h-24 resize-none"
                      placeholder="Describe the landscape vision..."
                    />
                    <button 
                      onClick={handleProcess}
                      disabled={state.isProcessing || !state.prompt.trim()}
                      className="w-full py-3 bg-amber-500 hover:bg-amber-400 text-black font-black uppercase text-xs rounded-xl shadow-[0_0_15px_rgba(229,163,26,0.2)] transition-all disabled:opacity-20 font-display"
                    >
                      Generate Vision
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 animate-in fade-in slide-in-from-bottom-4 duration-1000">
                <div className="lg:col-span-3 space-y-8">
                  <div className="relative rounded-[2.5rem] overflow-hidden shadow-[0_0_50px_rgba(229,163,26,0.15)] bg-black/40 aspect-video group border border-amber-500/30">
                    <img src={currentIteration.imageUrl} className="w-full h-full object-contain" alt="Current design iteration" />
                    
                    {/* New: Display analysis feedback */}
                    {analysisFeedback && (
                      <div className="absolute top-4 left-1/2 -translate-x-1/2 px-4 py-2 bg-yellow-900/80 backdrop-blur-sm text-yellow-100 text-xs rounded-lg shadow-lg z-30 animate-in fade-in slide-in-from-top-4 duration-500">
                        {analysisFeedback}
                      </div>
                    )}

                    {currentIteration.detectedObjects.map((obj, i) => (
                      <div 
                        key={i}
                        onClick={() => onObjectClick(obj.label)}
                        className="absolute border border-amber-500/40 bg-amber-500/5 cursor-crosshair hover:bg-amber-500/20 transition-all group/box"
                        style={{
                          top: `${obj.box_2d[0] / 10}%`,
                          left: `${obj.box_2d[1] / 10}%`,
                          width: `${(obj.box_2d[3] - obj.box_2d[1]) / 10}%`,
                          height: `${(obj.box_2d[2] - obj.box_2d[0]) / 10}%`
                        }}
                      >
                        <div className="absolute top-0 left-0 bg-amber-500 text-black text-[8px] font-black px-1.5 py-0.5 rounded-br uppercase tracking-tighter opacity-0 group-hover/box:opacity-100 transition-opacity whitespace-nowrap shadow-lg">
                          {obj.label}
                        </div>
                      </div>
                    ))}

                    {(state.isProcessing || state.isAnalyzing) && (
                      <div className="absolute inset-0 bg-black/80 backdrop-blur-md flex items-center justify-center z-20">
                        <div className="flex flex-col items-center gap-6 text-center">
                          <div className="relative w-16 h-16">
                            <div className="absolute inset-0 border-4 border-amber-500/20 rounded-full"></div>
                            <div className="absolute inset-0 border-4 border-amber-500 border-t-transparent rounded-full animate-spin"></div>
                          </div>
                          <span className="text-amber-500 font-black uppercase tracking-[0.3em] text-sm animate-pulse font-display">{state.isProcessing ? 'Synthesizing (Rapid Mode)' : 'Analyzing'}</span>
                          <p className="text-[10px] text-amber-500/40">Architectural structure is being preserved...</p>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="glass rounded-[2rem] p-8 border border-amber-500/20 shadow-2xl space-y-6">
                    {/* Words on screen for choices */}
                    <div className="space-y-3">
                      <label className="text-[10px] font-black text-amber-500 uppercase tracking-[0.2em]">Quick Landscape Additions</label>
                      <div className="flex flex-wrap gap-2">
                        {LANDSCAPE_LIBRARY.map(item => (
                          <button 
                            key={item.name}
                            onClick={() => insertMaterial(item.name)}
                            className="text-[10px] bg-amber-950/40 hover:bg-amber-500/20 border border-amber-500/10 px-3 py-1.5 rounded-full text-amber-100 transition-all hover:scale-105 active:scale-95"
                          >
                            + {item.name}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                      <div className="md:col-span-4 space-y-4">
                        <div className="flex items-center justify-between">
                          <label className="text-[10px] font-black text-amber-500 uppercase tracking-[0.2em]">Neural Scape Command</label>
                          <button 
                            onClick={handleEnhance}
                            disabled={isEnhancing}
                            className="text-[9px] font-bold text-amber-900 hover:text-amber-500 uppercase tracking-widest flex items-center gap-1 transition-colors"
                          >
                            <svg className={`w-3 h-3 ${isEnhancing ? 'animate-spin' : ''}`} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 10V3L4 14h7v7l9-11h-7z" /></svg>
                            {isEnhancing ? 'Enhancing...' : 'Auto-Enhance'}
                          </button>
                        </div>
                        <textarea
                          value={state.prompt}
                          onChange={(e) => setState(s => ({ ...s, prompt: e.target.value }))}
                          className="w-full h-24 px-6 py-4 rounded-2xl bg-black/40 border border-amber-500/10 focus:border-amber-500/40 text-sm font-medium text-amber-50 resize-none outline-none"
                          placeholder="What landscaping should we change? (e.g., Change ground to Dark Hardwood Mulch and add white hydrangeas)"
                        />
                      </div>
                      
                      <div className="md:col-span-4 grid grid-cols-1 md:grid-cols-4 gap-4">
                        <div className="space-y-2">
                          <label className="text-[9px] font-black text-amber-500/70 uppercase tracking-[0.1em]">Scene Focus</label>
                          <select 
                            value={state.sceneType}
                            onChange={(e) => setState(s => ({ ...s, sceneType: e.target.value as SceneType }))}
                            className="w-full px-4 py-2 rounded-xl bg-black/40 border border-amber-500/10 text-xs font-bold text-amber-500 focus:border-amber-500/40 outline-none appearance-none cursor-pointer"
                          >
                            {Object.values(SceneType).map(t => <option key={t} value={t} className="bg-black text-white">{t}</option>)}
                          </select>
                        </div>
                        <div className="space-y-2">
                          <label className="text-[9px] font-black text-amber-500/70 uppercase tracking-[0.1em]">Model</label>
                          <select 
                            value={state.quality}
                            onChange={(e) => setState(s => ({ ...s, quality: e.target.value as any }))}
                            className="w-full px-4 py-2 rounded-xl bg-black/40 border border-amber-500/10 text-xs font-bold text-amber-500 focus:border-amber-500/40 outline-none appearance-none cursor-pointer"
                          >
                            <option value="flash" className="bg-black text-white">Flash (Fast)</option>
                            <option value="pro" className="bg-black text-white">Pro (Studio)</option>
                          </select>
                        </div>
                        <div className="space-y-2">
                          <label className="text-[9px] font-black text-amber-500/70 uppercase tracking-[0.1em]">Aspect Ratio</label>
                          <select 
                            value={state.aspectRatio}
                            onChange={(e) => setState(s => ({ ...s, aspectRatio: e.target.value as any }))}
                            className="w-full px-4 py-2 rounded-xl bg-black/40 border border-amber-500/10 text-xs font-bold text-amber-500 focus:border-amber-500/40 outline-none appearance-none cursor-pointer"
                          >
                            {["1:1", "2:3", "3:2", "3:4", "4:3", "9:16", "16:9", "21:9"].map(r => <option key={r} value={r} className="bg-black text-white">{r}</option>)}
                          </select>
                        </div>
                        <div className="space-y-2">
                          <label className="text-[9px] font-black text-amber-500/70 uppercase tracking-[0.1em]">Resolution</label>
                          <select 
                            value={state.imageSize}
                            onChange={(e) => setState(s => ({ ...s, imageSize: e.target.value as any }))}
                            disabled={state.quality !== 'pro'}
                            className="w-full px-4 py-2 rounded-xl bg-black/40 border border-amber-500/10 text-xs font-bold text-amber-500 focus:border-amber-500/40 outline-none appearance-none cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                          >
                            {["256", "512", "1K", "2K", "4K"].map(r => <option key={r} value={r} className="bg-black text-white">{r}</option>)}
                          </select>
                        </div>
                      </div>

                      <div className="md:col-span-4 mt-2">
                        <button 
                          onClick={handleProcess}
                          disabled={state.isProcessing || state.isAnalyzing}
                          className="w-full py-4 bg-amber-500 hover:bg-amber-400 text-black font-black uppercase tracking-widest text-sm rounded-2xl shadow-[0_0_20px_rgba(229,163,26,0.4)] transition-all active:scale-95 disabled:opacity-20 font-display"
                        >
                          Rapid Render
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Neural Consultant Sidebar */}
                <div className="space-y-6">
                  <div className="glass rounded-[2rem] p-6 border border-amber-500/20 shadow-xl flex flex-col h-[500px]">
                    <div className="flex items-center gap-2 mb-4 border-b border-amber-500/10 pb-2">
                      <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></div>
                      <h3 className="text-[10px] font-black text-amber-500 uppercase tracking-widest font-display">Neural Consultant</h3>
                    </div>
                    
                    <div className="flex-1 overflow-y-auto custom-scrollbar mb-4 space-y-4 pr-2">
                      {consultResponse ? (
                        <div className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-500">
                          <p className="text-xs text-amber-100/80 leading-relaxed font-medium">
                            {consultResponse.text}
                          </p>
                          {consultResponse.sources.length > 0 && (
                            <div className="pt-2 border-t border-amber-500/10">
                              <span className="text-[9px] font-bold text-amber-600 uppercase mb-2 block">Archive Sources:</span>
                              <div className="flex flex-wrap gap-2">
                                {consultResponse.sources.map((s, idx) => (
                                  <a 
                                    key={idx} 
                                    href={s.web?.uri || '#'} 
                                    target="_blank" 
                                    className="text-[8px] bg-amber-950/40 border border-amber-500/10 px-2 py-1 rounded text-amber-500 hover:bg-amber-500 hover:text-black transition-colors"
                                  >
                                    {s.web?.title || 'Archive Link'}
                                  </a>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      ) : (
                        <p className="text-[10px] text-amber-100/30 italic text-center py-10">Ask about mulch types, plant compatibility, or trends.</p>
                      )}
                    </div>

                    <div className="space-y-2">
                      <input 
                        value={consultQuery}
                        onChange={(e) => setConsultQuery(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleConsult()}
                        className="w-full bg-black/60 border border-amber-500/20 rounded-xl px-4 py-3 text-xs text-amber-500 outline-none focus:border-amber-500/60 placeholder:text-amber-900"
                        placeholder="Expert inquiry..."
                      />
                      <button 
                        onClick={handleConsult}
                        disabled={isConsulting || !consultQuery.trim()}
                        className="w-full py-2 bg-amber-950/40 hover:bg-amber-500/20 border border-amber-500/20 text-amber-500 text-[9px] font-black uppercase tracking-widest rounded-lg transition-all font-display"
                      >
                        {isConsulting ? 'Consulting...' : 'Query Archives'}
                      </button>
                    </div>
                  </div>

                  <div className="glass rounded-[2rem] p-6 border border-amber-500/10 text-center">
                    <p className="text-[9px] text-amber-100/40 uppercase font-black mb-3 font-display">Quick Actions</p>
                    <button onClick={handleTriggerUpload} className="w-full py-2 mb-2 bg-black/40 border border-amber-500/10 rounded-lg text-[9px] text-amber-100 hover:border-amber-500/40 transition-all uppercase font-bold font-display">New Base Photo</button>
                  </div>
                </div>
              </div>
            )}
            
            <footer className="mt-16 mb-8 flex justify-center w-full relative z-10">
              <div className="flex flex-col md:flex-row items-center justify-center gap-8 md:gap-16 px-12 py-10 rounded-[2rem] bg-black/60 border border-amber-500/20 shadow-[0_0_40px_rgba(229,163,26,0.05)] backdrop-blur-xl relative overflow-hidden">
                
                {/* Background glow for card */}
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-full bg-gradient-to-r from-transparent via-amber-500/5 to-transparent pointer-events-none"></div>

                {/* Left Side: Logo */}
                <div className="relative group">
                  <div className="absolute inset-0 bg-amber-500/20 blur-3xl rounded-full opacity-0 group-hover:opacity-100 transition-opacity duration-700"></div>
                  <div className="relative flex items-center justify-center">
                    <svg width="140" height="140" viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg" className="drop-shadow-[0_0_15px_rgba(229,163,26,0.2)]">
                      <path d="M100 20 L180 180 H130 L100 100 L70 180 H20 Z" fill="url(#goldGradient)" />
                      <path d="M30 140 Q 100 100 170 140" stroke="url(#goldGradient)" strokeWidth="12" fill="none" strokeLinecap="round" />
                      <defs>
                        <linearGradient id="goldGradient" x1="0" y1="0" x2="200" y2="200" gradientUnits="userSpaceOnUse">
                          <stop stopColor="#F5D76E" />
                          <stop offset="0.5" stopColor="#D4AF37" />
                          <stop offset="1" stopColor="#8A7322" />
                        </linearGradient>
                      </defs>
                    </svg>
                    
                    {/* Vertical Divider Line with Star */}
                    <div className="hidden md:flex flex-col items-center justify-center ml-12 relative h-40">
                      <div className="w-[1px] h-full bg-gradient-to-b from-transparent via-amber-500/50 to-transparent"></div>
                      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-1.5 h-1.5 bg-amber-200 rounded-full shadow-[0_0_10px_#fff,0_0_20px_#F5D76E]"></div>
                    </div>
                  </div>
                </div>

                {/* Right Side: Details */}
                <div className="flex flex-col items-center md:items-start text-center md:text-left gap-2 relative z-10">
                  <div className="font-signature text-6xl md:text-7xl text-white tracking-wide mb-2 pt-2" style={{ textShadow: "0 0 20px rgba(255,255,255,0.15)" }}>
                    Joseph Toney
                  </div>
                  
                  <div className="w-full flex flex-col items-center md:items-start gap-4">
                    {/* Swoosh Under Signature */}
                    <svg className="w-full h-4 text-amber-500/60 drop-shadow-[0_0_8px_rgba(229,163,26,0.4)]" viewBox="0 0 300 20" preserveAspectRatio="none">
                      <path d="M 0,10 Q 150,0 300,10" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
                    </svg>
                    
                    <div className="font-display text-amber-500 tracking-[0.4em] text-sm md:text-base font-bold uppercase mt-1">
                      AI Architect
                    </div>
                    
                    <div className="font-sans text-amber-100/70 tracking-[0.15em] text-[10px] md:text-xs uppercase font-medium">
                      MS, BA <span className="text-amber-500/50 mx-2">|</span> IBM <span className="text-amber-500 mx-1">AI</span> Certified
                    </div>
                    
                    <div className="w-full h-[1px] bg-amber-500/20 mt-1 mb-1"></div>
                    
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-full border border-amber-500/40 flex items-center justify-center bg-black overflow-hidden relative shadow-[0_0_15px_rgba(229,163,26,0.2)]">
                         <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(229,163,26,0.3)_0,transparent_100%)] animate-pulse-glow"></div>
                         <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="w-5 h-5 text-amber-500 relative z-10 drop-shadow-[0_0_5px_rgba(229,163,26,0.8)]">
                           <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/>
                           <circle cx="12" cy="12" r="3"/>
                         </svg>
                      </div>
                      <a href="mailto:aetheris.technology@outlook.com" className="font-display tracking-[0.25em] text-amber-500/90 text-[10px] md:text-xs uppercase font-bold hover:text-amber-400 transition-colors text-glow">
                        Aetheris.Technology
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            </footer>
          </div>
        </main>
        <KnowledgeSidebar onInsertMaterial={insertMaterial} />
      </div>
    </div>
  );
};

export default App;