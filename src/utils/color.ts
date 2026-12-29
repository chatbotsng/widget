/**
 * Safe CSS color validation and contrast calculation.
 * Prevents CSS injection through untrusted color values.
 */

const HEX_COLOR_RE = /^#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})$/;
const RGB_COLOR_RE = /^rgba?\(\s*\d{1,3}(?:\.\d+)?\s*,\s*\d{1,3}(?:\.\d+)?\s*,\s*\d{1,3}(?:\.\d+)?(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/;
const HSL_COLOR_RE = /^hsla?\(\s*\d{1,3}(?:\.\d+)?(?:deg)?\s*,\s*\d{1,3}(?:\.\d+)?%\s*,\s*\d{1,3}(?:\.\d+)?%(?:\s*,\s*(?:0|1|0?\.\d+))?\s*\)$/;

export function isValidCssColor(value: string): boolean {
  const trimmed = value.trim();
  return (
    HEX_COLOR_RE.test(trimmed) ||
    RGB_COLOR_RE.test(trimmed) ||
    HSL_COLOR_RE.test(trimmed)
  );
}

function parseHexToRgb(hex: string): [number, number, number] | null {
  const raw = hex.slice(1);
  if (raw.length === 3 || raw.length === 4) {
    const r = parseInt((raw[0] ?? "0") + (raw[0] ?? "0"), 16);
    const g = parseInt((raw[1] ?? "0") + (raw[1] ?? "0"), 16);
    const b = parseInt((raw[2] ?? "0") + (raw[2] ?? "0"), 16);
    return [r, g, b];
  }
  if (raw.length === 6 || raw.length === 8) {
    const r = parseInt(raw.slice(0, 2), 16);
    const g = parseInt(raw.slice(2, 4), 16);
    const b = parseInt(raw.slice(4, 6), 16);
    return [r, g, b];
  }
  return null;
}

function parseRgbFunc(value: string): [number, number, number] | null {
  const match = value.match(
    /^rgba?\(\s*(\d{1,3}(?:\.\d+)?)\s*,\s*(\d{1,3}(?:\.\d+)?)\s*,\s*(\d{1,3}(?:\.\d+)?)/
  );
  if (!match) return null;
  return [
    Math.min(255, Math.max(0, Number(match[1]))),
    Math.min(255, Math.max(0, Number(match[2]))),
    Math.min(255, Math.max(0, Number(match[3]))),
  ];
}

function linearizeChannel(channel: number): number {
  const srgb = channel / 255;
  return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
}

/**
 * Picks high-contrast foreground icon color (#FFFFFF or #111827) for a given background.
 */
export function getContrastColor(backgroundColor: string): string {
  const trimmed = backgroundColor.trim();
  let rgb: [number, number, number] | null = null;

  if (trimmed.startsWith("#")) {
    rgb = parseHexToRgb(trimmed);
  } else if (trimmed.startsWith("rgb")) {
    rgb = parseRgbFunc(trimmed);
  }

  if (!rgb) return "#FFFFFF";

  const luminance =
    0.2126 * linearizeChannel(rgb[0]) +
    0.7152 * linearizeChannel(rgb[1]) +
    0.0722 * linearizeChannel(rgb[2]);

  return luminance > 0.52 ? "#111827" : "#FFFFFF";
}

/**
 * Creates a safe dark/light hover variant for CSS custom properties.
 */
export function resolvePrimaryColor(color: string, fallback: string): string {
  const trimmed = color.trim();
  return isValidCssColor(trimmed) ? trimmed : fallback;
}
