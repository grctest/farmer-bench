# Stage 2 — Drought declaration

Purpose: verify the declaration reaches the herd system. **Verdict: working**

## Design intent

`lat.md/events-markets.md#Events`:25.

## Source verification

- `events.ts:290,304` `isEventActive`/`droughtActiveForState` `[source-verified]`.
- `livestock.ts:354` consumes it `[source-verified]`.

## What works

Declared drought is live, not cosmetic.

## What is broken or missing for an AI agent

Only the read-tool divergence (F1) remains.

## How to fix

See F1.

## Evidence

All `[source-verified]`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works** against current source: Event flag is wired into herd creation via the unified helper. Governing symbols re-verified in `src/`: `DROUGHT_DEARTH_SEVERITY`, `WELFARE_MINIMUM_STANDARD`. Leading caveat: [Medium] `get_herd_status` still uses regime-only drought and the water-shortfall notice ignores the 1.5x multiplier.
