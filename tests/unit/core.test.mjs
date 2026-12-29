import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { after, before, describe, it } from "node:test";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "../..");
const tmpDir = path.resolve(rootDir, ".unit-tmp");
const tscBin = path.resolve(rootDir, "node_modules/.bin/tsc");

let resolveConfig, mergeConfig, cloneConfig, EventEmitter, parseBridgeMessage;

before(async () => {
  fs.rmSync(tmpDir, { recursive: true, force: true });
  execFileSync(
    tscBin,
    [
      "--ignoreConfig",
      "--target",
      "ES2022",
      "--module",
      "ESNext",
      "--moduleResolution",
      "bundler",
      "--lib",
      "ES2022,DOM",
      "--strict",
      "--noUncheckedIndexedAccess",
      "--exactOptionalPropertyTypes",
      "--outDir",
      tmpDir,
      "src/core/config.ts",
      "src/core/events.ts",
      "src/core/types.ts",
      "src/iframe/communication.ts",
      "src/utils/url.ts",
      "src/utils/color.ts",
      "src/utils/id.ts",
    ],
    { cwd: rootDir, stdio: "inherit" }
  );

  // Add .js extension to emitted relative imports so Node ESM can import directly.
  const patchImports = (dir) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        patchImports(full);
      } else if (entry.name.endsWith(".js")) {
        const src = fs.readFileSync(full, "utf8");
        const patched = src.replace(
          /(from\s+["'])(\.\.?\/[^"']+?)(["'])/g,
          (_, p1, p2, p3) => (p2.endsWith(".js") ? `${p1}${p2}${p3}` : `${p1}${p2}.js${p3}`)
        );
        fs.writeFileSync(full, patched, "utf8");
      }
    }
  };
  patchImports(tmpDir);

  ({ resolveConfig, mergeConfig, cloneConfig } = await import(
    path.join(tmpDir, "core/config.js")
  ));
  ({ EventEmitter } = await import(path.join(tmpDir, "core/events.js")));
  ({ parseBridgeMessage } = await import(path.join(tmpDir, "iframe/communication.js")));
});

after(() => {
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

describe("config resolution & validation", () => {
  it("applies sensible defaults", () => {
    const cfg = resolveConfig({ url: "https://chat.example.com" });
    assert.equal(cfg.embedUrl, "https://chat.example.com/embed");
    assert.equal(cfg.position, "bottom-right");
    assert.equal(cfg.appearance.theme, "light");
    assert.equal(cfg.appearance.primaryColor, "#6D45E8");
    assert.equal(cfg.appearance.iconColor, "#FFFFFF");
    assert.equal(cfg.appearance.launcherIcon, "chat");
    assert.equal(cfg.appearance.size, "medium");
    assert.equal(cfg.popup.width, 400);
    assert.equal(cfg.popup.height, 620);
    assert.equal(cfg.popup.mobileFullScreen, true);
    assert.equal(cfg.behavior.autoOpen, false);
    assert.equal(cfg.behavior.showGreeting, true);
    assert.equal(cfg.behavior.rememberState, true);
    assert.equal(cfg.behavior.lazyLoad, true);
  });

  it("supports top-level theme shorthand with appearance.theme precedence", () => {
    const a = resolveConfig({ url: "https://chat.example.com", theme: "dark" });
    assert.equal(a.appearance.theme, "dark");

    const b = resolveConfig({
      url: "https://chat.example.com",
      theme: "dark",
      appearance: { theme: "light" },
    });
    assert.equal(b.appearance.theme, "light");
  });

  it("computes high-contrast iconColor automatically for light backgrounds", () => {
    const cfg = resolveConfig({
      url: "https://chat.example.com",
      appearance: { primaryColor: "#FDE047" },
    });
    assert.equal(cfg.appearance.iconColor, "#111827");
  });

  it("rejects invalid position, theme, icon, size, and unsafe colors", () => {
    assert.throws(() =>
      resolveConfig({ url: "https://chat.example.com", position: "top-center" })
    );
    assert.throws(() =>
      resolveConfig({ url: "https://chat.example.com", theme: "rainbow" })
    );
    assert.throws(() =>
      resolveConfig({
        url: "https://chat.example.com",
        appearance: { launcherIcon: "evil" },
      })
    );
    assert.throws(() =>
      resolveConfig({
        url: "https://chat.example.com",
        appearance: { size: "huge" },
      })
    );
    assert.throws(() =>
      resolveConfig({
        url: "https://chat.example.com",
        appearance: { primaryColor: "#fff;background:url(evil)" },
      })
    );
  });

  it("merges partial updates without mutating previous snapshot", () => {
    const base = resolveConfig({
      url: "https://chat.example.com",
      appearance: { theme: "light", primaryColor: "#6D45E8" },
      popup: { width: 400, height: 620 },
    });
    const updated = mergeConfig(base, {
      position: "bottom-left",
      appearance: { badge: 4 },
      popup: { width: 460 },
    });

    assert.equal(base.position, "bottom-right");
    assert.equal(base.appearance.badge, false);
    assert.equal(base.popup.width, 400);

    assert.equal(updated.position, "bottom-left");
    assert.equal(updated.appearance.primaryColor, "#6D45E8");
    assert.equal(updated.appearance.badge, 4);
    assert.equal(updated.popup.width, 460);
    assert.equal(updated.popup.height, 620);

    const cloned = cloneConfig(updated);
    cloned.popup.width = 999;
    assert.equal(updated.popup.width, 460);
  });
});

describe("EventEmitter", () => {
  it("keeps listeners strictly isolated per instance", () => {
    const a = new EventEmitter();
    const b = new EventEmitter();
    let countA = 0;
    let countB = 0;
    a.on("open", () => {
      countA += 1;
    });
    b.on("open", () => {
      countB += 1;
    });
    a.emit("open");
    assert.equal(countA, 1);
    assert.equal(countB, 0);
  });

  it("supports off() and removeAllListeners()", () => {
    const emitter = new EventEmitter();
    let hits = 0;
    const handler = () => {
      hits += 1;
    };
    emitter.on("open", handler);
    emitter.emit("open");
    emitter.off("open", handler);
    emitter.emit("open");
    assert.equal(hits, 1);

    emitter.on("close", handler);
    emitter.removeAllListeners();
    emitter.emit("close");
    assert.equal(hits, 1);
    assert.equal(emitter.listenerCount("close"), 0);
  });

  it("isolates errors thrown by listeners", () => {
    const emitter = new EventEmitter();
    let secondCalled = false;
    emitter.on("open", () => {
      throw new Error("boom");
    });
    emitter.on("open", () => {
      secondCalled = true;
    });
    const origErr = console.error;
    console.error = () => {};
    try {
      emitter.emit("open");
    } finally {
      console.error = origErr;
    }
    assert.equal(secondCalled, true);
  });
});

describe("parseBridgeMessage", () => {
  it("accepts valid namespaced messages", () => {
    assert.deepEqual(
      parseBridgeMessage({ source: "chatbotng", version: 1, type: "ready" }),
      { type: "ready" }
    );
    assert.deepEqual(
      parseBridgeMessage({
        source: "chatbotng",
        version: 1,
        type: "unread",
        payload: { count: 5 },
      }),
      { type: "unread", payload: { count: 5 } }
    );
    assert.deepEqual(
      parseBridgeMessage({
        source: "chatbotng",
        version: 1,
        type: "unread",
        payload: { count: true },
      }),
      { type: "unread", payload: { count: 1 } }
    );
    assert.deepEqual(
      parseBridgeMessage({
        source: "chatbotng",
        version: 1,
        type: "resize",
        payload: { width: 1200, height: 100 },
      }),
      { type: "resize", payload: { width: 960, height: 320 } }
    );
    assert.deepEqual(
      parseBridgeMessage({
        source: "chatbotng",
        version: 1,
        type: "conversation:started",
        payload: { conversationId: "abc-123" },
      }),
      { type: "conversation:started", payload: { conversationId: "abc-123" } }
    );
  });

  it("rejects untrusted or malformed messages", () => {
    assert.equal(parseBridgeMessage(null), null);
    assert.equal(parseBridgeMessage("ready"), null);
    assert.equal(parseBridgeMessage([]), null);
    assert.equal(parseBridgeMessage({ source: "other", version: 1, type: "ready" }), null);
    assert.equal(parseBridgeMessage({ source: "chatbotng", version: 2, type: "ready" }), null);
    assert.equal(parseBridgeMessage({ source: "chatbotng", version: 1, type: "exec" }), null);
    assert.equal(
      parseBridgeMessage({
        source: "chatbotng",
        version: 1,
        type: "unread",
        payload: { count: "5" },
      }),
      null
    );
    assert.equal(
      parseBridgeMessage({
        source: "chatbotng",
        version: 1,
        type: "loading",
        payload: { loading: "yes" },
      }),
      null
    );
  });
});
