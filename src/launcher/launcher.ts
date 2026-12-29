import type { LauncherIcon, LauncherSize, ResolvedConfig } from "../core/types";
import { createElement } from "../utils/dom";
import { createIconElement } from "./icons";

export interface LauncherCallbacks {
  onToggle: () => void;
  onGreetingClick: () => void;
  onGreetingDismiss: () => void;
}

const SIZE_MAP: Record<LauncherSize, { button: number; icon: number }> = {
  small: { button: 48, icon: 22 },
  medium: { button: 56, icon: 26 },
  large: { button: 64, icon: 30 },
};

/**
 * Floating launcher button with inline SVG icon, notification badge,
 * and optional dismissible greeting bubble.
 */
export class Launcher {
  readonly element: HTMLDivElement;
  readonly button: HTMLButtonElement;
  private badgeEl: HTMLSpanElement;
  private greetingEl: HTMLDivElement;
  private greetingTextEl: HTMLParagraphElement;
  private dismissBtn: HTMLButtonElement;
  private openIconEl: SVGSVGElement;
  private closeIconEl: SVGSVGElement;
  private currentIcon: LauncherIcon;
  private isOpen = false;
  private greetingDismissed = false;
  private config: ResolvedConfig;
  private popupId: string;
  private cleanups: Array<() => void> = [];

  constructor(
    config: ResolvedConfig,
    popupId: string,
    callbacks: LauncherCallbacks,
    initialGreetingDismissed = false
  ) {
    this.config = config;
    this.popupId = popupId;
    this.currentIcon = config.appearance.launcherIcon;
    this.greetingDismissed = initialGreetingDismissed;

    this.element = createElement("div", {
      className: "cb-launcher-wrap",
      attrs: { part: "launcher-container" },
    });

    // Optional greeting bubble
    this.greetingEl = createElement("div", {
      className: "cb-greeting",
      attrs: {
        role: "status",
        "aria-live": "polite",
        tabindex: "0",
        part: "greeting",
      },
    });
    this.greetingTextEl = createElement("p", {
      className: "cb-greeting__text",
    });
    this.dismissBtn = createElement("button", {
      className: "cb-greeting__dismiss",
      attrs: {
        type: "button",
        "aria-label": "Dismiss greeting",
      },
    });
    this.dismissBtn.appendChild(createIconElement("close"));
    this.greetingEl.appendChild(this.greetingTextEl);
    this.greetingEl.appendChild(this.dismissBtn);

    // Floating button
    this.button = createElement("button", {
      className: "cb-launcher",
      attrs: {
        type: "button",
        "aria-expanded": "false",
        "aria-controls": this.popupId,
        "aria-haspopup": "dialog",
        part: "launcher",
      },
    });

    this.openIconEl = createIconElement(
      config.appearance.launcherIcon,
      "cb-launcher__icon cb-launcher__icon--open"
    );
    this.closeIconEl = createIconElement(
      "close",
      "cb-launcher__icon cb-launcher__icon--close"
    );
    this.badgeEl = createElement("span", {
      className: "cb-badge",
      attrs: { "aria-hidden": "true", part: "badge" },
    });

    this.button.appendChild(this.openIconEl);
    this.button.appendChild(this.closeIconEl);
    this.button.appendChild(this.badgeEl);

    this.element.appendChild(this.greetingEl);
    this.element.appendChild(this.button);

    // Event bindings
    const handleToggle = () => callbacks.onToggle();
    const handleGreetingClick = (event: Event) => {
      if (event.target === this.dismissBtn || this.dismissBtn.contains(event.target as Node)) {
        return;
      }
      callbacks.onGreetingClick();
    };
    const handleGreetingKey = (event: KeyboardEvent) => {
      if (event.key === "Enter" || event.key === " ") {
        if (event.target === this.dismissBtn) return;
        event.preventDefault();
        callbacks.onGreetingClick();
      }
    };
    const handleDismiss = (event: Event) => {
      event.stopPropagation();
      this.greetingDismissed = true;
      this.updateGreetingVisibility();
      callbacks.onGreetingDismiss();
    };

    this.button.addEventListener("click", handleToggle);
    this.greetingEl.addEventListener("click", handleGreetingClick);
    this.greetingEl.addEventListener("keydown", handleGreetingKey);
    this.dismissBtn.addEventListener("click", handleDismiss);

    this.cleanups.push(() => {
      this.button.removeEventListener("click", handleToggle);
      this.greetingEl.removeEventListener("click", handleGreetingClick);
      this.greetingEl.removeEventListener("keydown", handleGreetingKey);
      this.dismissBtn.removeEventListener("click", handleDismiss);
    });

    this.applyConfig(config);
  }

  getSizeMetrics(): { button: number; icon: number } {
    return SIZE_MAP[this.config.appearance.size] ?? SIZE_MAP.medium;
  }

  applyConfig(config: ResolvedConfig): void {
    this.config = config;

    this.element.classList.toggle("cb-launcher-wrap--hidden", config.hideLauncher);

    if (config.appearance.launcherIcon !== this.currentIcon) {
      const nextIcon = createIconElement(
        config.appearance.launcherIcon,
        "cb-launcher__icon cb-launcher__icon--open"
      );
      this.button.replaceChild(nextIcon, this.openIconEl);
      this.openIconEl = nextIcon;
      this.currentIcon = config.appearance.launcherIcon;
    }

    this.greetingTextEl.textContent = config.behavior.greetingMessage;
    this.setBadge(config.appearance.badge);
    this.updateAriaLabel();
    this.updateGreetingVisibility();
  }

  setOpen(open: boolean, isMobileFullScreen: boolean): void {
    this.isOpen = open;
    this.button.setAttribute("aria-expanded", open ? "true" : "false");
    this.element.classList.toggle(
      "cb-launcher-wrap--mobile-open",
      open && isMobileFullScreen
    );
    this.updateAriaLabel();
    this.updateGreetingVisibility();
  }

  setBadge(badge: number | boolean): void {
    const isDot = badge === true;
    const count = typeof badge === "number" && badge > 0 ? Math.floor(badge) : 0;
    const visible = isDot || count > 0;

    this.badgeEl.classList.toggle("cb-badge--visible", visible);
    this.badgeEl.classList.toggle("cb-badge--dot", isDot);

    if (count > 0) {
      this.badgeEl.textContent = count > 99 ? "99+" : String(count);
    } else {
      this.badgeEl.textContent = "";
    }
  }

  dismissGreeting(): void {
    this.greetingDismissed = true;
    this.updateGreetingVisibility();
  }

  focus(): void {
    if (!this.config.hideLauncher) {
      this.button.focus();
    }
  }

  private updateAriaLabel(): void {
    const label = this.config.ariaLabel || "chat";
    this.button.setAttribute(
      "aria-label",
      this.isOpen ? `Close ${label}` : `Open ${label}`
    );
  }

  private updateGreetingVisibility(): void {
    const shouldShow =
      !this.config.hideLauncher &&
      !this.isOpen &&
      !this.greetingDismissed &&
      this.config.behavior.showGreeting &&
      this.config.behavior.greetingMessage.length > 0;
    this.greetingEl.classList.toggle("cb-greeting--visible", shouldShow);
  }

  destroy(): void {
    for (const cleanup of this.cleanups.splice(0)) {
      cleanup();
    }
    this.element.remove();
  }
}
