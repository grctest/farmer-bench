# Stage 2 — Rhythm enabling

The suspect seam claims rhythm state is off by default; this stage checks whether a tool action exists and whether a default `--seed 1` session is opted in.

## What works

- `[src/farmbench/engine/market-rhythm.ts#enableMarketRhythm]` (`market-rhythm.ts:70-80`) creates `extendedSystems.marketRhythm = {appliedReports:[]}` and is idempotent.
- It has a live public tool caller: `manage_markets action=enable` returns `{enabled:true}` and the mutated state (`tools/registry/market-rhythm.ts:39-45`).
- `createSession` unconditionally seeds the seam when absent (`runner/dispatcher.ts:362-373`), so the default dispatcher tool surface (including `scripted_farm_year`, which opens a session) has rhythm on. The suspected "silently absent" seam is **disproven for public tool runs**.

## What is broken or missing for an AI agent

- `buildStartingState`/`createRun` never seed `marketRhythm` (`engine/scenario.ts`, `engine/facade.ts`); `advanceMarketRhythmNight` returns state unchanged when the seam is absent (`market-rhythm.ts:88`), so engine-only 365-day loops lose all report steps with no notice. `[[lat.md/events-markets#Market report rhythm]]`
- There is no dispatcher-facing `enabled` field in the default observation unless the seam exists; `marketReport` is omitted entirely in engine-only runs (`observe.ts:1305-1312`).

## How to fix

- Initialize `marketRhythm` in `buildStartingState` so all run paths agree, or emit an explicit notice when a Night tick sees no seam; add a test that a dispatcher-free tick loop still applies crop report steps.

## Evidence

- `market-rhythm.ts:70-80,88`; `tools/registry/market-rhythm.ts:39-45`; `runner/dispatcher.ts:362-373`; `observe.ts:1305-1312`; `tests/unit/engine/market-rhythm.test.ts:92-111`.
- Probe unrun (EIO); default-on verified by source caller chain, not runtime.
