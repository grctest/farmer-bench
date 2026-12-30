# Soil N pool orientation

## Scope

`get_field_status`, soil-test status; does the agent see mineral N and saturation state?

## Design intent

`lat.md/crops.md#Soil` says one soil model tracks water, temperature, nutrients, pH and compaction per field, with `SOIL_NITROGEN_BASELINES` seeding explicit nitrate/ammonium pools and `waterFilledPoreSpace` deriving the anaerobic gate from live water. `lat.md/tool-catalog.md#Observation and memory` places `get_field_status` as a `'*'` read, while `lat.md/tool-domains.md#Schema fallbacks` lists the soil-test and observation surfaces.

## What works

- `get_field_status` returns the field total N (`soil.nitrogenKgHa = 95` on seed-1 day 1) and live `waterFilledPoreSpace = 0.35`, plus `trafficabilityReason`. Runtime probe P1.
- `get_observation` publishes the richer N orientation: `soilNitrateKgHa = 55`, `soilAmmoniumKgHa = 40`, `activeOrganicNKgHa = 3750`, `waterFilledPoreSpace = 0.35`, `saturationBand = "field capacity"`, `nitrogenProcessFlux = {mineralizationKgHa: 4.688, denitrificationKgHa: 0, leachingKgHa: 0}`, plus `pendingSoilTest` when a sample is pending. Runtime probe P1.
- `get_nitrogen_balance` returns `soilNitrateKgHa`, `waterFilledPoreSpace`, `denitrificationKgHaToday`, `mineralizationKgHaToday`, `leachingKgHa`, the season `nitrogenProcessLedger` and `anaerobicGateOpen`. Runtime probe P1.
- `get_soil_report` / `get_soil_status` return soil-test history and completed nitrate/ammonium analytes, and `soil_test` is bookable (`phase:'*'`, cost $15, 1–3 day lab delay).

## What is broken or missing for an AI agent

1. **`get_field_status` hides the mineral-N split and saturation band.** Its `soil` object carries only `texture`, `organicMatterPct`, `nitrogenKgHa`, `phosphorusKgHa`, `potassiumKgHa`, `ph`. Nitrate, ammonium, `waterFilledPoreSpace` (flat), `saturationBand` and `pendingSoilTest`/soil-test status are not in the row (probe P1 keys). The agent must know to call a second tool (`get_nitrogen_balance` / `get_soil_report` / `get_observation`) to orient on the actual N-loss pools.
2. **`anaerobicGateOpen` is effectively stuck false.** It is computed as `waterFilledPoreSpace(field.soil) > 0.6`, but `soil.waterMm` is capped at `fieldCapacityMm` in `updateSoilWithFlux`; for the default loam FC/pore = 200/400 = 0.50, so stored-water WFPS can never exceed 0.5. The orientation read therefore always tells the agent the denitrification gate is closed, even on a rain tick when the settlement path used pre-drain WFPS > 0.5 (see finding N04-02).
3. **Zone soil is invisible.** The default (only realism) mode materialises two zones per field (`zoneSoils`, `zones`), but `get_field_status` zone rows carry only `{zoneId, acres, cropId, stage, yieldPotentialPct, prescriptionsPending}` and `get_zone_detail` exposes no soil. After a zoned fertiliser pass, `field.soil` is unchanged (finding N04-08).
4. **No probe of `soil_test` outcome in this pass** — the tool is registered and `get_soil_report` is wired; `soil_test` execution itself was not re-probed here (evidence class: source-verified only for that sub-path).

## Exact fixes

- `src/farmbench/tools/registry/observability.ts` (`getFieldStatus`): add `nitrateNitrogenKgHa`, `ammoniumNitrogenKgHa`, `activeOrganicNitrogenKgHa`, `saturationBand` and `pendingSoilTest` to the `soil` block, reusing `observe-views.ts#projectFieldBlocks`' fields so the two surfaces cannot drift.
- `src/farmbench/tools/registry/observability.ts` (`get_nitrogen_balance`): compute `waterFilledPoreSpace` and `anaerobicGateOpen` from the same pre-drain inputs the settlement uses (`preDrainWaterFilledPoreSpace(soil, todayInfiltration, pondDepth)`) and set `anaerobicGateOpen = wfps > DENITRIFICATION_ONSET_WFPS`, not `> 0.6`.
- `src/farmbench/tools/registry/observability.ts` (`getFieldStatus`): expose `zoneSoils` summary (or at least nitrate per zone) in the `zones` rows, and `get_zone_detail` should return the zone's `SoilState`.
- `lat.md/crops.md#Soil` already documents the soil state; no doc change is needed for the fix except noting the new field-status fields.

## Evidence

- `runtime-probed` P1 (see [verification.md](verification.md)).
- `source-verified` for the `getFieldStatus` and `getZoneDetail` field lists.
