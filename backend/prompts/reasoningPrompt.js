function buildReasoningPrompt({ page, vision, dom, rawAnalysis }) {
  const inputBundle = {
    page: page || null,
    vision,
    dom,
    rawAnalysis
  };

  return [
    "You are a senior UI architecture analyst.",
    "Merge screenshot understanding and DOM-derived signals.",
    "When applicable, infer the likely 3D/WebGL stack and rendering approach.",
    "Return strictly ONLY valid JSON. Absolutely no markdown formatting like ```json and no conversational text or explanations before or after the JSON.",
    "Use strict JSON formatting. No conversational text.",
    "{",
    '  "uiBlueprint": {',
    '    "pageType": "landing|dashboard|ecommerce|docs|other",',
    '    "layoutBlueprint": [',
    '      {"section":"hero","purpose":"...","keyElements":["..."]}',
    "    ],",
    '    "designSystem": {',
    '      "colors": ["#hex"],',
    '      "typography": ["font names"],',
    '      "spacingStyle": "tight|balanced|airy"',
    "    },",
    '    "interactionPatterns": ["hover states", "scroll animations"],',
    '    "implementationHints": ["React components", "CSS architecture notes"],',
    '    "threeDImplementation": {',
    '      "isPresent": true,',
    '      "libraryInference": ["Three.js","React Three Fiber","Babylon.js","Spline","CSS 3D"],',
    '      "sceneType": "hero background|product viewer|particle system|none",',
    '      "camera": {',
    '        "type": "perspective|orthographic|unknown",',
    '        "behaviour": ["orbit","scroll linked","static"]',
    "      },",
    '      "lighting": ["ambient","point","emissive","soft shadows"],',
    '      "geometry": ["wireframe sphere","torus","particles","grid plane"],',
    '      "shaderEffects": ["bloom","fresnel","noise","distortion"],',
    '      "animationModel": ["time-based rotation","scroll scrub","cursor parallax"],',
    '      "possibleImplementation": ["Three.js scene + EffectComposer bloom"],',
    '      "confidence": 0.0',
    "    }",
    "  },",
    '  "qualityChecks": {',
    '    "accessibilityRisks": ["..."],',
    '    "technicalRisks": ["..."],',
    '    "confidence": 0.0',
    "  }",
    "}",
    "Use concise, implementation-ready insights. Prefer evidence from input signals.",
    "If 3D evidence is weak, still return threeDImplementation with isPresent=false and explain in possibleImplementation.",
    "Prefer explicit labels like 'Three.js wireframe sphere' or 'R3F particle field' over vague labels.",
    "Use dom.renderingSignals as hard evidence:",
    "- If evidence includes 3D engine hints (like threejs-signal, r3f-signal, babylon-signal) OR likely-webgl-canvas, explicitly set threeDImplementation.isPresent=true and set the appropriate sceneType and libraryInference regardless of visual confidence.",
    "- If canvas-present exists but no engine hints, state uncertainty explicitly instead of generic claims.",
    "Input signals:",
    JSON.stringify(inputBundle, null, 2)
  ].join("\n");
}

module.exports = {
  buildReasoningPrompt
};
