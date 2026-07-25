
import express from "express";
import { createServer } from "http";
import path from "path";
import { fileURLToPath } from "url";
import fs from "fs";
import * as geminiService from "./services/geminiServiceServer";

const DATA_FILE = path.join(process.cwd(), "leaderboard.json");

function loadData() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      return JSON.parse(fs.readFileSync(DATA_FILE, "utf-8"));
    }
  } catch (e) {
    console.error("Failed to load leaderboard data:", e);
  }
  return [];
}

function saveData(data: any) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
  } catch (e) {
    console.error("Failed to save leaderboard data:", e);
  }
}

async function startServer() {
  console.log("--- SECURE ENVIRONMENT DIAGNOSTICS ---");
  console.log("NODE_ENV:", process.env.NODE_ENV);
  console.log("GEMINI_API_KEY exists:", !!process.env.GEMINI_API_KEY, "Length:", process.env.GEMINI_API_KEY?.length);
  if (process.env.GEMINI_API_KEY) {
    console.log("GEMINI_API_KEY preview:", process.env.GEMINI_API_KEY.slice(0, 5) + "..." + process.env.GEMINI_API_KEY.slice(-5));
  }
  console.log("API_KEY exists:", !!process.env.API_KEY, "Length:", process.env.API_KEY?.length);
  if (process.env.API_KEY) {
    console.log("API_KEY preview:", process.env.API_KEY.slice(0, 5) + "..." + process.env.API_KEY.slice(-5));
  }
  console.log("-----------------------------------------");

  const app = express();
  const httpServer = createServer(app);

  const PORT = 3000;

  app.use(express.json({ limit: "50mb" }));
  app.use(express.urlencoded({ limit: "50mb", extended: true }));

  // In-memory stats (persisted to file)
  let leaderboard: { name: string; xp: number; email: string; stats?: any; achievements?: any[]; notifications?: any[] }[] = loadData();

  // API Routes
  app.get("/api/leaderboard", (req, res) => {
    const sorted = [...leaderboard].sort((a, b) => b.xp - a.xp);
    res.json(sorted);
  });

  app.post("/api/score", (req, res) => {
    const { name, xp, email, stats, achievements } = req.body;
    if (!name || xp === undefined || !email) {
      return res.status(400).json({ error: "Missing fields" });
    }

    const index = leaderboard.findIndex((u) => u.email === email);
    if (index !== -1) {
      leaderboard[index].xp = xp;
      leaderboard[index].name = name;
      if (stats) leaderboard[index].stats = stats;
      if (achievements) leaderboard[index].achievements = achievements;
    } else {
      leaderboard.push({ name, xp, email, stats, achievements, notifications: [] });
    }

    saveData(leaderboard);
    const sorted = [...leaderboard].sort((a, b) => b.xp - a.xp);
    res.json({ success: true, leaderboard: sorted });
  });

  // Server-Side Gemini API Proxy Routes
  app.post("/api/gemini/call", async (req, res) => {
    const { fnName, args } = req.body;
    try {
      const fn = (geminiService as any)[fnName];
      if (typeof fn !== "function") {
        return res.status(404).json({ error: `Function ${fnName} not found` });
      }
      const result = await fn(...args);
      res.json(result);
    } catch (err: any) {
      console.error(`Error in geminiServiceServer.${fnName}:`, err);
      res.status(500).json({ error: err.message || "An error occurred" });
    }
  });

  app.post("/api/gemini/stream", async (req, res) => {
    const { text, history, attachments, profile } = req.body;
    res.setHeader("Content-Type", "text/event-stream");
    res.setHeader("Cache-Control", "no-cache");
    res.setHeader("Connection", "keep-alive");
    
    try {
      const stream = await geminiService.sendMessageStream(text, history, attachments, profile);
      if (stream && typeof stream[Symbol.asyncIterator] === 'function') {
        for await (const chunk of stream) {
          res.write(`data: ${JSON.stringify({ text: chunk.text })}\n\n`);
        }
      } else if (stream && Array.isArray(stream)) {
        for (const chunk of stream) {
          res.write(`data: ${JSON.stringify({ text: chunk.text })}\n\n`);
        }
      }
      res.write("data: [DONE]\n\n");
    } catch (err: any) {
      console.error("Stream error in express server route:", err);
      res.write(`data: ${JSON.stringify({ error: err.message || "An error occurred" })}\n\n`);
    } finally {
      res.end();
    }
  });

  app.post("/api/gemini/generateContent", async (req, res) => {
    const { model, contents, config } = req.body;
    try {
      const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: "Gemini API Key is not configured on the server." });
      }
      const { GoogleGenAI } = await import("@google/genai");
      const ai = new GoogleGenAI({ apiKey });
      const response = await ai.models.generateContent({
        model: model || 'gemini-3.6-flash',
        contents,
        config
      });
      res.json({
        text: response.text,
        candidates: response.candidates,
        functionCalls: response.functionCalls
      });
    } catch (err: any) {
      console.error("generateContent proxy error:", err);
      res.status(500).json({ error: err.message || "An error occurred" });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(path.join(process.cwd(), "dist")));
    app.get("*all", (req, res) => {
      res.sendFile(path.join(process.cwd(), "dist", "index.html"));
    });
  }

  httpServer.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
