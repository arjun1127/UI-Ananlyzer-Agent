chrome.runtime.onInstalled.addListener(() => {
  console.log("UI Intelligence Agent installed.");
});

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  if (message?.type === "UII_CAPTURE_SCREENSHOT") {
    captureActiveTabScreenshot()
      .then((dataUrl) => sendResponse({ ok: true, dataUrl }))
      .catch((error) => sendResponse({ ok: false, error: error.message }));
    return true;
  }

  if (message?.type === "UII_PING") {
    sendResponse({ ok: true, ts: Date.now() });
  }

  return false;
});

async function captureActiveTabScreenshot() {
  const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const windowId = activeTab?.windowId;

  if (typeof windowId !== "number") {
    throw new Error("Could not resolve active browser window.");
  }

  return chrome.tabs.captureVisibleTab(windowId, { format: "png" });
}
