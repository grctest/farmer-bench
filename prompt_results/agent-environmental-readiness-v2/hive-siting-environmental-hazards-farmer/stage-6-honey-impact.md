# Stage 6 — Honey impact (hive-siting farmer)

Verdict: **Works** — lethal siting reduces colony health and saleable honey value.

## What works

- **[S]** `bees.ts:1058-1060` folds `siting?.hazardFactor` (or a `spray_adjacent` fallback) into `sitingHazardFactor`; `bees.ts:790-794` emits a hazard notice naming the percentage of honey and hive value lost.
- **[S]** `bees.ts:1328` persists `sitingHazardFactor` on the apiary row, and `observe-views.ts:2035-2040` publishes it. `lat.md/enterprise-economics.md#Apiary quality` documents that grade downgrades always cut payable cash, and sale paths resolve graded value (`lat.md/compliance-trade.md#Chains and sale paths`).
- **[S]** Drift rolls debit colony health (`bees.ts:1046`), so repeated bad siting compounds into lower population and honey.

## What is broken / missing for an AI agent

- **[S]** The quality status tool (`foundation.ts#apiaryQuality:609-663`) does not publish the factor (`F41-04`), so an agent cannot attribute a honey shortfall to siting without the observation view.
- **[S]** With the stale-`siteKind` placement path (`F41-02`), stock/water siting can score zero honey impact even though the colony sits on a lethal site.

## Fix

Publish the factor in `get_apiary_quality` and guarantee `siteKind` is stamped at placement; no new honey math is needed.

## Evidence

[S] `src/farmbench/engine/bees.ts:790-794,1058-1060,1328`, `src/farmbench/engine/observe-views.ts:2035-2040`, `src/farmbench/tools/registry/foundation.ts:609-663`, `lat.md/enterprise-economics.md#Apiary quality`.

## Renewal (current source)

Renewed 2026-11-30 by source trace only — no live provider, no full test suite. This stage is **Works** against current source: stage 'Honey impact'. Governing symbols re-verified in `src/`: `driftExposureForPlacement`, `MAX_FIELD_SETBACK_M`, `fieldSetbackDistancesFromFeatures`, `WATER_SETBACK_MIN_DISTANCE_M`, `waterSetbackGate`. Leading caveat: [High] no 365-day siting profit lens exists and `manage_bees place` still leaves a stale `siteKind`.
