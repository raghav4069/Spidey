# SPIDEY AI

A superhero-style **fictional suit simulation game** with a glass UI, virtual power modes, voice commands, reports, and a Cloudflare Workers AI chat endpoint.

## Safety and microphone behavior
- All body temperature, energy, shield, scan, and system readings are fictional game values. No real body sensors or physiological controls exist.
- Microphone listening starts only after the user taps **Start listening** and grants browser permission. It runs only while the app is visible; it stops when hidden or closed. Speech recognition support varies by browser/device. Typed chat text is sent to the Cloudflare Worker for AI responses.
- Browser speech recognition may be implemented by the browser vendor; check the browser's own privacy behavior.

## Deploy to Cloudflare
1. Connect this GitHub repository to Cloudflare Workers Builds, or deploy using Wrangler.
2. Ensure the Worker has the Workers AI binding named `AI` (declared in `wrangler.jsonc`).
3. Deploy. Static assets and `/api/chat` are served by the same Worker.
4. Test typed chat first, then grant microphone permission and try voice commands.

The Worker uses `@cf/meta/llama-3.2-3b-instruct`. Check the current Workers AI model catalog and account availability before relying on it.

## Local preview
Use a static server for the front-end. The AI endpoint requires deployment or a Workers-compatible development environment with the `AI` binding configured.

## Voice commands
`Power 50`, `Healing mode`, `Extreme healing`, `Lower power`, `Higher power`, `Hyper power`, `Scan body`, `Body report`, `Show energy`, `Activate spider sense`, `Web shooter`, `Stop everything`.

Hyper mode is a five-minute visual/game sequence and automatically returns to Healing mode.

## Android APK
A GitHub Actions workflow builds a debug APK after a push to `main` or a manual workflow run. Open **Actions → Build SPIDEY Android APK → latest run → Artifacts** and download `SPIDEY-debug-APK`.
This is a debug build for testing, not a Play Store release. Set `window.SPIDEY_AI_ENDPOINT` in `public/index.html` to the deployed Worker origin before building if you want Android chat to use Cloudflare AI.
