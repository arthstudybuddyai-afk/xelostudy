import express from "express";
import serverless from "serverless-http";
import * as geminiService from "../../services/geminiServiceServer";

const app = express();

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));

let leaderboard: any[] = [];

app.all("*", async (req, res, next) => {
  // Normalize path if Netlify function prefix is included
  const path = req.path.replace(/^\/\.netlify\/functions\/api/, "").replace(/^\/api/, "");
  req.url = path || "/";
  next();
});

app.get("/leaderboard", (req, res) => {
  const sorted = [...leaderboard].sort((a, b) => b.xp - a.xp);
  res.json(sorted);
});

app.post("/score", (req, res) => {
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

  const sorted = [...leaderboard].sort((a, b) => b.xp - a.xp);
  res.json({ success: true, leaderboard: sorted });
});

app.post("/gemini/call", async (req, res) => {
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

app.post("/gemini/generateContent", async (req, res) => {
  const { model, contents, config } = req.body;
  try {
    const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: "GEMINI_API_KEY is not configured on Netlify environment variables." });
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

export const handler = serverless(app);
