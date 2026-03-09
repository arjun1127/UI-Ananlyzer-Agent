(function initDomAnalyzer() {
  const MAX_TEXT = 120;
  const CANVAS_SAMPLE_LIMIT = 8;
  const CONTEXT_PROBE_LIMIT = 2;

  function truncate(text, maxLen = MAX_TEXT) {
    if (!text) {
      return "";
    }
    const compact = text.replace(/\s+/g, " ").trim();
    return compact.length > maxLen ? `${compact.slice(0, maxLen)}...` : compact;
  }

  function getElementSnapshot(element) {
    const rect = element.getBoundingClientRect();
    return {
      tag: element.tagName.toLowerCase(),
      id: element.id || null,
      classes: Array.from(element.classList).slice(0, 6),
      role: element.getAttribute("role"),
      text: truncate(element.textContent),
      ariaLabel: element.getAttribute("aria-label"),
      rect: {
        x: Math.round(rect.x),
        y: Math.round(rect.y),
        width: Math.round(rect.width),
        height: Math.round(rect.height)
      }
    };
  }

  function collectElements(selector, limit) {
    return Array.from(document.querySelectorAll(selector))
      .slice(0, limit)
      .map(getElementSnapshot);
  }

  function getLinkStats() {
    const links = Array.from(document.querySelectorAll("a[href]"));
    const currentOrigin = location.origin;

    let internal = 0;
    let external = 0;

    links.forEach((link) => {
      try {
        const href = new URL(link.href, location.href);
        if (href.origin === currentOrigin) {
          internal += 1;
        } else {
          external += 1;
        }
      } catch (_error) {
        internal += 1;
      }
    });

    return {
      total: links.length,
      internal,
      external
    };
  }

  function getViewport() {
    return {
      width: window.innerWidth,
      height: window.innerHeight,
      scrollHeight: Math.max(
        document.body?.scrollHeight || 0,
        document.documentElement?.scrollHeight || 0
      )
    };
  }

  function detectThreeDSignals() {
    const canvases = Array.from(document.querySelectorAll("canvas"));
    const viewportArea = Math.max(window.innerWidth * window.innerHeight, 1);
    const visibleCanvases = canvases.filter((canvas) => {
      const rect = canvas.getBoundingClientRect();
      return rect.width > 0 && rect.height > 0;
    });

    let webglContextCount = 0;
    let webgl2ContextCount = 0;
    let likelyWebglCanvasCount = 0;

    const samples = visibleCanvases.slice(0, CANVAS_SAMPLE_LIMIT).map((canvas, index) => {
      const rect = canvas.getBoundingClientRect();
      const className = typeof canvas.className === "string" ? canvas.className : "";
      const engineHintText = [
        canvas.id || "",
        className,
        canvas.getAttribute("data-engine") || "",
        canvas.getAttribute("aria-label") || ""
      ]
        .join(" ")
        .toLowerCase();

      const hasEngineHint = /webgl|three|r3f|fiber|babylon|ogl|shader|spline|particle/.test(
        engineHintText
      );
      let hasWebglContext = false;
      let hasWebgl2Context = false;

      if (index < CONTEXT_PROBE_LIMIT) {
        try {
          hasWebgl2Context = Boolean(canvas.getContext("webgl2"));
        } catch (_error) {
          hasWebgl2Context = false;
        }
        try {
          hasWebglContext = Boolean(
            canvas.getContext("webgl") || canvas.getContext("experimental-webgl")
          );
        } catch (_error) {
          hasWebglContext = false;
        }
      }

      if (hasWebglContext) {
        webglContextCount += 1;
      }
      if (hasWebgl2Context) {
        webgl2ContextCount += 1;
      }

      const areaRatio = Number(((rect.width * rect.height) / viewportArea).toFixed(4));
      const isLikelyWebglCanvas =
        hasEngineHint || hasWebglContext || hasWebgl2Context || areaRatio > 0.25;

      if (isLikelyWebglCanvas) {
        likelyWebglCanvasCount += 1;
      }

      return {
        id: canvas.id || null,
        classes: className
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 4),
        width: Math.round(rect.width),
        height: Math.round(rect.height),
        areaRatio,
        hasWebglContext,
        hasWebgl2Context,
        hasEngineHint,
        likelyWebglCanvas: isLikelyWebglCanvas
      };
    });

    const inlineScripts = Array.from(document.querySelectorAll("script:not([src])"))
      .slice(0, 40)
      .map((script) => script.textContent || "")
      .join("\n");
    const requestAnimationFrameMentions = (
      inlineScripts.match(/requestAnimationFrame|cancelAnimationFrame|raf\(/gi) || []
    ).length;

    const movingClassHints = Array.from(document.querySelectorAll("[class]")).filter((node) => {
      const className = typeof node.className === "string" ? node.className.toLowerCase() : "";
      return /rotate|spin|parallax|orbit|floating|scroll/.test(className);
    }).length;

    const fullViewportCanvas = samples.some((sample) => sample.areaRatio >= 0.45);

    return {
      canvas: {
        totalCanvasCount: canvases.length,
        visibleCanvasCount: visibleCanvases.length,
        likelyWebglCanvasCount,
        webglContextCount,
        webgl2ContextCount,
        hasFullViewportCanvas: fullViewportCanvas,
        samples
      },
      animationHints: {
        requestAnimationFrameMentions,
        movingClassHints
      }
    };
  }

  function analyzeDOM() {
    return {
      page: {
        url: location.href,
        origin: location.origin,
        title: document.title,
        lang: document.documentElement.lang || null
      },
      viewport: getViewport(),
      structure: {
        landmarks: {
          header: document.querySelectorAll("header").length,
          nav: document.querySelectorAll("nav").length,
          main: document.querySelectorAll("main").length,
          aside: document.querySelectorAll("aside").length,
          footer: document.querySelectorAll("footer").length,
          section: document.querySelectorAll("section").length
        },
        forms: {
          forms: document.querySelectorAll("form").length,
          inputs: document.querySelectorAll("input").length,
          buttons: document.querySelectorAll("button, input[type='button'], input[type='submit']").length
        },
        media: {
          images: document.querySelectorAll("img").length,
          videos: document.querySelectorAll("video").length
        },
        links: getLinkStats()
      },
      headings: Array.from(document.querySelectorAll("h1, h2, h3"))
        .slice(0, 20)
        .map((el) => ({
          level: el.tagName.toLowerCase(),
          text: truncate(el.textContent)
        })),
      interactiveElements: collectElements(
        "button, a, input, select, textarea, [role='button']",
        40
      ),
      keySections: collectElements("header, nav, main, section, article, footer", 25),
      threeDSignals: detectThreeDSignals()
    };
  }

  window.UIIntelligenceDomAnalyzer = {
    analyzeDOM
  };
})();
