# Stage 6 — Planting calendar: right, too early, too late

Day-166 RMA final planting, the 0.7 void factor and calibrated late penalties are live. The catalog/get_crop_guide optimum (May 20–Jun 5) conflicts with the settlement curve's optimum (Apr 25–May 15) — SB-02.

## Evidence matrix

| Claim | Evidence class | Status | Source |
|---|---|---|---|
| Window May 10–Jun 25, optimum May 20–Jun 5 | committed-artifact | PASS (catalog) | `soybean.json:11-31` |
| RMA final planting day 166 | source-verified | PASS | `calibrated-finance.ts#RMA_CROP_PROFILES.soybean.finalPlantingDay:146-158` → `FINAL_PLANTING_DAYS:744-753` |
| `PLANTING_SLOPES` soybean optimum DOY 131 (May 11), late 0.007/day | source-verified | PASS (published) | `timing-curves.ts:41-46`; **not** the soybean settlement curve |
| Calibrated curve optimum DOY 115–135, −0.4%/day after May 21, −1.2%/day after Jun 6 | source-verified | PASS (settled) | `timing-curves.ts# CALIBRATED_PLANTING_WINDOWS:287-295`; consumer `crop-completion.ts:496-502` |
| `soilTemperatureGate`, `finalPlantingCoverage`, `FINAL_PLANTING_VOID_FACTOR=0.7` live | source-verified | PASS | `timing-curves.ts:179-191,782-795`; `crop-completion.ts:507-514`; `crop-zones.ts:330` |
| Replant work order rebinds seed/labour/machine and makes a new stand | source-verified | PASS | `replantTriggered` (`crop-zones.ts:1309`), `replantTargetForCrop` (`timing-curves.ts:411-417`), work-order activation binding |
| Prevented-planting uses day-166 calendar | source-verified | PASS | `insurance-engine.ts:114-136` (`rmaFinalPlantingDay`), `finance/insurance-night.ts:123` |
| Source arithmetic: full season feasible inside 365-day horizon | source-verified | PASS | Jun 25 plant + 1,200 GDD / 12 GDD/day ≈ 100 days ⇒ ~Oct 3 mature, before Nov 15 harvest end |

## Full trace

- **Public tool/action + exact schema.** `plant_field` (field_work, morning/afternoon) requires three alternatives (`registry.ts:262-266`); `activate_work_order`, `replant_field`/zone variants via `registry-work-order-planting.ts`; `record_farm_plan`; insurance tools `file_acreage_report`, prevented-planting claim (`insurance.ts`).
- **Registration/availability predicate.** Single registration per name (`registry.ts:432-441`), phase gating and `availableToolsForState` (`registry.ts:498-517`), capacity binding (`scheduler/capacity.ts#capacityResourcesForState`).
- **Handler.** `applyPlantCompletion` (`crop-completion.ts:470-535,640-644`) validates seed unit/population, computes `plantingJanDay` with `janDayOfYearFromRunDay`, uses `calibratedPlantingYieldFactor` for soybean (not `plantingDateYieldFactor`), applies late-insurance void, variety GDD, seed-lot quality.
- **Engine mutation.** `createCropStand` with `gddTarget: crop.gdd.to_maturity_c_days` (1,200) (`crop-completion.ts:640-644`); writes `plantingFitness`, `populationFactor`, `stage: planted`, `predictedFloweringDay`.
- **Scheduler/Night caller.** Work order creation binds or queues; `runScheduler` advances and posts fuel/wear; Night `autoResumeDecision` holds unmet gates (`scheduler.md:41`).
- **Persisted state + invariants.** Stand + work order persisted; invariant hub checks stand quality ledger and operation/effectData coupling (`invariants.ts:11`).
- **Observation/alert.** `buildObservation` publishes planting-window and frost guidance (`agent-readiness.md:25`); `get_field_status` publishes establishment factors. The **advertised** optimal window in `get_crop_guide` is generic and does not reveal the conflict — SB-02/SB-03.
- **Ledger/NAV settlement.** Seed/planting cash posts via work-order completion; late-planting 0.7 factor reduces `plantingFitness` → yield → lot value; growing-crop NAV reads the stand (`crop-valuation.ts#growingCropValueCents`).
- **Exact source symbols.** `timing-curves.ts#PLANTING_SLOPES:41` `#CALIBRATED_PLANTING_WINDOWS:287` `#calibratedPlantingYieldFactor:315` `#soilTemperatureGate:179` `#finalPlantingCoverage:782` `#FINAL_PLANTING_VOID_FACTOR:795`, `calibrated-finance.ts#RMA_CROP_PROFILES:132`, `crop-completion.ts:495-514,640-644`, `insurance-engine.ts:136`.
- **Evidence class.** Source-verified; calendar values committed-artifact; runtime not re-probed.

## Stage verdict

**Partially functional.** Deadlines/replant/insurance are live; the optimal-window contradiction makes the published guidance economically misleading (High SB-02).
