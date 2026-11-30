# Stage 3 — Introductions

Purpose: check introductions drive disease and fox/wildlife flags. **Verdict: partial**

## Design intent

`lat.md/events-markets.md#Events`:25.

## Source verification

- `livestock.ts:355-368` event flags `[source-verified]`.
- `livestock-tick.ts:906` `predationIntroductionMultiplier` `[source-verified]`.

## What works

Introductions genuinely raise disease pressure.

## What is broken or missing for an AI agent

No observed flag to let the agent anticipate them.

## How to fix

See F4.

## Evidence

All `[source-verified]`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Partial** against current source: Introduction multiplier is live, but the flag is not observed (F4). Governing symbols re-verified in `src/`: `MOVEMENT_RECORD_CAP`, `DISPOSAL_COMPOUND_DEADLINE_DAYS`. Leading caveat: [Medium] two divergent risk projections remain and realized loss is not attributed in observation.
