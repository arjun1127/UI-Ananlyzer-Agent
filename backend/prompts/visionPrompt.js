function buildVisionPrompt({ page } = {}) {
  const pageContext = page
    ? `Page URL: ${page.url || "unknown"}\nPage title: ${page.title || "unknown"}`
    : "No page metadata provided.";

  return [
    "You analyze website UI screenshots for reverse-engineering and system design.",
    "You are also a 3D/WebGL visual inspector.",
    pageContext,
    "Return strict JSON with this shape:",
    "{",
    '  "summary": "short one-paragraph overview",',
    '  "layout": {',
    '    "sections": ["hero", "features", "..."],',
    '    "navigationPattern": "top|side|none",',
    '    "visualHierarchy": "brief explanation"',
    "  },",
    '  "components": [',
    '    {"name":"button","countEstimate":"few|many","notes":"..."}',
    "  ],",
    '  "styleSignals": {',
    '    "mood": "minimal|bold|playful|corporate|etc",',
    '    "spacing": "tight|balanced|airy",',
    '    "motionHints": ["parallax","hover transitions"]',
    "  },",
    '  "threeDSignals": {',
    '    "isPresent": true,',
    '    "sceneEvidence": ["wireframe mesh","depth perspective","canvas overlay"],',
    '    "webglCanvas": {"detected": true, "confidence": 0.0},',
    '    "camera": {',
    '      "type": "perspective|orthographic|unknown",',
    '      "angle": "frontal|tilted|topdown|isometric|unknown",',
    '      "motion": ["orbit","dolly","parallax","static"]',
    "    },",
    '    "lighting": {',
    '      "types": ["ambient","directional","point","emissive","soft shadows"],',
    '      "style": "cinematic|soft|flat|neon|unknown"',
    "    },",
    '    "geometry": ["wireframe sphere","torus","particle field","grid plane"],',
    '    "shaderEffects": ["glow bloom","fresnel","noise displacement","chromatic aberration"],',
    '    "motionHints": ["continuous rotation","scroll-linked camera"],',
    '    "possibleImplementation": ["Three.js + custom shader material"],',
    '    "confidence": 0.0',
    "  },",
    '  "accessibilityRisks": ["low contrast", "small text"],',
    '  "confidence": 0.0',
    "}",
    "Rules:",
    "- Output JSON only.",
    "- Use concise factual wording.",
    "- If uncertain, include assumptions in component notes.",
    "- Always fill threeDSignals. If no 3D is visible, set isPresent=false and provide reason in sceneEvidence.",
    "- Prefer explicit technical labels such as 'Three.js wireframe sphere' over generic phrases like 'geometric wireframe illustration'."
  ].join("\n");
}

module.exports = {
  buildVisionPrompt
};
