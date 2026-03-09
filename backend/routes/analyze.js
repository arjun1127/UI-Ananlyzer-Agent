const express = require("express");
const { analyzeScreenshot } = require("../services/visionAnalyzer");
const { interpretDomSignals } = require("../services/domInterpreter");
const { reasonAboutUI } = require("../services/uiReasoner");

const router = express.Router();

router.post("/", async (req, res, next) => {
  try {
    const { screenshot, analysis, page } = req.body || {};
    if (!analysis || typeof analysis !== "object") {
      return res.status(400).json({
        ok: false,
        error: "Invalid request: analysis object is required."
      });
    }

    const domInterpretation = interpretDomSignals(analysis);
    const visionInterpretation = screenshot
      ? await analyzeScreenshot({ screenshot, page })
      : { skipped: true, reason: "No screenshot provided by client." };

    const uiBlueprint = await reasonAboutUI({
      page,
      vision: visionInterpretation,
      dom: domInterpretation,
      rawAnalysis: analysis
    });

    return res.json({
      ok: true,
      report: {
        page: page || analysis.dom?.page || null,
        vision: visionInterpretation,
        dom: domInterpretation,
        blueprint: uiBlueprint
      },
      metadata: {
        processedAt: new Date().toISOString()
      }
    });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
