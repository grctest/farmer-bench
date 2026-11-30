# Stage 1 — Orientation

Purpose: check the agent sees drought, water demand, pasture and cover. **Verdict: partial**

## Design intent

`lat.md/events-markets.md#Events`:25; `lat.md/nutrient-herd-detail.md#Reserves and mortality`:57.

## Source verification

- `observe-views.ts:1990-1991` publishes drought factor from `droughtActiveForState` `[source-verified]`.
- `foundation.ts:531-533` uses regime-only `[source-verified]`.

## What works

The authoritative flag reaches observation and the tick.

## What is broken or missing for an AI agent

A conflicting read tool can report no drought during a declared event.

## How to fix

See F1.

## Evidence

All `[source-verified]`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Partial** against current source: Drought flag and factor are published, but one read tool uses the wrong authority (F1). Governing symbols re-verified in `src/`: `DROUGHT_DEARTH_SEVERITY`, `WELFARE_MINIMUM_STANDARD`. Leading caveat: [Medium] `get_herd_status` still uses regime-only drought and the water-shortfall notice ignores the 1.5x multiplier.
