# Dialog browser proof

Screenshots, axe scans and keyboard checks for the guided action dialogs. They
run against a dev-only harness page (`/dev/dialog-harness`) on the Astro dev
server, so no farm session or API is needed.

```bash
# once per machine, as root or with sudo:
bunx playwright install-deps chromium
bunx playwright install chromium

# from src/_astro:
bun run e2e:dialogs
bun run e2e:dialogs -- --update-snapshots   # refresh baselines
```

Projects: desktop light, mobile light (360 px) and desktop dark. Baselines
live beside the spec in `dialogs.e2e.ts-snapshots/`.
