# Stage 3 — Local nutrient deposit

## Question

Driving `applyFertilizerToZones` on half the field at a doubled rate: does only the worked half gain N/P/K and burn locally instead of a whole-field mean?

## Intended contract (docs)

`lat.md/spatial-internals.md#Cell nutrient and spray health:43-47` says realism applications are resolved per cell, with burn thresholds that keep cell-level means from reproducing the legacy whole-field burn bug. The helper's own comment (`spatial-nutrients-spray-health.ts:475-479`) promises "full-rate application for covered zones only … the clean half of a half-field pass never dilutes." `lat.md/crops.md#Nutrients and fertilizer:37-41` describes conversion of rates into N/P/K and soil mutation; `lat.md/nutrient-herd-detail.md#Uptake shapes` describes stage-shaped uptake.

## What works

- The kernel is correct when given two distinct zones. With `rateLbPerAcre 421.6` of `fertilizer-n` (nitrogenFactor 1.1209 kg/ha per lb/ac), a two-zone probe moved only `Z-WORK` N from 95 → 567.55 kg/ha; `Z-CLEAN` stayed at 95; the burn factor at the worked zone was 0.800 vs 1.0 clean; exactly one log line named `Z-WORK` (`p02` `A_twoZoneKernel`).
- The live helper is reachable: `applyFertilizerToZones` is called at `crop-zone-commit.ts:352` from the scheduler's zone-complete branch (`scheduler/index.ts:472`), and a dispatcher `fertilise_field` order completed and wrote `zoneApplicationLogs` (`p02` `B_half-double`, `p04`/`p05`).
- Consumption is bounded: `consumeFertilizer` (`crop-zone-commit.ts:551-585`) debits inventory by `rate × zoneAcres`, so a larger ordered acreage does debit more stock even though the soil effect is not scaled by it.

## What is broken or missing for an AI agent

- **Worked fraction is not an input to the deposit.** `applyFertilizerToZones` (`:480-541`) calls `fertilizerZoneApplication(productId, rateLbPerAcre)` (`:483-485`) — a per-acre rate with no acre fraction — then applies it to every soil in `targetZoneIds` (`:518-528`). Under seed 1 the single zone is the whole 40-acre field, so a 20/40-acre pass at 843.2 lb/ac delivered **945.102 kg/ha** to Z-01, while a 40/40-acre pass at 421.6 lb/ac delivered **472.551 kg/ha**: exactly 2× the whole-field dose for the same total nutrient mass intent (`p02` `B_half-double` vs `B_full-single`). The clean half does not stay clean; it does not even exist as state.
- **The deposited N is write-only for production.** `zoneSoils` is read only by `crop-zone-commit.ts:439-523` (to build the next plot and write it back) and by scenario/type declarations. `agronomy.ts`, `crop-zones.ts`, `grid-tick.ts` and `yield.ts` never read `zoneSoils`; agronomy's burn/spray debit uses `field.sprayDamage` (`agronomy.ts:782-788,944`). The per-cell Liebig+burn kernel `applyCropNutrientUptakeToCell` (`:304-420`) has **zero live callers** (`p06`). So neither the N/P/K gain nor the local burn reaches crop quality, yield, or NAV.
- The agent cannot see the burn it caused: no observation field reports zone nutrient burn, and `get_fertilizer_applications` reads field-level records, not zone-soil deltas.
- The whole-field/zone divergence is large and persistent: after a 1460-tick season, Z-01 soil N = 1040.10 kg/ha while `field.soil.nitrogenKgHa` = 2165.15 (`p05`). Only one of those two truths can be driving settlement, and it is the field one.

## Fix

1. Add `workedShare`/`cellMask` to `applyFertilizerToZones`'s input and scale the applied `NutrientApplication` by the worked share per cell (or write only masked cells to `field.zoneSoils` and a per-cell nitrogen layer); keep the doubled rate on worked cells and zero on clean cells.
2. Route per-zone soil through crop quality: call `applyCropNutrientUptakeToCell` (or an equivalent live reader of `zoneSoils`) from the agronomy/zone tick so zone N/P/K and burn change the zone quality that harvest settles.
3. Add a `nutrientQualityByZone`/burn view to `get_zone_detail`/`observe` so the agent can confirm a local burn rather than inferring it from an application log.

## Evidence citations

`p02.out` `A_twoZoneKernel`, `B_half-double`, `B_full-single`; `p05.out` final `zoneN 1040.101…` and `fieldSoilN 2165.15`; `p06.out` `applyCropNutrientUptakeToCell count 0`; `src/farmbench/engine/spatial-nutrients-spray-health.ts:475-541,304-420`; `src/farmbench/engine/crop-zone-commit.ts:352-360,473-492`; `lat.md/spatial-internals.md#Cell nutrient and spray health:43-47`, `lat.md/crops.md#Nutrients and fertilizer:37-41`.
