const DEFAULT_BACKEND_URL = "http://localhost:3000/analyze";
const BACKEND_URL_KEY = "uii_backend_url";

const backendInput = document.getElementById("backendUrl");
const analyzeBtn = document.getElementById("analyzeBtn");
const statusEl = document.getElementById("status");

// Tab Elements
const tabBtns = document.querySelectorAll(".tab-btn");
const tabPanels = document.querySelectorAll(".tab-panel");
const overviewContent = document.getElementById("overview-content");
const architectureContent = document.getElementById("architecture-content");
const designContent = document.getElementById("design-content");
const scene3dContent = document.getElementById("3d-content");

initializePopup();

async function initializePopup() {
  const stored = await chrome.storage.local.get({ [BACKEND_URL_KEY]: DEFAULT_BACKEND_URL });
  backendInput.value = stored[BACKEND_URL_KEY] || DEFAULT_BACKEND_URL;

  backendInput.addEventListener("change", persistBackendUrl);
  analyzeBtn.addEventListener("click", runAnalysisPipeline);

  // Setup tabs
  tabBtns.forEach(btn => {
    btn.addEventListener("click", () => {
      // Remove active from all
      tabBtns.forEach(b => b.classList.remove("active"));
      tabPanels.forEach(p => p.classList.remove("active"));

      // Add active to clicked
      btn.classList.add("active");
      const targetPanel = document.getElementById(btn.dataset.tab);
      if (targetPanel) {
        targetPanel.classList.add("active");
      }
    });
  });
}

async function persistBackendUrl() {
  const url = backendInput.value.trim() || DEFAULT_BACKEND_URL;
  await chrome.storage.local.set({ [BACKEND_URL_KEY]: url });
}

function setStatus(text, state) {
  statusEl.textContent = text;
  statusEl.className = `status ${state}`;
}

function setBusy(isBusy) {
  analyzeBtn.disabled = isBusy;
  backendInput.disabled = isBusy;
}

// -----------------------------------------------------
// UI Extraction and Rendering Logic
// -----------------------------------------------------

function renderOverviewTab(data) {
  const dom = data.report?.dom || {};
  const blueprint = data.report?.blueprint || {};
  const uiBlueprint = blueprint.uiBlueprint || null;
  const techSignals = dom.techSignals || {};
  const vision = data.report?.vision || {};

  let html = `<div class="section-title">Analysis Summary</div>`;

  html += `
    <div class="stat-row">
      <span class="stat-label">Complexity Score</span>
      <span class="stat-value">${dom.complexityScore ?? 'N/A'}</span>
    </div>
    <div class="stat-row">
      <span class="stat-label">Page Type</span>
      <span class="stat-value">${uiBlueprint?.pageType || 'Unknown'}</span>
    </div>
    <div class="stat-row" style="flex-direction: column; align-items: flex-start;">
      <span class="stat-label" style="margin-bottom: 4px;">Vision Summary</span>
      <span class="stat-value" style="font-size: 11px; font-weight: normal; line-height: 1.4;">${vision.summary || 'No vision data available.'}</span>
    </div>
  `;

  html += `<div class="section-title" style="margin-top: 14px;">Tech Stack</div>`;
  html += `<div class="pill-container">`;

  if (techSignals.frameworks && techSignals.frameworks.length > 0) {
    techSignals.frameworks.forEach(fw => {
      html += `<span class="pill tech">${fw}</span>`;
    });
  } else {
    html += `<span class="pill warn">No Framework Detected</span>`;
  }

  if (techSignals.libraries && techSignals.libraries.length > 0) {
    techSignals.libraries.forEach(lib => {
      html += `<span class="pill">${lib}</span>`;
    });
  }

  html += `</div>`;

  const qualityChecks = blueprint.qualityChecks || {};
  if (qualityChecks.technicalRisks?.length > 0) {
    html += `<div class="section-title" style="margin-top: 14px;">Risks & Flags</div>`;
    qualityChecks.technicalRisks.forEach(risk => {
      html += `<div class="stat-row"><span class="stat-label" style="color: #b91c1c;">${risk}</span></div>`;
    });
  }

  overviewContent.innerHTML = html;
}

function renderArchitectureTab(data) {
  const uiBlueprint = data.report?.blueprint?.uiBlueprint || null;
  let layoutBlueprint = uiBlueprint?.layoutBlueprint || [];

  let html = `<div class="section-title">Component Layout Tree</div>`;

  if (!layoutBlueprint || layoutBlueprint.length === 0) {
    architectureContent.innerHTML = `<div class="content-placeholder">No component layout inferred...</div>`;
    return;
  }

  html += `<div style="padding-top: 8px;">`;

  layoutBlueprint.forEach(item => {
    html += `
      <div class="tree-node">
        <span class="tree-label">&lt;${item.section || 'section'}&gt;</span>
        <span style="color: #94a3b8; margin-left: 6px;">${item.purpose || ''}</span>
      </div>
    `;

    if (item.keyElements && item.keyElements.length > 0) {
      item.keyElements.forEach(el => {
        html += `
          <div class="tree-node">
            <span class="tree-indent">├─</span>
            <span style="color: #475569;">${el}</span>
          </div>
        `;
      });
    }
  });

  html += `</div>`;

  const interactionPatterns = uiBlueprint?.interactionPatterns;
  if (interactionPatterns && interactionPatterns.length > 0) {
    html += `<div class="section-title" style="margin-top: 16px;">Interaction Patterns</div>`;
    html += `<div class="pill-container">`;
    interactionPatterns.forEach(pattern => {
      html += `<span class="pill">${pattern}</span>`;
    });
    html += `</div>`;
  }

  architectureContent.innerHTML = html;
}

function renderDesignTokensTab(data) {
  const styleSignals = data.report?.dom?.styleSignals || {};
  const typography = data.domBundle?.styles?.typography?.topFonts || [];

  let html = `<div class="section-title">Color Palette</div>`;

  const colors = styleSignals.dominantColors || [];
  if (colors.length > 0) {
    colors.forEach(colorHex => {
      // Find count if available in the raw data
      const rawColorObj = (data.domBundle?.styles?.colorPalette || []).find(c => c.hex === colorHex);
      const count = rawColorObj ? rawColorObj.count : 0;

      html += `
        <div class="color-swatch-wrapper">
          <div class="color-swatch" style="background-color: ${colorHex};"></div>
          <div class="color-hex">${colorHex.toUpperCase()}</div>
          ${count > 0 ? `<div class="color-count">${count} refs</div>` : ''}
        </div>
      `;
    });
  } else {
    html += `<div class="content-placeholder" style="padding-top: 10px;">No colors detected</div>`;
  }

  html += `<div class="section-title" style="margin-top: 16px;">Typography</div>`;
  if (typography.length > 0) {
    typography.forEach(font => {
      html += `
        <div class="stat-row">
          <span class="stat-value" style="font-family: ${font.font};">${font.font.replace(/['"]/g, '')}</span>
          <span class="stat-label">${font.count} uses</span>
        </div>
      `;
    });
  } else {
    html += `<div class="content-placeholder" style="padding-top: 10px;">No typography detected</div>`;
  }

  designContent.innerHTML = html;
}

function render3DSceneTab(data) {
  const uiBlueprint = data.report?.blueprint?.uiBlueprint || null;
  const blueprint3D = uiBlueprint?.threeDImplementation || {};

  let html = `<div class="section-title">3D Engine Breakdown</div>`;

  if (blueprint3D.isPresent === undefined || blueprint3D.isPresent === null) {
    scene3dContent.innerHTML = `<div class="content-placeholder">No 3D extraction data available.</div>`;
    return;
  }

  if (blueprint3D.isPresent === false) {
    scene3dContent.innerHTML = `
      <div class="content-placeholder" style="padding-top: 20px;">
        <span class="pill warn" style="font-size: 13px; padding: 6px 14px;">No 3D Scene Detected</span>
      </div>
    `;
    return;
  }

  // 3D is present!
  html += `
    <div style="margin-bottom: 14px">
      <span class="pill tech" style="font-size: 12px; padding: 4px 10px;">✓ 3D Scene Extracted</span>
    </div>
  `;

  const libs = blueprint3D.libraryInference || [];
  html += `<div class="prop-grid">
             <div class="prop-key">Engine(s)</div>
             <div class="prop-val">${libs.length > 0 ? libs.join(', ') : 'Unknown WebGL'}</div>
             
             <div class="prop-key">Scene Type</div>
             <div class="prop-val">${blueprint3D.sceneType || 'Unknown'}</div>
           </div>`;

  html += `<div class="section-title" style="margin-top: 16px;">Camera Setup</div>`;
  const cam = blueprint3D.camera || {};
  html += `<div class="prop-grid">
             <div class="prop-key">Type</div>
             <div class="prop-val">${cam.type || 'Standard'}</div>
             
             <div class="prop-key">Behaviour</div>
             <div class="prop-val">${cam.behaviour ? cam.behaviour.join(', ') : 'Static'}</div>
           </div>`;

  html += `<div class="section-title" style="margin-top: 16px;">Render Pipeline</div>`;
  html += `<div class="prop-grid">
             <div class="prop-key">Geometry</div>
             <div class="prop-val">${blueprint3D.geometry ? blueprint3D.geometry.join(', ') : 'None'}</div>
             
             <div class="prop-key">Lighting</div>
             <div class="prop-val">${blueprint3D.lighting ? blueprint3D.lighting.join(', ') : 'None'}</div>
             
             <div class="prop-key">Shaders</div>
             <div class="prop-val">${blueprint3D.shaderEffects ? blueprint3D.shaderEffects.join(', ') : 'Default Materials'}</div>
             
             <div class="prop-key">Animation</div>
             <div class="prop-val">${blueprint3D.animationModel ? blueprint3D.animationModel.join(', ') : 'Static Frame'}</div>
           </div>`;

  scene3dContent.innerHTML = html;
}

function parseAndRenderResults(reportData) {
  renderOverviewTab(reportData);
  renderArchitectureTab(reportData);
  renderDesignTokensTab(reportData);
  render3DSceneTab(reportData);
}

function renderError(message) {
  const errHtml = `
    <div style="color: #b91c1c; background: #fef2f2; border: 1px solid #fecaca; padding: 12px; border-radius: 6px; font-weight: 500;">
      Analysis failed<br/><br/>${message}
    </div>
  `;
  overviewContent.innerHTML = errHtml;
  architectureContent.innerHTML = errHtml;
  designContent.innerHTML = errHtml;
  scene3dContent.innerHTML = errHtml;
}

// -----------------------------------------------------
// Communication with Content Script and Backend
// -----------------------------------------------------

async function getActiveTab() {
  const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tabs.length || typeof tabs[0].id !== "number") {
    throw new Error("No active tab found.");
  }
  return tabs[0];
}

function isSupportedPageUrl(url) {
  if (!url || typeof url !== "string") {
    return false;
  }
  return /^https?:\/\//i.test(url);
}

function isMissingReceiverError(error) {
  const message = (error?.message || "").toLowerCase();
  return (
    message.includes("receiving end does not exist") ||
    message.includes("could not establish connection")
  );
}

async function injectAnalyzerScripts(tabId) {
  await chrome.scripting.executeScript({
    target: { tabId },
    files: [
      "content/domAnalyzer.js",
      "content/techDetector.js",
      "content/styleAnalyzer.js",
      "content/content.js"
    ]
  });
}

function requestDomAnalysis(tabId) {
  return new Promise((resolve, reject) => {
    chrome.tabs.sendMessage(tabId, { type: "UII_ANALYZE_DOM" }, (response) => {
      if (chrome.runtime.lastError) {
        reject(new Error(chrome.runtime.lastError.message));
        return;
      }

      if (!response?.ok) {
        reject(new Error(response?.error || "DOM analysis failed."));
        return;
      }

      resolve(response.data);
    });
  });
}

async function sendToBackend(url, payload) {
  const response = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Backend request failed (${response.status}): ${body}`);
  }

  return response.json();
}

async function runAnalysisPipeline() {
  setBusy(true);

  // Clear existing content
  overviewContent.innerHTML = `<div class="content-placeholder">Loading overview...</div>`;
  architectureContent.innerHTML = `<div class="content-placeholder">Loading architecture...</div>`;
  designContent.innerHTML = `<div class="content-placeholder">Loading tokens...</div>`;
  scene3dContent.innerHTML = `<div class="content-placeholder">Loading 3D data...</div>`;

  try {
    const backendUrl = backendInput.value.trim() || DEFAULT_BACKEND_URL;
    await chrome.storage.local.set({ [BACKEND_URL_KEY]: backendUrl });

    setStatus("Inspecting page DOM...", "progress");
    const tab = await getActiveTab();

    if (!isSupportedPageUrl(tab.url)) {
      throw new Error("Open an http/https website tab, then run analysis again.");
    }

    let domBundle;
    try {
      domBundle = await requestDomAnalysis(tab.id);
    } catch (error) {
      if (!isMissingReceiverError(error)) {
        throw error;
      }

      setStatus("Preparing page analyzer...", "progress");
      await injectAnalyzerScripts(tab.id);
      domBundle = await requestDomAnalysis(tab.id);
    }

    setStatus("Capturing screenshot...", "progress");
    const screenshot = await window.ScreenshotUtils.captureScreenshot();

    const payload = {
      page: {
        url: tab.url,
        title: tab.title
      },
      screenshot,
      analysis: domBundle,
      sentAt: new Date().toISOString()
    };

    setStatus("Sending payload to backend...", "progress");
    const backendResult = await sendToBackend(backendUrl, payload);

    setStatus("Analysis completed.", "success");

    // Process results into tabs
    parseAndRenderResults({
      backendUrl,
      page: payload.page,
      domBundle,
      report: backendResult.report
    });

  } catch (error) {
    setStatus(error.message, "error");
    renderError(error.message);
  } finally {
    setBusy(false);
  }
}
