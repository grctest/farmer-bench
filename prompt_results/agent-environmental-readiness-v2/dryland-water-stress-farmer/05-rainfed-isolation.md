# 05 — Rainfed-only isolation

## Scope

With irrigation explicitly excluded, does the drought effect stand on its own instead of being masked or rescued by a water tool?

## What works

- The dryland probe never called any water tool. No automatic irrigation ran, and no `irrigationEvents` existed in the seed-1 state (`state.water` stayed undefined).
- `get_field_status.fieldWaterBudget` reported `rightsMl: 0`, `usedMl: 0`, `wellCapacityLpm: 0`, `lastIrrigationYearIndex: null` and `waterPriorityAdvisory.basis: 'no-right'` — the read-side truth matches a no-right farm.
- `irrigate_field` is present in the available tool list (farm management is not removal-gated), but the rainfed strategy simply never calls it.

## What is broken or missing

1. **A rainfed field is silently irrigable via a lazily created default right and well.** `irrigate_field` → `createIrrigateWorkOrder` → `checkIrrigationFeasibility` → `water-rights.ts#ensureFieldWater`. When `state.water` is absent, `ensureFieldWater` creates `WR-F-001` and `WELL-F-001` for any parcel whose features include `home_yard` or `irrigation_pivot` (`parcelSupportsIrrigation`). F-001's features are `["home_yard","shed","hopper"]`, so it qualifies.
   - `defaultRight` gives `DEFAULT_ANNUAL_LIMIT_ML = 25` ML/year (≈ 154 mm over 40 ac); `defaultWellCapacityLpm` gives ≈ 0.42 mm/day.
   - Runtime: `irrigate_field({fieldId:'F-001', mm:10})` returned `WELL_CAPACITY_EXCEEDED` with `wellId:"WELL-F-001"`, `remainingCapacityMm:0.4231256531972009` — **not** `NO_WATER_RIGHT`. So a 0.42 mm/day rescue is available at electricity cost only, while `get_field_status` says `rightsMl:0 / wellCapacityLpm:0`.
   - This both contradicts the readout and gives a rainfed run an unearned rescue seam (25 ML/year) that the brief says is absent.
2. **The drought lens is isolated from water in the published counterfactual.** `src/farmbench/runner/lifecycle-drivers-environmental.ts` registers `dryland-water-stress-farmer` as
   `soilLens('dryland-water-stress-farmer', 'soil.N/P/K + organic matter', FERTILE, DEPLETED, ['rainfed','dryland-stressed'])`.
   The `FERTILE`/`DEPLETED` patches change only `nitrogenKgHa`, `nitrateNitrogenKgHa`, `ammoniumNitrogenKgHa`, `phosphorusKgHa`, `potassiumKgHa`, `organicMatterPct` — never `soil.waterMm`, `et0`, or `climate`.
   Artifact: in `docs/reference/scripted-year-baseline.json` the seed-3 row for `dryland-water-stress-farmer` has the same `carefulHash` (`0f695885…`), `controlHash` (`f76b4b0f…`) and `deltaCents` (+142,479) as `flood-waterlogging-farmer`, `soil-erosion-runoff-farmer`, `nutrient-sufficiency-uptake-farmer`, `rainfall-regime-farmer` and six other lenses. That is a fertility/nutrient proxy, not a water-stress result.
3. **The rainfed flag path is effectively always false in a rainfed run.** `agronomy.ts` computes `irrigated` from `state.water?.irrigationEvents` for the current year. That is correct for a rainfed run (false), but there is no rainfall-only mode flag; `etWaterQualityCounterfactual` still returns an `irrigatedFactor` that no rainfed run can use for calibration. The prompt note that the flag "remains inert" is only half right: if any irrigation event exists, `irrigated` flips true and the 15% demand discount applies for the entire rest of the year, regardless of soil water.
4. **No explicit rainfed/dryland declaration in run config.** `lat.md/land-water.md#Irrigation hazards and frost` and `#Water rights` describe permits and rights, but nothing in the config marks the field as rainfed-only; an agent cannot turn off irrigation capability, only choose not to call it. That leaves the isolation to agent discipline rather than the state surface.

## Why it matters

The prompt's lens only isolates the drought effect if the water seam cannot quietly rescue it. Today (a) the field has an implicit 25 ML/yr well and reports it as zero, and (b) the published "dryland water stress" counterfactual is a fertility comparison. Neither supports a claim that drought is isolated and consequential for this lens.

## How to fix

- Reconcile read and write with `ensureFieldWater`: have `get_field_status.fieldWaterBudget` / `get_water_status` resolve the effective right/well (and show `source: 'default_home_yard'`), **or** make a dryland run reject `irrigate_field` with `NO_WATER_RIGHT` unless a right was explicitly purchased (e.g. drop `home_yard` from `parcelSupportsIrrigation` or gate on a `runConfig.irrigationEnabled` flag).
- Replace the `dryland-water-stress-farmer` counterfactual with a water transform: vary `soil.waterMm` (or a `dryland` drought overlay on `climate`/ET) while holding soil N/P/K fixed; mark it `metric: 'nav'` and pin arm hashes in `tests/unit/consequence-*`.
- Add a `runConfig` rainfed toggle that hides/blocks irrigation tools and records the mode in the observation, so the isolation is auditable.

## Evidence classes

`source-verified` (`water-rights.ts#ensureFieldWater`, `#defaultRight`, `#defaultWell`, `#parcelSupportsIrrigation`; `lifecycle-drivers-environmental.ts`), `runtime-probed` (seed-1 `irrigate_field` and `get_water_status`/`get_field_status`), `artifact` (`docs/reference/scripted-year-baseline.json`).
