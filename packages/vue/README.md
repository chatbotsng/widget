# `@chatbotng/vue` (Planned)

> **Status:** Planned future package — **not yet implemented** in the initial v1 release.

This directory reserves the place for the official Vue 3 adapter (component + composable), which will be a thin lifecycle wrapper around the framework-independent `ChatbotNg` core class.

## Planned API

```vue
<script setup lang="ts">
import { ChatbotNg } from "@chatbotng/vue";
</script>

<template>
  <ChatbotNg
    url="https://chat.example.com"
    position="bottom-right"
    :appearance="{ theme: 'light', primaryColor: '#6D45E8' }"
    @open="() => console.log('opened')"
    @close="() => console.log('closed')"
  />
</template>
```

## Adapter Contract

- Instantiates `new ChatbotNg(options)` in `onMounted`.
- Watches reactive options and forwards changes to `instance.update(...)`.
- Calls `instance.destroy()` in `onBeforeUnmount`.
- Reuses the core URL convention, configuration schema, event system, and `postMessage` protocol without duplicating widget logic.
