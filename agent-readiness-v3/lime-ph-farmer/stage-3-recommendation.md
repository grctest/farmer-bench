# Stage 3 — Recommendation: variable-rate lime tons per acre from management zones

## Intended behavior

A pH manager builds management zones from grid samples and derives per-zone lime rates, so amendment spending is targeted rather than blanket (`lat.md/precision-agronomy.md#Precision agronomy#Variable rate`: `buildManagementZones`, `variableRatePrescription`, `limeRecommendationTonsPerAcre`, `applyVariableRateToField`). The helper `limeRecommendationTonsPerAcre` is supposed to convert zone pH and a target into tons/acre.

## What works now

- `buildManagementZones` groups samples into 1–6 deterministic zones by phosphorus/potassium/id (`src/farmbench/engine/soil-variable-rate.ts:74-126`) and is reachable indirectly through a precision-grid `soil_test`, which produced three zones Z-01/Z-02/Z-03 with per-zone pH in the probe (`src/farmbench/tools/registry/field-work.ts:1305-1354`).
- `buildVariableRatePersistence` / `persistVariableRateToField` / `applyVariableRateToField` persist zones and prescription lines into live field state (`src/farmbench/engine/soil-variable-rate.ts:480-602`). The standard-mode branch deliberately writes `managementZones` + `prescriptions` and omits the realism `zones` key (`:561-582`).
- `variable_rate_apply` is registered in `field_work`, phases M/A/E (`src/farmbench/tools/registry/observability.ts:466-475`). It validates zone ids through `fieldZoneIds`, which now includes both `field.zones` and `field.managementZones` (`:69-75`) — so the v2 `ZONE_NOT_FOUND` blocker for `standard` management zones is fixed. Probe: `variable_rate_apply({fieldId:'F-001', zoneRates:[{zoneId:'Z-01', productId:'lime', ratePerAcre:2}]})` returned `OK`, `summary {ok:1, failed:0}`, `mutated:true`, and wrote prescription `RX-VRA-Z-01-lime` plus an audit line.
- `prescriptionRatesByZone` and `fieldPrescriptionRatesByZone` expose per-zone rates (`src/farmbench/engine/soil-variable-rate.ts:332-360`).

## What is broken / missing now

- **There is no variable-rate lime recommendation on the public surface.** `limeRecommendationTonsPerAcre` exists at `src/farmbench/engine/soil-variable-rate.ts:153-165` but a repo-wide search finds no live caller outside its own module and the re-export in `src/farmbench/engine/soil.ts:1066`. No tool calls it. The agent must invent a rate; the design's "tons per acre from management zones" is a dead helper. This is LIME-4.
- **`PrescriptionNutrient` has no `'lime'` member** — it is `'nitrogen' | 'phosphorus' | 'potassium'` (`src/farmbench/engine/soil-variable-rate.ts:129`). `variableRatePrescription` therefore only computes P/K/N rates (`:180-212`), and `buildVariableRatePersistence` defaults to P and K and maps products to `fertilizer-p2o5`/`fertilizer-k2o`/`fertilizer-n` (`:494-507`). Lime cannot enter the prescription builder.
- **`variable_rate_apply` with `productId:'lime'` is a no-op on soil.** The probe compared `field.soil.ph` before (6.5), immediately after (6.5), and three days after (6.5) the call, with `field.lime === undefined` throughout. The handler writes `unit:'lb/ac'`, `status:'applied'`, and an audit log with `kind:'fertilizer'` (`src/farmbench/tools/registry/observability.ts:640-695,706-735`); it never calls `applyLime`, posts no ledger entry, and consumes no lime inventory. This is LIME-3.
- **The written rate is in the wrong unit for lime.** Lime work orders take `tonsPerAcre` (0–10] (`src/farmbench/tools/registry-work-order-lime.ts:50-69`), but the VRA path stamps `lb/ac` and a `"fertilizer"` kind. Even if a downstream reader picked up the prescription, the unit/kind would be incompatible with lime settlement.
- **`get_management_zones` reports zero zones under `standard`.** The precision-grid test creates `field.managementZones`, but `get_management_zones` calls `describeFieldZones` (`src/farmbench/tools/registry/advanced-systems.ts:1565`), which reads only `field.zones` (`src/farmbench/engine/field-zones.ts:450-465`). Probe after a grid test: `zoneCount: 0`, `zones: []` while `field.managementZones` held three entries. `get_zone_detail` has the same limitation. This is LIME-7.

## Exact fixes

- Add `'lime'` to `PrescriptionNutrient`, implement a lime branch in `variableRatePrescription` that calls `limeRecommendationTonsPerAcre` per zone, and map product `lime` with a `t/ac` unit (`src/farmbench/engine/soil-variable-rate.ts:129,180-212,494-512`).
- Wire `limeRecommendationTonsPerAcre` to the public surface: either a `variable_rate_apply` branch that, for `productId === 'lime'`, creates `apply_lime`-style `lime_soil` work orders scoped per zone using zone acres and `tonsPerAcre`, or a dedicated `recommend_lime` read tool that returns `limeRecommendationTonsPerAcre` per zone. Do not leave the helper as a published-only symbol (LIME-3/LIME-4).
- Change the VRA audit-log kind for lime from `"fertilizer"` to `"lime_soil"` and store rate in `t/ac` (`src/farmbench/tools/registry/observability.ts:640-695`).
- Make `describeFieldZones` fall back to `field.managementZones` when `field.zones` is absent (`src/farmbench/engine/field-zones.ts:450-465`), so `get_management_zones` and `get_zone_detail` see the three zones under `standard` (LIME-7). Keep `field.zones` as the authority when present so realism hashes are unchanged.
- Fix zone-acre rounding before enabling zone-scoped lime (see stage 4 / LIME-2); otherwise any wired VRA-lime recommendation will crash the next tick.
