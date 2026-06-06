/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";
import dotenv from "dotenv";

// Load environment variables
dotenv.config();

// Curated backup quotes for when Gemini is unconfigured or rate-limited
const CURATED_QUOTES = [
  {
    quote: "The only way to do great work is to love what you do.",
    author: "Steve Jobs",
    category: "Success & Growth",
    tags: ["work", "passion", "excellence"],
    explanation: "True excellence comes from alignment between your action and your deep internal source of excitement."
  },
  {
    quote: "Waste no more time arguing about what a good man should be. Be one.",
    author: "Marcus Aurelius",
    category: "Philosophy",
    tags: ["stoicism", "action", "virtue"],
    explanation: "Instead of talking or debating about morals, choose immediate moral action. Let your presence be your philosophy."
  },
  {
    quote: "The code you write today is the codebase you support tomorrow. Keep it clean.",
    author: "Anonymous Architect",
    category: "Technology & Coding",
    tags: ["programming", "tech", "craftsmanship"],
    explanation: "Technical debt is a compound interest of laziness. Craft with care."
  },
  {
    quote: "Imagination is more important than knowledge. Knowledge is limited. Imagination encircles the world.",
    author: "Albert Einstein",
    category: "Science",
    tags: ["creativity", "mind", "science"],
    explanation: "Knowledge represents everything we currently know, while imagination reaches out into everything we have yet to discover."
  },
  {
    quote: "Be yourself; everyone else is already taken.",
    author: "Oscar Wilde",
    category: "Humor/Funny",
    tags: ["originality", "identity", "wit"],
    explanation: "Integrity is the ultimate ease. Pretending to be someone else is an endless chore with no real reward."
  },
  {
    quote: "Simplicity is the ultimate sophistication.",
    author: "Leonardo da Vinci",
    category: "Wisdom & Life",
    tags: ["design", "minimalism", "clarity"],
    explanation: "Distilling life to its absolute essentials reveals the majestic harmony of existence."
  },
  {
    quote: "The mind is not a vessel to be filled, but a fire to be kindled.",
    author: "Plutarch",
    category: "Inspirational",
    tags: ["learning", "inspiration", "growth"],
    explanation: "Education is about igniting curiosity rather than stocking files in passive memory modules."
  }
];

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API Route: Get dynamic quotes
  app.get("/api/quotes/random", async (req, res) => {
    const requestedCategory = req.query.category as string || "Random";
    const apiKey = process.env.GEMINI_API_KEY;

    // Fallback if API key is empty, mock key, or missing
    if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
      console.warn("Using curated backup quotes because GEMINI_API_KEY is not configured.");
      const filtered = requestedCategory === "Random" 
        ? CURATED_QUOTES
        : CURATED_QUOTES.filter(q => q.category.toLowerCase().includes(requestedCategory.toLowerCase()));
      
      const pool = filtered.length > 0 ? filtered : CURATED_QUOTES;
      const index = Math.floor(Math.random() * pool.length);
      return res.json({ ...pool[index], source: "Curated Fallback" });
    }

    try {
      // Lazy initialize GoogleGenAI client (Recommended dynamic key usage)
      const ai = new GoogleGenAI({
        apiKey: apiKey,
        httpOptions: {
          headers: {
            'User-Agent': 'aistudio-build',
          }
        }
      });

      const promptContext = requestedCategory === "Random"
        ? "Generate an inspiring, deep, philosophical, humorous, scientific, or tech quote."
        : `Generate a high-quality quote specific to the category "${requestedCategory}".`;

      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: `${promptContext}
        Provide an appropriate author name, matching category, a set of 3 relevant short keyword tags, and a short 1-2 sentence reflection/explanation under "explanation" exploring its positive resonance.`,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              quote: {
                type: Type.STRING,
                description: "The quote text itself, inspiring and thoughtful."
              },
              author: {
                type: Type.STRING,
                description: "Name of the author. Can be a real historical/tech figure or appropriate alias."
              },
              category: {
                type: Type.STRING,
                description: "Perfect matching category."
              },
              tags: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: "List of exactly 3 descriptive tags"
              },
              explanation: {
                type: Type.STRING,
                description: "A short 1-2 sentence comforting, encouraging, or analytical explanation of what the quote means."
              }
            },
            required: ["quote", "author", "category", "tags", "explanation"]
          }
        }
      });

      const responseText = response.text;
      if (!responseText) {
        throw new Error("Empty response from Gemini API");
      }

      const generatedData = JSON.parse(responseText.trim());
      return res.json({ ...generatedData, source: "Gemini AI" });

    } catch (err) {
      console.error("Gemini Generation failed:", err);
      // Failover elegantly to local storage quotes pool
      const filtered = requestedCategory === "Random"
        ? CURATED_QUOTES
        : CURATED_QUOTES.filter(q => q.category.toLowerCase().includes(requestedCategory.toLowerCase()));
      
      const pool = filtered.length > 0 ? filtered : CURATED_QUOTES;
      const index = Math.floor(Math.random() * pool.length);
      return res.json({ ...pool[index], source: "Offline Backup" });
    }
  });

  // Vite Integration for HMR is disabled, but serves assets/middleware
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    // SPA Fallback for production deployment
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Quote Gen] Server is operational on http://localhost:${PORT}`);
  });
}

startServer().catch((e) => {
  console.error("Critical server boot error:", e);
});
