# Stage 3 — Acceptance

## Intended behavior

Before planting, the agent should be able to evaluate whether a crop is acceptable after a field's recorded rotation, including years-since and consecutive-season counts, and see the reasons. `lat.md/land-water#Crop history and rotation` names `rotationAcceptance` and `yearsSinceHistoryCrop` as the evaluators. `lat.md/crops#Crop quality and rotation memory` publishes per-crop intervals (`ROTATION_INTERVAL_YEARS`). Planting too soon is explicitly allowed but penalised — "free will" in `field-history.ts:61-65`.

## What works now

- `rotationAcceptance` (`src/farmbench/engine/field-history.ts:66`) computes `yearsSince`, `consecutiveYears`, `requiredIntervalYears`, `reasons` and a `penaltyFactor` from the bounded history. Probe with a four-year corn history and `currentYearIndex:4` returned `{accepted:true, yearsSince:1, consecutiveYears:4, penaltyFactor:0.85, reasons:['corn on 5 consecutive seasons']}`; with a diverse `corn→soybean→winter_wheat→cover_mix` series it returned `{penaltyFactor:1, reasons:[]}`. The math is correct and deterministic.
- `yearsSinceHistoryCrop` (`field-history.ts:32`) and `yearsSinceCrop` (`crop-quality.ts:485`) agree on years-since.
- Zone-level acceptance `rotationPenaltyForZone` (`src/farmbench/engine/crop-zones.ts:901`) delegates to the same `rotationAcceptance` with `zone.priorCropHistory`, so zone and field paths share thresholds at the helper level.
- Field history is genuinely written at harvest: probe harvest of corn on seed 1 produced `fieldHistory: [{cropId:'corn', yearIndex:0, yieldPerAcre:0}]` (written via `withFieldHistory`, `src/farmbench/engine/crop-completion.ts:1037/1060`).

## What is broken or missing now

- **Acceptance is advisory only (F-09).** `rotationAcceptance` always returns `accepted:true` (`field-history.ts:110`); only impossible records would be rejected, and the function's contract (lines 61-65) says tight planting is allowed. There is no gate, so "acceptance" is a reason list, not a decision the agent can act on mechanically. This matches the documented free-will design but limits the persona's "keep every field acceptable every year" goal to a self-imposed rule.
- **No tool or observation exposes any of this (F-03).** Stage 1 fixes cover this; from the agent's seat, acceptance does not exist as a readable surface before `plant_field`.
- **Harvest-time write order negates in-year acceptance (F-04).** The harvest handler appends history *after* the crop's quality has accrued and at the crop's own `yearIndex`, so the acceptance/penalty from a crop cannot affect that crop. A single 365-day season therefore has no acceptance feedback loop.
- **`yieldPerAcre:0` in the probe history record** suggests the recorded realized-yield value may be zero at settlement time in this path; acceptance itself does not read it, so this is cosmetic for this stage, but it degrades the readout quality.

## Exact fixes

1. Wire a read-only acceptance call into `get_field_rotation` / `FieldObservation` per stage 1 fixes, exposing `yearsSince`, `requiredIntervalYears`, `consecutiveYears`, `reasons` and `penaltyFactor` before planting.
2. If the persona's "acceptable every year" goal should be enforceable, add an optional `strictRotation:true` flag to `plant_field` that rejects when `rotationAcceptance(...).penaltyFactor < 1`, leaving default free-will behaviour intact.
3. Ensure the harvest history record stores the settled `harvestedYieldPerAcre` (from `crop-completion.ts#harvestedYieldPerAcre`) rather than 0, so future acceptance/history reads carry real yield data.
