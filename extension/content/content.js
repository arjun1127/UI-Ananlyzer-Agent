(function initContentScript() {
  if (window.__UII_CONTENT_INITIALIZED__) {
    return;
  }
  window.__UII_CONTENT_INITIALIZED__ = true;

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message?.type !== "UII_ANALYZE_DOM") {
      return false;
    }

    try {
      const dom = window.UIIntelligenceDomAnalyzer?.analyzeDOM?.();
      const tech = window.UIIntelligenceTechDetector?.detectTechStack?.();
      const styles = window.UIIntelligenceStyleAnalyzer?.analyzeStyles?.();

      if (!dom || !tech || !styles) {
        throw new Error("Analyzer modules were not initialized in content script.");
      }

      sendResponse({
        ok: true,
        data: {
          dom,
          tech,
          styles,
          collectedAt: new Date().toISOString()
        }
      });
    } catch (error) {
      sendResponse({
        ok: false,
        error: error.message
      });
    }

    return true;
  });
})();
