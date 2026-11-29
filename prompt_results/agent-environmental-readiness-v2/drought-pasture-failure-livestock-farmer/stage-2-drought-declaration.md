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
