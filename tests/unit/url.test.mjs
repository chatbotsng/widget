import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildEmbedUrl } from "../../dist/widget.esm.js";

describe("buildEmbedUrl", () => {
  it("appends /embed to origin URLs", () => {
    const result = buildEmbedUrl("https://chat.example.com");
    assert.equal(result.embedUrl, "https://chat.example.com/embed");
    assert.equal(result.baseUrl, "https://chat.example.com");
    assert.equal(result.origin, "https://chat.example.com");
  });

  it("handles trailing slash without double slash", () => {
    const result = buildEmbedUrl("https://chat.example.com/");
    assert.equal(result.embedUrl, "https://chat.example.com/embed");
  });

  it("appends /embed to custom path prefixes", () => {
    const a = buildEmbedUrl("https://chat.example.com/custom");
    assert.equal(a.embedUrl, "https://chat.example.com/custom/embed");
    assert.equal(a.baseUrl, "https://chat.example.com/custom");

    const b = buildEmbedUrl("https://chat.example.com/custom/");
    assert.equal(b.embedUrl, "https://chat.example.com/custom/embed");
  });

  it("does not duplicate /embed when already present", () => {
    assert.equal(
      buildEmbedUrl("https://chat.example.com/embed").embedUrl,
      "https://chat.example.com/embed"
    );
    assert.equal(
      buildEmbedUrl("https://chat.example.com/embed/").embedUrl,
      "https://chat.example.com/embed"
    );
    assert.equal(
      buildEmbedUrl("https://chat.example.com/custom/embed").embedUrl,
      "https://chat.example.com/custom/embed"
    );
    assert.equal(
      buildEmbedUrl("https://chat.example.com/custom/embed/").embedUrl,
      "https://chat.example.com/custom/embed"
    );
  });

  it("preserves query parameters", () => {
    const result = buildEmbedUrl("https://chat.example.com/custom/?ref=pricing&lang=en");
    assert.equal(
      result.embedUrl,
      "https://chat.example.com/custom/embed?ref=pricing&lang=en"
    );
  });

  it("allows http only for loopback development hosts", () => {
    assert.equal(
      buildEmbedUrl("http://localhost:8080").embedUrl,
      "http://localhost:8080/embed"
    );
    assert.equal(
      buildEmbedUrl("http://127.0.0.1:3000/bot").embedUrl,
      "http://127.0.0.1:3000/bot/embed"
    );
    assert.equal(
      buildEmbedUrl("http://[::1]:5173").embedUrl,
      "http://[::1]:5173/embed"
    );
  });

  it("rejects non-HTTPS production URLs", () => {
    assert.throws(() => buildEmbedUrl("http://chat.example.com"), /HTTPS is required/);
  });

  it("rejects unsafe URL schemes and embedded credentials", () => {
    assert.throws(() => buildEmbedUrl("javascript:alert(1)"), /unsupported URL scheme/);
    assert.throws(() => buildEmbedUrl("data:text/html,<script>"), /unsupported URL scheme/);
    assert.throws(() => buildEmbedUrl("vbscript:msgbox(1)"), /unsupported URL scheme/);
    assert.throws(() => buildEmbedUrl("ftp://chat.example.com"), /unsupported URL scheme/);
    assert.throws(
      () => buildEmbedUrl("https://user:pass@chat.example.com"),
      /embedded credentials/
    );
  });

  it("rejects invalid, empty, or control-character URLs", () => {
    assert.throws(() => buildEmbedUrl(""));
    assert.throws(() => buildEmbedUrl("   "));
    assert.throws(() => buildEmbedUrl("not-a-url"));
    assert.throws(() => buildEmbedUrl("https://chat.example.com/\nfoo"));
    assert.throws(() => buildEmbedUrl(null));
  });
});
