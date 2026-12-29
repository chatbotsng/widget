import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "../..");

const CHROME_PATH = "/usr/bin/google-chrome";

let server;
let baseUrl;
let chrome;
let cdpUrl;
let ws;
let nextId = 1;
const pending = new Map();
const pageErrors = [];

function startStaticServer() {
  return new Promise((resolve) => {
    const s = http.createServer((req, res) => {
      const reqUrl = new URL(req.url || "/", "http://127.0.0.1");
      const p = reqUrl.pathname;

      if (p === "/embed" || p === "/sales/embed" || p === "/support/embed") {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end(`<!doctype html>
<html>
  <head><meta charset="utf-8"><title>Mock Embed</title></head>
  <body>
    <div id="embed-root">Embed ${p}</div>
    <script>
      window.__sendToHost = (msg, targetOrigin) => {
        window.parent.postMessage(msg, targetOrigin || window.location.origin);
      };
    </script>
  </body>
</html>`);
        return;
      }

      if (p === "/test-host") {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end(`<!doctype html>
<html>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>ChatbotNg E2E Host</title>
    <style>
      /* Deliberately aggressive host styles to test Shadow DOM isolation */
      * { color: rgb(255, 0, 0) !important; font-family: "Comic Sans MS", cursive !important; }
      button { width: 10px !important; height: 10px !important; background: rgb(0, 255, 0) !important; border: 5px solid orange !important; }
      body { margin: 0; overflow: auto; }
    </style>
  </head>
  <body>
    <button id="custom-trigger">Custom Trigger</button>
    <script src="/dist/widget.js"></script>
  </body>
</html>`);
        return;
      }

      if (p === "/test-esm") {
        res.writeHead(200, { "Content-Type": "text/html; charset=utf-8" });
        res.end(`<!doctype html>
<html>
  <head><meta charset="utf-8"><title>ChatbotNg ESM Host</title></head>
  <body>
    <div id="app"></div>
    <script type="module">
      import { ChatbotNg } from "/dist/widget.esm.js";
      window.__ESM_ChatbotNg = ChatbotNg;
      window.__esmLoaded = true;
    </script>
  </body>
</html>`);
        return;
      }

      const fullPath = path.resolve(rootDir, "." + p);
      if (!fullPath.startsWith(rootDir) || !fs.existsSync(fullPath)) {
        res.writeHead(404);
        res.end("Not found");
        return;
      }
      const ext = path.extname(fullPath);
      const mime =
        ext === ".js"
          ? "application/javascript; charset=utf-8"
          : ext === ".html"
            ? "text/html; charset=utf-8"
            : ext === ".css"
              ? "text/css; charset=utf-8"
              : "application/octet-stream";
      res.writeHead(200, { "Content-Type": mime });
      fs.createReadStream(fullPath).pipe(res);
    });
    s.listen(0, "127.0.0.1", () => {
      const addr = s.address();
      resolve({ server: s, url: `http://127.0.0.1:${addr.port}` });
    });
  });
}

async function launchChrome() {
  const userDataDir = fs.mkdtempSync("/tmp/chatbotng-chrome-");
  const proc = spawn(
    CHROME_PATH,
    [
      "--headless=new",
      "--no-sandbox",
      "--disable-gpu",
      "--disable-dev-shm-usage",
      "--remote-debugging-port=0",
      `--user-data-dir=${userDataDir}`,
      "about:blank",
    ],
    { stdio: ["ignore", "pipe", "pipe"] }
  );

  const wsUrl = await new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("Chrome startup timeout")), 15000);
    let buf = "";
    const onData = (chunk) => {
      buf += chunk.toString();
      const match = buf.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (match) {
        clearTimeout(timer);
        resolve(match[1]);
      }
    };
    proc.stderr.on("data", onData);
    proc.stdout.on("data", onData);
    proc.once("exit", (code) => {
      clearTimeout(timer);
      reject(new Error(`Chrome exited prematurely with code ${code}: ${buf}`));
    });
  });

  // Get first page target
  const portMatch = wsUrl.match(/:(\d+)\//);
  const res = await fetch(`http://127.0.0.1:${portMatch[1]}/json/list`);
  const targets = await res.json();
  const page = targets.find((t) => t.type === "page") || targets[0];

  return { proc, userDataDir, pageWsUrl: page.webSocketDebuggerUrl };
}

function send(method, params = {}) {
  const id = nextId++;
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject });
    ws.send(JSON.stringify({ id, method, params }));
  });
}

async function evaluate(expression, awaitPromise = true) {
  const res = await send("Runtime.evaluate", {
    expression,
    returnByValue: true,
    awaitPromise,
  });
  if (res.exceptionDetails) {
    throw new Error(
      res.exceptionDetails.exception?.description ||
        res.exceptionDetails.text ||
        "Evaluation error"
    );
  }
  return res.result?.value;
}

async function navigate(url) {
  pageErrors.length = 0;
  const loadDone = new Promise((resolve) => {
    const listener = (ev) => {
      const msg = JSON.parse(ev.data);
      if (msg.method === "Page.loadEventFired") {
        ws.removeEventListener("message", listener);
        resolve();
      }
    };
    ws.addEventListener("message", listener);
  });
  await send("Page.navigate", { url });
  await loadDone;
}

async function waitFor(fnExpr, timeoutMs = 5000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const ok = await evaluate(fnExpr);
    if (ok) return ok;
    await new Promise((r) => setTimeout(r, 40));
  }
  throw new Error(`Timed out waiting for: ${fnExpr}`);
}

let tmpUserDataDir;

before(async () => {
  const started = await startStaticServer();
  server = started.server;
  baseUrl = started.url;

  const launched = await launchChrome();
  chrome = launched.proc;
  tmpUserDataDir = launched.userDataDir;
  cdpUrl = launched.pageWsUrl;

  ws = new WebSocket(cdpUrl);
  await new Promise((resolve, reject) => {
    ws.addEventListener("open", resolve, { once: true });
    ws.addEventListener("error", reject, { once: true });
  });

  ws.addEventListener("message", (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.id && pending.has(msg.id)) {
      const { resolve, reject } = pending.get(msg.id);
      pending.delete(msg.id);
      if (msg.error) reject(new Error(msg.error.message));
      else resolve(msg.result);
    } else if (msg.method === "Runtime.exceptionThrown") {
      pageErrors.push(
        msg.params?.exceptionDetails?.exception?.description ||
          msg.params?.exceptionDetails?.text ||
          "Uncaught exception"
      );
    }
  });

  await send("Page.enable");
  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", {
    width: 1280,
    height: 800,
    deviceScaleFactor: 1,
    mobile: false,
  });
});

after(async () => {
  try {
    ws?.close();
  } catch {}
  try {
    chrome?.kill("SIGTERM");
  } catch {}
  try {
    server?.close();
  } catch {}
  if (tmpUserDataDir) {
    fs.rmSync(tmpUserDataDir, { recursive: true, force: true });
  }
});

describe("ChatbotNg Real Browser E2E (Headless Chrome)", () => {
  it("exposes window.ChatbotNg class, initializes, isolates CSS, and lazy-loads iframe", async () => {
    await navigate(`${baseUrl}/test-host`);

    const setup = await evaluate(`(() => {
      if (typeof window.ChatbotNg !== "function") return { err: "missing global" };
      window.__events = [];
      const bot = new ChatbotNg({
        url: ${JSON.stringify(baseUrl)},
        position: "bottom-right",
        appearance: { theme: "light", primaryColor: "#6D45E8", size: "medium" },
        behavior: { rememberState: false, lazyLoad: true, showGreeting: true }
      });
      window.__bot = bot;
      bot.on("open", () => window.__events.push("open"));
      bot.on("close", () => window.__events.push("close"));
      bot.on("ready", () => window.__events.push("ready"));

      const host = document.querySelector("[data-chatbotng-host]");
      const shadow = host.shadowRoot;
      const launcher = shadow.querySelector(".cb-launcher");
      const iframeBefore = shadow.querySelector("iframe");
      const rect = launcher.getBoundingClientRect();
      const cs = getComputedStyle(launcher);
      return {
        hasHost: Boolean(host),
        hasShadow: Boolean(shadow),
        iframeBeforeOpen: Boolean(iframeBefore),
        ariaExpanded: launcher.getAttribute("aria-expanded"),
        ariaLabel: launcher.getAttribute("aria-label"),
        width: Math.round(rect.width),
        height: Math.round(rect.height),
        bg: cs.backgroundColor,
        borderTop: cs.borderTopWidth,
      };
    })()`);

    assert.equal(setup.hasHost, true);
    assert.equal(setup.hasShadow, true);
    assert.equal(setup.iframeBeforeOpen, false, "iframe must be lazy-loaded");
    assert.equal(setup.ariaExpanded, "false");
    assert.match(setup.ariaLabel, /Open/i);
    // Aggressive host CSS (button width:10px, lime bg, orange border) MUST NOT leak into Shadow DOM!
    assert.equal(setup.width, 56);
    assert.equal(setup.height, 56);
    assert.equal(setup.bg, "rgb(109, 69, 232)");
    assert.equal(setup.borderTop, "0px");
    assert.deepEqual(pageErrors, []);
  });

  it("opens popup on click, mounts /embed iframe with safe sandbox, fires open + ready, and closes", async () => {
    await evaluate(`
      document.querySelector("[data-chatbotng-host]").shadowRoot.querySelector(".cb-launcher").click();
    `);

    await waitFor(`window.__events.includes("ready")`);

    await new Promise((r) => setTimeout(r, 320));
    const opened = await evaluate(`(() => {
      const shadow = document.querySelector("[data-chatbotng-host]").shadowRoot;
      const iframe = shadow.querySelector("iframe");
      const popup = shadow.querySelector(".cb-popup");
      const launcher = shadow.querySelector(".cb-launcher");
      return {
        isOpen: window.__bot.isOpen,
        isReady: window.__bot.isReady,
        events: window.__events,
        src: iframe?.getAttribute("src"),
        sandbox: iframe?.getAttribute("sandbox"),
        ariaExpanded: launcher.getAttribute("aria-expanded"),
        popupWidth: popup.offsetWidth,
        popupHeight: popup.offsetHeight,
        bodyOverflow: document.body.style.overflow,
      };
    })()`);

    assert.equal(opened.isOpen, true);
    assert.equal(opened.isReady, true);
    assert.ok(opened.events.includes("open"));
    assert.ok(opened.events.includes("ready"));
    assert.equal(opened.src, `${baseUrl}/embed`);
    assert.match(opened.sandbox, /allow-popups-to-escape-sandbox/);
    assert.match(opened.sandbox, /allow-same-origin/);
    assert.match(opened.sandbox, /allow-scripts/);
    assert.equal(opened.ariaExpanded, "true");
    assert.equal(opened.popupWidth, 400);
    assert.equal(opened.popupHeight, 620);
    assert.equal(opened.bodyOverflow, "");

    // Close via Escape key
    await send("Input.dispatchKeyEvent", {
      type: "keyDown",
      key: "Escape",
      code: "Escape",
    });
    const closed = await evaluate(`({
      isOpen: window.__bot.isOpen,
      events: window.__events,
      ariaExpanded: document.querySelector("[data-chatbotng-host]").shadowRoot.querySelector(".cb-launcher").getAttribute("aria-expanded"),
    })`);
    assert.equal(closed.isOpen, false);
    assert.ok(closed.events.includes("close"));
    assert.equal(closed.ariaExpanded, "false");
  });

  it("supports programmatic toggle(), update(), and validates invalid config", async () => {
    const res = await evaluate(`(() => {
      const bot = window.__bot;
      bot.toggle();
      const afterToggle = bot.isOpen;
      bot.update({
        position: "bottom-left",
        appearance: { theme: "dark", badge: 5, launcherIcon: "support" },
        popup: { width: 450, height: 640, title: "Updated Title" },
      });
      const shadow = document.querySelector("[data-chatbotng-host]").shadowRoot;
      const root = shadow.querySelector(".cb-root");
      const badge = shadow.querySelector(".cb-badge");
      const title = shadow.querySelector(".cb-popup__title");

      let invalidThrew = false;
      try {
        new ChatbotNg({ url: "http://chat.example.com" });
      } catch {
        invalidThrew = true;
      }

      let xssThrew = false;
      try {
        new ChatbotNg({ url: "javascript:alert(1)" });
      } catch {
        xssThrew = true;
      }

      return {
        afterToggle,
        position: root.getAttribute("data-position"),
        theme: root.getAttribute("data-theme"),
        badgeText: badge.textContent,
        badgeVisible: badge.classList.contains("cb-badge--visible"),
        titleText: title.textContent,
        invalidThrew,
        xssThrew,
      };
    })()`);

    assert.equal(res.afterToggle, true);
    assert.equal(res.position, "bottom-left");
    assert.equal(res.theme, "dark");
    assert.equal(res.badgeText, "5");
    assert.equal(res.badgeVisible, true);
    assert.equal(res.titleText, "Updated Title");
    assert.equal(res.invalidThrew, true);
    assert.equal(res.xssThrew, true);
  });

  it("verifies strict postMessage bridge accepts valid iframe messages and ignores forged ones", async () => {
    await evaluate(`(() => {
      window.__unreadEvents = [];
      window.__errEvents = [];
      window.__bot.on("unread", (p) => window.__unreadEvents.push(p));
      window.__bot.on("error", (e) => window.__errEvents.push(e.message));

      // 1. Forged message from host window (wrong event.source)
      window.postMessage(
        { source: "chatbotng", version: 1, type: "unread", payload: { count: 99 } },
        window.location.origin
      );

      // 2. Forged envelope from inside the iframe
      const iframe = document.querySelector("[data-chatbotng-host]").shadowRoot.querySelector("iframe");
      iframe.contentWindow.__sendToHost({ source: "evil", version: 1, type: "unread", payload: { count: 88 } });
      iframe.contentWindow.__sendToHost({ source: "chatbotng", version: 1, type: "exec", payload: { cmd: "bad" } });

      // 3. Legitimate message from inside the iframe
      iframe.contentWindow.__sendToHost({ source: "chatbotng", version: 1, type: "unread", payload: { count: 7 } });
    })()`);

    await waitFor(`window.__unreadEvents.length >= 1`);

    const msgCheck = await evaluate(`({
      unread: window.__unreadEvents,
      badge: document.querySelector("[data-chatbotng-host]").shadowRoot.querySelector(".cb-badge").textContent,
      errs: window.__errEvents,
    })`);

    assert.deepEqual(msgCheck.unread, [{ count: 7 }]);
    assert.equal(msgCheck.badge, "7");
    assert.deepEqual(msgCheck.errs, []);
  });

  it("switches to full-screen mobile layout with scroll lock and restores scroll on close", async () => {
    await send("Emulation.setDeviceMetricsOverride", {
      width: 390,
      height: 844,
      deviceScaleFactor: 2,
      mobile: true,
    });
    // Explicitly dispatch resize in case headless Chrome defers matchMedia change events
    await evaluate(`window.dispatchEvent(new Event("resize"))`);

    await waitFor(`
      document.querySelector("[data-chatbotng-host]").shadowRoot
        .querySelector(".cb-popup").classList.contains("cb-popup--mobile")
    `);

    await new Promise((r) => setTimeout(r, 320));
    const mobileOpen = await evaluate(`(() => {
      const popup = document.querySelector("[data-chatbotng-host]").shadowRoot.querySelector(".cb-popup");
      const cs = getComputedStyle(popup);
      return {
        width: popup.offsetWidth,
        height: popup.offsetHeight,
        borderRadius: cs.borderTopLeftRadius,
        overflow: document.body.style.overflow,
      };
    })()`);

    assert.equal(mobileOpen.width, 390);
    assert.equal(mobileOpen.height, 844);
    assert.equal(mobileOpen.borderRadius, "0px");
    assert.equal(mobileOpen.overflow, "hidden");

    await evaluate(`window.__bot.close();`);
    const afterCloseOverflow = await evaluate(`document.body.style.overflow`);
    assert.equal(afterCloseOverflow, "");

    // Restore desktop viewport
    await send("Emulation.setDeviceMetricsOverride", {
      width: 1280,
      height: 800,
      deviceScaleFactor: 1,
      mobile: false,
    });
  });

  it("supports multiple independent instances and clean destroy()", async () => {
    await navigate(`${baseUrl}/test-host`);

    const multi = await evaluate(`(() => {
      const salesLog = [];
      const supportLog = [];
      const sales = new ChatbotNg({
        url: "${baseUrl}/sales",
        position: "bottom-right",
        behavior: { rememberState: false },
      });
      const support = new ChatbotNg({
        url: "${baseUrl}/support",
        position: "bottom-left",
        behavior: { rememberState: false },
      });
      sales.on("open", () => salesLog.push("open"));
      support.on("open", () => supportLog.push("open"));

      sales.open();
      const hostsBefore = document.querySelectorAll("[data-chatbotng-host]").length;

      sales.destroy();
      sales.open(); // Should be a no-op after destroy
      const hostsAfter = document.querySelectorAll("[data-chatbotng-host]").length;

      support.open();
      return {
        hostsBefore,
        hostsAfter,
        salesLog,
        supportLog,
        salesDestroyed: sales.isDestroyed,
        supportDestroyed: support.isDestroyed,
        supportOpen: support.isOpen,
        supportUrl: support.embedUrl,
      };
    })()`);

    assert.equal(multi.hostsBefore, 2);
    assert.equal(multi.hostsAfter, 1);
    assert.deepEqual(multi.salesLog, ["open"]);
    assert.deepEqual(multi.supportLog, ["open"]);
    assert.equal(multi.salesDestroyed, true);
    assert.equal(multi.supportDestroyed, false);
    assert.equal(multi.supportOpen, true);
    assert.equal(multi.supportUrl, `${baseUrl}/support/embed`);
  });

  it("supports custom launcher mode (hideLauncher: true)", async () => {
    await navigate(`${baseUrl}/test-host`);

    const custom = await evaluate(`(() => {
      const bot = new ChatbotNg({
        url: "${baseUrl}",
        hideLauncher: true,
        behavior: { rememberState: false },
      });
      const shadow = document.querySelector("[data-chatbotng-host]").shadowRoot;
      const launcherWrap = shadow.querySelector(".cb-launcher-wrap");
      const hidden = getComputedStyle(launcherWrap).display === "none";
      document.getElementById("custom-trigger").addEventListener("click", () => bot.toggle());
      document.getElementById("custom-trigger").click();
      return { hidden, isOpen: bot.isOpen };
    })()`);

    assert.equal(custom.hidden, true);
    assert.equal(custom.isOpen, true);
  });

  it("works via native ESM import and React-style mount/unmount/remount lifecycle", async () => {
    await navigate(`${baseUrl}/test-esm`);
    await waitFor(`window.__esmLoaded === true`);

    const esm = await evaluate(`(() => {
      const Cls = window.__ESM_ChatbotNg;
      // Simulate React StrictMode mount -> destroy -> remount
      const a = new Cls({ url: "${baseUrl}", behavior: { rememberState: false } });
      a.destroy();
      const b = new Cls({ url: "${baseUrl}", behavior: { rememberState: false } });
      const count = document.querySelectorAll("[data-chatbotng-host]").length;
      b.open();
      const ok = b.isOpen && !a.isOpen;
      b.destroy();
      return {
        isFunc: typeof Cls === "function",
        sameAsGlobal: Cls === window.ChatbotNg,
        count,
        ok,
        afterCleanup: document.querySelectorAll("[data-chatbotng-host]").length,
      };
    })()`);

    assert.equal(esm.isFunc, true);
    assert.equal(esm.sameAsGlobal, true);
    assert.equal(esm.count, 1);
    assert.equal(esm.ok, true);
    assert.equal(esm.afterCleanup, 0);
    assert.deepEqual(pageErrors, []);
  });
});
