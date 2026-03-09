(function initTechDetector() {
  function getScriptSources() {
    return Array.from(document.scripts)
      .map((script) => script.src || "")
      .filter(Boolean);
  }

  function hasScriptMatch(pattern) {
    return getScriptSources().some((source) => pattern.test(source));
  }

  function hasClassPrefix(prefix) {
    return Array.from(document.querySelectorAll("[class]")).some((el) =>
      Array.from(el.classList).some((className) => className.startsWith(prefix))
    );
  }

  function detectFrameworks() {
    const frameworks = [];
    const hasVueScopedAttr = Array.from(document.querySelectorAll("*")).some((el) =>
      Array.from(el.attributes || []).some((attr) => attr.name.startsWith("data-v-"))
    );

    if (
      window.__REACT_DEVTOOLS_GLOBAL_HOOK__ ||
      document.querySelector("[data-reactroot], [data-reactid]") ||
      hasScriptMatch(/react/i)
    ) {
      frameworks.push("React");
    }

    if (
      window.__NEXT_DATA__ ||
      hasScriptMatch(/_next\/|next(\.min)?\.js/i) ||
      document.querySelector("#__next")
    ) {
      frameworks.push("Next.js");
    }

    if (
      window.__VUE__ ||
      window.__VUE_DEVTOOLS_GLOBAL_HOOK__ ||
      hasVueScopedAttr ||
      hasScriptMatch(/vue/i)
    ) {
      frameworks.push("Vue");
    }

    if (window.__NUXT__ || hasScriptMatch(/nuxt/i) || document.querySelector("#__nuxt")) {
      frameworks.push("Nuxt");
    }

    if (
      window.ng ||
      document.querySelector("[ng-version]") ||
      hasScriptMatch(/angular/i)
    ) {
      frameworks.push("Angular");
    }

    if (hasClassPrefix("svelte-") || hasScriptMatch(/svelte/i)) {
      frameworks.push("Svelte");
    }

    if (window.___gatsby || hasScriptMatch(/gatsby/i)) {
      frameworks.push("Gatsby");
    }

    return frameworks;
  }

  function detectLibraries() {
    const libraries = [];

    if (window.jQuery || window.$) {
      libraries.push("jQuery");
    }

    if (window.gsap) {
      libraries.push("GSAP");
    }

    if (window.L) {
      libraries.push("Leaflet");
    }

    if (window._) {
      libraries.push("Lodash/Underscore");
    }

    if (window.axios) {
      libraries.push("Axios");
    }

    if (
      window.THREE ||
      hasScriptMatch(/(^|\/)three(\.min)?\.js|threejs|cdn\.jsdelivr.*three|unpkg.*three/i)
    ) {
      libraries.push("Three.js");
    }

    if (
      hasScriptMatch(/react-three|@react-three|r3f|fiber/i) ||
      document.querySelector("canvas[data-engine*='three'], canvas[class*='r3f']")
    ) {
      libraries.push("React Three Fiber");
    }

    if (window.BABYLON || hasScriptMatch(/babylon/i)) {
      libraries.push("Babylon.js");
    }

    if (window.pc || hasScriptMatch(/playcanvas/i)) {
      libraries.push("PlayCanvas");
    }

    if (window.PIXI || hasScriptMatch(/pixi/i)) {
      libraries.push("PixiJS");
    }

    if (hasScriptMatch(/ogl/i)) {
      libraries.push("OGL");
    }

    if (hasScriptMatch(/spline/i)) {
      libraries.push("Spline");
    }

    if (
      hasScriptMatch(/tailwind/i) ||
      Array.from(document.styleSheets).some((sheet) => {
        try {
          return Array.from(sheet.cssRules || []).some((rule) =>
            rule.cssText.includes("--tw-")
          );
        } catch (_error) {
          return false;
        }
      })
    ) {
      libraries.push("Tailwind CSS");
    }

    return Array.from(new Set(libraries));
  }

  function detectRenderingSignals() {
    const canvases = Array.from(document.querySelectorAll("canvas"));
    const visibleCanvases = canvases.filter((canvas) => {
      const rect = canvas.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    });

    const likelyWebglCanvasCount = visibleCanvases.filter((canvas) => {
      const className = typeof canvas.className === "string" ? canvas.className : "";
      const hintText = [
        canvas.id || "",
        className,
        canvas.getAttribute("data-engine") || "",
        canvas.getAttribute("aria-label") || ""
      ]
        .join(" ")
        .toLowerCase();
      return /webgl|three|r3f|babylon|shader|particle|spline|ogl/.test(hintText);
    }).length;

    const inlineScriptText = Array.from(document.querySelectorAll("script:not([src])"))
      .slice(0, 30)
      .map((script) => script.textContent || "")
      .join("\n");

    return {
      canvasCount: canvases.length,
      visibleCanvasCount: visibleCanvases.length,
      likelyWebglCanvasCount,
      scriptSignals: {
        three: hasScriptMatch(/three|@react-three|r3f|fiber/i),
        babylon: hasScriptMatch(/babylon/i),
        playcanvas: hasScriptMatch(/playcanvas/i),
        pixi: hasScriptMatch(/pixi/i),
        spline: hasScriptMatch(/spline/i)
      },
      globalSignals: {
        THREE: Boolean(window.THREE),
        BABYLON: Boolean(window.BABYLON),
        PIXI: Boolean(window.PIXI),
        playcanvas: Boolean(window.pc)
      },
      animationSignals: {
        hasRequestAnimationFrame: typeof window.requestAnimationFrame === "function",
        requestAnimationFrameMentions: (
          inlineScriptText.match(/requestAnimationFrame|cancelAnimationFrame|raf\(/gi) || []
        ).length
      }
    };
  }

  function detectMetaSignals() {
    const generator = document.querySelector("meta[name='generator']")?.content || null;
    const scriptSources = getScriptSources().slice(0, 40);

    return {
      generator,
      scriptSources
    };
  }

  function detectTechStack() {
    return {
      frameworks: detectFrameworks(),
      libraries: detectLibraries(),
      metaSignals: detectMetaSignals(),
      renderingSignals: detectRenderingSignals()
    };
  }

  window.UIIntelligenceTechDetector = {
    detectTechStack
  };
})();
