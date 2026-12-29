import { getContrastColor, isValidCssColor } from "../utils/color";
import { createInstanceId } from "../utils/id";
import { buildEmbedUrl } from "../utils/url";
import type {
  ChatbotNgOptions,
  ChatbotNgUpdateOptions,
  LauncherIcon,
  LauncherSize,
  ResolvedConfig,
  WidgetPosition,
  WidgetTheme,
} from "./types";

const VALID_POSITIONS = new Set<WidgetPosition>(["bottom-right", "bottom-left"]);
const VALID_THEMES = new Set<WidgetTheme>(["light", "dark", "system"]);
const VALID_ICONS = new Set<LauncherIcon>([
  "chat",
  "message",
  "sparkle",
  "support",
  "help",
]);
const VALID_SIZES = new Set<LauncherSize>(["small", "medium", "large"]);

export const DEFAULT_CONFIG = {
  position: "bottom-right" as WidgetPosition,
  hideLauncher: false,
  ariaLabel: "chat",
  appearance: {
    theme: "light" as WidgetTheme,
    primaryColor: "#6D45E8",
    launcherIcon: "chat" as LauncherIcon,
    size: "medium" as LauncherSize,
    badge: false as number | boolean,
    zIndex: 2147483640,
    offset: {
      x: 20,
      y: 20,
    },
  },
  popup: {
    width: 400,
    height: 620,
    mobileFullScreen: true,
    mobileBreakpoint: 640,
    title: "Chat",
    subtitle: "",
    showHeader: true,
    borderRadius: 16,
  },
  behavior: {
    autoOpen: false,
    showGreeting: true,
    greetingMessage: "Hi there! How can we help you today?",
    rememberState: true,
    lazyLoad: true,
    closeOnEscape: true,
  },
} as const;

function clampNumber(
  value: unknown,
  fallback: number,
  min: number,
  max: number
): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.min(max, Math.max(min, Math.round(value)));
}

function resolveBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function resolveString(value: unknown, fallback: string, maxLength = 240): string {
  if (typeof value !== "string") return fallback;
  return value.trim().slice(0, maxLength);
}

function resolveBadge(value: unknown, fallback: number | boolean): number | boolean {
  if (typeof value === "boolean") return value;
  if (typeof value === "number" && Number.isFinite(value)) {
    const count = Math.floor(value);
    return count > 0 ? Math.min(999, count) : 0;
  }
  return fallback;
}

function validatePosition(value: unknown, fallback: WidgetPosition): WidgetPosition {
  if (value === undefined) return fallback;
  if (typeof value !== "string" || !VALID_POSITIONS.has(value as WidgetPosition)) {
    throw new Error(
      `ChatbotNg: invalid position "${String(value)}". Expected "bottom-right" or "bottom-left".`
    );
  }
  return value as WidgetPosition;
}

function validateTheme(value: unknown, fallback: WidgetTheme): WidgetTheme {
  if (value === undefined) return fallback;
  if (typeof value !== "string" || !VALID_THEMES.has(value as WidgetTheme)) {
    throw new Error(
      `ChatbotNg: invalid theme "${String(value)}". Expected "light", "dark", or "system".`
    );
  }
  return value as WidgetTheme;
}

function validateIcon(value: unknown, fallback: LauncherIcon): LauncherIcon {
  if (value === undefined) return fallback;
  if (typeof value !== "string" || !VALID_ICONS.has(value as LauncherIcon)) {
    throw new Error(
      `ChatbotNg: invalid launcherIcon "${String(value)}". Expected one of: ${Array.from(VALID_ICONS).join(", ")}.`
    );
  }
  return value as LauncherIcon;
}

function validateSize(value: unknown, fallback: LauncherSize): LauncherSize {
  if (value === undefined) return fallback;
  if (typeof value !== "string" || !VALID_SIZES.has(value as LauncherSize)) {
    throw new Error(
      `ChatbotNg: invalid size "${String(value)}". Expected "small", "medium", or "large".`
    );
  }
  return value as LauncherSize;
}

function validateColor(value: unknown, fallback: string, label: string): string {
  if (value === undefined) return fallback;
  if (typeof value !== "string" || !isValidCssColor(value)) {
    throw new Error(`ChatbotNg: invalid ${label} "${String(value)}".`);
  }
  return value.trim();
}

/**
 * Validates and resolves initial configuration into a fresh independent object.
 * Mutating the input object afterward has no effect on the widget instance.
 */
export function resolveConfig(options: ChatbotNgOptions): ResolvedConfig {
  if (!options || typeof options !== "object" || Array.isArray(options)) {
    throw new Error("ChatbotNg: configuration object is required.");
  }

  const normalizedUrl = buildEmbedUrl(options.url);
  const id = createInstanceId(options.id, normalizedUrl.embedUrl);

  const appearanceIn = options.appearance ?? {};
  const popupIn = options.popup ?? {};
  const behaviorIn = options.behavior ?? {};

  const primaryColor = validateColor(
    appearanceIn.primaryColor,
    DEFAULT_CONFIG.appearance.primaryColor,
    "appearance.primaryColor"
  );
  const iconColor =
    appearanceIn.iconColor !== undefined
      ? validateColor(
          appearanceIn.iconColor,
          getContrastColor(primaryColor),
          "appearance.iconColor"
        )
      : getContrastColor(primaryColor);

  const theme = validateTheme(
    appearanceIn.theme !== undefined ? appearanceIn.theme : options.theme,
    DEFAULT_CONFIG.appearance.theme
  );

  return {
    url: normalizedUrl.baseUrl,
    embedUrl: normalizedUrl.embedUrl,
    origin: normalizedUrl.origin,
    id,
    position: validatePosition(options.position, DEFAULT_CONFIG.position),
    hideLauncher: resolveBoolean(options.hideLauncher, DEFAULT_CONFIG.hideLauncher),
    ariaLabel: resolveString(options.ariaLabel, DEFAULT_CONFIG.ariaLabel, 64) || "chat",
    appearance: {
      theme,
      primaryColor,
      iconColor,
      launcherIcon: validateIcon(
        appearanceIn.launcherIcon,
        DEFAULT_CONFIG.appearance.launcherIcon
      ),
      size: validateSize(appearanceIn.size, DEFAULT_CONFIG.appearance.size),
      badge: resolveBadge(appearanceIn.badge, DEFAULT_CONFIG.appearance.badge),
      zIndex: clampNumber(
        appearanceIn.zIndex,
        DEFAULT_CONFIG.appearance.zIndex,
        1,
        2147483647
      ),
      offset: {
        x: clampNumber(
          appearanceIn.offset?.x,
          DEFAULT_CONFIG.appearance.offset.x,
          0,
          200
        ),
        y: clampNumber(
          appearanceIn.offset?.y,
          DEFAULT_CONFIG.appearance.offset.y,
          0,
          200
        ),
      },
    },
    popup: {
      width: clampNumber(popupIn.width, DEFAULT_CONFIG.popup.width, 280, 960),
      height: clampNumber(popupIn.height, DEFAULT_CONFIG.popup.height, 320, 1080),
      mobileFullScreen: resolveBoolean(
        popupIn.mobileFullScreen,
        DEFAULT_CONFIG.popup.mobileFullScreen
      ),
      mobileBreakpoint: clampNumber(
        popupIn.mobileBreakpoint,
        DEFAULT_CONFIG.popup.mobileBreakpoint,
        320,
        1024
      ),
      title: resolveString(popupIn.title, DEFAULT_CONFIG.popup.title, 80) || "Chat",
      subtitle: resolveString(popupIn.subtitle, DEFAULT_CONFIG.popup.subtitle, 120),
      showHeader: resolveBoolean(popupIn.showHeader, DEFAULT_CONFIG.popup.showHeader),
      borderRadius: clampNumber(
        popupIn.borderRadius,
        DEFAULT_CONFIG.popup.borderRadius,
        0,
        40
      ),
    },
    behavior: {
      autoOpen: resolveBoolean(behaviorIn.autoOpen, DEFAULT_CONFIG.behavior.autoOpen),
      showGreeting: resolveBoolean(
        behaviorIn.showGreeting,
        DEFAULT_CONFIG.behavior.showGreeting
      ),
      greetingMessage: resolveString(
        behaviorIn.greetingMessage,
        DEFAULT_CONFIG.behavior.greetingMessage,
        240
      ),
      rememberState: resolveBoolean(
        behaviorIn.rememberState,
        DEFAULT_CONFIG.behavior.rememberState
      ),
      lazyLoad: resolveBoolean(behaviorIn.lazyLoad, DEFAULT_CONFIG.behavior.lazyLoad),
      closeOnEscape: resolveBoolean(
        behaviorIn.closeOnEscape,
        DEFAULT_CONFIG.behavior.closeOnEscape
      ),
    },
  };
}

/**
 * Merges a partial update onto an existing resolved configuration, returning
 * a brand-new validated `ResolvedConfig` without mutating the previous snapshot.
 */
export function mergeConfig(
  current: ResolvedConfig,
  patch: ChatbotNgUpdateOptions
): ResolvedConfig {
  if (!patch || typeof patch !== "object" || Array.isArray(patch)) {
    throw new Error("ChatbotNg: update configuration must be an object.");
  }

  const normalizedUrl =
    patch.url !== undefined
      ? buildEmbedUrl(patch.url)
      : {
          baseUrl: current.url,
          embedUrl: current.embedUrl,
          origin: current.origin,
        };

  const appearanceIn = patch.appearance ?? {};
  const popupIn = patch.popup ?? {};
  const behaviorIn = patch.behavior ?? {};

  const primaryColor =
    appearanceIn.primaryColor !== undefined
      ? validateColor(
          appearanceIn.primaryColor,
          current.appearance.primaryColor,
          "appearance.primaryColor"
        )
      : current.appearance.primaryColor;

  const iconColor =
    appearanceIn.iconColor !== undefined
      ? validateColor(
          appearanceIn.iconColor,
          current.appearance.iconColor,
          "appearance.iconColor"
        )
      : appearanceIn.primaryColor !== undefined
        ? getContrastColor(primaryColor)
        : current.appearance.iconColor;

  const nextTheme =
    appearanceIn.theme !== undefined
      ? appearanceIn.theme
      : patch.theme !== undefined
        ? patch.theme
        : undefined;

  return {
    url: normalizedUrl.baseUrl,
    embedUrl: normalizedUrl.embedUrl,
    origin: normalizedUrl.origin,
    id: current.id,
    position: validatePosition(patch.position, current.position),
    hideLauncher: resolveBoolean(patch.hideLauncher, current.hideLauncher),
    ariaLabel:
      patch.ariaLabel !== undefined
        ? resolveString(patch.ariaLabel, current.ariaLabel, 64) || "chat"
        : current.ariaLabel,
    appearance: {
      theme: validateTheme(nextTheme, current.appearance.theme),
      primaryColor,
      iconColor,
      launcherIcon: validateIcon(
        appearanceIn.launcherIcon,
        current.appearance.launcherIcon
      ),
      size: validateSize(appearanceIn.size, current.appearance.size),
      badge:
        appearanceIn.badge !== undefined
          ? resolveBadge(appearanceIn.badge, current.appearance.badge)
          : current.appearance.badge,
      zIndex: clampNumber(
        appearanceIn.zIndex,
        current.appearance.zIndex,
        1,
        2147483647
      ),
      offset: {
        x: clampNumber(
          appearanceIn.offset?.x,
          current.appearance.offset.x,
          0,
          200
        ),
        y: clampNumber(
          appearanceIn.offset?.y,
          current.appearance.offset.y,
          0,
          200
        ),
      },
    },
    popup: {
      width: clampNumber(popupIn.width, current.popup.width, 280, 960),
      height: clampNumber(popupIn.height, current.popup.height, 320, 1080),
      mobileFullScreen: resolveBoolean(
        popupIn.mobileFullScreen,
        current.popup.mobileFullScreen
      ),
      mobileBreakpoint: clampNumber(
        popupIn.mobileBreakpoint,
        current.popup.mobileBreakpoint,
        320,
        1024
      ),
      title:
        popupIn.title !== undefined
          ? resolveString(popupIn.title, current.popup.title, 80) || "Chat"
          : current.popup.title,
      subtitle:
        popupIn.subtitle !== undefined
          ? resolveString(popupIn.subtitle, current.popup.subtitle, 120)
          : current.popup.subtitle,
      showHeader: resolveBoolean(popupIn.showHeader, current.popup.showHeader),
      borderRadius: clampNumber(
        popupIn.borderRadius,
        current.popup.borderRadius,
        0,
        40
      ),
    },
    behavior: {
      autoOpen: resolveBoolean(behaviorIn.autoOpen, current.behavior.autoOpen),
      showGreeting: resolveBoolean(
        behaviorIn.showGreeting,
        current.behavior.showGreeting
      ),
      greetingMessage:
        behaviorIn.greetingMessage !== undefined
          ? resolveString(
              behaviorIn.greetingMessage,
              current.behavior.greetingMessage,
              240
            )
          : current.behavior.greetingMessage,
      rememberState: resolveBoolean(
        behaviorIn.rememberState,
        current.behavior.rememberState
      ),
      lazyLoad: resolveBoolean(behaviorIn.lazyLoad, current.behavior.lazyLoad),
      closeOnEscape: resolveBoolean(
        behaviorIn.closeOnEscape,
        current.behavior.closeOnEscape
      ),
    },
  };
}

/**
 * Returns a deep clone of a ResolvedConfig so external callers cannot mutate internal state.
 */
export function cloneConfig(config: ResolvedConfig): ResolvedConfig {
  return {
    ...config,
    appearance: {
      ...config.appearance,
      offset: { ...config.appearance.offset },
    },
    popup: { ...config.popup },
    behavior: { ...config.behavior },
  };
}
