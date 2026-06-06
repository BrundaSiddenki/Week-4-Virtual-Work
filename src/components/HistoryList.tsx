/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { QuoteHistoryItem } from "../types";
import { 
  Heart, 
  Trash2, 
  Edit3, 
  Search, 
  Check, 
  Calendar, 
  Tag, 
  Notebook, 
  Bookmark, 
  FolderOpen,
  X,
  FilePenLine,
  Filter
} from "lucide-react";

interface HistoryListProps {
  history: QuoteHistoryItem[];
  onToggleFavorite: (item: QuoteHistoryItem) => void;
  onUpdateNotes: (item: QuoteHistoryItem, notes: string) => void;
  onDelete: (id: string) => void;
}

export default function HistoryList({
  history,
  onToggleFavorite,
  onUpdateNotes,
  onDelete
}: HistoryListProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [showFavoritesOnly, setShowFavoritesOnly] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState("All");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editNotesText, setEditNotesText] = useState("");

  const categoriesInHistory = ["All", ...Array.from(new Set(history.map(item => item.category)))];

  // Filter history based on search query, favorite state, and category select
  const filteredHistory = history.filter((item) => {
    const textMatch = 
      item.quote.toLowerCase().includes(searchQuery.toLowerCase()) ||
      item.author.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.tags && item.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase())));
    
    const favMatch = !showFavoritesOnly || item.isFavorite;
    const catMatch = selectedCategory === "All" || item.category === selectedCategory;

    return textMatch && favMatch && catMatch;
  });

  const formatDate = (timestamp: number) => {
    try {
      const date = new Date(timestamp);
      return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      });
    } catch {
      return "Just now";
    }
  };

  const startEditingNotes = (item: QuoteHistoryItem) => {
    setEditingId(item.id);
    setEditNotesText(item.notes || "");
  };

  const saveNotes = (item: QuoteHistoryItem) => {
    onUpdateNotes(item, editNotesText);
    setEditingId(null);
  };

  return (
    <div className="flex flex-col gap-4 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-2xl p-5 shadow-sm h-full max-h-[850px]" id="quotes-history-container">
      {/* Header section with count */}
      <div className="flex items-center justify-between border-b border-slate-50 dark:border-slate-800/50 pb-3">
        <div className="flex items-center gap-2">
          <Bookmark className="w-4 h-4 text-indigo-600" />
          <h2 className="font-semibold text-[15px] font-display text-slate-800 dark:text-slate-100">
            Contemplation History
          </h2>
        </div>
        <span className="text-xs font-mono font-bold bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 px-2.5 py-0.5 rounded-full">
          {history.length} Saved
        </span>
      </div>

      {/* Search and Filters panel */}
      <div className="flex flex-col gap-2">
        {/* Search input wire */}
        <div className="relative">
          <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
          <input
            type="text"
            placeholder="Search quote, author, tags..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-8 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-xl focus:outline-none focus:ring-1 focus:ring-indigo-500/50 focus:border-indigo-500 text-slate-700 dark:text-slate-300"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-2.5 top-2.5 hover:text-rose-500 text-slate-400 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Category Filter + Favorites toggle block */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1 bg-slate-50 dark:bg-slate-950 px-2.5 py-1.5 rounded-xl border border-slate-100 dark:border-slate-800 w-1/2">
            <Filter className="w-3 h-3 text-slate-400 shrink-0" />
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full bg-transparent text-[11px] focus:outline-none text-slate-600 dark:text-slate-450 cursor-pointer"
            >
              {categoriesInHistory.map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
            </select>
          </div>

          <button
            onClick={() => setShowFavoritesOnly(!showFavoritesOnly)}
            className={`w-1/2 flex items-center justify-center gap-1 px-3 py-1.5 border rounded-xl text-[11px] font-semibold transition-all duration-200 cursor-pointer ${
              showFavoritesOnly
                ? "bg-rose-50 border-rose-150 text-rose-600 dark:bg-rose-955/20 dark:border-rose-900/30 dark:text-rose-400"
                : "bg-slate-50 border-slate-100 text-slate-600 dark:bg-slate-950 dark:border-slate-800 dark:text-slate-400 hover:bg-slate-100/50"
            }`}
          >
            <Heart className={`w-3 h-3 ${showFavoritesOnly ? "fill-rose-600 dark:fill-rose-400" : ""}`} />
            <span>Favorites Only</span>
          </button>
        </div>
      </div>

      {/* History Cards Scroll Zone */}
      <div className="flex-1 overflow-y-auto pr-0.5 space-y-3 min-h-[250px]">
        {filteredHistory.length > 0 ? (
          filteredHistory.map((item) => (
            <div
              key={item.id}
              className={`p-3.5 border rounded-xl transition-all duration-200 flex flex-col gap-2 relative group ${
                item.isFavorite
                  ? "bg-rose-50/20 border-rose-100/40 dark:bg-rose-950/5 dark:border-rose-950/25"
                  : "bg-slate-50/30 border-slate-100/60 hover:bg-slate-50/70 dark:bg-slate-850/20 dark:border-slate-800/65"
              }`}
            >
              {/* Card Header metadata */}
              <div className="flex items-center justify-between text-[10px] text-slate-400 dark:text-slate-500 font-mono">
                <span className="flex items-center gap-1">
                  <Calendar className="w-3 h-3" />
                  {formatDate(item.savedAt)}
                </span>
                <span className="bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-450 px-1.5 py-0.5 rounded text-[9px] uppercase tracking-wider font-semibold font-display">
                  {item.category}
                </span>
              </div>

              {/* Quote mini block */}
              <p className="text-xs font-serif italic text-slate-700 dark:text-slate-200 leading-relaxed font-medium">
                "{item.quote}"
              </p>

              {/* Author and operations controls row */}
              <div className="flex items-center justify-between border-t border-slate-100/40 dark:border-slate-800/40 pt-2 mt-1">
                <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 font-display">
                  — {item.author}
                </span>

                <div className="flex items-center gap-1 hover:opacity-100 opacity-60 md:opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                  {/* Inline journaling notes button */}
                  <button
                    onClick={() => startEditingNotes(item)}
                    className="p-1.5 rounded-md hover:bg-white dark:hover:bg-slate-800 hover:text-indigo-600 text-slate-500 transition-colors cursor-pointer"
                    title="Write personal reflection notes"
                  >
                    <FilePenLine className="w-3.5 h-3.5" />
                  </button>

                  {/* Bookmark Heart */}
                  <button
                    onClick={() => onToggleFavorite(item)}
                    className="p-1.5 rounded-md hover:bg-white dark:hover:bg-slate-800 hover:text-rose-600 text-slate-500 transition-colors cursor-pointer"
                    title={item.isFavorite ? "Unfavorite" : "Favorite"}
                  >
                    <Heart className={`w-3.5 h-3.5 ${item.isFavorite ? "fill-rose-500 text-rose-500" : ""}`} />
                  </button>

                  {/* Delete button */}
                  <button
                    onClick={() => onDelete(item.id)}
                    className="p-1.5 rounded-md hover:bg-white dark:hover:bg-slate-800 hover:text-rose-600 text-slate-500 transition-colors cursor-pointer"
                    title="Remove from history"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {/* Display private notes section or show edit field */}
              {editingId === item.id ? (
                <div className="mt-2 bg-white dark:bg-slate-900 border border-slate-150 p-2.5 rounded-xl flex flex-col gap-2">
                  <span className="text-[10px] font-bold text-indigo-600 flex items-center gap-1 font-display">
                    <Notebook className="w-3 h-3" /> Note reflections
                  </span>
                  <textarea
                    value={editNotesText}
                    onChange={(e) => setEditNotesText(e.target.value)}
                    placeholder="Reflect on this quote (e.g., How does this apply to your current day?)..."
                    rows={2}
                    maxLength={500}
                    className="w-full p-2 text-xs border border-slate-100 dark:border-slate-800 dark:bg-slate-950 focus:outline-none focus:ring-1 focus:ring-indigo-500 rounded-lg text-slate-800 dark:text-slate-100"
                  />
                  <div className="flex justify-end gap-1.5">
                    <button
                      onClick={() => setEditingId(null)}
                      className="px-2 py-1 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:text-slate-300 rounded text-[10px] font-semibold cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={() => saveNotes(item)}
                      className="px-2.5 py-1 bg-indigo-550 text-white rounded text-[10px] font-semibold flex items-center gap-1 cursor-pointer"
                    >
                      <Check className="w-3 h-3" /> Keep Note
                    </button>
                  </div>
                </div>
              ) : (
                item.notes && (
                  <div className="mt-2 text-[11px] text-indigo-600 bg-indigo-50/20 border border-indigo-150/20 p-2.5 rounded-lg dark:bg-slate-900/30 dark:text-indigo-400">
                    <div className="flex items-center gap-1 font-semibold mb-1 text-[10px] tracking-wide text-indigo-500 uppercase font-display">
                      <Notebook className="w-3 h-3" /> Reflective Log:
                    </div>
                    <p className="italic leading-relaxed font-medium">"{item.notes}"</p>
                  </div>
                )
              )}
            </div>
          ))
        ) : (
          <div className="text-center py-12 flex flex-col items-center justify-center gap-2 border border-dashed border-slate-100 dark:border-slate-800 rounded-xl bg-slate-50/10 dark:bg-slate-900/10">
            <FolderOpen className="w-8 h-8 text-slate-300" />
            <p className="text-xs text-slate-400 font-display">
              No contemplated records found matching filters.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
