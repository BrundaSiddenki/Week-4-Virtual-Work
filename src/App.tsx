/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import AuthBar from "./components/AuthBar";
import QuoteCard from "./components/QuoteCard";
import HistoryList from "./components/HistoryList";
import MindfulStats from "./components/MindfulStats";
import { Quote, QuoteHistoryItem } from "./types";
import { isFirebaseEnabled, db, handleFirestoreError, OperationType } from "./firebase";
import { 
  collection, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  doc, 
  query, 
  where, 
  onSnapshot 
} from "firebase/firestore";
import { Compass, Sparkles, Quote as QuoteIcon, AlertCircle, Bookmark, Scroll } from "lucide-react";

export default function App() {
  const [activeQuote, setActiveQuote] = useState<Quote | null>(null);
  const [history, setHistory] = useState<QuoteHistoryItem[]>([]);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isLoadingQuote, setIsLoadingQuote] = useState(false);
  const [errorNotice, setErrorNotice] = useState<string | null>(null);

  // Load a welcoming initial quote on app mount
  useEffect(() => {
    generateQuote("Random");
  }, []);

  // Sync / Listen to Quotes History database dynamically based on Authenticated User State
  useEffect(() => {
    if (isFirebaseEnabled && db && currentUser) {
      setErrorNotice(null);
      const collectionPath = "quotes_history";
      const q = query(collection(db, collectionPath), where("userId", "==", currentUser.uid));
      
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const items: QuoteHistoryItem[] = [];
        snapshot.forEach((docSnap) => {
          items.push({ id: docSnap.id, ...docSnap.data() } as QuoteHistoryItem);
        });
        // Sort newest saved first
        items.sort((a, b) => b.savedAt - a.savedAt);
        setHistory(items);
      }, (error) => {
        console.error("Firestore listening failed, falling back to local snapshots:", error);
        setErrorNotice("Firestore synchronization failed due to security/network limitations. Local isolation active.");
        // Fallback to local storage
        loadHistoryFromLocal();
      });

      return () => unsubscribe();
    } else {
      // Local Storage load for Guest / Offline Mode
      loadHistoryFromLocal();
    }
  }, [currentUser]);

  const loadHistoryFromLocal = () => {
    const key = currentUser ? `quote_history_${currentUser.uid}` : "quote_history_anonymous";
    const localData = localStorage.getItem(key);
    if (localData) {
      try {
        const parsed = JSON.parse(localData);
        parsed.sort((a: any, b: any) => b.savedAt - a.savedAt);
        setHistory(parsed);
      } catch (e) {
        setHistory([]);
      }
    } else {
      setHistory([]);
    }
  };

  const saveHistoryLocalFallback = (newData: QuoteHistoryItem[]) => {
    const key = currentUser ? `quote_history_${currentUser.uid}` : "quote_history_anonymous";
    localStorage.setItem(key, JSON.stringify(newData));
    setHistory(newData);
  };

  // 1. GENERATE - Sourcing quotes from Full-Stack Express proxy (Gemini API or curated)
  const generateQuote = async (category: string) => {
    setIsLoadingQuote(true);
    setErrorNotice(null);
    try {
      const response = await fetch(`/api/quotes/random?category=${encodeURIComponent(category)}`);
      if (!response.ok) {
        throw new Error(`Proxy network error: code ${response.status}`);
      }
      const data = await response.json();
      setActiveQuote(data);
    } catch (e) {
      console.error("Failed to generate quote via API proxy:", e);
      setErrorNotice("Unable to reach Quote API. Sourcing internal offline backups.");
      
      // Secondary fallback inside client to prevent blank cards:
      const internalBackup = {
        quote: "Act as if what you do makes a difference. It does.",
        author: "William James",
        category: "Inspirational",
        tags: ["action", "purpose", "hope"],
        explanation: "Every minor gesture of integrity triggers expansion ripples across the cosmos.",
        source: "Client Sandbox"
      };
      setActiveQuote(internalBackup);
    } finally {
      setIsLoadingQuote(false);
    }
  };

  // 2. SAVE - Persistent history saving (Writes to Firestore if enabled, else LocalStorage)
  const handleSaveQuote = async (quoteToSave: Quote) => {
    // Check if quote is already saved in history
    const isAlreadySaved = history.some(item => item.quote === quoteToSave.quote);
    if (isAlreadySaved) {
      // Toggle favorite/remove, or simply notify
      const existingItem = history.find(item => item.quote === quoteToSave.quote);
      if (existingItem) {
        handleToggleFavorite(existingItem);
      }
      return;
    }

    const savedAtTimestamp = Date.now();
    const uid = currentUser?.uid || "anonymous_voyager";

    const newItemPayload: Omit<QuoteHistoryItem, "id"> = {
      userId: uid,
      quote: quoteToSave.quote,
      author: quoteToSave.author,
      category: quoteToSave.category,
      tags: quoteToSave.tags || [],
      explanation: quoteToSave.explanation || "",
      savedAt: savedAtTimestamp,
      isFavorite: false
    };

    if (isFirebaseEnabled && db && currentUser) {
      const collectionPath = "quotes_history";
      try {
        await addDoc(collection(db, collectionPath), newItemPayload);
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, collectionPath);
      }
    } else {
      // Local Storage save
      const localItem: QuoteHistoryItem = {
        id: "local_id_" + Math.random().toString(36).substring(2, 11),
        ...newItemPayload
      };
      const updatedHistory = [localItem, ...history];
      saveHistoryLocalFallback(updatedHistory);
    }
  };

  // 3. TOGGLE FAVORITE - Database update operation
  const handleToggleFavorite = async (item: QuoteHistoryItem) => {
    const updatedStatus = !item.isFavorite;

    if (isFirebaseEnabled && db && currentUser) {
      const docPath = `quotes_history/${item.id}`;
      try {
        const docRef = doc(db, "quotes_history", item.id);
        await updateDoc(docRef, { isFavorite: updatedStatus });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, docPath);
      }
    } else {
      // Local Storage update
      const updatedHistory = history.map((h) => 
        h.id === item.id ? { ...h, isFavorite: updatedStatus } : h
      );
      saveHistoryLocalFallback(updatedHistory);
    }
  };

  // 4. UPDATE JOURNAL NOTES - Database update operation
  const handleUpdateNotes = async (item: QuoteHistoryItem, newNotes: string) => {
    if (isFirebaseEnabled && db && currentUser) {
      const docPath = `quotes_history/${item.id}`;
      try {
        const docRef = doc(db, "quotes_history", item.id);
        await updateDoc(docRef, { notes: newNotes });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, docPath);
      }
    } else {
      // Local Storage update
      const updatedHistory = history.map((h) => 
        h.id === item.id ? { ...h, notes: newNotes } : h
      );
      saveHistoryLocalFallback(updatedHistory);
    }
  };

  // 5. REMOVE - Database delete operation
  const handleDeleteItem = async (itemId: string) => {
    if (isFirebaseEnabled && db && currentUser) {
      const docPath = `quotes_history/${itemId}`;
      try {
        const docRef = doc(db, "quotes_history", itemId);
        await deleteDoc(docRef);
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, docPath);
      }
    } else {
      // Local Storage delete
      const updatedHistory = history.filter((h) => h.id !== itemId);
      saveHistoryLocalFallback(updatedHistory);
    }
  };

  // Helper check if currently visible quote is bookmarked
  const checkIsSaved = activeQuote 
    ? history.some(item => item.quote === activeQuote.quote) 
    : false;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800 dark:bg-slate-950 dark:text-slate-100 flex flex-col font-sans transition-colors duration-300">
      
      {/* Decorative top ambient bar */}
      <div className="h-1.5 w-full bg-gradient-to-r from-indigo-500 via-purple-500 to-amber-500"></div>

      {/* Primary Header/Console */}
      <header className="border-b border-slate-100 dark:border-slate-800/80 bg-white/90 dark:bg-slate-900/95 backdrop-blur py-4 px-4 md:px-8 flex items-center justify-between sticky top-0 z-40">
        <div className="flex items-center gap-2.5">
          <div className="p-2 bg-indigo-50 dark:bg-indigo-950/40 rounded-xl border border-indigo-100/40">
            <QuoteIcon className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          </div>
          <div>
            <h1 className="text-base md:text-lg font-bold font-display tracking-tight text-slate-800 dark:text-slate-100 flex items-center gap-1.5">
              AuraQuotes <span className="text-[10px] bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 font-mono px-2 py-0.5 rounded-full font-semibold">V1.2</span>
            </h1>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-none">
              A Meditation Space for Mindful Reflections
            </p>
          </div>
        </div>

        {/* Auth profile management bar */}
        <AuthBar onUserChange={(user) => setCurrentUser(user)} />
      </header>

      {/* Main Workspace Frame */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 py-6 md:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 min-h-[calc(100vh-80px)]">
        
        {/* Left Section (Interactive Generator) - Span 7 cols */}
        <div className="lg:col-span-7 flex flex-col gap-6">
          {errorNotice && (
            <div className="p-4 bg-amber-50 border border-amber-250 rounded-xl text-amber-800 text-xs flex items-start gap-2.5 dark:bg-amber-950/20 dark:border-amber-900/40 dark:text-amber-400 animate-fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold">Notice:</span> {errorNotice}
              </div>
            </div>
          )}

          <QuoteCard
            activeQuote={activeQuote}
            onGenerate={generateQuote}
            onSave={handleSaveQuote}
            isSaved={checkIsSaved}
            isLoading={isLoadingQuote}
          />

          <MindfulStats history={history} />

          {/* Inspirational mini onboarding card */}
          <div className="bg-gradient-to-r from-slate-50 to-indigo-50/20 dark:from-slate-900 dark:to-indigo-955/10 rounded-2xl p-5 border border-slate-100/50 dark:border-slate-850 flex items-start gap-4">
            <div className="p-3 bg-white dark:bg-slate-905 rounded-xl text-amber-500 border border-slate-100 dark:border-slate-800 shrink-0">
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
            <div className="space-y-1">
              <h4 className="text-xs font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider font-display">
                The Wisdom of Conscious Contemplation
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                Connect your account or save quotes to create your repository of personal truth. Write inline reflective notes under each history item to journal how these truths impact your journey.
              </p>
            </div>
          </div>
        </div>

        {/* Right Section (Saved History logs) - Span 5 cols */}
        <div className="lg:col-span-5 h-full">
          <HistoryList
            history={history}
            onToggleFavorite={handleToggleFavorite}
            onUpdateNotes={handleUpdateNotes}
            onDelete={handleDeleteItem}
          />
        </div>
      </main>

      {/* Aesthetic layout footer */}
      <footer className="border-t border-slate-100 dark:border-slate-800/60 py-5 text-center text-[11px] text-slate-450 dark:text-slate-550 font-mono bg-white dark:bg-slate-900">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2.5">
          <span>Active Session Code: <span className="text-indigo-500 dark:text-indigo-400">AQ-2026-LIVE</span></span>
          <span className="opacity-60">Sourced via server-side Gemini 3.5 & Google Cloud Firestore</span>
        </div>
      </footer>
    </div>
  );
}
