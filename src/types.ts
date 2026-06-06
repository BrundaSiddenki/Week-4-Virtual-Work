/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Quote {
  id?: string;
  quote: string;
  author: string;
  category: string;
  tags: string[];
  explanation?: string;
  source?: string; // 'api' | 'gemini' | 'curated'
}

export interface QuoteHistoryItem extends Quote {
  id: string; // Document ID
  userId: string;
  savedAt: number; // millisecond timestamp
  isFavorite: boolean;
  notes?: string; // User notes on the quote
}
