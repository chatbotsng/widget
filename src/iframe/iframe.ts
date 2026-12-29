import { createElement } from "../utils/dom";

export interface IframeManagerCallbacks {
  onLoad: () => void;
  onError: (error: Error) => void;
}

/**
 * Manages lazy creation, attribute security, loading, and cleanup of the
 * Chatbots.ng `/embed` iframe.
 *
 * `allow-popups` and `allow-popups-to-escape-sandbox` are required so the
 * existing Chatbots.ng sign-in popup (`/embed/auth/complete`) can open and
 * deliver its auth token back to the iframe via same-origin postMessage.
 */
const IFRAME_SANDBOX =
  "allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-modals";
const IFRAME_ALLOW = "clipboard-write; microphone";

export class IframeManager {
  private iframe: HTMLIFrameElement | null = null;
  private src: string;
  private title: string;
  private container: HTMLElement;
  private callbacks: IframeManagerCallbacks;
  private onLoadHandler: () => void;
  private onErrorHandler: () => void;
  private loaded = false;

  constructor(
    container: HTMLElement,
    src: string,
    title: string,
    callbacks: IframeManagerCallbacks
  ) {
    this.container = container;
    this.src = src;
    this.title = title;
    this.callbacks = callbacks;

    this.onLoadHandler = () => {
      this.loaded = true;
      this.callbacks.onLoad();
    };

    this.onErrorHandler = () => {
      this.callbacks.onError(new Error("ChatbotNg: failed to load chat iframe."));
    };
  }

  get element(): HTMLIFrameElement | null {
    return this.iframe;
  }

  get contentWindow(): Window | null {
    return this.iframe?.contentWindow ?? null;
  }

  get isMounted(): boolean {
    return this.iframe !== null;
  }

  get isLoaded(): boolean {
    return this.loaded;
  }

  /**
   * Creates and mounts the iframe on first call (lazy loading).
   * Returns true if the iframe was newly created, false if already mounted.
   */
  ensureMounted(mountFn: (iframe: HTMLIFrameElement) => void): boolean {
    if (this.iframe) {
      return false;
    }

    const iframe = createElement("iframe", {
      className: "cb-iframe",
      attrs: {
        src: this.src,
        title: this.title || "Chat",
        referrerpolicy: "strict-origin-when-cross-origin",
        allow: IFRAME_ALLOW,
        sandbox: IFRAME_SANDBOX,
        part: "iframe",
      },
    });

    iframe.addEventListener("load", this.onLoadHandler);
    iframe.addEventListener("error", this.onErrorHandler);

    this.iframe = iframe;
    this.loaded = false;
    mountFn(iframe);
    return true;
  }

  updateTitle(title: string): void {
    this.title = title || "Chat";
    if (this.iframe) {
      this.iframe.setAttribute("title", this.title);
    }
  }

  /**
   * Updates the iframe URL. If already mounted and the URL changed, reloads safely.
   */
  updateSrc(nextSrc: string): boolean {
    if (this.src === nextSrc) {
      return false;
    }
    this.src = nextSrc;
    if (this.iframe) {
      this.loaded = false;
      this.iframe.setAttribute("src", nextSrc);
      return true;
    }
    return false;
  }

  reload(): void {
    if (!this.iframe) return;
    this.loaded = false;
    this.iframe.setAttribute("src", this.src);
  }

  destroy(): void {
    if (!this.iframe) return;
    this.iframe.removeEventListener("load", this.onLoadHandler);
    this.iframe.removeEventListener("error", this.onErrorHandler);
    // Navigate to about:blank before detaching to help release iframe memory promptly.
    try {
      this.iframe.src = "about:blank";
    } catch {
      // Ignore cross-origin edge cases.
    }
    this.iframe.remove();
    this.iframe = null;
    this.loaded = false;
    void this.container;
  }
}
