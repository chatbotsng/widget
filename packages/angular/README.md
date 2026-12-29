# `@chatbotng/angular` (Planned)

> **Status:** Planned future package — **not yet implemented** in the initial v1 release.

This directory reserves the place for the official Angular adapter (standalone component / injectable service), which will be a thin lifecycle wrapper around the framework-independent `ChatbotNg` core class.

## Planned API

```ts
import { Component } from "@angular/core";
import { ChatbotNgComponent } from "@chatbotng/angular";

@Component({
  standalone: true,
  imports: [ChatbotNgComponent],
  template: `
    <chatbot-ng
      url="https://chat.example.com"
      position="bottom-right"
      [appearance]="{ theme: 'light', primaryColor: '#6D45E8' }"
    ></chatbot-ng>
  `,
})
export class AppComponent {}
```

## Adapter Contract

- Initializes `new ChatbotNg(options)` in `ngAfterViewInit` (browser-only guard for SSR compatibility).
- Forwards input updates in `ngOnChanges` to `instance.update(...)`.
- Calls `instance.destroy()` in `ngOnDestroy`.
- Reuses the core URL convention, configuration schema, event system, and `postMessage` protocol without duplicating widget logic.
