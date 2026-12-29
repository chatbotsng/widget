# `@chatbotng/react` (Planned)

> **Status:** Planned future package — **not yet implemented** in the initial v1 release.

This directory reserves the place for the official React adapter, which will be a thin lifecycle wrapper around the framework-independent `ChatbotNg` core class.

## Planned API

```jsx
import { ChatbotNg } from "@chatbotng/react";

function App() {
  return (
    <ChatbotNg
      url="https://chat.example.com"
      position="bottom-right"
      appearance={{ theme: "light", primaryColor: "#6D45E8" }}
      onOpen={() => console.log("opened")}
      onClose={() => console.log("closed")}
      onReady={() => console.log("ready")}
      onError={(err) => console.error(err)}
    />
  );
}
```

## Adapter Contract

- Instantiates `new ChatbotNg(options)` on mount.
- Handles React 18/19 Strict Mode safely without creating duplicate instances.
- Calls `instance.update(...)` when reactive props change.
- Calls `instance.destroy()` on unmount.
- Reuses the exact same configuration contract, URL normalization, event system, and `postMessage` protocol as the vanilla JS core.

Until `@chatbotng/react` is published, React apps can use the core `@chatbotsng/widget` package directly inside a `useEffect` hook.
