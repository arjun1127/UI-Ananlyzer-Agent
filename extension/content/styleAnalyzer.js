(function initStyleAnalyzer() {
  const MAX_NODES = 250;

  function normalizeFontFamily(fontFamily) {
    if (!fontFamily) {
      return "unknown";
    }
    return fontFamily
      .split(",")[0]
      .replace(/['"]/g, "")
      .trim()
      .toLowerCase();
  }

  function normalizeHex(hex) {
    if (!hex) {
      return null;
    }
    if (hex.length === 4) {
      return `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`.toLowerCase();
    }
    return hex.toLowerCase();
  }

  function rgbaToHex(color) {
    if (!color || color === "transparent" || color === "rgba(0, 0, 0, 0)") {
      return null;
    }

    if (color.startsWith("#")) {
      return normalizeHex(color);
    }

    const matches = color.match(/rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
    if (!matches) {
      return null;
    }

    const rgb = matches
      .slice(1, 4)
      .map((value) => Number(value).toString(16).padStart(2, "0"))
      .join("");
    return `#${rgb}`;
  }

  function getVisibleNodes() {
    if (!document.body) {
      return [];
    }

    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_ELEMENT);
    const nodes = [];
    while (nodes.length < MAX_NODES && walker.nextNode()) {
      const node = walker.currentNode;
      const rect = node.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        nodes.push(node);
      }
    }
    return nodes;
  }

  function buildTopList(map, limit) {
    return Array.from(map.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit)
      .map(([value, count]) => ({ value, count }));
  }

  function analyzeStyles() {
    const visibleNodes = getVisibleNodes();
    const fontMap = new Map();
    const colorMap = new Map();
    const fontSizes = [];
    const displayMap = new Map();
    const radiusMap = new Map();
    let gradientCount = 0;

    visibleNodes.forEach((node) => {
      const styles = getComputedStyle(node);

      const fontFamily = normalizeFontFamily(styles.fontFamily);
      fontMap.set(fontFamily, (fontMap.get(fontFamily) || 0) + 1);

      const fontSize = Number.parseFloat(styles.fontSize);
      if (!Number.isNaN(fontSize)) {
        fontSizes.push(fontSize);
      }

      const display = styles.display || "unknown";
      displayMap.set(display, (displayMap.get(display) || 0) + 1);

      const radius = styles.borderRadius || "0px";
      radiusMap.set(radius, (radiusMap.get(radius) || 0) + 1);

      const textColor = rgbaToHex(styles.color);
      const backgroundColor = rgbaToHex(styles.backgroundColor);
      const borderColor = rgbaToHex(styles.borderColor);

      [textColor, backgroundColor, borderColor]
        .filter(Boolean)
        .forEach((color) => colorMap.set(color, (colorMap.get(color) || 0) + 1));

      if ((styles.backgroundImage || "").includes("gradient")) {
        gradientCount += 1;
      }
    });

    const minFontSize = fontSizes.length ? Math.min(...fontSizes) : null;
    const maxFontSize = fontSizes.length ? Math.max(...fontSizes) : null;

    return {
      sampleSize: visibleNodes.length,
      colorPalette: buildTopList(colorMap, 10).map((entry) => ({
        hex: entry.value,
        count: entry.count
      })),
      typography: {
        topFonts: buildTopList(fontMap, 8).map((entry) => ({
          font: entry.value,
          count: entry.count
        })),
        fontSizeRange: {
          min: minFontSize,
          max: maxFontSize
        }
      },
      layout: {
        displayDistribution: buildTopList(displayMap, 8).map((entry) => ({
          display: entry.value,
          count: entry.count
        })),
        borderRadiusDistribution: buildTopList(radiusMap, 6).map((entry) => ({
          radius: entry.value,
          count: entry.count
        })),
        gradientBackgroundElements: gradientCount
      }
    };
  }

  window.UIIntelligenceStyleAnalyzer = {
    analyzeStyles
  };
})();
