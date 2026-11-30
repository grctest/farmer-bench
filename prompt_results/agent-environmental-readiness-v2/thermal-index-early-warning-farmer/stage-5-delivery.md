# Stage 5 — Delivery

Purpose: check indices reach the agent before losses. **Verdict: partial**

## Design intent

`lat.md/information-programs.md#Sensors and subscriptions`:17; `lat.md/tool-catalog.md#Observation and memory`:9.

## Source verification

- `observe-views.ts:1881-1900` is the delivery path `[source-verified]`.
- `livestock-tick.ts:205-206` consumes the same helper `[source-verified]`.

## What works

Delivery precedes the loss because the tick and observation share helpers.

## What is broken or missing for an AI agent

No read tool and no enabling tool on the rows.

## How to fix

See F1 and F4.

## Evidence

All `[source-verified]`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Partial** against current source: Indices reach observation before losses, but only through observation (F1,F4). Governing symbols re-verified in `src/`: `thiConceptionPenalty`, `WELFARE_MINIMUM_STANDARD`, `normalizeCalibratedSpeciesId`. Leading caveat: [Medium] danger booleans carry no enabling tool and delivery remains observation-only.
