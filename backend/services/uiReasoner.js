const { getGeminiClient, getGeminiModels } = require("../config/gemini");
const { buildReasoningPrompt } = require("../prompts/reasoningPrompt");
const { extractResponseText, parseJsonOrNull } = require("./visionAnalyzer");

async function reasonAboutUI({ page, vision, dom, rawAnalysis }) {
  const client = getGeminiClient();
  const { reasoningModel } = getGeminiModels();
  const prompt = buildReasoningPrompt({ page, vision, dom, rawAnalysis });

  const model = client.getGenerativeModel({
    model: reasoningModel,
    generationConfig: {
      temperature: 0.2,
      maxOutputTokens: 2000,
      responseMimeType: "application/json"
    }
  });

  const result = await model.generateContent(prompt);
  const text = extractResponseText(result?.response);
  const parsed = parseJsonOrNull(text);

  return (
    parsed || {
      uiBlueprint: null,
      qualityChecks: {
        accessibilityRisks: [],
        technicalRisks: ["Model returned non-JSON response."],
        confidence: 0
      },
      raw: text
    }
  );
}

module.exports = {
  reasonAboutUI
};
