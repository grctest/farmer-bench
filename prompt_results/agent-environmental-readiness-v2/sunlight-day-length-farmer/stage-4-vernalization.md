# Stage 4 — Vernalization

## What the agent needs

Winter/requirement crops must accumulate vernalization days and hard-gate stem extension until satisfied.

## What works

- Chill is cumulative and irreversible (`agronomy.ts:1494-1501`, `phenology.ts:912-941`); `vernalizationProgress` and `vernalizationSatisfied` are real and published by `get_field_status` (`tools/registry/observability.ts:899-925`). [source-verified]
- `effectiveGddForDay` scales thermal GDD by the vernalized fraction (`phenology.ts:996-1002`), so an unsatisfied crop accrues less development. [source-verified]
- Docs: `lat.md/crops.md#Crops and soil#Crop development`. [source-verified]

## What is broken or missing

- **S-04 (High):** there is no hard stage gate. `stageForGdd` (`phenology.ts:433-447`) has no `vernalized` flag; `vernalizationSatisfied` is a boolean readout only. The 600-hour requirement is hardcoded (`agronomy.ts:178`) and an elapsed-days fallback remains, so a satisfied boolean never blocks `vegetative → flowering`. [source-verified]

## How to fix

Persist a catalog-derived `vernalized` boolean on `CropStand` and gate the `vegetative → flowering` transition on it; retire the elapsed-days fallback and source required chill hours from the catalog.

## Renewal (current source)

Stage is now functional: `stageForStandGdd` (`phenology.ts:563-585`) returns `'vegetative'` for unsatisfied vernalization even when GDD would imply flowering/grain_fill/mature, and `VERNALIZATION_REQUIRED_CHILLING_HOURS` (`:134`) is exported. S-04 is resolved.
