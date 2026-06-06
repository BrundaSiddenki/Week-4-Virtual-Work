/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Quote } from "../types";
import { 
  Sparkles, 
  Copy, 
  Volume2, 
  VolumeX, 
  Heart, 
  Share2, 
  ArrowRight, 
  MessageSquare, 
  Check,
  RefreshCw,
  Quote as QuoteIcon,
  BookOpen,
  Sliders,
  Settings,
  Image,
  Download,
  AlertCircle,
  HelpCircle,
  Search,
  BookMarked
} from "lucide-react";

interface QuoteCardProps {
  activeQuote: Quote | null;
  onGenerate: (category: string) => Promise<void>;
  onSave: (quote: Quote) => Promise<void>;
  isSaved: boolean;
  isLoading: boolean;
}

export default function QuoteCard({ 
  activeQuote, 
  onGenerate, 
  onSave, 
  isSaved, 
  isLoading 
}: QuoteCardProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>("Random");
  const [customTopicInput, setCustomTopicInput] = useState<string>("");
  const [copied, setCopied] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [showExplanation, setShowExplanation] = useState(true);
  
  // Custom speech settings states
  const [showVoiceSettings, setShowVoiceSettings] = useState(false);
  const [voiceRate, setVoiceRate] = useState<number>(0.9);
  const [voicePitch, setVoicePitch] = useState<number>(1.0);
  const [availableVoices, setAvailableVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceName, setSelectedVoiceName] = useState<string>("");

  // Wallpaper exporter state
  const [showWallpaperProps, setShowWallpaperProps] = useState(false);
  const [wallpaperTheme, setWallpaperTheme] = useState<"cosmic" | "aurora" | "sandalwood" | "cyber" | "abyss">("cosmic");
  const [exportingStatus, setExportingStatus] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const categories = [
    { name: "Random", label: "Random Surprise", color: "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100 dark:bg-slate-900/40 dark:border-slate-800 dark:text-slate-300" },
    { name: "Inspirational", label: "Inspirational", color: "bg-amber-50/50 border-amber-200 text-amber-800 hover:bg-amber-100/50 dark:bg-amber-950/20 dark:border-amber-900/30 dark:text-amber-400" },
    { name: "Philosophy", label: "Philosophy", color: "bg-indigo-50/50 border-indigo-200 text-indigo-800 hover:bg-indigo-100/50 dark:bg-indigo-950/20 dark:border-indigo-900/30 dark:text-indigo-400" },
    { name: "Wisdom & Life", label: "Wisdom & Life", color: "bg-emerald-50/50 border-emerald-200 text-emerald-800 hover:bg-emerald-100/50 dark:bg-emerald-950/20 dark:border-emerald-900/30 dark:text-emerald-400" },
    { name: "Technology & Coding", label: "Tech & Coding", color: "bg-cyan-50/50 border-cyan-200 text-cyan-800 hover:bg-cyan-100/50 dark:bg-cyan-950/20 dark:border-cyan-900/30 dark:text-cyan-400" },
    { name: "Science", label: "Science", color: "bg-purple-50/50 border-purple-200 text-purple-800 hover:bg-purple-100/50 dark:bg-purple-950/20 dark:border-purple-900/30 dark:text-purple-400" },
    { name: "Nature", label: "Nature & Cosmos", color: "bg-teal-50/50 border-teal-200 text-teal-800 hover:bg-teal-100/50 dark:bg-teal-950/20 dark:border-teal-900/30 dark:text-teal-400" },
    { name: "Success & Growth", label: "Success & Growth", color: "bg-orange-50/50 border-orange-200 text-orange-850 hover:bg-orange-100/50 dark:bg-orange-950/20 dark:border-orange-900/30 dark:text-orange-450" }
  ];

  // Fetch synthesis voices dynamically
  useEffect(() => {
    if (typeof window !== "undefined" && window.speechSynthesis) {
      const loadVoices = () => {
        const voices = window.speechSynthesis.getVoices();
        const englishVoices = voices.filter(v => v.lang.startsWith("en"));
        setAvailableVoices(englishVoices.length > 0 ? englishVoices : voices);
        
        // Match standard default preferred voice
        const preferred = englishVoices.find(v => v.name.includes("Natural") || v.name.includes("Google") || v.name.includes("Premium"));
        if (preferred) {
          setSelectedVoiceName(preferred.name);
        } else if (englishVoices.length > 0) {
          setSelectedVoiceName(englishVoices[0].name);
        }
      };
      
      loadVoices();
      window.speechSynthesis.onvoiceschanged = loadVoices;
    }
  }, []);

  const handleCopy = async () => {
    if (!activeQuote) return;
    try {
      const fullText = `"${activeQuote.quote}" — ${activeQuote.author} (${activeQuote.category})`;
      await navigator.clipboard.writeText(fullText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy quote", err);
    }
  };

  const handleSpeak = () => {
    if (!activeQuote) return;
    
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }

    const textToSpeak = `${activeQuote.quote} by ${activeQuote.author}`;
    const utterance = new SpeechSynthesisUtterance(textToSpeak);
    utterance.rate = voiceRate;
    utterance.pitch = voicePitch;
    
    if (selectedVoiceName) {
      const matchedVoice = availableVoices.find(v => v.name === selectedVoiceName);
      if (matchedVoice) {
        utterance.voice = matchedVoice;
      }
    }

    utterance.onend = () => {
      setSpeaking(false);
    };

    utterance.onerror = () => {
      setSpeaking(false);
    };

    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  // 1. Wallpaper Exporter Engine using vanilla HTML5 Canvas
  const handleExportWallpaper = () => {
    if (!activeQuote) return;
    setExportingStatus("Rendering Frame...");
    
    const canvas = canvasRef.current;
    if (!canvas) {
      setExportingStatus(null);
      return;
    }

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setExportingStatus(null);
      return;
    }

    // High fidelity square resolution for premium quality (1080 x 1080)
    canvas.width = 1085;
    canvas.height = 1085;
    
    // Draw background gradients
    const width = canvas.width;
    const height = canvas.height;
    
    let grd = ctx.createLinearGradient(0, 0, width, height);
    if (wallpaperTheme === "cosmic") { // Cosmic Night
      grd.addColorStop(0, "#0f172a"); // slate 900
      grd.addColorStop(1, "#1e1b4b"); // indigo 950
    } else if (wallpaperTheme === "aurora") { // Northern Pines Aurora
      grd.addColorStop(0, "#022c22"); // teal 950
      grd.addColorStop(0.5, "#064e3b"); // green 900
      grd.addColorStop(1, "#0284c7"); // sky 600
    } else if (wallpaperTheme === "sandalwood") { // Warm Sandalwood dawn
      grd.addColorStop(0, "#451a03"); // orange 950
      grd.addColorStop(0.7, "#78350f"); // amber 900
      grd.addColorStop(1, "#f59e0b"); // amber 500
    } else if (wallpaperTheme === "cyber") { // Technical Cyber Grid
      grd.addColorStop(0, "#18181b"); // zinc 900
      grd.addColorStop(1, "#0f172a"); // slate 900
    } else if (wallpaperTheme === "abyss") { // Deep Black Obsidian Space
      grd.addColorStop(0, "#030712"); // gray 950
      grd.addColorStop(1, "#090d16"); 
    }

    ctx.fillStyle = grd;
    ctx.fillRect(0, 0, width, height);

    // Draw cyber grid overlay if selected
    if (wallpaperTheme === "cyber") {
      ctx.strokeStyle = "rgba(6, 182, 212, 0.04)";
      ctx.lineWidth = 1.5;
      const step = 45;
      for (let x = 0; x < width; x += step) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
        ctx.stroke();
      }
      for (let y = 0; y < height; y += step) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
        ctx.stroke();
      }
    }

    // Draw elegant inner frame margin borders
    ctx.strokeStyle = "rgba(255, 255, 255, 0.1)";
    if (wallpaperTheme === "cyber") {
      ctx.strokeStyle = "rgba(6, 182, 212, 0.2)";
    }
    ctx.lineWidth = 2;
    ctx.strokeRect(40, 40, width - 80, height - 80);

    // Render a subtle elegant Quote Graphic Mark (quote starts mark)
    ctx.font = "80px Georgia, serif";
    ctx.fillStyle = "rgba(255, 255, 255, 0.08)";
    ctx.fillText("“", 90, 150);

    // Render title label and category tag
    ctx.font = "bold 15px 'Space Grotesk', system-ui, sans-serif";
    ctx.fillStyle = "rgba(255, 255, 255, 0.65)";
    ctx.letterSpacing = "6px";
    ctx.fillText(`CATEGORY: ${activeQuote.category.toUpperCase()}`, 110, 110);

    // Write primary Quote block and center wrap it
    ctx.fillStyle = "#ffffff";
    const quoteSize = activeQuote.quote.length > 150 ? "35px" : "42px";
    ctx.font = `italic ${quoteSize} Georgia, serif`;
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    
    // Wrapped lines helper which parses and aligns centered text paragraphs
    const maxWidth = width - 240;
    const lineHeight = activeQuote.quote.length > 150 ? 52 : 62;
    const blockCenterY = height / 2 - 20;
    
    const words = activeQuote.quote.split(" ");
    const lines = [];
    let currentLine = "";

    for (let n = 0; n < words.length; n++) {
      const testLine = currentLine + words[n] + " ";
      const metrics = ctx.measureText(testLine);
      const testWidth = metrics.width;
      if (testWidth > maxWidth && n > 0) {
        lines.push(currentLine);
        currentLine = words[n] + " ";
      } else {
        currentLine = testLine;
      }
    }
    lines.push(currentLine);

    // Draw each line centered horizontally and staggered vertically
    const blockHeight = lines.length * lineHeight;
    let textStartY = blockCenterY - blockHeight / 2 + lineHeight / 2;
    
    for (let i = 0; i < lines.length; i++) {
      ctx.fillText(`“${lines[i].trim()}”`, width / 2, textStartY);
      textStartY += lineHeight;
    }

    // Render beautiful Author partition decoration lines
    ctx.font = "600 24px 'Space Grotesk', system-ui, sans-serif";
    ctx.fillStyle = "rgba(255, 255, 255, 0.9)";
    ctx.textAlign = "center";
    
    const authorY = textStartY + 40;
    ctx.fillText(`— ${activeQuote.author}`, width / 2, authorY);
    
    // Draw subtle anchor line below author
    ctx.strokeStyle = "rgba(255, 255, 255, 0.15)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(width / 2 - 40, authorY + 20);
    ctx.lineTo(width / 2 + 40, authorY + 20);
    ctx.stroke();

    // Footer Watermarks
    ctx.textAlign = "left";
    ctx.font = "normal 11px monospace";
    ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
    ctx.fillText("AQ // AURAQUOTES DEEP MEDITATIONS", 110, height - 90);

    ctx.textAlign = "right";
    ctx.fillText("SOURCED FROM GEMINI 3.5 AI", width - 110, height - 90);

    // Save and export
    setTimeout(() => {
      try {
        const dataUrl = canvas.toDataURL("image/png");
        const downloadLink = document.createElement("a");
        downloadLink.href = dataUrl;
        
        // Safe formatted filename
        const authorClean = activeQuote.author.toLowerCase().replace(/[^a-z0-9]/g, "_");
        downloadLink.download = `AuraQuote_${authorClean}_wallpaper.png`;
        
        document.body.appendChild(downloadLink);
        downloadLink.click();
        document.body.removeChild(downloadLink);
        setExportingStatus(null);
      } catch (err) {
        console.error("Canvas export failed:", err);
        setExportingStatus("Export failed. Use screenshot or copy.");
        setTimeout(() => setExportingStatus(null), 3000);
      }
    }, 450);
  };

  const handleCustomTopicSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (customTopicInput.trim().length > 0) {
      onGenerate(customTopicInput.trim());
    }
  };

  return (
    <div className="flex flex-col gap-6" id="quote-generation-module">
      
      {/* 1. TOP Custom Focal Prompt & Generation Bar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-2xl p-4 md:p-5 shadow-sm">
        <h3 className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-3.5 flex items-center gap-1.5 font-display">
          <Sparkles className="w-3.5 h-3.5 text-indigo-500 animate-spin-slow" />
          Channel Custom Focal Cues or Themes
        </h3>

        <form onSubmit={handleCustomTopicSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-2.5 w-4 h-4 text-slate-400 dark:text-slate-500" />
            <input
              type="text"
              placeholder="e.g., resilience during difficult struggles, zen mindfulness, scientific awe, funny computer programmer code jokes..."
              value={customTopicInput}
              onChange={(e) => setCustomTopicInput(e.target.value)}
              className="w-full pl-10 pr-4 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500 focus:border-indigo-500 text-slate-705 dark:text-slate-300"
            />
          </div>
          <button
            type="submit"
            disabled={isLoading || !customTopicInput.trim()}
            className="flex items-center gap-1.5 bg-gradient-to-r from-indigo-500 to-indigo-655 hover:from-indigo-600 hover:to-indigo-700 disabled:from-slate-100 disabled:to-slate-100 disabled:text-slate-400 text-white font-medium text-xs px-4 py-2 rounded-xl border border-indigo-200/20 shadow-sm cursor-pointer disabled:cursor-not-allowed transition-all"
          >
            <span>Ask Oracle</span>
            <ArrowRight className="w-3 h-3" />
          </button>
        </form>

        {/* Divider text & list categories button pool */}
        <div className="flex items-center gap-3 my-3">
          <div className="h-px flex-1 bg-slate-50 dark:bg-slate-800/50"></div>
          <span className="text-[10px] text-slate-400 uppercase font-mono tracking-widest font-semibold shrink-0">Or Quick Streams</span>
          <div className="h-px flex-1 bg-slate-50 dark:bg-slate-800/50"></div>
        </div>

        {/* Quick select buttons */}
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat.name}
              onClick={() => {
                setSelectedCategory(cat.name);
                onGenerate(cat.name);
              }}
              className={`px-3 py-1 rounded-full text-[10px] font-bold border transition-all duration-200 cursor-pointer ${
                selectedCategory === cat.name
                  ? "bg-indigo-655 text-white border-indigo-655"
                  : cat.color
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>
      </div>

      {/* Hidden high fidelity canvas for background PNG exports */}
      <canvas ref={canvasRef} className="hidden" />

      {/* 2. Main Presenter Frame Card */}
      <div 
        className="relative bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-2xl p-6 md:p-8 shadow-sm flex flex-col gap-6 overflow-hidden min-h-[350px] justify-between"
        id="main-presentation-frame"
      >
        {/* Subtle background quote ornament */}
        <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none select-none">
          <QuoteIcon className="w-32 h-32 text-slate-800 dark:text-white" />
        </div>

        {/* Header bar items with category and state checks */}
        <div className="flex items-center justify-between border-b border-slate-50 dark:border-slate-800/40 pb-4">
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-bold bg-indigo-50 text-indigo-600 dark:bg-indigo-950/40 dark:text-indigo-400 px-2.5 py-1 rounded-full uppercase tracking-wider font-display border border-indigo-150/10">
              {activeQuote?.category || "Inspirational"}
            </span>
            {activeQuote?.source && (
              <span className="text-[10px] font-medium text-slate-400 dark:text-slate-500 flex items-center gap-1 font-mono">
                • {activeQuote.source}
              </span>
            )}
          </div>
          
          <div className="flex items-center gap-1 text-[11px] text-indigo-500 dark:text-slate-450 font-mono">
            <BookOpen className="w-3.5 h-3.5" />
            <span>Meditation Card</span>
          </div>
        </div>

        {/* Core display content stage */}
        <div className="my-auto py-3">
          <AnimatePresence mode="wait">
            {isLoading ? (
              <motion.div
                key="loader"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center py-10"
              >
                <div className="relative">
                  <div className="w-12 h-12 rounded-full border-4 border-indigo-100 dark:border-indigo-950 animate-pulse"></div>
                  <div className="absolute top-0 left-0 w-12 h-12 rounded-full border-4 border-indigo-600 border-t-transparent animate-spin"></div>
                </div>
                <p className="mt-4 text-xs font-semibold text-slate-500 dark:text-slate-400 animate-pulse font-display">
                  Tuning celestial parameters...
                </p>
              </motion.div>
            ) : activeQuote ? (
              <motion.div
                key={activeQuote.quote}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.35, ease: "easeOut" }}
                className="flex flex-col gap-5"
              >
                {/* Decorative mini starting quote icon */}
                <QuoteIcon className="w-9 h-9 text-indigo-500/10 dark:text-indigo-500/20 -mb-2" />

                {/* The main blockquote text */}
                <blockquote className="text-xl md:text-2xl font-serif text-slate-850 dark:text-slate-100 leading-relaxed tracking-wide italic">
                  "{activeQuote.quote}"
                </blockquote>

                {/* Author attribution info */}
                <div className="flex items-center gap-2">
                  <span className="w-6 h-px bg-indigo-200 dark:bg-slate-700"></span>
                  <span className="text-sm font-semibold text-slate-700 dark:text-slate-300 font-display">
                    {activeQuote.author}
                  </span>
                </div>

                {/* Tags lists */}
                {activeQuote.tags && activeQuote.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-1">
                    {activeQuote.tags.map((t, idx) => (
                      <span 
                        key={idx} 
                        className="text-[10px] font-medium text-slate-500 bg-slate-50 border border-slate-100 dark:bg-slate-800/40 dark:text-slate-400 dark:border-slate-800 px-2.5 py-0.5 rounded cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-850"
                        onClick={() => {
                          setCustomTopicInput(t);
                          onGenerate(t);
                        }}
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                )}

                {/* Reflective explanations toggle segments */}
                {activeQuote.explanation && (
                  <div className="mt-3">
                    <button
                      onClick={() => setShowExplanation(!showExplanation)}
                      className="text-xs font-bold text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 flex items-center gap-1.5 cursor-pointer font-display"
                    >
                      <MessageSquare className="w-3.5 h-3.5" />
                      <span>{showExplanation ? "Hide Contemplation" : "Show Contemplation"}</span>
                    </button>
                    
                    <AnimatePresence>
                      {showExplanation && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: "auto", opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.25 }}
                          className="overflow-hidden"
                        >
                          <p className="mt-2 text-xs md:text-sm text-slate-600 dark:text-slate-400 border-l-2 border-indigo-100 dark:border-slate-800 pl-3 py-1 bg-slate-50/50 dark:bg-slate-900/30 pr-3 rounded-r-lg italic leading-relaxed">
                            {activeQuote.explanation}
                          </p>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                )}
              </motion.div>
            ) : (
              <div className="text-center py-10 flex flex-col items-center justify-center gap-3">
                <QuoteIcon className="w-12 h-12 text-slate-200 dark:text-slate-800" />
                <p className="text-sm text-slate-500 font-display">
                  No wisdom card channeled. Trigger oracle parameters!
                </p>
              </div>
            )}
          </AnimatePresence>
        </div>

        {/* 3. Sliding Voice Parameters Box */}
        <AnimatePresence>
          {showVoiceSettings && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-850 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between border-b border-slate-105 dark:border-slate-800 pb-2">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1.5 font-display">
                  <Sliders className="w-3.5 h-3.5 text-indigo-500" />
                  Voice Synthesizer Settings
                </span>
                <button 
                  onClick={() => setShowVoiceSettings(false)}
                  className="text-xs text-rose-500 font-semibold cursor-pointer"
                >
                  Close
                </button>
              </div>

              {/* Synthesizer parameter sliders */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-slate-600 dark:text-slate-400">
                {/* Voice Speed */}
                <div className="space-y-1">
                  <div className="flex justify-between font-medium">
                    <span>Vocal Reading Speed:</span>
                    <span className="font-mono text-indigo-600 dark:text-indigo-400 font-bold">{voiceRate}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="1.8"
                    step="0.05"
                    value={voiceRate}
                    onChange={(e) => setVoiceRate(parseFloat(e.target.value))}
                    className="w-full accent-indigo-600 cursor-pointer"
                  />
                </div>

                {/* Vocal Pitch */}
                <div className="space-y-1">
                  <div className="flex justify-between font-medium">
                    <span>Vocal Tone Pitch:</span>
                    <span className="font-mono text-indigo-600 dark:text-indigo-400 font-bold">{voicePitch}x</span>
                  </div>
                  <input
                    type="range"
                    min="0.6"
                    max="1.5"
                    step="0.05"
                    value={voicePitch}
                    onChange={(e) => setVoicePitch(parseFloat(e.target.value))}
                    className="w-full accent-indigo-600 cursor-pointer"
                  />
                </div>
              </div>

              {/* Selector voice lists */}
              <div className="text-xs space-y-1">
                <span className="font-medium text-slate-500">Choose synthesized narrator profile:</span>
                {availableVoices.length > 0 ? (
                  <select
                    value={selectedVoiceName}
                    onChange={(e) => setSelectedVoiceName(e.target.value)}
                    className="w-full p-2 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-lg focus:outline-none focus:ring-1 focus:ring-indigo-500 text-slate-700 dark:text-slate-300 font-mono text-[10px]"
                  >
                    {availableVoices.map((v, i) => (
                      <option key={i} value={v.name}>
                        {v.name} ({v.lang})
                      </option>
                    ))}
                  </select>
                ) : (
                  <p className="text-[10px] text-slate-400 italic">No alternative English voice profiles detected on this browser.</p>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* 4. Sliding Wallpaper Theme customizer Box */}
        <AnimatePresence>
          {showWallpaperProps && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="overflow-hidden bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-100 dark:border-slate-850 flex flex-col gap-3"
            >
              <div className="flex items-center justify-between border-b border-slate-105 dark:border-slate-800 pb-2">
                <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest flex items-center gap-1.5 font-display">
                  <Image className="w-3.5 h-3.5 text-indigo-500" />
                  Wallpaper Theme Styling
                </span>
                <button 
                  onClick={() => setShowWallpaperProps(false)}
                  className="text-xs text-rose-500 font-semibold cursor-pointer"
                >
                  Close
                </button>
              </div>

              {/* Theme selection buttons */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                
                {/* Cosmic Night */}
                <button
                  onClick={() => setWallpaperTheme("cosmic")}
                  className={`p-2 rounded-lg text-[10px] font-bold border cursor-pointer text-center flex flex-col items-center gap-1 transition-all ${
                    wallpaperTheme === "cosmic"
                      ? "bg-indigo-600 text-white border-indigo-600"
                      : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                  }`}
                >
                  <div className="w-4 h-4 rounded bg-gradient-to-br from-slate-900 to-indigo-950 border border-white/10" />
                  Cosmic Twilight
                </button>

                {/* Northern Aurora */}
                <button
                  onClick={() => setWallpaperTheme("aurora")}
                  className={`p-2 rounded-lg text-[10px] font-bold border cursor-pointer text-center flex flex-col items-center gap-1 transition-all ${
                    wallpaperTheme === "aurora"
                      ? "bg-teal-650 text-white border-teal-650"
                      : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                  }`}
                >
                  <div className="w-4 h-4 rounded bg-gradient-to-br from-emerald-950 via-green-900 to-sky-600 border border-white/10" />
                  Emerald Oasis
                </button>

                {/* Amber Trail */}
                <button
                  onClick={() => setWallpaperTheme("sandalwood")}
                  className={`p-2 rounded-lg text-[10px] font-bold border cursor-pointer text-center flex flex-col items-center gap-1 transition-all ${
                    wallpaperTheme === "sandalwood"
                      ? "bg-amber-600 text-white border-amber-600"
                      : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                  }`}
                >
                  <div className="w-4 h-4 rounded bg-gradient-to-br from-orange-950 via-amber-900 to-amber-500 border border-white/10" />
                  Amber Forest
                </button>

                {/* Cyber grid */}
                <button
                  onClick={() => setWallpaperTheme("cyber")}
                  className={`p-2 rounded-lg text-[10px] font-bold border cursor-pointer text-center flex flex-col items-center gap-1 transition-all ${
                    wallpaperTheme === "cyber"
                      ? "bg-cyan-650 text-white border-cyan-650"
                      : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                  }`}
                >
                  <div className="w-4 h-4 rounded bg-gradient-to-br from-zinc-900 to-slate-900 border border-cyan-500/10" />
                  Tech Matrix
                </button>

                {/* Abyss Void */}
                <button
                  onClick={() => setWallpaperTheme("abyss")}
                  className={`p-2 rounded-lg text-[10px] font-bold border cursor-pointer text-center flex flex-col items-center gap-1 transition-all ${
                    wallpaperTheme === "abyss"
                      ? "bg-slate-950 text-white border-slate-950"
                      : "bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-300"
                  }`}
                >
                  <div className="w-4 h-4 rounded bg-gradient-to-br from-gray-950 to-slate-950 border border-white/10" />
                  Minimal Void
                </button>

              </div>

              {/* Action triggering export */}
              <button
                onClick={handleExportWallpaper}
                disabled={!activeQuote || exportingStatus !== null}
                className="w-full flex items-center justify-center gap-1.5 py-2 hover:opacity-90 text-white font-semibold text-xs bg-indigo-650 rounded-xl cursor-pointer disabled:opacity-50"
              >
                <Download className="w-3.5 h-3.5 animate-bounce" />
                <span>{exportingStatus || "Render & Download High-Res Wallpaper (1080x1080 PNG)"}</span>
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Card footer interactives panel */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-50 dark:border-slate-800/40 pt-4">
          
          <div className="flex items-center gap-1.5" id="utility-triggers">
            {/* Read Aloud Trigger */}
            <div className="flex items-center gap-0.5" id="speech-wrapper">
              <button
                onClick={handleSpeak}
                disabled={!activeQuote || isLoading}
                className={`p-2.5 rounded-l-full transition-all duration-200 cursor-pointer border-y border-l ${
                  speaking 
                    ? "bg-rose-50 text-rose-600 border-rose-200 dark:bg-rose-955/20 dark:text-rose-400 dark:border-rose-900/40" 
                    : "bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-100 hover:border-slate-200 dark:bg-slate-800/60 dark:text-slate-350 dark:border-slate-750 dark:hover:bg-slate-800"
                }`}
                title={speaking ? "Muter Speech Synthesis" : "Read Quote Aloud"}
              >
                {speaking ? <VolumeX className="w-4 h-4 animate-pulse" /> : <Volume2 className="w-4 h-4" />}
              </button>
              
              <button
                onClick={() => setShowVoiceSettings(!showVoiceSettings)}
                disabled={!activeQuote || isLoading}
                className={`p-2.5 rounded-r-full border-y border-r transition-all cursor-pointer ${
                  showVoiceSettings
                    ? "bg-indigo-50 border-indigo-200 text-indigo-700 dark:bg-indigo-950 dark:border-indigo-900 dark:text-indigo-300"
                    : "bg-slate-50 hover:bg-slate-101 border-slate-101 dark:bg-slate-800/60 dark:border-slate-750 dark:hover:bg-slate-800 text-slate-500"
                }`}
                title="Vocal parameters tuning"
              >
                <Sliders className="w-4 h-4" />
              </button>
            </div>

            {/* Downloader Image Exporter Tool Trigger */}
            <button
              onClick={() => setShowWallpaperProps(!showWallpaperProps)}
              disabled={!activeQuote || isLoading}
              className={`p-2.5 rounded-full transition-all duration-200 cursor-pointer border ${
                showWallpaperProps 
                  ? "bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-900/40" 
                  : "bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-100 hover:border-slate-200 dark:bg-slate-800/60 dark:text-slate-350 dark:border-slate-750 dark:hover:bg-slate-800"
              }`}
              title="Style and Render Wallpaper Image"
            >
              <Image className="w-4 h-4" />
            </button>

            {/* Copy Clipboard Trigger */}
            <button
              onClick={handleCopy}
              disabled={!activeQuote || isLoading}
              className={`p-2.5 rounded-full transition-all duration-200 cursor-pointer border ${
                copied 
                  ? "bg-emerald-50 text-emerald-600 border-emerald-200 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-900/40" 
                  : "bg-slate-50 hover:bg-slate-100 text-slate-600 border-slate-100 hover:border-slate-200 dark:bg-slate-800/60 dark:text-slate-350 dark:border-slate-750 dark:hover:bg-slate-800"
              }`}
              title="Copy details to Clipboard"
            >
              {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            </button>

            {/* Bookmark Favorite Heart Trigger */}
            <button
              onClick={() => activeQuote && onSave(activeQuote)}
              disabled={!activeQuote || isLoading}
              className={`p-2.5 rounded-full transition-all duration-200 cursor-pointer border ${
                isSaved 
                  ? "bg-rose-50 border-rose-200 text-rose-600 dark:bg-rose-955/20 dark:border-rose-900/40 dark:text-rose-450 font-bold" 
                  : "bg-slate-50 hover:bg-slate-105 text-slate-400 hover:text-rose-500 border-slate-100 dark:bg-slate-800/60 dark:border-slate-750 dark:hover:bg-slate-800"
              }`}
              title={isSaved ? "Saved in database history" : "Save to History"}
            >
              <Heart className={`w-4 h-4 ${isSaved ? "fill-rose-600 dark:fill-rose-400" : ""}`} />
            </button>
          </div>

          {/* Core dynamic stream launch triggers button */}
          <button
            onClick={() => onGenerate(selectedCategory)}
            disabled={isLoading}
            className="flex items-center gap-1.5 bg-indigo-650 hover:bg-indigo-700 text-white font-medium hover:shadow-md transition-all duration-200 px-5 py-2.5 rounded-xl text-xs cursor-pointer shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
            id="quote-trigger-btn"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? "animate-spin" : ""}`} />
            <span>Generate Wisdom</span>
            <ArrowRight className="w-3.5 h-3.5 ml-0.5" />
          </button>
        </div>
      </div>
    </div>
  );
}
