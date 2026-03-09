const { getGeminiClient, getGeminiModels } = require("../config/gemini");
const { buildVisionPrompt } = require("../prompts/visionPrompt");

function extractResponseText(response) {
  if (typeof response?.text === "function") {
    const text = response.text();
    if (typeof text === "string" && text.trim()) {
      return text.trim();
    }
  }

  const firstCandidate = response?.candidates?.[0];
  const parts = firstCandidate?.content?.parts || [];
  const textFromParts = parts
    .map((part) => part?.text)
    .filter((value) => typeof value === "string" && value.trim())
    .join("\n")
    .trim();

  return textFromParts || "";
}

function parseJsonOrNull(text) {
  if (!text) {
    return null;
  }

  const direct = text.trim();
  try {
    return JSON.parse(direct);
  } catch (_error) {
    // Fall through to fenced-block parsing.
  }

  const fenced = direct.match(/```json\s*([\s\S]*?)```/i);
  if (fenced) {
    try {
      return JSON.parse(fenced[1]);
    } catch (_error) {
      // Fall through to object-slice parsing.
    }
  }

  const firstBrace = direct.indexOf("{");
  if (firstBrace !== -1) {
    let lastBrace = direct.lastIndexOf("}");
    while (lastBrace > firstBrace) {
      const slicedObject = direct.slice(firstBrace, lastBrace + 1);
      try {
        return JSON.parse(slicedObject);
      } catch (_error) {
        lastBrace = direct.lastIndexOf("}", lastBrace - 1);
      }
    }
  }

  return null;
}

async function analyzeScreenshot({ screenshot, page }) {
  if (!screenshot) {
    return { skipped: true, reason: "No screenshot payload provided." };
  }

  const client = getGeminiClient();
  const { visionModel } = getGeminiModels();
  const prompt = buildVisionPrompt({ page });
  const { mimeType, base64Data } = parseDataUrl(screenshot);

  const model = client.getGenerativeModel({
    model: visionModel,
    generationConfig: {
      temperature: 0.2,
      maxOutputTokens: 1200,
      responseMimeType: "application/json"
    }
  });

  const result = await model.generateContent([
    prompt,
    {
      inlineData: {
        mimeType,
        data: base64Data
      }
    }
  ]);

  const text = extractResponseText(result?.response);
  const parsed = parseJsonOrNull(text);

  return (
    parsed || {
      summary: text || "Model returned no readable output.",
      raw: text
    }
  );
}

function parseDataUrl(dataUrl) {
  const match = dataUrl.match(/^data:(.+?);base64,(.+)$/);
  if (!match) {
    throw new Error("Screenshot must be a base64 data URL.");
  }

  return {
    mimeType: match[1],
    base64Data: match[2]
  };
}

module.exports = {
  analyzeScreenshot,
  extractResponseText,
  parseJsonOrNull
};
