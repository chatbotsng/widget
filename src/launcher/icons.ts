import type { LauncherIcon } from "../core/types";

interface SvgShape {
  tag: "path" | "circle" | "rect" | "line";
  attrs: Record<string, string>;
}

const SVG_NS = "http://www.w3.org/2000/svg";

const ICON_SHAPES: Record<LauncherIcon | "close" | "minimize", SvgShape[]> = {
  chat: [
    {
      tag: "path",
      attrs: {
        d: "M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z",
        fill: "currentColor",
      },
    },
  ],
  message: [
    {
      tag: "path",
      attrs: {
        d: "M4 5a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-4 4v-4H6a2 2 0 0 1-2-2V5z",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
      },
    },
    {
      tag: "line",
      attrs: {
        x1: "8",
        y1: "9",
        x2: "16",
        y2: "9",
        stroke: "currentColor",
        "stroke-width": "2",
        "stroke-linecap": "round",
      },
    },
    {
      tag: "line",
      attrs: {
        x1: "8",
        y1: "13",
        x2: "13",
        y2: "13",
        stroke: "currentColor",
        "stroke-width": "2",
        "stroke-linecap": "round",
      },
    },
  ],
  sparkle: [
    {
      tag: "path",
      attrs: {
        d: "M12 2l2.1 6.4L20.5 10.5l-6.4 2.1L12 19l-2.1-6.4L3.5 10.5l6.4-2.1L12 2z",
        fill: "currentColor",
      },
    },
    {
      tag: "circle",
      attrs: {
        cx: "19",
        cy: "19",
        r: "1.5",
        fill: "currentColor",
      },
    },
    {
      tag: "circle",
      attrs: {
        cx: "5",
        cy: "4",
        r: "1",
        fill: "currentColor",
      },
    },
  ],
  support: [
    {
      tag: "path",
      attrs: {
        d: "M4 13v-2a8 8 0 0 1 16 0v2",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2",
        "stroke-linecap": "round",
      },
    },
    {
      tag: "rect",
      attrs: {
        x: "3",
        y: "13",
        width: "4",
        height: "6",
        rx: "1.5",
        fill: "currentColor",
      },
    },
    {
      tag: "rect",
      attrs: {
        x: "17",
        y: "13",
        width: "4",
        height: "6",
        rx: "1.5",
        fill: "currentColor",
      },
    },
    {
      tag: "path",
      attrs: {
        d: "M19 19v.5a2.5 2.5 0 0 1-2.5 2.5H13",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2",
        "stroke-linecap": "round",
      },
    },
  ],
  help: [
    {
      tag: "circle",
      attrs: {
        cx: "12",
        cy: "12",
        r: "9.5",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2",
      },
    },
    {
      tag: "path",
      attrs: {
        d: "M9.5 9.2a2.6 2.6 0 0 1 5 .8c0 1.7-2.5 2.2-2.5 3.8",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2",
        "stroke-linecap": "round",
      },
    },
    {
      tag: "circle",
      attrs: {
        cx: "12",
        cy: "17.2",
        r: "1.1",
        fill: "currentColor",
      },
    },
  ],
  close: [
    {
      tag: "line",
      attrs: {
        x1: "18",
        y1: "6",
        x2: "6",
        y2: "18",
        stroke: "currentColor",
        "stroke-width": "2.2",
        "stroke-linecap": "round",
      },
    },
    {
      tag: "line",
      attrs: {
        x1: "6",
        y1: "6",
        x2: "18",
        y2: "18",
        stroke: "currentColor",
        "stroke-width": "2.2",
        "stroke-linecap": "round",
      },
    },
  ],
  minimize: [
    {
      tag: "path",
      attrs: {
        d: "M6 9l6 6 6-6",
        fill: "none",
        stroke: "currentColor",
        "stroke-width": "2.2",
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
      },
    },
  ],
};

/**
 * Builds an inline SVG icon element using DOM APIs (no innerHTML, Trusted-Types safe).
 */
export function createIconElement(
  name: LauncherIcon | "close" | "minimize",
  className?: string
): SVGSVGElement {
  const svg = document.createElementNS(SVG_NS, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", "24");
  svg.setAttribute("height", "24");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  if (className) {
    svg.setAttribute("class", className);
  }

  const shapes = ICON_SHAPES[name] ?? ICON_SHAPES.chat;
  for (const shape of shapes) {
    const el = document.createElementNS(SVG_NS, shape.tag);
    for (const [attr, value] of Object.entries(shape.attrs)) {
      el.setAttribute(attr, value);
    }
    svg.appendChild(el);
  }

  return svg;
}
