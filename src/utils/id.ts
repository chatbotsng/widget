/**
 * Generates deterministic short hashes and unique instance identifiers
 * without relying on shared mutable global state where possible.
 */

export function hashString(input: string): string {
  // FNV-1a 32-bit hash for compact deterministic IDs
  let hash = 0x811c9dc5;
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0).toString(36);
}

export function createInstanceId(explicitId: string | undefined, embedUrl: string): string {
  if (typeof explicitId === "string") {
    const cleaned = explicitId.trim().replace(/[^a-zA-Z0-9_-]/g, "-");
    if (cleaned.length > 0) {
      return cleaned.slice(0, 64);
    }
  }
  const suffix = hashString(embedUrl);
  let randomPart = "";
  if (typeof globalThis.crypto?.randomUUID === "function") {
    randomPart = globalThis.crypto.randomUUID().slice(0, 8);
  } else {
    randomPart = Math.random().toString(36).slice(2, 10);
  }
  return `cb-${suffix}-${randomPart}`;
}

export function createStorageKey(explicitId: string | undefined, embedUrl: string): string {
  if (typeof explicitId === "string" && explicitId.trim().length > 0) {
    return `chatbotng:state:${explicitId.trim().replace(/[^a-zA-Z0-9_-]/g, "-").slice(0, 64)}`;
  }
  return `chatbotng:state:${hashString(embedUrl)}`;
}
