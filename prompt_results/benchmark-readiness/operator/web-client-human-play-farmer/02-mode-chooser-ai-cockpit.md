# Stage 2 — Mode chooser / AI cockpit

## Documented contract

`lat.md/web-client.md` says the launch page at `/` mounts `ModeChooser.tsx`, which remembers the last choice and links to Guided Farm, manual human play, or the AI cockpit; `/ai` combines season-only model configuration (provider, model, session span, runs defaulting to 1, days defaulting to 365), a strategy brief, live job output with log/timeline switch, cancellation and recent AI runs; the provider picker offers only live providers and links to Settings to manage keys.

## What works

- `src/_astro/src/islands/ModeChooser.tsx` links `/game` (Guided farm), `/play` (Manual control), `/ai` (AI control), stores `lastModeStore`, and links Runs/Compare/Settings. Wrapped with `withErrorBoundary`.
- `src/_astro/src/islands/AIScreen.tsx` default state: `runCount = '1'`, `days = '365'`, `sessionSpan = '1'`, provider defaults to `ollama` then prefers a configured `openrouter`/`opencode`; validation bounds use `@bench/providers/job-limits.ts` (`JOB_RUNS_MAX`, `JOB_DAYS_MAX`), and it renders a “Strategy brief” card.
- `src/_astro/src/components/ai/provider-field.tsx` offers only live providers (`openrouter` disabled when unconfigured, `opencode` disabled when unconfigured, `ollama`), and links to `/settings`.
- `src/_astro/src/components/ai/session-span-field.tsx`, `model-select.tsx`, `job-list.tsx`, `live-output.tsx` back the cockpit.

## Broken or missing

- No defect found in this stage. The cockpit uses the shared job-limit constants for the same bounds the server and protocol enforce (`SESSION_SPAN_DAYS = [1,7,30,90,365]`).

## Fix

- None required.
