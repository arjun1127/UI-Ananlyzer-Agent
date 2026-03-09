(function initScreenshotUtils() {
  async function captureScreenshot() {
    const response = await chrome.runtime.sendMessage({ type: "UII_CAPTURE_SCREENSHOT" });
    if (!response?.ok || !response?.dataUrl) {
      throw new Error(response?.error || "Screenshot capture failed.");
    }
    return response.dataUrl;
  }

  window.ScreenshotUtils = {
    captureScreenshot
  };
})();
