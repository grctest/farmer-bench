# Stage 2 — Cut timing

Estimated field harvest moisture, moisture-coupled loss and soybean shatter must be visible and live.

## Intended behavior

`lat.md/crops#Yield and harvest` and `lat.md/crop-operations#Harvest losses` describe moisture-coupled loss and crop-specific shatter.

## What works now (source-verified)

- `moistureCoupledHarvestLossPct` and humidity-aware field drydown are wired into yield (`src/farmbench/engine/crop-completion.ts`, `harvest-moisture.ts`).
- **D-02 partial fix:** `soybeanShatterBushelsPerAcre` now has a live caller at `src/farmbench/engine/crop-completion.ts:865`, so the published shatter rule reaches yield (v3 said it was dead).

## What is broken or missing now

- **D-01:** still no pre-cut moisture forecast (stage 1).
- **D-02 residual:** `calibratedDrydownRatePctPerDay` and `soybeanEmcMoisturePct` (`src/farmbench/engine/calibrated-weather.ts`) remain re-export-only (`harvest-moisture.ts:5-7`), with no production caller (grep-verified).
- **D-06:** `harvest_field` still leaves a `proposed` work order — no `maybeActivateCropWorkOrder` in `src/farmbench/tools/registry/field-work.ts` (grep-verified).

## Exact fixes

1. Wire calibrated drydown/EMC into `estimateHarvestMoisture` (D-02).
2. Auto-bind or return `enablingTool: 'activate_work_order'` from the harvest tool (D-06).

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
