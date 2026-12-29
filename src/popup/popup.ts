import type { ResolvedConfig } from "../core/types";
import { createIconElement } from "../launcher/icons";
import { createElement } from "../utils/dom";

export interface PopupCallbacks {
  onClose: () => void;
  onRetry: () => void;
}

/**
 * Responsive chat popup window with Shadow-isolated header, loading overlay,
 * error fallback state, and desktop/mobile full-screen layout.
 */
export class Popup {
  readonly element: HTMLDivElement;
  readonly body: HTMLDivElement;
  readonly id: string;

  private headerEl: HTMLDivElement;
  private titleEl: HTMLHeadingElement;
  private subtitleEl: HTMLParagraphElement;
  private closeBtn: HTMLButtonElement;
  private loadingEl: HTMLDivElement;
  private errorEl: HTMLDivElement;
  private errorTextEl: HTMLParagraphElement;
  private retryBtn: HTMLButtonElement;
  private cleanups: Array<() => void> = [];
  private isOpen = false;
  private isMobile = false;

  constructor(config: ResolvedConfig, popupId: string, callbacks: PopupCallbacks) {
    this.id = popupId;

    this.element = createElement("div", {
      className: "cb-popup",
      attrs: {
        id: popupId,
        role: "dialog",
        "aria-modal": "false",
        "aria-hidden": "true",
        "aria-label": config.popup.title || "Chat",
        part: "popup",
      },
    });

    // Header
    this.headerEl = createElement("div", {
      className: "cb-popup__header",
      attrs: { part: "popup-header" },
    });
    const info = createElement("div", { className: "cb-popup__header-info" });
    const statusDot = createElement("span", {
      className: "cb-popup__status-dot",
      attrs: { "aria-hidden": "true" },
    });
    const titles = createElement("div", { className: "cb-popup__titles" });
    this.titleEl = createElement("h2", { className: "cb-popup__title" });
    this.subtitleEl = createElement("p", { className: "cb-popup__subtitle" });
    titles.appendChild(this.titleEl);
    titles.appendChild(this.subtitleEl);
    info.appendChild(statusDot);
    info.appendChild(titles);

    const actions = createElement("div", { className: "cb-popup__actions" });
    this.closeBtn = createElement("button", {
      className: "cb-popup__close",
      attrs: {
        type: "button",
        "aria-label": `Close ${config.ariaLabel || "chat"}`,
        part: "popup-close",
      },
    });
    this.closeBtn.appendChild(createIconElement("minimize"));
    actions.appendChild(this.closeBtn);

    this.headerEl.appendChild(info);
    this.headerEl.appendChild(actions);

    // Body (holds the lazy-mounted iframe)
    this.body = createElement("div", {
      className: "cb-popup__body",
      attrs: { part: "popup-body" },
    });

    // Loading state
    this.loadingEl = createElement("div", {
      className: "cb-popup__loading cb-popup__loading--hidden",
      attrs: { "aria-live": "polite", part: "loading" },
    });
    this.loadingEl.appendChild(
      createElement("div", { className: "cb-spinner", attrs: { "aria-hidden": "true" } })
    );
    this.loadingEl.appendChild(createElement("span", { text: "Loading chat..." }));

    // Error state
    this.errorEl = createElement("div", {
      className: "cb-popup__error cb-popup__error--hidden",
      attrs: { role: "alert", part: "error" },
    });
    this.errorEl.appendChild(
      createElement("p", {
        className: "cb-popup__error-title",
        text: "Unable to load chat",
      })
    );
    this.errorTextEl = createElement("p", {
      className: "cb-popup__error-text",
      text: "Please check your connection and try again.",
    });
    this.retryBtn = createElement("button", {
      className: "cb-popup__retry",
      attrs: { type: "button" },
      text: "Try again",
    });
    this.errorEl.appendChild(this.errorTextEl);
    this.errorEl.appendChild(this.retryBtn);

    this.body.appendChild(this.loadingEl);
    this.body.appendChild(this.errorEl);

    this.element.appendChild(this.headerEl);
    this.element.appendChild(this.body);

    const handleClose = () => callbacks.onClose();
    const handleRetry = () => callbacks.onRetry();
    this.closeBtn.addEventListener("click", handleClose);
    this.retryBtn.addEventListener("click", handleRetry);

    this.cleanups.push(() => {
      this.closeBtn.removeEventListener("click", handleClose);
      this.retryBtn.removeEventListener("click", handleRetry);
    });

    this.applyConfig(config);
  }

  applyConfig(config: ResolvedConfig): void {
    this.titleEl.textContent = config.popup.title;
    this.subtitleEl.textContent = config.popup.subtitle;
    this.headerEl.classList.toggle("cb-popup__header--hidden", !config.popup.showHeader);
    this.element.setAttribute("aria-label", config.popup.title || "Chat");
    this.element.classList.toggle("cb-popup--no-launcher", config.hideLauncher);
    this.closeBtn.setAttribute("aria-label", `Close ${config.ariaLabel || "chat"}`);
  }

  setMobileMode(isMobileFullScreen: boolean): void {
    this.isMobile = isMobileFullScreen;
    this.element.classList.toggle("cb-popup--mobile", isMobileFullScreen);
    this.element.setAttribute("aria-modal", isMobileFullScreen && this.isOpen ? "true" : "false");
  }

  setOpen(open: boolean): void {
    this.isOpen = open;
    this.element.classList.toggle("cb-popup--open", open);
    this.element.setAttribute("aria-hidden", open ? "false" : "true");
    this.element.setAttribute("aria-modal", this.isMobile && open ? "true" : "false");
  }

  setLoading(loading: boolean): void {
    this.loadingEl.classList.toggle("cb-popup__loading--hidden", !loading);
    if (loading) {
      this.errorEl.classList.add("cb-popup__error--hidden");
    }
  }

  setError(message: string | null): void {
    if (message) {
      this.errorTextEl.textContent = message;
      this.errorEl.classList.remove("cb-popup__error--hidden");
      this.loadingEl.classList.add("cb-popup__loading--hidden");
    } else {
      this.errorEl.classList.add("cb-popup__error--hidden");
    }
  }

  mountIframe(iframe: HTMLIFrameElement): void {
    // Place iframe underneath loading/error overlays so they render on top.
    this.body.insertBefore(iframe, this.loadingEl);
  }

  focusCloseButton(): void {
    if (this.headerEl.classList.contains("cb-popup__header--hidden")) {
      return;
    }
    this.closeBtn.focus();
  }

  destroy(): void {
    for (const cleanup of this.cleanups.splice(0)) {
      cleanup();
    }
    this.element.remove();
  }
}
