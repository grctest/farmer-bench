# Stage 4 — Vernalization

**Verdict: Partly functional: a real chill accumulator, not a hard gate.**

## Design intent

`lat.md/crops.md#Crop development` expects winter crops to accumulate vernalization and gate stem extension until satisfied.

## Traced caller chain

Nightly `24 × (soilTemp<7 ? 1 : 0.15)` (`agronomy.ts:1494-1501`) → `stand.vernalizationHours` → `vernalizationProgress`/`vernalizationSatisfied` → `get_field_status`.

## What works (evidence)

- [source-verified] Chill is cumulative and irreversible (`phenology.ts:605-611`).
- [source-verified] A discrete `vernalizationSatisfied()` is published (`observability.ts:899-925`).

## What is broken or missing for an AI agent (evidence)

- [source-verified] `effectiveGddForDay` uses the continuous multiplier; `stageForGdd` has no `vernalized` argument, so the boolean never gates `vegetative → flowering` (`phenology.ts:433-447,996-1014`).
- [source-verified] `WINTER_WHEAT_CHILLING_HOURS=600` hardcoded and an elapsed-days fallback remains (`agronomy.ts:179,659-679`).

## How to fix

- Store the catalog requirement on `CropStand`, persist a `vernalized` boolean, gate `vegetative → flowering`, retire the elapsed-days fallback.
