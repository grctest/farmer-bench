# 57 Findings and fixes (severity-ranked)

No Critical findings. Dispositions: **SP-01 still open** (Medium, `get_field_status` lacks persisted target); **SP-02 half-resolved** (hard blocks when plate/meter supplied or cross-crop cleanout unverified; omission/attestation bypass remains, Medium); **SP-03 resolved** (deprecated `crustingStandFactor` delegates; live callers pass actual texture — confirmed).

## High

### SP-57-U1 — Seedbed population factor compares catalog-rate units against plants/acre target
- Evidence: `plantingSeedbedFactor` uses `seedUnits/acres` raw vs `targetPopulationPerAcre` (`crop-interventions.ts:68-76`); conversion exists (`seedRateSeedsPerAcre`, `seed-populations.ts:203`) and is used for the band warning in the same handler (`registry-work-order-planting.ts:845-869`) but not here. Arithmetic: bu/lb crop at correct rate+target → ratio≈0 → factor 0.46.
- Exact fix: in `src/farmbench/engine/crop-interventions.ts#plantingSeedbedFactor`, add required `seedRateUnit` + `cropId` inputs and compute `populationPerAcre = seedRateSeedsPerAcre(cropId, {quantity: seedUnits/acres, unit: seedRateUnit, component}) ?? seedUnits/acres`; pass them from `crop-completion.ts:978` (effectData already carries `seedUnit` and cropId). Also validate in `createPlantingWorkOrder` that `targetPopulationPerAcre` is within 0.1×–10× of the band midpoint, else `VALIDATION_ERROR` with band in data (prevents unit confusion at the door). Keep zone path (`crop-zones.ts:474-480`, already ratio-based) unchanged.
- Regression (+): soybean (lb/ac) at catalog rate, `targetPopulationPerAcre` = guide final stand → seedbedFactor population leg = 1.0, stand potential ≈ no-target control (±1%). Regression (−): target set in rate units (e.g. 0.4) → door validation refuses with band; omitted target → factor unchanged from today (catalog populationFactor path).

## Medium

### SP-01 — `get_field_status` does not publish persisted `targetPlantsPerAcre`
- Evidence: absent in `observability.ts` getFieldStatus (grep-verified); persisted at `crop-completion.ts:1079-1083`; published elsewhere (`w3-read-tools.ts:96`, trigger-table in replant advice).
- Exact fix: add `targetPlantsPerAcre: field.cropStand?.targetPlantsPerAcre ?? null` beside `emergedPlantsPerAcre` at `observability.ts:631`. In `get_replant_advice`, prefer `stand.targetPlantsPerAcre` over `REPLANT_TRIGGERS` target when present, echoing `targetSource: 'planted'|'trigger_table'`.
- Regression (+): plant with custom target 20000 corn → both reads show 20000 + emerged. Regression (−): trigger-table crop with no custom target → status null, advice shows table target with source label; no stand → null/false as today.

### SP-02 — Plate/meter/cleanout bypass by omission or attestation
- Evidence: hard refusals only when args supplied (`registry-work-order-planting.ts:1035-1086`); omission → neutral setup (unless machine stamps plate); `tenderCleanoutVerified` is a caller boolean with no persisted cleanout event.
- Exact fix: require plate/meter resolution from machine `configure` stamp when caller omits (compute `effectivePlate` at order creation as completion does at `crop-completion.ts:914-924`; if neither caller nor stamp supplies a plate, refuse `PLATE_REQUIRED` → `configure_machine`); for cleanout, check a persisted last-cleanout stamp on the tender/machine record instead of the boolean (boolean becomes advisory echo in ignoredArgs).
- Regression (+): configured planter with correct plate stamp, args omitted → planting proceeds, setupFactor from stamped plate. Regression (−): no stamp + no plate arg → `PLATE_REQUIRED`, no order/seed charge; tender with no cleanout stamp + cross-crop prior → `TENDER_CLEANOUT_REQUIRED` even if caller passes `tenderCleanoutVerified:true`.

### SP-57-V1 — `emergedPlantsPerAcre` stamped only when crusting loss > 0
- Evidence: telemetry gate `crustLossFraction > 0` (`agronomy.ts:1905-1912`); thin-stand alert + replant advice key off emerged (`observe-alerts.ts:1180-1188`, `observability.ts:2637-2648`).
- Exact fix: stamp emerged plants every Night tick for stands before emergence close (compute emerged from planted seeds × establishment factors at completion and store preliminary value in `createCropStand`), not only on crusting.
- Regression (+): low seedUnits planting (populationFactor 0.5) → next field read shows emerged ≈ 0.5×target and thin-stand alert fires pre-window-close. Regression (−): full-rate planting → emerged ≈ target, no alert, value unchanged.

## Low

### SP-57-T1 — Replant feasibility uses ×15 GDD/day in refusal, ×12 in advice
- Evidence: `registry-work-order-planting.ts:627` vs `observability.ts:2661` / canonical `remainingSeasonGddForDay` (`varieties.ts:247-255`).
- Exact fix: replace both with `remainingSeasonGddForDay(state.clock.day)`.
- Regression (+): advice-feasible stand → refusal economics agree feasible. Regression (−): late-season stand infeasible in both reads.

### SP-57-T2 — `get_replant_advice` enablingTool is `'plant'` not `'plant_field'`
- Evidence: `observability.ts:2684`. Alias resolution may save it; publish canonical name.
- Exact fix: change to `'plant_field'`. Regression (+): agents following hint reach the tool directly. Regression (−): none (string only).

## Proposed suites (not run)
`tests/unit/agent-readiness-v6-seedbed-units.test.ts`, `-seedbed-target-read.test.ts`, `-seedbed-emergence.test.ts` with pairs above via `invokeTool`, seed 1, one seeds/ac crop (corn) and one lb/ac crop (soybean).
