# Findings and fixes

Severity-ranked findings for `prompts/environmental-prompts/04-wet-soil-nitrogen-loss-farmer.md`, re-derived on 2026-12-28 from the current `src/` tree plus fixed-seed dispatcher probes. Each finding names the exact file/symbol to change. Evidence classes: `source-verified`, `runtime-probed`, `unverified`.

## N04-01 - High - Wet-spring retention is not driven by actual spring rain

- **Severity:** High
- **Evidence:** `runtime-probed` (P5); `source-verified`.
- **Where:** `src/farmbench/engine/nutrient-timing.ts#wetSpringRetention`; `src/farmbench/tools/work-order-planning.ts#fallNitrogenOrderCheck`; `src/farmbench/engine/nutrient-recommendations.ts#fallNitrogenAssessment`.
- **What happens:** `fallNitrogenOrderCheck` reads `springPrecipMm` from the caller and defaults it to `0` (`input.springPrecipMm ?? 0`). Probe P5: booking fall urea with `springPrecipMm: 0` persists `nitrogenRetentionFactor: 0.875`; with `springPrecipMm: 300` it persists `0.625`. `wetSpringRetentionFromHistory` (which could derive the value from observed daily precipitation) has **no production caller**. The agent can pick its own loss factor, and an honest agent that omits the field gets the 0-mm (mildest) loss instead of the field's real spring rain.
- **Fix:** in `fallNitrogenOrderCheck` / `createFertilizerWorkOrder` compute the spring precipitation from persisted field weather (`weatherForRunDay`/`nextFieldRainAccumulator` over days ≤ application day) rather than trusting `input.springPrecipMm`; echo the caller value as `ignoredArgs` if it differs. Alternatively wire `wetSpringRetentionFromHistory` to the published 90-day window and remove the caller path.

## N04-02 - High - Denitrification readouts report zero while settlement can lose N

- **Severity:** High
- **Evidence:** `runtime-probed` (P1, P2); `source-verified`.
- **Where:** `src/farmbench/tools/registry/observability.ts` (`get_nitrogen_balance`); `src/farmbench/engine/observe-views.ts#projectFieldBlocks`; `src/farmbench/engine/observe-alerts.ts#environmentalReadinessAlerts`.
- **What happens:** the settlement computes denitrification from `preDrainWaterFilledPoreSpace` (`water + infiltrated + ponded`), but every readout uses `waterFilledPoreSpace(field.soil)` (stored water only). On the default loam stored WFPS is capped at 0.50 (FC/pore), so `denitrificationKgHaToday` is always 0 and `anaerobicGateOpen` (`wfps > 0.6`) is structurally unreachable. The agent is told the anaerobic gate is closed even on a tick where the settlement denitrified.
- **Fix:** in `get_nitrogen_balance` and `projectFieldBlocks`, compute the displayed flux with the same pre-drain inputs the settlement uses (today's precipitation / pond depth), or publish the last settled `nitrogenProcessFlux` instead of re-deriving. Change `anaerobicGateOpen` to `preDrainWfps > DENITRIFICATION_ONSET_WFPS`. In `environmentalReadinessAlerts` use the same pre-drain WFPS for `soil:wfps:<field>`.

## N04-03 - High - Rain-driven saturation and N loss are unreachable in the live weather

- **Severity:** High
- **Evidence:** `runtime-probed` (P3); `source-verified`.
- **Where:** `src/farmbench/engine/soil.ts#DENITRIFICATION_ONSET_WFPS`, `#dailyDenitrificationLossKgHa`, `#nitrateLeachingKgHa`, `#updateSoilWithFlux`; `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`.
- **What happens:** `soil.waterMm` is capped at `fieldCapacityMm` in `updateSoilWithFlux`; for loam FC/pore = 0.50, exactly the denitrification onset, and `dailyDenitrificationLossKgHa` returns 0 at or below onset. Only a single 6-hour infiltration (precip/4) can raise pre-drain WFPS beyond 0.50. Across seeds 1/2/3/5/7/10, denitrification was **0 in five seeds and 0.07 kg/ha in the wettest (seed 3)**; leaching was 0 in four seeds, 2.1 kg/ha on seed 1 and 8.8 kg/ha on seed 3 (11.3 with tile). Seed 1 (`--seed 1`) produced 967 mm of field rain and 2.1 kg/ha of leaching for the year, versus 691 kg/ha of mineralisation.
- **Fix:** evaluate saturation once per day on the day's peak WFPS (aggregate the four ticks) or lower `DENITRIFICATION_ONSET_WFPS` to a value reachable below field capacity (e.g. 0.42). Pass the ponded depth into `updateSoilWithFlux` (see N04-10) so ponding can push WFPS past the gate. Re-run `runAllLensCounterfactuals` after recalibration to confirm the careful arm prices above the control.

## N04-04 - High - Zoned fertiliser credits zoneSoils, not field.soil

- **Severity:** High
- **Evidence:** `runtime-probed` (P4); `source-verified`.
- **Where:** `src/farmbench/engine/crop-zone-commit.ts` (fertilize branch and `writeZonePlots`); `src/farmbench/tools/registry/observability.ts` (`getFieldStatus`, `get_nitrogen_balance`); `src/farmbench/engine/agronomy.ts` (zoned quality block).
- **What happens:** the default field is zoned. A completed 100 lb/ac × 40 ac fertiliser pass raised `field.zoneSoils` nitrate 55 → 130.097 in both zones, but `field.soil.nitrateNitrogenKgHa` remained 55 and total N moved only by mineralisation (95 → 98.89). `get_field_status`, `get_nitrogen_balance`, `get_nutrient_status` and the field-level `applyCropNutrientUptake` all read `field.soil`, and no readout exposes `zoneSoils` (the `zones` rows and `get_zone_detail` carry no soil). The agent sees the application recorded but the N pool unchanged.
- **Fix:** in `writeZonePlots`, recompute `field.soil` as the acreage-weighted blend of `zoneSoils` (and keep the nitrate/ammonium invariant), or switch every field reader and the whole-field crop nutrient uptake to `zoneSoils`. In the same pass, add zone soil fields to `get_field_status` zone rows / `get_zone_detail`.

## N04-05 - High - Fertiliser work-order auto-bind is a dead end

- **Severity:** High
- **Evidence:** `runtime-probed` (P4); `source-verified`.
- **Where:** `src/farmbench/tools/registry-work-order-zones.ts#bindRunnableCropWorkOrder`; `src/farmbench/tools/registry-work-orders.ts#activateCropWorkOrderCore`; `src/farmbench/tools/registry-work-order-activation.ts`.
- **What happens:** the starting farm owns no `fertilize`-capable machine. `bindRunnableCropWorkOrder` has implement+power pairing for `harvest` and `spray` but not `fertilize`, so it tries each free machine as a lone power unit, fails capability/power checks, and queues the order with `pausedReason: 'phase_capacity'`. Afterwards `activate_work_order` sees `order.status === 'queued'` and returns `OK {alreadyScheduled: true}` without binding anything. Even passing `machineId` + `attachmentId` to `fertilise_field` fails with `NO_CAPABLE_EQUIPMENT` because `activateCropWorkOrderCore` calls `activateOperationWorkOrder({id, machineId, operatorId})` and never forwards the attachment. The only working path (probe P4) is `buy_machine` a spreader → `configure_machine` onto a tractor → `fertilise_field`.
- **Fix:** add a `fertilize` pairing branch in `bindRunnableCropWorkOrder` mirroring the `spray` branch (tractor power unit + spreader attachment + operator). Forward `attachmentId`/`implementId` from `activateCropWorkOrderCore` to `activateOperationWorkOrder`. Do not treat a `queued` order with `machineId === null` as `alreadyScheduled` in `activate_work_order`; either re-bind or return an actionable `NO_CAPABLE_EQUIPMENT` with `enablingTool: 'buy_machine'`/`'configure_machine'`.

## N04-06 - Medium - Spring N applications bypass wet-spring retention entirely

- **Severity:** Medium
- **Evidence:** `source-verified`.
- **Where:** `src/farmbench/tools/work-order-planning.ts#fallNitrogenOrderCheck`; `src/farmbench/engine/crop-operations.ts#nitrogenRetentionEfficacyForOrder`.
- **What happens:** `fallNitrogenOrderCheck` returns `null` for any application before day 274 unless the caller supplied explicit timing inputs. A spring application therefore gets `nitrogenRetentionFactor` omitted (`undefined` → 1.0) and only the split-N factor applies. The wet-spring retention model is only reachable for fall bookings.
- **Fix:** run the wet-spring assessment for spring applications too (using the field's observed/real spring precipitation since N04-01) and persist the factor on `effectData`; distinguish a wet-spring loss from the split-N factor in the result warnings.

## N04-07 - Medium - No agent-facing mass-balance residual

- **Severity:** Medium
- **Evidence:** `source-verified`; `runtime-probed` (P4).
- **Where:** `src/farmbench/tools/registry/observability.ts` (`get_nitrogen_balance`); `src/farmbench/engine/soil.ts#nutrientMassBalance`; `src/farmbench/tools/registry/observe.ts#get_fertilizer_applications`.
- **What happens:** no tool computes or returns a closing N residual (opening − applied + mineralised − uptake − losses − closing). The season ledger covers only `updateSoilWithFlux`'s three fluxes and excludes application-time retention losses (split-N 0.67/0.75, wet-spring 0.875, urea volatilisation 0.8/0.55), which are applied before the N enters the pool. Applied record is 4,000 lb while the credited N is ~2,680 lb; the agent cannot compute what landed.
- **Fix:** add a `get_nitrogen_account` read (or extend `get_nitrogen_balance`) using `nutrientMassBalance` to return the full arithmetic and a `reconciled` flag. Expose `quantityAppliedLb`, `nitrogenRetentionFactor`, `quantityCreditedLb` on `get_fertilizer_applications`.

## N04-08 - Medium - Leaching readout uses rain or design drainage, not actual drainage

- **Severity:** Medium
- **Evidence:** `runtime-probed` (P2, P6); `source-verified`.
- **Where:** `src/farmbench/tools/registry/observability.ts` (`get_nitrogen_balance`); `src/farmbench/engine/observe-views.ts#projectFieldBlocks`.
- **What happens:** both reads pass yesterday's `rainMmLast24h` (no tile) or `effectiveDrainageCoefficientMmPerDay(field.drainage)` (with tile) to `nitrateLeachingKgHa` instead of the actual per-tick drainage. Probe P2: after a 24.6 mm rain day the readout reported 8.07 kg/ha of leaching while the season ledger held 1.20 kg/ha; with a tile installed the readout is pinned to 15% of nitrate per day even when no water drained.
- **Fix:** store the last settled `waterFlux.drainageMm` / `tileDrainageMm` on the field (or expose the ledger) and pass those to `nitrateLeachingKgHa` in both reads; label the value `lastSettled` rather than `today` when it is a projection.

## N04-09 - Medium - Zoned fertiliser under-consumes inventory

- **Severity:** Medium
- **Evidence:** `runtime-probed` (P4); `source-verified`.
- **Where:** `src/farmbench/engine/crop-zone-commit.ts#consumeFertilizer`.
- **What happens:** `consumeFertilizer` computes `zoneAcres = order.zones?.find(...)?.acres ?? 1`. A whole-field fertiliser work order has no `zones` array (probe P4: order keys contain no `zones`), so each zone consumed `100 lb × 1 ac` instead of `100 lb × 20 ac`. Probe P4: inventory went 100,000 → 99,800 lb for a pass whose application record says `quantityLb: 4000`. The field receives the full N while paying for 5% of it.
- **Fix:** resolve the zone acreage from the field's `zones` by `zoneId` (`field.zones.find(z => z.id === zoneId)?.acres`) rather than `order.zones`, and guard with an invariant that total consumed lb equals `order.acres × rateLbPerAcre`.

## N04-10 - Medium - Live soil flux never receives ponded water

- **Severity:** Medium
- **Evidence:** `source-verified`; `runtime-probed` (P2 max WFPS 0.35).
- **Where:** `src/farmbench/engine/agronomy-field-weather.ts#settleFieldWeatherAndSoil`; `src/farmbench/engine/soil.ts#updateSoilWithFlux`.
- **What happens:** `updateSoilWithFlux` accepts `pondedWaterMm` and feeds it to `preDrainWaterFilledPoreSpace`, but `settleFieldWeatherAndSoil` omits the argument and computes `pondDepthMm` only after the soil update. Surface water that runs off never raises the WFPS that drives denitrification, and `drainage.pondDepthMm` is only persisted when tile exists.
- **Fix:** pass the previous day's persisted pond depth (and/or the runoff-derived pond) into `updateSoilWithFlux` as `pondedWaterMm`, and persist `pondDepthMm` for undrained fields too.

## N04-11 - Medium - `get_field_status` omits mineral-N split, saturation band and soil-test status

- **Severity:** Medium
- **Evidence:** `runtime-probed` (P1); `source-verified`.
- **Where:** `src/farmbench/tools/registry/observability.ts` (`getFieldStatus`).
- **What happens:** the field row's `soil` block exposes only total `nitrogenKgHa`; nitrate, ammonium, `saturationBand`, `pendingSoilTest` and soil-test status are absent (the observation does carry them). The agent's default orientation tool is therefore blind to the nitrate pool that actually denitrifies/leaches and to whether a soil test is pending.
- **Fix:** add `nitrateNitrogenKgHa`, `ammoniumNitrogenKgHa`, `activeOrganicNitrogenKgHa`, `saturationBand`, `pendingSoilTest` and a latest-soil-test summary to the `getFieldStatus` row, reusing `projectFieldBlocks`' fields.

## N04-12 - Medium - Zoned crop quality has no N-sufficiency channel

- **Severity:** Medium
- **Evidence:** `source-verified`; `runtime-probed` (P4).
- **Where:** `src/farmbench/engine/agronomy.ts` (zoned `qualityForZone`, around the `nutrientQuality: phQualityFactor(zoneSoil.ph)` line).
- **What happens:** the zoned quality overlay sets `nutrientQuality` from pH only; N/P/K sufficiency is computed only in the whole-field `cropNutrients` path. Since zoned fields receive applied N only in `zoneSoils` (N04-04), that N never reaches the zone yield channel.
- **Fix:** compute zone N/P/K sufficiency from `zoneSoil` (reuse `applyCropNutrientUptake`'s sufficiency helpers or a shared `nutrientSufficiencyForSoil`) and include it in the zone `nutrientQuality`; align with the field-level channel.

## N04-13 - Low - Leaching share is a hard 15% cap

- **Severity:** Low
- **Evidence:** `source-verified`.
- **Where:** `src/farmbench/engine/soil.ts#nitrateLeachingKgHa`.
- **What happens:** `Math.min(0.15, drainageMm / basis)` caps the leached share at 15% of the leachable pool, so a large drainage event cannot be priced and the agent cannot reason about event-scale loss.
- **Fix:** use a saturating drainage response (e.g. `1 - Math.exp(-drainageMm / basis)`) so big drainage days lose proportionally more without a flat ceiling, and re-tune `basis` against the soil tests.

## N04-14 - Low - Fertiliser application path does not assert mass balance

- **Severity:** Low
- **Evidence:** `source-verified`.
- **Where:** `src/farmbench/engine/crop-operations.ts#applyFertilizerWorkOrder`; `src/farmbench/engine/soil.ts#applyNutrients`.
- **What happens:** `assertNutrientMassBalance` runs inside `updateSoilWithFlux` but not in the application settlement (`applyNutrients` / `applyFertilizerWorkOrder`), so a bad application (e.g. a negative or double-counted nutrient flux) is not caught at the boundary.
- **Fix:** wrap `applyNutrients` with `assertNutrientMassBalance` (or add a dedicated application assertion) so every pool mutation is conserved.

## N04-15 - Low - Wet-spring loss warning is dropped from top-level warnings

- **Severity:** Low
- **Evidence:** `runtime-probed` (P5); `source-verified`.
- **Where:** `src/farmbench/tools/registry-work-orders.ts` (`createFertilizerWorkOrder`, the `warnings` array built from `spreaderOutcome`, `spillOutcome`, `stagingWarnings`, `cornWarnings`).
- **What happens:** `fallNitrogen.warnings` contains `wet_spring_loss:fall_applied_N_partially_lost ...`, but `createFertilizerWorkOrder` never appends `fallNitrogen.warnings` to the top-level `warnings` array. Probe P5: `data.warnings` only holds `"single_pass_upfront:leaching_before_peak_demand"`; the wet-spring warning sits only in `data.fallNitrogen.warnings`.
- **Fix:** include `...(fallNitrogen?.warnings ?? [])` in the top-level `warnings` array, and keep the retained window in `fallNitrogen` for structured callers.

## Implementation status (re-mediated 2026-12-30)

All findings N04-01 through N04-15 were re-checked against the current `src/` tree and closed at the root cause. Targeted verification is in [verification.md](verification.md) §4.

| Finding | Severity | Status | Files / symbols | Targeted evidence |
|---|---|---|---|---|
| N04-01 | High | Implemented and verified | `src/farmbench/tools/work-order-planning.ts#observedSpringPrecipMm`, `#fallNitrogenOrderCheck`; `src/farmbench/tools/registry-work-orders.ts#createFertilizerWorkOrder` | Probe: caller `springPrecipMm: 0` echoed in `ignoredArgs`; observed weather drives retention |
| N04-02 | High | Implemented and verified | `src/farmbench/engine/soil.ts#SoilState.lastProcessFlux`, `#postNitrogenProcessFlux`; `observability.ts#getNitrogenBalance`; `observe-views.ts#projectFieldBlocks`; `observe-alerts.ts#environmentalReadinessAlerts` | Test asserts `anaerobicOnsetWfps` and settled flux; pre-drain WFPS drives gate and alert |
| N04-03 | High | Implemented and verified | `src/farmbench/engine/soil.ts#DENITRIFICATION_ONSET_WFPS` (0.46), `#updateSoilWithFlux`; `agronomy-field-weather.ts#settleFieldWeatherAndSoil` (ponding passed) | Test: 195 mm loam + 24 mm rain crosses onset, denitrification and leaching > 0 |
| N04-04 | High | Implemented and verified | `src/farmbench/engine/crop-zone-commit.ts#writeZonePlots` syncs `field.soil` via acre-weighted delta; `get_field_status` / `get_zone_detail` expose zone soil | Probe: `field.soil.nitrateNitrogenKgHa` 55 → 130.097 after zoned pass |
| N04-05 | High | Implemented and verified | `registry-work-order-zones.ts#bindRunnableCropWorkOrder` (fertilize branch, queued spreader hint); `registry-work-orders.ts#activateCropWorkOrderCore` forwards `attachmentId`/`implementId`; `registry-work-order-activation.ts` promotes queued orders | Probe: no spreader → `QUEUED`, `noCapableEquipment: true`, `enablingTool: 'buy_machine'` |
| N04-06 | Medium | Implemented and verified | `work-order-planning.ts#fallNitrogenOrderCheck` assesses spring apps from observed spring rain | Test: spring application retention < dry retention with `wet_spring_loss` warning |
| N04-07 | Medium | Implemented and verified | `observability.ts#getNitrogenBalance` `nitrogenAccount`; `compliance.ts#completedFertilizerApplications` (`quantityAppliedLb`, `nitrogenRetentionFactor`, `quantityCreditedLb`) | Test asserts `nitrogenAccount`; probe shows net retention/credited fields |
| N04-08 | Medium | Implemented and verified | `soil.ts#lastProcessFlux.drainageMm`; `observability.ts#getNitrogenBalance` (`leachingBasis: 'last_settled_tick'`); `observe-views.ts#projectFieldBlocks` | Source-verified + test readout uses settled drainage |
| N04-09 | Medium | Implemented and verified | `crop-zone-commit.ts#consumeFertilizer` resolves acres from `field.zones` / `order.zones` / `order.acres` | Probe: 40 ac × 100 lb consumed 4,000 lb (100,000 → 96,000) |
| N04-10 | Medium | Implemented and verified | `agronomy-field-weather.ts#settleFieldWeatherAndSoil` (`pondedWaterMm`); `field-state.ts#FieldState.pondDepthMm`; `agronomy.ts` persists; `observe-views.ts#fieldPondDepthMm` | Test exercises `pondedWaterMm`; persistence source-verified |
| N04-11 | Medium | Implemented and verified | `observability.ts#getFieldStatus` soil block adds nitrate/ammonium/activeOrganic/waterFilledPoreSpace/saturationBand/pendingSoilTest | Test asserts `nitrateNitrogenKgHa`, `ammoniumNitrogenKgHa`, `saturationBand` |
| N04-12 | Medium | Implemented and verified | `agronomy.ts` zone `qualityForZone` multiplies `applyCropNutrientUptake` `nutrientQuality` by pH factor | Source-verified (F02 channel) |
| N04-13 | Low | Implemented and verified | `soil.ts#nitrateLeachingKgHa` saturating `1 - exp(-drainage/basis)` | Test: large drainage leaches > 15% and < 100% |
| N04-14 | Low | Implemented and verified | `soil.ts#applyNutrients` calls `assertNutrientMassBalance` | Test: `applyNutrients` conserves N pools |
| N04-15 | Low | Implemented and verified | `registry-work-orders.ts#createFertilizerWorkOrder` merges `fallNitrogen.warnings` into top-level `warnings` | Test: wet-spring warning emitted; merge source-verified |
