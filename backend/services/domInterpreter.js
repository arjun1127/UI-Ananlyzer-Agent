function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function normalizeCount(value) {
  return Number.isFinite(value) ? value : 0;
}

function countByTag(elements = []) {
  const counters = new Map();
  elements.forEach((item) => {
    const tag = (item?.tag || "unknown").toLowerCase();
    counters.set(tag, (counters.get(tag) || 0) + 1);
  });
  return Array.from(counters.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([tag, count]) => ({ tag, count }));
}

function headingDistribution(headings = []) {
  const map = new Map();
  headings.forEach((heading) => {
    const level = heading?.level || "unknown";
    map.set(level, (map.get(level) || 0) + 1);
  });
  return Array.from(map.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([level, count]) => ({ level, count }));
}

function computeComplexityScore(dom) {
  const linkCount = normalizeCount(dom?.structure?.links?.total);
  const interactiveCount = normalizeCount(dom?.interactiveElements?.length);
  const sectionCount = normalizeCount(dom?.keySections?.length);
  const formCount = normalizeCount(dom?.structure?.forms?.forms);

  const rawScore = linkCount * 0.1 + interactiveCount * 0.9 + sectionCount * 0.7 + formCount * 1.4;
  return clamp(Math.round(rawScore), 0, 100);
}

function unique(values = []) {
  return Array.from(new Set(values.filter(Boolean)));
}

function buildRenderingSignals(dom = {}, tech = {}) {
  const domThreeD = dom.threeDSignals || {};
  const domCanvas = domThreeD.canvas || {};
  const domAnimation = domThreeD.animationHints || {};
  const techRendering = tech.renderingSignals || {};
  const techScriptSignals = techRendering.scriptSignals || {};
  const techGlobalSignals = techRendering.globalSignals || {};
  const techAnimationSignals = techRendering.animationSignals || {};

  const canvasCount = Math.max(
    normalizeCount(domCanvas.totalCanvasCount),
    normalizeCount(techRendering.canvasCount)
  );
  const visibleCanvasCount = Math.max(
    normalizeCount(domCanvas.visibleCanvasCount),
    normalizeCount(techRendering.visibleCanvasCount)
  );
  const likelyWebglCanvasCount = Math.max(
    normalizeCount(domCanvas.likelyWebglCanvasCount),
    normalizeCount(techRendering.likelyWebglCanvasCount)
  );
  const webglContextCount =
    normalizeCount(domCanvas.webglContextCount) + normalizeCount(domCanvas.webgl2ContextCount);

  const animationLoopMentions =
    normalizeCount(domAnimation.requestAnimationFrameMentions) +
    normalizeCount(techAnimationSignals.requestAnimationFrameMentions);

  const evidence = [];
  if (canvasCount > 0) {
    evidence.push("canvas-present");
  }
  if (likelyWebglCanvasCount > 0 || webglContextCount > 0) {
    evidence.push("likely-webgl-canvas");
  }
  if (domCanvas.hasFullViewportCanvas) {
    evidence.push("full-viewport-canvas");
  }
  if (animationLoopMentions > 0 || normalizeCount(domAnimation.movingClassHints) > 0) {
    evidence.push("animation-loop-signal");
  }

  const engineHints = [];
  if (techScriptSignals.three || techGlobalSignals.THREE || (tech.libraries || []).includes("Three.js")) {
    engineHints.push("Three.js");
    evidence.push("threejs-signal");
  }
  if (
    (tech.libraries || []).includes("React Three Fiber") ||
    (techScriptSignals.three && (tech.frameworks || []).includes("React"))
  ) {
    engineHints.push("React Three Fiber");
    evidence.push("r3f-signal");
  }
  if (
    techScriptSignals.babylon ||
    techGlobalSignals.BABYLON ||
    (tech.libraries || []).includes("Babylon.js")
  ) {
    engineHints.push("Babylon.js");
    evidence.push("babylon-signal");
  }
  if (
    techScriptSignals.playcanvas ||
    techGlobalSignals.playcanvas ||
    (tech.libraries || []).includes("PlayCanvas")
  ) {
    engineHints.push("PlayCanvas");
    evidence.push("playcanvas-signal");
  }
  if (techScriptSignals.pixi || techGlobalSignals.PIXI || (tech.libraries || []).includes("PixiJS")) {
    engineHints.push("PixiJS");
    evidence.push("pixi-signal");
  }
  if (techScriptSignals.spline || (tech.libraries || []).includes("Spline")) {
    engineHints.push("Spline");
    evidence.push("spline-signal");
  }

  const confidenceScoreRaw =
    (canvasCount > 0 ? 20 : 0) +
    (visibleCanvasCount > 0 ? 10 : 0) +
    (likelyWebglCanvasCount > 0 || webglContextCount > 0 ? 25 : 0) +
    (domCanvas.hasFullViewportCanvas ? 10 : 0) +
    Math.min(engineHints.length * 18, 36) +
    (animationLoopMentions > 0 ? 12 : 0);
  const confidenceScore = clamp(confidenceScoreRaw, 0, 100);

  return {
    canvasCount,
    visibleCanvasCount,
    likelyWebglCanvasCount,
    webglContextCount,
    hasFullViewportCanvas: Boolean(domCanvas.hasFullViewportCanvas),
    animationLoopMentions,
    engineHints: unique(engineHints),
    evidence: unique(evidence),
    confidence: Number((confidenceScore / 100).toFixed(2))
  };
}

function interpretDomSignals(analysis = {}) {
  const dom = analysis.dom || {};
  const tech = analysis.tech || {};
  const styles = analysis.styles || {};
  const renderingSignals = buildRenderingSignals(dom, tech);

  const dominantColors = (styles.colorPalette || [])
    .slice(0, 8)
    .map((entry) => entry.hex || entry.value)
    .filter(Boolean);

  const dominantFonts = (styles.typography?.topFonts || [])
    .slice(0, 5)
    .map((entry) => entry.font || entry.value)
    .filter(Boolean);

  const displayModes = (styles.layout?.displayDistribution || [])
    .slice(0, 5)
    .map((entry) => ({
      display: entry.display || entry.value,
      count: entry.count
    }));

  const interpretation = {
    page: dom.page || null,
    complexityScore: computeComplexityScore(dom),
    contentSignals: {
      headings: headingDistribution(dom.headings),
      keySections: normalizeCount(dom.keySections?.length),
      links: dom.structure?.links || { total: 0, internal: 0, external: 0 }
    },
    interactionSignals: {
      totalInteractiveElements: normalizeCount(dom.interactiveElements?.length),
      dominantInteractiveTags: countByTag(dom.interactiveElements).slice(0, 8),
      forms: dom.structure?.forms || { forms: 0, inputs: 0, buttons: 0 }
    },
    techSignals: {
      frameworks: tech.frameworks || [],
      libraries: tech.libraries || [],
      generator: tech.metaSignals?.generator || null
    },
    styleSignals: {
      dominantColors,
      dominantFonts,
      displayModes,
      gradientUsageCount: normalizeCount(styles.layout?.gradientBackgroundElements),
      fontSizeRange: styles.typography?.fontSizeRange || { min: null, max: null }
    },
    renderingSignals,
    assumptions: []
  };

  if (!interpretation.techSignals.frameworks.length) {
    interpretation.assumptions.push("No framework confidently detected from client-side signals.");
  }

  if (!interpretation.styleSignals.dominantColors.length) {
    interpretation.assumptions.push("Color palette extraction returned low-confidence output.");
  }

  if (renderingSignals.canvasCount > 0 && !renderingSignals.engineHints.length) {
    interpretation.assumptions.push(
      "Canvas detected but rendering engine is not confidently identified from DOM signals."
    );
  }

  if (renderingSignals.engineHints.includes("Three.js") && renderingSignals.likelyWebglCanvasCount > 0) {
    interpretation.assumptions.push(
      "Strong DOM evidence suggests a Three.js/WebGL scene is present."
    );
  }

  return interpretation;
}

module.exports = {
  interpretDomSignals
};
