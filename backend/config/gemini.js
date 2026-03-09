const fs = require("node:fs");
const path = require("node:path");
const { GoogleGenerativeAI } = require("@google/generative-ai");

let clientCache = null;
let envLoaded = false;

function loadEnvIfPresent() {
  if (envLoaded) {
    return;
  }
  envLoaded = true;

  const candidates = [
    path.resolve(process.cwd(), ".env"),
    path.resolve(process.cwd(), "..", ".env")
  ];

  for (const filePath of candidates) {
    if (!fs.existsSync(filePath)) {
      continue;
    }

    const contents = fs.readFileSync(filePath, "utf8");
    contents.split(/\r?\n/).forEach((line) => {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) {
        return;
      }

      const separatorIndex = trimmed.indexOf("=");
      if (separatorIndex < 1) {
        return;
      }

      const key = trimmed.slice(0, separatorIndex).trim();
      const value = trimmed.slice(separatorIndex + 1).trim().replace(/^['"]|['"]$/g, "");
      if (!process.env[key]) {
        process.env[key] = value;
      }
    });
  }
}

function getGeminiClient() {
  loadEnvIfPresent();

  if (clientCache) {
    return clientCache;
  }

  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not set. Add it to backend/.env or environment.");
  }

  clientCache = new GoogleGenerativeAI(apiKey);
  return clientCache;
}

function getGeminiModels() {
  loadEnvIfPresent();

  return {
    visionModel: process.env.GEMINI_VISION_MODEL || "gemini-2.0-flash",
    reasoningModel: process.env.GEMINI_REASONING_MODEL || "gemini-2.0-flash"
  };
}

module.exports = {
  getGeminiClient,
  getGeminiModels
};
