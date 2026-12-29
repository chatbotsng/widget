/**
 * Safe URL validation and `/embed` path normalization using the standard URL API.
 *
 * Rules:
 * - Rejects non-string, empty, or malformed URLs.
 * - Rejects unsafe schemes (javascript:, data:, vbscript:, file:, ftp:, etc.).
 * - Rejects URLs containing embedded userinfo credentials.
 * - Requires HTTPS for all non-loopback hosts (HTTP allowed only for localhost / 127.0.0.1 / [::1]).
 * - Appends `/embed` cleanly without duplicating an existing trailing `/embed`.
 * - Preserves query parameters.
 */

export interface NormalizedEmbedUrl {
  /** Normalized public base URL supplied by developer (without trailing slash). */
  baseUrl: string;
  /** Safe iframe URL ending with `/embed` (with query parameters preserved). */
  embedUrl: string;
  /** Origin of the chatbot (used for strict postMessage origin verification). */
  origin: string;
}

const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]", "::1"]);

export function isLoopbackHostname(hostname: string): boolean {
  return LOOPBACK_HOSTS.has(hostname.toLowerCase());
}

/**
 * Validates the developer-supplied chatbot URL and constructs the `/embed` URL.
 * Throws a descriptive `Error` when the URL is invalid or unsafe.
 */
export function buildEmbedUrl(rawUrl: string): NormalizedEmbedUrl {
  if (typeof rawUrl !== "string") {
    throw new Error("ChatbotNg: `url` must be a non-empty string.");
  }

  const trimmed = rawUrl.trim();
  if (!trimmed) {
    throw new Error("ChatbotNg: `url` is required.");
  }

  // Reject control characters and whitespace inside URLs
  if (/[\u0000-\u001F\u007F\s]/.test(trimmed)) {
    throw new Error("ChatbotNg: `url` contains invalid characters.");
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error(`ChatbotNg: invalid chatbot URL "${trimmed}".`);
  }

  const protocol = parsed.protocol.toLowerCase();
  if (protocol !== "https:" && protocol !== "http:") {
    throw new Error(
      `ChatbotNg: unsupported URL scheme "${protocol}". Only HTTPS is allowed.`
    );
  }

  if (parsed.username || parsed.password) {
    throw new Error("ChatbotNg: `url` must not contain embedded credentials.");
  }

  if (protocol === "http:" && !isLoopbackHostname(parsed.hostname)) {
    throw new Error(
      `ChatbotNg: HTTPS is required for "${parsed.hostname}". HTTP is only permitted for localhost.`
    );
  }

  // Normalize pathname: collapse trailing slashes, append /embed once.
  const rawPath = parsed.pathname.replace(/\/+$/, "");
  let embedPath: string;
  let basePath: string;

  if (rawPath === "/embed" || rawPath.endsWith("/embed")) {
    embedPath = rawPath;
    basePath = rawPath.slice(0, -"/embed".length);
  } else {
    basePath = rawPath;
    embedPath = `${rawPath}/embed`;
  }

  const base = new URL(parsed.origin);
  base.pathname = basePath || "/";
  base.search = parsed.search;
  base.hash = "";

  const embed = new URL(parsed.origin);
  embed.pathname = embedPath;
  embed.search = parsed.search;
  embed.hash = "";

  const baseUrlString =
    base.pathname === "/" && !base.search
      ? base.origin
      : `${base.origin}${base.pathname === "/" ? "" : base.pathname}${base.search}`;

  return {
    baseUrl: baseUrlString,
    embedUrl: embed.toString(),
    origin: embed.origin,
  };
}
