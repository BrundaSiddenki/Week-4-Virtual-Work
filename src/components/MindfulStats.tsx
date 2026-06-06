/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { QuoteHistoryItem } from "../types";
import { 
  Flame, 
  Sparkles, 
  Clock, 
  Brain, 
  Heart, 
  BookOpen, 
  Wind, 
  Calendar, 
  PenTool,
  PartyPopper,
  Pause,
  Play,
  RotateCcw
} from "lucide-react";

interface MindfulStatsProps {
  history: QuoteHistoryItem[];
}

export default function MindfulStats({ history }: MindfulStatsProps) {
  // Statistics States
  const [streak, setStreak] = useState(0);
  const [wisdomTier, setWisdomTier] = useState("Novice Seeker");
  const [totalReflections, setTotalReflections] = useState(0);
  
  // Breathing Coach States
  const [isBreathingActive, setIsBreathingActive] = useState(false);
  const [breathingStage, setBreathingStage] = useState<"Inhale" | "Hold" | "Exhale" | "Rest">("Inhale");
  const [breathCounter, setBreathCounter] = useState(4);
  const [completedCycles, setCompletedCycles] = useState(0);
  
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  // 1. Calculate Mindfulness Stats
  useEffect(() => {
    // A. Total Reflections (history items with notes)
    const notesCount = history.filter(item => item.notes && item.notes.trim().length > 0).length;
    setTotalReflections(notesCount);

    // B. Calculate Dynamic Wisdom Tier
    const historyCount = history.length;
    if (historyCount >= 15 && notesCount >= 5) {
      setWisdomTier("Enlightened Sage");
    } else if (historyCount >= 8 && notesCount >= 3) {
      setWisdomTier("Aura Philosopher");
    } else if (historyCount >= 4 || notesCount >= 1) {
      setWisdomTier("Mindful Disciple");
    } else {
      setWisdomTier("Novice Seeker");
    }

    // C. Calculate Consecutive Calendar-Day Writing/Saving Streak
    if (history.length === 0) {
      setStreak(0);
      return;
    }

    // Map timestamps to YYYY-MM-DD strings in local timezone
    const uniqueDates = Array.from(
      new Set(
        history.map(item => {
          const d = new Date(item.savedAt);
          return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
        })
      )
    ).sort((a, b) => new Date(b).getTime() - new Date(a).getTime()); // Newest date first

    if (uniqueDates.length === 0) {
      setStreak(0);
      return;
    }

    const todayDate = new Date();
    const todayStr = `${todayDate.getFullYear()}-${String(todayDate.getMonth() + 1).padStart(2, "0")}-${String(todayDate.getDate()).padStart(2, "0")}`;
    
    const yesterdayDate = new Date();
    yesterdayDate.setDate(yesterdayDate.getDate() - 1);
    const yesterdayStr = `${yesterdayDate.getFullYear()}-${String(yesterdayDate.getMonth() + 1).padStart(2, "0")}-${String(yesterdayDate.getDate()).padStart(2, "0")}`;

    // Streak is active only if user saved quote today or yesterday
    const firstDate = uniqueDates[0];
    if (firstDate !== todayStr && firstDate !== yesterdayStr) {
      setStreak(0);
      return;
    }

    // Count consecutive days
    let currentStreak = 1;
    for (let i = 0; i < uniqueDates.length - 1; i++) {
      const d1 = new Date(uniqueDates[i]);
      const d2 = new Date(uniqueDates[i + 1]);
      const diffTime = Math.abs(d1.getTime() - d2.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      if (diffDays === 1) {
        currentStreak++;
      } else if (diffDays > 1) {
        break; // Streak gap encountered
      }
    }
    setStreak(currentStreak);

  }, [history]);

  // 2. Breathing Coach Box-Breathing Loop
  useEffect(() => {
    if (!isBreathingActive) {
      if (timerRef.current) clearInterval(timerRef.current);
      return;
    }

    timerRef.current = setInterval(() => {
      setBreathCounter((prev) => {
        if (prev <= 1) {
          // Transition Stage
          switch (breathingStage) {
            case "Inhale":
              setBreathingStage("Hold");
              return 4;
            case "Hold":
              setBreathingStage("Exhale");
              return 4;
            case "Exhale":
              setBreathingStage("Rest");
              return 4;
            case "Rest":
              setBreathingStage("Inhale");
              setCompletedCycles(c => c + 1);
              return 4;
            default:
              return 4;
          }
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [isBreathingActive, breathingStage]);

  const toggleBreathing = () => {
    if (isBreathingActive) {
      setIsBreathingActive(false);
    } else {
      setIsBreathingActive(true);
      setBreathingStage("Inhale");
      setBreathCounter(4);
    }
  };

  const resetBreathing = () => {
    setIsBreathingActive(false);
    setBreathingStage("Inhale");
    setBreathCounter(4);
    setCompletedCycles(0);
  };

  return (
    <div className="flex flex-col gap-5" id="mindfulness-metrics-and-breather">
      
      {/* Mindfulness Stats Dashboard */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/85 rounded-2xl p-5 shadow-sm">
        <h3 className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-4 flex items-center gap-1.5 font-display border-b border-slate-50 dark:border-slate-800/50 pb-2.5">
          <Brain className="w-3.5 h-3.5 text-indigo-500" />
          Mindfulness & Growth Stats
        </h3>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          
          {/* Daily Streak Indicator */}
          <div className="flex flex-col bg-slate-50 dark:bg-slate-950 p-3.5 rounded-xl border border-slate-100/40 dark:border-slate-800/40 relative overflow-hidden group">
            <div className="flex items-center justify-between text-slate-400 dark:text-slate-500 mb-1">
              <span className="text-[10px] font-bold uppercase tracking-wider font-display">Daily Streak</span>
              <Flame className={`w-4 h-4 transition-transform duration-200 group-hover:scale-110 ${streak > 0 ? "text-orange-500 fill-orange-500 animate-pulse" : "text-slate-300"}`} />
            </div>
            <span className="text-xl font-bold text-slate-800 dark:text-slate-100 font-mono">
              {streak} <span className="text-xs text-slate-400 font-sans font-normal">days</span>
            </span>
            <div className="h-1 w-full bg-slate-200 dark:bg-slate-800 absolute bottom-0 left-0">
              <motion.div 
                className="h-full bg-gradient-to-r from-orange-500 to-amber-500"
                style={{ width: streak > 0 ? `${Math.min(streak * 10, 100)}%` : "0%" }}
              />
            </div>
          </div>

          {/* Quotes Discovered total */}
          <div className="flex flex-col bg-slate-50 dark:bg-slate-950 p-3.5 rounded-xl border border-slate-100/40 dark:border-slate-800/40">
            <div className="flex items-center justify-between text-slate-400 dark:text-slate-500 mb-0.5">
              <span className="text-[10px] font-bold uppercase tracking-wider font-display">Quotes Saved</span>
              <BookOpen className="w-4 h-4 text-indigo-400" />
            </div>
            <span className="text-xl font-bold text-slate-800 dark:text-slate-100 font-mono">
              {history.length} <span className="text-xs text-slate-400 font-sans font-normal">total</span>
            </span>
          </div>

          {/* Reflections Logged items count */}
          <div className="flex flex-col bg-slate-50 dark:bg-slate-950 p-3.5 rounded-xl border border-slate-100/40 dark:border-slate-800/40">
            <div className="flex items-center justify-between text-slate-400 dark:text-slate-500 mb-0.5">
              <span className="text-[10px] font-bold uppercase tracking-wider font-display">Diary Journals</span>
              <PenTool className="w-4 h-4 text-emerald-400" />
            </div>
            <span className="text-xl font-bold text-slate-800 dark:text-slate-100 font-mono">
              {totalReflections} <span className="text-xs text-slate-400 font-sans font-normal">logged</span>
            </span>
          </div>

          {/* Gamified Wisdom Rank tier */}
          <div className="flex flex-col bg-slate-50 dark:bg-slate-950 p-3.5 rounded-xl border border-slate-100/40 dark:border-slate-800/40 relative overflow-hidden group">
            <div className="flex items-center justify-between text-slate-400 dark:text-slate-500 mb-0.5">
              <span className="text-[10px] font-bold uppercase tracking-wider font-display">Wisdom Rank</span>
              <Sparkles className="w-4 h-4 text-amber-500" />
            </div>
            <span className="text-xs font-extrabold text-indigo-600 dark:text-indigo-400 truncate tracking-wide font-display mt-1">
              {wisdomTier}
            </span>
          </div>

        </div>
      </div>

      {/* Box-Breathing Interactive Coach Segment */}
      <div className="bg-gradient-to-br from-indigo-50/40 via-white to-slate-50 dark:from-slate-900/60 dark:via-slate-900 dark:to-slate-950 border border-slate-100 dark:border-slate-800/80 rounded-2xl p-5 shadow-sm relative overflow-hidden">
        
        {/* Breathing Animation Background Ornaments */}
        <div className="absolute right-[-20px] bottom-[-20px] opacity-[0.03] text-indigo-500 pointer-events-none">
          <Wind className="w-48 h-48" />
        </div>

        <div className="flex items-center justify-between border-b border-slate-55 dark:border-slate-800/40 pb-3 mb-4">
          <div className="flex items-center gap-2">
            <Wind className="w-4 h-4 text-indigo-500 animate-pulse" />
            <span className="font-semibold text-xs font-display text-slate-700 dark:text-slate-300 uppercase tracking-widest">
              Interactive Breathing Pause
            </span>
          </div>
          {completedCycles > 0 && (
            <span className="text-[10px] font-bold bg-indigo-50 text-indigo-600 dark:bg-indigo-950 dark:text-indigo-400 px-2.5 py-0.5 rounded-full font-mono flex items-center gap-1">
              <PartyPopper className="w-3 h-3 text-amber-500" />
              {completedCycles} {completedCycles === 1 ? "Session Done" : "Sessions Done"}
            </span>
          )}
        </div>

        <div className="flex flex-col md:flex-row items-center gap-6 py-2">
          
          {/* Animated Center Breathing Core */}
          <div className="relative w-32 h-32 flex items-center justify-center shrink-0">
            {/* Pulsating background ring */}
            <AnimatePresence mode="popLayout">
              {isBreathingActive && (
                <motion.div
                  key={breathingStage}
                  initial={{ scale: 0.8, opacity: 0.2 }}
                  animate={{
                    scale: 
                      breathingStage === "Inhale" ? 1.55 : 
                      breathingStage === "Hold" ? 1.55 : 
                      breathingStage === "Exhale" ? 0.9 : 0.9,
                    opacity: [0.15, 0.45, 0.15]
                  }}
                  transition={{ 
                    duration: 4, 
                    ease: "easeInOut",
                    repeat: Infinity,
                    repeatType: "mirror"
                  }}
                  className={`absolute w-20 h-20 rounded-full blur-[6px] ${
                    breathingStage === "Inhale" ? "bg-cyan-400" :
                    breathingStage === "Hold" ? "bg-amber-400" :
                    breathingStage === "Exhale" ? "bg-indigo-400" : "bg-slate-400"
                  }`}
                />
              )}
            </AnimatePresence>

            {/* Solid Center Circle with Count */}
            <div className="relative z-10 w-24 h-24 rounded-full bg-white dark:bg-slate-800 shadow-md border border-slate-100 dark:border-slate-700/60 flex flex-col items-center justify-center text-center">
              {isBreathingActive ? (
                <>
                  <span className="text-2xl font-black text-slate-800 dark:text-white font-mono animate-fade-in">
                    {breathCounter}s
                  </span>
                  <span className="text-[10px] font-bold text-indigo-600 dark:text-indigo-400 font-display uppercase tracking-wider">
                    {breathingStage}
                  </span>
                </>
              ) : (
                <div className="flex flex-col items-center">
                  <Wind className="w-5 h-5 text-slate-400 dark:text-slate-500 mb-1 animate-bounce" />
                  <span className="text-[10px] font-bold uppercase text-slate-500 dark:text-slate-400 tracking-wider">
                    Ready
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Action text & custom instructions coach */}
          <div className="flex-1 space-y-3">
            <div className="space-y-1">
              <h4 className="text-xs font-bold text-slate-700 dark:text-slate-200">
                {isBreathingActive ? (
                  <>
                    Active Breath stage: <span className="text-indigo-600 dark:text-indigo-400 uppercase font-extrabold">{breathingStage}</span>
                  </>
                ) : (
                  "Take a 16-Second Serene Coffee Break"
                )}
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed italic">
                {isBreathingActive ? (
                  breathingStage === "Inhale" ? "Pull standard refreshing cosmic air deep into your lower diaphragm." :
                  breathingStage === "Hold" ? "Suspend the breath gracefully, feeling stillness occupy your thoughts." :
                  breathingStage === "Exhale" ? "Release all built-up tension, doubts, and expectations completely." :
                  "Rest here before the next cycle starts, centering your attention."
                ) : (
                  "Engage in box-breathing to synchronize both hemispheres of your mind, clearing anxiety before writing dynamic self-discoveries."
                )}
              </p>
            </div>

            {/* breathing controllers */}
            <div className="flex items-center gap-2 pt-1">
              <button
                onClick={toggleBreathing}
                className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold select-none cursor-pointer border shadow-sm transition-all duration-200 ${
                  isBreathingActive 
                    ? "bg-amber-100 hover:bg-amber-200 text-amber-800 border-amber-200 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900/40 shadow-none" 
                    : "bg-indigo-655 hover:bg-indigo-700 text-white border-indigo-655"
                }`}
              >
                {isBreathingActive ? (
                  <>
                    <Pause className="w-3.5 h-3.5" />
                    <span>Pause Breath</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5" />
                    <span>Begin Breathing</span>
                  </>
                )}
              </button>

              <button
                onClick={resetBreathing}
                disabled={!isBreathingActive && completedCycles === 0}
                className="p-1.5 rounded-xl border border-slate-200 hover:border-slate-350 bg-slate-50 hover:bg-slate-105 text-slate-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                title="Reset session parameters"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

        </div>
      </div>

    </div>
  );
}
