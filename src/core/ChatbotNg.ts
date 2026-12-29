import launcherStyles from "../launcher/launcher.css";
import { Launcher } from "../launcher/launcher";
import popupStyles from "../popup/popup.css";
import { Popup } from "../popup/popup";
import { IframeBridge, type ValidatedInboundMessage } from "../iframe/communication";
import { IframeManager } from "../iframe/iframe";
import {
  createElement,
  lockBodyScroll,
  onDomReady,
  resolveSystemTheme,
  unlockBodyScroll,
} from "../utils/dom";
import { createStorageKey } from "../utils/id";
import { readWidgetState, writeWidgetState } from "../utils/storage";
import { cloneConfig, mergeConfig, resolveConfig } from "./config";
import { EventEmitter } from "./events";
import { Lifecycle } from "./lifecycle";
import type {
  ChatbotNgEventHandler,
  ChatbotNgEventName,
  ChatbotNgOptions,
  ChatbotNgUpdateOptions,
  ResolvedConfig,
} from "./types";

const COMBINED_STYLES = `${launcherStyles}\n${popupStyles}`;

/**
 * ChatbotNg — lightweight, framework-independent JavaScript chat widget framework.
 *
 * Wraps an existing Chatbots.ng `/embed` application inside a lazy-loaded iframe
 * with a Shadow DOM-isolated floating launcher and responsive popup window.
 *
 * Multiple independent instances may coexist on the same page.
 */
export class ChatbotNg {
  private readonly emitter = new EventEmitter();
  private readonly lifecycle = new Lifecycle();
  private _config: ResolvedConfig;
  private storageKey: string;
  private _isOpen = false;
  private _isReady = false;
  private _isMobileFullScreen = false;
  private _greetingDismissed = false;
  private _readyEmittedForCurrentLoad = false;

  private hostEl: HTMLDivElement | null = null;
  private rootEl: HTMLDivElement | null = null;
  private launcher: Launcher | null = null;
  private popup: Popup | null = null;
  private iframeManager: IframeManager | null = null;
  private bridge: IframeBridge | null = null;

  private mediaQuery: MediaQueryList | null = null;
  private mediaQueryListener: (() => void) | null = null;
  private themeMediaQuery: MediaQueryList | null = null;
  private themeMediaQueryListener: (() => void) | null = null;
  private escapeListener: ((event: KeyboardEvent) => void) | null = null;
  private cancelDomReady: (() => void) | null = null;

  constructor(options: ChatbotNgOptions) {
    // Validate & normalize configuration synchronously so developers catch mistakes immediately.
    this._config = resolveConfig(options);
    this.storageKey = createStorageKey(options.id, this._config.embedUrl);

    this.initialize();
  }

  /** Unique identifier of this widget instance. */
  get id(): string {
    return this._config.id;
  }

  /** Resolved embed URL loaded inside the iframe. */
  get embedUrl(): string {
    return this._config.embedUrl;
  }

  /** Whether the chat popup is currently open. */
  get isOpen(): boolean {
    return this._isOpen;
  }

  /** Whether the embedded chat iframe has finished loading or signaled ready. */
  get isReady(): boolean {
    return this._isReady;
  }

  /** Whether this instance has been destroyed. */
  get isDestroyed(): boolean {
    return this.lifecycle.isDestroyed;
  }

  /** Immutable snapshot of the current resolved configuration. */
  get config(): ResolvedConfig {
    return cloneConfig(this._config);
  }

  /**
   * Opens the chat popup and lazily loads the iframe on first open.
   */
  open(): this {
    if (this.lifecycle.isDestroyed) {
      return this;
    }

    // If DOM wasn't ready yet during constructor, schedule open after mount.
    if (!this.lifecycle.isMounted) {
      this._isOpen = true;
      return this;
    }

    if (this._isOpen) {
      return this;
    }

    this._isOpen = true;
    this.ensureIframeMounted();
    this.syncOpenUi();
    this.persistState();
    this.bridge?.send("host:open");
    this.emitter.emit("open");
    return this;
  }

  /**
   * Closes the chat popup while keeping the floating launcher visible.
   */
  close(): this {
    if (this.lifecycle.isDestroyed) {
      return this;
    }

    if (!this.lifecycle.isMounted) {
      this._isOpen = false;
      return this;
    }

    if (!this._isOpen) {
      return this;
    }

    this._isOpen = false;
    this.syncOpenUi();
    this.persistState();
    this.bridge?.send("host:close");
    this.emitter.emit("close");
    return this;
  }

  /**
   * Toggles the chat popup between open and closed states.
   */
  toggle(): this {
    return this._isOpen ? this.close() : this.open();
  }

  /**
   * Dynamically updates configuration options without recreating the instance.
   */
  update(options: ChatbotNgUpdateOptions): this {
    if (this.lifecycle.isDestroyed) {
      return this;
    }

    const previous = this._config;
    const next = mergeConfig(previous, options);
    this._config = next;

    if (next.embedUrl !== previous.embedUrl) {
      this._isReady = false;
      this._readyEmittedForCurrentLoad = false;
      this.bridge?.updateOrigin(next.origin);
      const reloaded = this.iframeManager?.updateSrc(next.embedUrl) ?? false;
      if (reloaded) {
        this.popup?.setLoading(true);
        this.popup?.setError(null);
      }
    }

    if (next.popup.title !== previous.popup.title) {
      this.iframeManager?.updateTitle(next.popup.title);
    }

    if (next.popup.mobileBreakpoint !== previous.popup.mobileBreakpoint) {
      this.setupResponsiveListener();
    }

    this.applyRootStyles();
    this.launcher?.applyConfig(next);
    this.popup?.applyConfig(next);
    this.updateMobileState();

    // If lazyLoad was turned off after init, load iframe immediately.
    if (!next.behavior.lazyLoad) {
      this.ensureIframeMounted();
    }

    this.bridge?.send("host:update", {
      theme: this.getEffectiveTheme(),
      position: next.position,
    });
    if (next.appearance.theme !== previous.appearance.theme) {
      this.bridge?.send("host:theme", { theme: this.getEffectiveTheme() });
    }

    this.emitter.emit("update", cloneConfig(next));
    return this;
  }

  /**
   * Subscribes to an instance-specific lifecycle event.
   */
  on<K extends ChatbotNgEventName>(
    event: K,
    handler: ChatbotNgEventHandler<K>
  ): this {
    if (this.lifecycle.isDestroyed) {
      return this;
    }
    this.emitter.on(event, handler);
    return this;
  }

  /**
   * Unsubscribes a listener from an instance-specific lifecycle event.
   */
  off<K extends ChatbotNgEventName>(
    event: K,
    handler?: ChatbotNgEventHandler<K>
  ): this {
    this.emitter.off(event, handler);
    return this;
  }

  /**
   * Destroys this widget instance, removing DOM nodes, listeners, and scroll locks.
   * Other instances on the page remain completely unaffected.
   */
  destroy(): void {
    if (this.lifecycle.isDestroyed) {
      return;
    }

    // Emit destroy before clearing listeners so subscribers can react.
    this.emitter.emit("destroy");

    this.cancelDomReady?.();
    this.cancelDomReady = null;

    unlockBodyScroll(this._config.id);
    this.lifecycle.destroy();

    this.bridge?.destroy();
    this.bridge = null;

    this.iframeManager?.destroy();
    this.iframeManager = null;

    this.launcher?.destroy();
    this.launcher = null;

    this.popup?.destroy();
    this.popup = null;

    this.hostEl?.remove();
    this.hostEl = null;
    this.rootEl = null;

    this._isOpen = false;
    this._isReady = false;
    this.emitter.removeAllListeners();
  }

  private initialize(): void {
    // Guard against duplicate initialization of the same instance.
    if (!this.lifecycle.markInitializing()) {
      return;
    }

    if (typeof document === "undefined" || typeof window === "undefined") {
      this.handleError(
        new Error("ChatbotNg: browser environment (window/document) is required.")
      );
      return;
    }

    // Restore non-sensitive UI state if enabled.
    let shouldStartOpen = this._config.behavior.autoOpen;
    if (this._config.behavior.rememberState) {
      const saved = readWidgetState(this.storageKey);
      if (saved) {
        shouldStartOpen = this._config.behavior.autoOpen || saved.open;
        this._greetingDismissed = saved.greetingDismissed ?? false;
      }
    }
    this._isOpen = shouldStartOpen;

    this.cancelDomReady = onDomReady(() => {
      if (this.lifecycle.isDestroyed) return;
      this.mount();
    });
  }

  private mount(): void {
    try {
      const host = createElement("div", {
        attrs: {
          "data-chatbotng-host": "",
          "data-chatbotng-id": this._config.id,
        },
      });
      host.style.cssText =
        `position:fixed;top:0;left:0;width:0;height:0;overflow:visible;` +
        `pointer-events:none;z-index:${this._config.appearance.zIndex};`;

      const shadow = host.attachShadow({ mode: "open" });

      const styleEl = createElement("style");
      styleEl.textContent = COMBINED_STYLES;
      shadow.appendChild(styleEl);

      const root = createElement("div", {
        className: "cb-root",
        attrs: { part: "root" },
      });
      shadow.appendChild(root);

      const popupId = `${this._config.id}-popup`;

      const popup = new Popup(this._config, popupId, {
        onClose: () => this.close(),
        onRetry: () => {
          this.popup?.setError(null);
          this.popup?.setLoading(true);
          this._isReady = false;
          this._readyEmittedForCurrentLoad = false;
          this.iframeManager?.reload();
        },
      });

      const launcher = new Launcher(
        this._config,
        popupId,
        {
          onToggle: () => this.toggle(),
          onGreetingClick: () => this.open(),
          onGreetingDismiss: () => {
            this._greetingDismissed = true;
            this.persistState();
          },
        },
        this._greetingDismissed
      );

      const iframeManager = new IframeManager(
        popup.body,
        this._config.embedUrl,
        this._config.popup.title,
        {
          onLoad: () => {
            this._isReady = true;
            this.popup?.setLoading(false);
            this.popup?.setError(null);
            this.bridge?.send("host:ready", {
              theme: this.getEffectiveTheme(),
              position: this._config.position,
              open: this._isOpen,
            });
            if (!this._readyEmittedForCurrentLoad) {
              this._readyEmittedForCurrentLoad = true;
              this.emitter.emit("ready");
            }
          },
          onError: (err) => {
            this.popup?.setLoading(false);
            this.popup?.setError("Could not load the chat window. Please try again.");
            this.handleError(err);
          },
        }
      );

      const bridge = new IframeBridge({
        targetOrigin: this._config.origin,
        getTargetWindow: () => this.iframeManager?.contentWindow ?? null,
        onMessage: (msg) => this.handleBridgeMessage(msg),
      });
      bridge.attach();

      root.appendChild(popup.element);
      root.appendChild(launcher.element);

      document.body.appendChild(host);

      this.hostEl = host;
      this.rootEl = root;
      this.launcher = launcher;
      this.popup = popup;
      this.iframeManager = iframeManager;
      this.bridge = bridge;

      this.applyRootStyles();
      this.setupResponsiveListener();
      this.setupThemeListener();
      this.setupEscapeListener();

      this.lifecycle.markMounted();

      // Decide whether to mount iframe immediately or lazily on first open.
      if (this._isOpen || !this._config.behavior.lazyLoad) {
        this.ensureIframeMounted();
      }

      this.syncOpenUi();
      if (this._isOpen) {
        this.emitter.emit("open");
      }
    } catch (err) {
      const error =
        err instanceof Error ? err : new Error("ChatbotNg: initialization failed.");
      this.handleError(error);
    }
  }

  private ensureIframeMounted(): void {
    if (!this.iframeManager || !this.popup) {
      return;
    }
    const created = this.iframeManager.ensureMounted((iframe) => {
      this.popup?.mountIframe(iframe);
    });
    if (created) {
      this._isReady = false;
      this._readyEmittedForCurrentLoad = false;
      this.popup.setLoading(true);
      this.popup.setError(null);
      this.emitter.emit("loading", { loading: true });
    }
  }

  private handleBridgeMessage(msg: ValidatedInboundMessage): void {
    switch (msg.type) {
      case "ready": {
        this._isReady = true;
        this.popup?.setLoading(false);
        this.popup?.setError(null);
        this.emitter.emit("loading", { loading: false });
        if (!this._readyEmittedForCurrentLoad) {
          this._readyEmittedForCurrentLoad = true;
          this.emitter.emit("ready");
        }
        break;
      }
      case "open":
        this.open();
        break;
      case "close":
        this.close();
        break;
      case "conversation:started":
        this.emitter.emit("conversation:started", msg.payload);
        break;
      case "unread":
        this._config = {
          ...this._config,
          appearance: {
            ...this._config.appearance,
            badge: msg.payload.count,
          },
        };
        this.launcher?.setBadge(msg.payload.count);
        this.emitter.emit("unread", msg.payload);
        break;
      case "loading":
        this.popup?.setLoading(msg.payload.loading);
        this.emitter.emit("loading", msg.payload);
        break;
      case "resize": {
        const nextPopup = { ...this._config.popup };
        if (msg.payload.width !== undefined) {
          nextPopup.width = msg.payload.width;
        }
        if (msg.payload.height !== undefined) {
          nextPopup.height = msg.payload.height;
        }
        this._config = { ...this._config, popup: nextPopup };
        this.applyRootStyles();
        this.emitter.emit("resize", msg.payload);
        break;
      }
      case "error":
        this.handleError(new Error(msg.payload.message));
        break;
    }
  }

  private getEffectiveTheme(): "light" | "dark" {
    if (this._config.appearance.theme === "system") {
      return resolveSystemTheme();
    }
    return this._config.appearance.theme;
  }

  private applyRootStyles(): void {
    if (!this.hostEl || !this.rootEl || !this.launcher) return;

    this.hostEl.style.zIndex = String(this._config.appearance.zIndex);

    const effectiveTheme = this.getEffectiveTheme();
    this.rootEl.setAttribute("data-position", this._config.position);
    this.rootEl.setAttribute("data-theme", effectiveTheme);

    const metrics = this.launcher.getSizeMetrics();
    const s = this.rootEl.style;
    s.setProperty("--cb-primary", this._config.appearance.primaryColor);
    s.setProperty("--cb-icon-color", this._config.appearance.iconColor);
    s.setProperty("--cb-offset-x", `${this._config.appearance.offset.x}px`);
    s.setProperty("--cb-offset-y", `${this._config.appearance.offset.y}px`);
    s.setProperty("--cb-launcher-size", `${metrics.button}px`);
    s.setProperty("--cb-icon-size", `${metrics.icon}px`);
    s.setProperty("--cb-radius", `${this._config.popup.borderRadius}px`);
    s.setProperty("--cb-popup-width", `${this._config.popup.width}px`);
    s.setProperty("--cb-popup-height", `${this._config.popup.height}px`);
  }

  private syncOpenUi(): void {
    const mobileActive =
      this._isMobileFullScreen && this._config.popup.mobileFullScreen;

    this.popup?.setMobileMode(mobileActive);
    this.popup?.setOpen(this._isOpen);
    this.launcher?.setOpen(this._isOpen, mobileActive);

    if (this._isOpen && mobileActive) {
      lockBodyScroll(this._config.id);
    } else {
      unlockBodyScroll(this._config.id);
    }
  }

  private updateMobileState(): void {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      this._isMobileFullScreen = false;
    } else {
      this._isMobileFullScreen = window.matchMedia(
        `(max-width: ${this._config.popup.mobileBreakpoint}px)`
      ).matches;
    }
    this.syncOpenUi();
  }

  private setupResponsiveListener(): void {
    if (this.mediaQuery && this.mediaQueryListener) {
      this.mediaQuery.removeEventListener("change", this.mediaQueryListener);
      window.removeEventListener("resize", this.mediaQueryListener);
      this.mediaQuery = null;
      this.mediaQueryListener = null;
    }

    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      this._isMobileFullScreen = false;
      return;
    }

    const mq = window.matchMedia(
      `(max-width: ${this._config.popup.mobileBreakpoint}px)`
    );
    const handler = () => this.updateMobileState();
    mq.addEventListener("change", handler);
    window.addEventListener("resize", handler, { passive: true });
    this.mediaQuery = mq;
    this.mediaQueryListener = handler;
    this._isMobileFullScreen = mq.matches;

    this.lifecycle.addCleanup(() => {
      window.removeEventListener("resize", handler);
      if (this.mediaQuery === mq && this.mediaQueryListener === handler) {
        mq.removeEventListener("change", handler);
        this.mediaQuery = null;
        this.mediaQueryListener = null;
      }
    });
  }

  private setupThemeListener(): void {
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const handler = () => {
      if (this._config.appearance.theme === "system") {
        this.applyRootStyles();
        this.bridge?.send("host:theme", { theme: this.getEffectiveTheme() });
      }
    };
    mq.addEventListener("change", handler);
    this.themeMediaQuery = mq;
    this.themeMediaQueryListener = handler;

    this.lifecycle.addCleanup(() => {
      if (this.themeMediaQuery === mq && this.themeMediaQueryListener === handler) {
        mq.removeEventListener("change", handler);
        this.themeMediaQuery = null;
        this.themeMediaQueryListener = null;
      }
    });
  }

  private setupEscapeListener(): void {
    const handler = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" &&
        this._isOpen &&
        this._config.behavior.closeOnEscape
      ) {
        this.close();
        this.launcher?.focus();
      }
    };
    document.addEventListener("keydown", handler);
    this.escapeListener = handler;

    this.lifecycle.addCleanup(() => {
      if (this.escapeListener === handler) {
        document.removeEventListener("keydown", handler);
        this.escapeListener = null;
      }
    });
  }

  private persistState(): void {
    if (!this._config.behavior.rememberState) {
      return;
    }
    writeWidgetState(this.storageKey, {
      open: this._isOpen,
      greetingDismissed: this._greetingDismissed,
    });
  }

  private handleError(error: Error): void {
    if (!this.lifecycle.isMounted) {
      this.lifecycle.markError();
    }
    this.emitter.emit("error", error);
  }
}
