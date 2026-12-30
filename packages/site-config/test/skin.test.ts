import { describe, expect, it } from "vitest";
import {
  contrastRatio,
  luminance,
  skinContrastPairs,
  skinFromBrandColors,
  skinToCss,
  type BrandSkin,
} from "../src/skin.js";

const dualSkin: BrandSkin = {
  id: "dual-demo",
  light: {
    bg: "#F5F7FA",
    surface: "#FFFFFF",
    surface2: "#EEF2F7",
    border: "#D5DDE8",
    text: "#0F172A",
    textMuted: "#475569",
    accent: "#3730A3",
    accentFill: "#312E81",
    onAccent: "#FFFFFF",
    accentText: "#312E81",
    ok: "#047857",
    okText: "#065F46",
    warn: "#B45309",
    warnText: "#92400E",
    bad: "#B91C1C",
    badText: "#991B1B",
    washAccent: "#EEF2FF",
    washOk: "#ECFDF5",
    washBad: "#FEF2F2",
    washWarn: "#FFFBEB",
    trace: "#3730A3",
    band: "#1E1B4B",
    onBand: "#F8FAFC",
    shadowCard: "0 1px 3px rgba(15,23,42,.08)",
  },
  dark: {
    bg: "#0B1120",
    surface: "#111827",
    surface2: "#1F2937",
    border: "#334155",
    text: "#F8FAFC",
    textMuted: "#CBD5E1",
    accent: "#818CF8",
    accentFill: "#818CF8",
    onAccent: "#0B1120",
    accentText: "#A5B4FC",
    ok: "#34D399",
    okText: "#6EE7B7",
    warn: "#FBBF24",
    warnText: "#FDE68A",
    bad: "#F87171",
    badText: "#FCA5A5",
    washAccent: "#1E1B4B",
    washOk: "#064E3B",
    washBad: "#7F1D1D",
    washWarn: "#78350F",
    trace: "#818CF8",
    band: "#1E293B",
    onBand: "#F8FAFC",
    shadowCard: "0 2px 6px rgba(0,0,0,.45)",
  },
  radiusCard: "10px",
  radiusButton: "8px",
  radiusChip: "999px",
  fontBody: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
  fontDisplay: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
  fontMono: 'ui-monospace, "SF Mono", Menlo, monospace',
};

const darkOnlySkin: BrandSkin = {
  ...dualSkin,
  id: "dark-only-demo",
  light: dualSkin.dark!,
  dark: undefined,
  darkOnly: true,
};

describe("WCAG contrast calculations", () => {
  it("computes luminance bounds for black and white", () => {
    expect(luminance("#000000")).toBeCloseTo(0, 5);
    expect(luminance("#FFFFFF")).toBeCloseTo(1, 5);
    expect(contrastRatio("#000000", "#FFFFFF")).toBeCloseTo(21, 2);
  });

  it("verifies dual-theme demo skin passes WCAG 2.2 AA in light and dark", () => {
    for (const palette of [dualSkin.light, dualSkin.dark!]) {
      for (const pair of skinContrastPairs(palette)) {
        const ratio = contrastRatio(pair.fg, pair.bg);
        expect(
          ratio,
          `${pair.name}: ${pair.fg} on ${pair.bg} (${ratio.toFixed(2)}:1)`,
        ).toBeGreaterThanOrEqual(pair.min);
      }
    }
  });
});

describe("skinToCss", () => {
  it("emits light under :root and dark under prefers-color-scheme + data-theme", () => {
    const css = skinToCss(dualSkin);
    expect(css).toContain(":root{--bg:#F5F7FA;");
    expect(css).toContain("color-scheme:light dark;");
    expect(css).toContain(
      '@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){--bg:#0B1120;',
    );
    expect(css).toContain(':root[data-theme="dark"]{--bg:#0B1120;');
  });

  it("emits a single dark block and no media query for dark-only skins", () => {
    const css = skinToCss(darkOnlySkin);
    expect(css).toContain(":root{--bg:#0B1120;");
    expect(css).toContain("color-scheme:dark;");
    expect(css).not.toContain("prefers-color-scheme");
  });

  it("emits light-only CSS and passes contrast checks for skinFromBrandColors", () => {
    const skin = skinFromBrandColors("demo", {
      primary: "#1e3a8a",
      primaryDark: "#172554",
      primaryText: "#1e3a8a",
    });
    const css = skinToCss(skin);
    expect(css).toContain("color-scheme:light;");
    expect(css).not.toContain("prefers-color-scheme");

    for (const pair of skinContrastPairs(skin.light)) {
      expect(contrastRatio(pair.fg, pair.bg), pair.name).toBeGreaterThanOrEqual(
        pair.min,
      );
    }
  });
});
