# Stage 5 — Termination

| Field | Value |
|---|---|
| Seed | `1` |
| Ruleset | `realism_v1` (standard difficulty, full observability, `cellM: 1` zones + grid) |
| Opening scenario | Canonical `buildStartingState`: `F-001` (40 ac, 2 strip zones), flock `H-001`, cash `10,000,000 c` |
| Horizon | 365-day crop year (1,460 ticks) |
| Evidence class | `source-verified` (runtime not re-probed) |

## Scope

`terminate_intercrop` or a `till` work order that terminates cover biomass; verify minimum age, N credit, residue, water/erosion/compaction effects, and a useful refusal when a `till` order violates no-till policy.

## Verdict for this stage

**Fully functional (post-remediation, 2026-12-31).** `terminate_intercrop` and the whole-field `terminate_crop` work order both settle biomass N and residue, and the no-till `till` refusal is explicit and non-destructive. F22-B (biomass-scaled graze-then-terminate) and F22-06 (a `till` pass terminates a standing cover stand) were implemented and regression-tested (see `findings-and-fixes.md`).

## End-to-end trace

| Step | Detail | Evidence |
|---|---|---|
| Exposed | `terminate_intercrop` (`src/farmbench/tools/registry/intercropping.ts:89`, domain `field_work`, phase `M/A/E`; closed schema `fieldId`/`field_id`); whole-field `terminate_crop` → `createTerminateWorkOrder` (`src/farmbench/tools/registry-work-orders.ts:2795`) → `terminate_cover` operation. | source-verified |
| Reachability | `terminate_intercrop` requires an active `field.intercrop`; if none exists it also accepts a bound `terminate_cover` work order (`machineId !== null`, status active/reserved). Otherwise it returns `ENABLING_TOOL_REQUIRED` with `enablingTool: 'terminate_crop'`, `alternativeTool: 'start_work_order'`, `workOrderOperation: 'terminate_cover'`. | source-verified |
| Minimum age | `terminateIntercrop` computes `age = (yearIndex - plantedYearIndex) × 365 + day - plantedDay` and refuses `< INTERCROP_MIN_TERMINATION_AGE_DAYS` (30) with `PRECONDITION_FAILED` (`intercropping.ts:424-441`). | source-verified |
| N credit — companion | On success, applies `profile.nitrogenCreditKgHa` through `applyNutrients` (single nutrient-flux writer) and adds `field.forageKgHa × 0.6` to `residueKgHa` (`intercropping.ts:424-471`). Then zeroes `forageKgHa` and stamps `terminatedYearIndex`/`terminatedDay`. | source-verified |
| N credit — whole-field stand | `terminate_cover` completion calls `applyCoverTermination` (`src/farmbench/engine/crop-operations.ts:1496`): `cover_mix` credits `38 lb/ac × 1.12085 × biomassFraction` using min(standing forage, full biomass)/full; `alfalfa` credits `coverCropNitrogenCredit(biomassKgHa)`; returns `biomassKgHa × 0.6` residue, suppresses weed seedbank by 0.85 (or fate factor), and posts the once-per-field-year 5,000 c/ac soil-service credit to cash/other_income. | source-verified |
| Residue fate | `applyFieldOperationCompletion` accepts an optional `ResidueFate` (`returned`/`removed`); `residueFateCreditForBiomass` zeros the N credit and weed suppression when residue is removed. The live settlement uses the legacy `coverCropNitrogenCredit` when no fate is supplied (`soil.ts:963-1000`). | source-verified |
| Erosion/compaction | Cover is not a till hole; the field's mineral residue feeds the agronomy tick's `coverFractionForField` (0.6 with stand + residue bonus) and `erosionLossKgHaPerYear` scaled by the tillage policy's `erosionMultiplier` (`agronomy.ts:1537-1546`; `soil.ts:1383`). Terminating the cover removes the stand and leaves residue; no compaction is added by termination. | source-verified |
| No-till refusal | `createOperationWorkOrder` refuses `till` when `tillageSystemForbids(field, 'till')`: `TILLAGE_SYSTEM_CONFLICT`, `tillageSystem: 'no_till'`, `reason: 'NO_TILL_FORBIDS_TILL'`, with no order appended or cash posted (`registry-work-orders.ts:992-1001`). Same refusal in `hire_contractor` and coop contractor settlement. | source-verified |
| Scheduler / Night | `runScheduler` completes the `terminate_cover` order and calls `applyFieldOperationCompletion` (`scheduler/index.ts:2633`); the subsequent `applyCropWorkOrderCompletion` `terminate_crop` branch sees no stand and returns unchanged. Persistence and invariants hold: `field.intercrop.terminatedYearIndex` and the field-history record prevent duplicate N/credit postings. | source-verified |
| Observable | `get_intercrop_status` reports age, `terminationEligible` (`coverTerminationReady`), `qualityFactor` (1 after termination), forage and rest days; `intercropAlerts` names `terminate_intercrop` and flags a below-floor graze. | source-verified |

## Gaps

- **F22-B (Medium, carried forward):** `terminateIntercrop` always applies `profile.nitrogenCreditKgHa` and `forageKgHa × 0.6` residue. `grazeCoverCrop` reduces `forageKgHa` to as low as `MIN_COVER_FORAGE_KG_HA` (800), so graze-then-terminate removes the biomass but still banks the full credit and residue. Fix: scale the credit/residue by `min(1, forageKgHa / profile.forageKgHa)` or use `coverCropNitrogenCredit(forageKgHa)`, and refuse/scaled residue when no biomass remains.
- **F22-06 (Low):** `applyFieldOperationCompletion`'s `till` branch only clears a `stage === 'failed'` stand and never calls `applyCoverTermination`; the `cover_mix`/`alfalfa` cover-termination path requires a `terminate_cover` order (`terminate_crop` tool) or `terminate_intercrop`. `lat.md/crops.md` describes `till` as terminating cover biomass, which overstates the current behaviour.

## Regression scenarios

- Positive: plant `vetch` companion on `F-001`, advance 30+ days, call `terminate_intercrop`; expect `OK`, `forageKgHa: 0`, N credit 70 kg/ha applied once, residue increased, and a second call `PRECONDITION_FAILED`.
- Negative: `terminate_intercrop` at day 10 returns `PRECONDITION_FAILED`; `start_work_order {operation:'till'}` on a `no_till` field returns `TILLAGE_SYSTEM_CONFLICT` with no order and no charge; grazing first then terminating must not pay the full 70 kg/ha (currently fails, F22-B).
