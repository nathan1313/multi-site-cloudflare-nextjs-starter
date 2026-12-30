/**
 * Per-site brand skin: the single source of truth for a site's colours,
 * radii, and typography tokens.
 *
 * `skinToCss()` compiles a `BrandSkin` object into CSS custom properties
 * (`--bg`, `--accent`, ...) that sites inject in their root layout.
 * `skinContrastPairs()` and `contrastRatio()` allow unit tests to fail
 * the build whenever any foreground/background pair drops below WCAG 2.2 AA.
 */

export interface SkinPalette {
  bg: string;
  surface: string;
  surface2: string;
  border: string;
  text: string;
  textMuted: string;
  /** Graphics, rules, focus ring (3:1 against bg). */
  accent: string;
  /** Primary button fill. */
  accentFill: string;
  /** Text on accentFill. */
  onAccent: string;
  /** Accent used as small text or links on bg and surface. */
  accentText: string;
  ok: string;
  okText: string;
  warn: string;
  warnText: string;
  bad: string;
  badText: string;
  washAccent: string;
  washOk: string;
  washBad: string;
  washWarn: string;
  /** Decorative graphic colour. */
  trace: string;
  /** Hero / band background and its text. */
  band: string;
  onBand: string;
  shadowCard: string;
}

export interface BrandSkin {
  id: string;
  light: SkinPalette;
  /** Omit for a light-only site. */
  dark?: SkinPalette;
  /** Dark-only site: `light` holds the single (dark) palette; no theme toggle. */
  darkOnly?: boolean;
  radiusCard: string;
  radiusButton: string;
  radiusChip: string;
  fontBody: string;
  fontDisplay: string;
  fontMono: string;
  /** Gutter in px (mobile). */
  gutter?: number;
  /** Used by the layout for `<meta name="theme-color">`. */
  themeColor?: { light: string; dark?: string };
}

const KEY_MAP: Record<keyof SkinPalette, string> = {
  bg: "--bg",
  surface: "--surface",
  surface2: "--surface-2",
  border: "--border",
  text: "--text",
  textMuted: "--text-muted",
  accent: "--accent",
  accentFill: "--accent-fill",
  onAccent: "--on-accent",
  accentText: "--accent-text",
  ok: "--ok",
  okText: "--ok-text",
  warn: "--warn",
  warnText: "--warn-text",
  bad: "--bad",
  badText: "--bad-text",
  washAccent: "--wash-accent",
  washOk: "--wash-ok",
  washBad: "--wash-bad",
  washWarn: "--wash-warn",
  trace: "--trace",
  band: "--band",
  onBand: "--on-band",
  shadowCard: "--shadow-card",
};

function decls(p: SkinPalette): string {
  return (Object.keys(KEY_MAP) as Array<keyof SkinPalette>)
    .map((k) => `${KEY_MAP[k]}:${p[k]};`)
    .join("");
}

/**
 * Emit CSS custom properties for a skin.
 * - Dual theme: light under `:root`; dark under `@media (prefers-color-scheme:dark)`
 *   (unless overridden via `data-theme="light"`) and under `:root[data-theme="dark"]`.
 * - Light-only: emits no dark block and pins `color-scheme: light`.
 * - Dark-only: emits one dark `:root` block and pins `color-scheme: dark`.
 */
export function skinToCss(skin: BrandSkin): string {
  const shape =
    `--radius-card:${skin.radiusCard};--radius-button:${skin.radiusButton};--radius-chip:${skin.radiusChip};` +
    `--font-body:${skin.fontBody};--font-display:${skin.fontDisplay};--font-mono:${skin.fontMono};` +
    `--gutter:${skin.gutter ?? 16}px;`;
  if (skin.darkOnly) {
    return `:root{${decls(skin.light)}${shape}color-scheme:dark;}`;
  }
  let css = `:root{${decls(skin.light)}${shape}color-scheme:${skin.dark ? "light dark" : "light"};}`;
  if (skin.dark) {
    const d = decls(skin.dark);
    css += `@media (prefers-color-scheme:dark){:root:not([data-theme="light"]){${d}color-scheme:dark;}}`;
    css += `:root[data-theme="dark"]{${d}color-scheme:dark;}`;
    css += `:root[data-theme="light"]{color-scheme:light;}`;
  }
  return css;
}

/** Colour pairs that must pass WCAG 2.2 AA (4.5:1 text, 3:1 graphics). */
export function skinContrastPairs(
  p: SkinPalette,
): Array<{ name: string; fg: string; bg: string; min: number }> {
  const text = 4.5;
  const gfx = 3;
  return [
    { name: "text on bg", fg: p.text, bg: p.bg, min: text },
    { name: "text on surface", fg: p.text, bg: p.surface, min: text },
    { name: "text on surface2", fg: p.text, bg: p.surface2, min: text },
    { name: "muted on bg", fg: p.textMuted, bg: p.bg, min: text },
    { name: "muted on surface", fg: p.textMuted, bg: p.surface, min: text },
    { name: "accentText on bg", fg: p.accentText, bg: p.bg, min: text },
    { name: "accentText on surface", fg: p.accentText, bg: p.surface, min: text },
    { name: "accentText on washAccent", fg: p.accentText, bg: p.washAccent, min: text },
    { name: "onAccent on accentFill", fg: p.onAccent, bg: p.accentFill, min: text },
    { name: "onBand on band", fg: p.onBand, bg: p.band, min: text },
    { name: "okText on washOk", fg: p.okText, bg: p.washOk, min: text },
    { name: "okText on surface", fg: p.okText, bg: p.surface, min: text },
    { name: "badText on washBad", fg: p.badText, bg: p.washBad, min: text },
    { name: "badText on surface", fg: p.badText, bg: p.surface, min: text },
    { name: "warnText on washWarn", fg: p.warnText, bg: p.washWarn, min: text },
    { name: "text on washWarn", fg: p.text, bg: p.washWarn, min: text },
    { name: "text on washOk", fg: p.text, bg: p.washOk, min: text },
    { name: "text on washBad", fg: p.text, bg: p.washBad, min: text },
    { name: "accent ring on bg", fg: p.accent, bg: p.bg, min: gfx },
    { name: "accentFill vs bg", fg: p.accentFill, bg: p.bg, min: gfx },
  ];
}

function channel(v: number): number {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

/** WCAG 2.x relative luminance for a 6-digit hex colour. */
export function luminance(hex: string): number {
  const h = hex.replace("#", "");
  const n = parseInt(h, 16);
  return (
    0.2126 * channel((n >> 16) & 255) +
    0.7152 * channel((n >> 8) & 255) +
    0.0722 * channel(n & 255)
  );
}

/** WCAG 2.x contrast ratio between two 6-digit hex colours (1..21). */
export function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

function mix(hex: string, into: string, amount: number): string {
  const a = parseInt(hex.slice(1), 16);
  const b = parseInt(into.slice(1), 16);
  const f = (s: number) =>
    Math.round(((a >> s) & 255) * (1 - amount) + ((b >> s) & 255) * amount);
  return `#${[16, 8, 0].map((s) => f(s).toString(16).padStart(2, "0")).join("")}`;
}

/**
 * Derive a sensible light-only `BrandSkin` from a site's minimal primary
 * brand colours — useful when bootstrapping a new site before designing
 * a bespoke dark palette.
 */
export function skinFromBrandColors(
  id: string,
  colors: { primary: string; primaryDark: string; primaryText?: string },
): BrandSkin {
  const accentText = colors.primaryText ?? colors.primary;
  return {
    id,
    light: {
      bg: "#ffffff",
      surface: "#ffffff",
      surface2: "#f8fafc",
      border: "#e2e8f0",
      text: "#0f172a",
      textMuted: "#475569",
      accent: colors.primary,
      accentFill: colors.primaryDark,
      onAccent: "#ffffff",
      accentText,
      ok: "#059669",
      okText: "#047857",
      warn: "#d97706",
      warnText: "#92400e",
      bad: "#dc2626",
      badText: "#b91c1c",
      washAccent: mix(colors.primary, "#ffffff", 0.92),
      washOk: "#ecfdf5",
      washBad: "#fef2f2",
      washWarn: "#fffbeb",
      trace: colors.primary,
      band: colors.primaryDark,
      onBand: "#ffffff",
      shadowCard: "0 1px 2px rgba(15,23,42,.08)",
    },
    radiusCard: "8px",
    radiusButton: "8px",
    radiusChip: "999px",
    fontBody: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    fontDisplay: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
    fontMono: 'ui-monospace, "SF Mono", Menlo, Consolas, monospace',
  };
}
