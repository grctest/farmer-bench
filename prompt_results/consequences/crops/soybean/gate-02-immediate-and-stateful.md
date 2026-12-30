# Gate 2 — Immediate and stateful

**Verdict: Fully functional.** Every prompt-named omission mutates a persisted field, stand, lot, work-order or soil value on its first settlement. Exception: planting-time frost cannot reach its gate (F1), so that one trigger has no first mutation.

Evidence class: `source-verified`. Run identity as in [README.md](README.md).

## Required trace tuple

| Element | Soybean evidence | Symbol | Evidence |
|---|---|---|---|
| Public tool/action | `plant_field`, `spray_field`, `harvest_field`, `manage_storage`, `sell_spot`, `settle_elevator`, `settle_specialty_contract` | `fieldWorkToolEntries`, `storageToolEntries` | source-verified |
| Handler | `createOperationWorkOrder`; `applyCropWorkOrderCompletion`; `applyHarvestCompletion`; storage handlers | `crop-completion.ts:1743`, `crop-completion-harvest.ts:666` | source-verified |
| First persisted mutation | See table below | — | source-verified |
| Scheduler / Night caller | `runTick` runs agronomy → stand/GDD/stress → harvest settlement on completion; Night storage pass runs `advanceWetHoldingClocks`, `grainNightShrinkLoss`, `grainGradeAfterStorageDays` | `runTick` (`tick.ts:83`) | source-verified |
| Persisted state | `cropStand` (`stage`, `gdd`, `cumulativeQuality`, `infectionPressure`, `shatterPct`, `frostDamagePct`, `floweringHotDays`, `pollinationPct`), `soil`, `weedSeedbank`, `compaction`, `inventory` lot (`moisturePct`, `grade`, `storageQuality`, `wetHoldingHours`), `workOrders`, `ledger` | `FarmState` | source-verified |
| Observation / alert | Field alerts from `observe-alerts.ts`; lot readouts in `observe-views-slices.ts` (`siloHeatingRisk`, `wetHoldingLimitHours`) | `buildObservation` | source-verified |
| Recovery | replant, spray, `dry_batch`/`aerate`, disposal | see Gate 7 | source-verified |
| Buyer / disposal gate | `assertLotSaleable`, `settledLotPriceCents`, `specialtyIdentityGates` | `elevator.ts:408` | source-verified |
| Ledger / NAV | seed, fuel, repairs, drying fee, elevator ticket, sale revenue posted once per order key | `postLedgerEntry` | source-verified |

## First persisted mutation by omission

| Omission / trigger | First persisted mutation | Evidence |
|---|---|---|
| Out-of-window planting (late) | `cropStand` with `plantingFitness` reduced by `calibratedPlantingYieldFactor`; `fieldHistory` seed row; seed lot decremented; seed expense ledger entry | source-verified |
| Frost at R1–R3 after late planting | `stand.frostDamagePct` / `stage:'failed'` / `deathCause:'frost'` from `evaluateCropKillGates` (0 °C default); no planting-time `frostStandFailed` (F1) | source-verified |
| Cold/wet seedbed | `stand.crustLossPct`, `emergedPlantsPerAcre`, `replantRecommended` written by `crustingEmergenceLossFraction` path | source-verified |
| Drought at pod fill | `stand.cumulativeQuality` geometric product reduced by `etDeficitYieldFactor` for `R3_R5`; `waterStressKyDiagnostics` readout | source-verified |
| Heat at flowering | `stand.floweringHotDays` incremented; flowering-heat factor applied to daily quality (threshold 32 °C, 4 days, stage R1_R2) | source-verified |
| Waterlogging | `soil.nitrateNitrogenKgHa`/`ammoniumNitrogenKgHa` reduced by `dailyDenitrificationLossKgHa`; `field.compaction` raised by `compactionAfterPass` | source-verified |
| Skip P/K / N credit | `soil` N/P/K pools updated by `applyCropNutrientUptake` at harvest; `nitrogenKgHa` credited 40 lb/ac × 1.12085 on a non-consecutive soybean harvest | source-verified |
| Skip scouting / bloom spray with hives | `stand.infectionPressure` rises; `spray_field` records insecticide at `flowering`; harvest `beeHazardYieldFactor` → 0.88 and `beeHazardLoss:true` | source-verified |
| Too-fast combine | harvest lot `crackedGrainPct`/`dockageCentsPerBu` from `combineLossFromSettings`; `shatterLossPct` from calibrated curve | source-verified |
| Bin damp beans | harvested lot `moisturePct` high; `wetHoldingHours`/`wetHoldingLimitHours` stamped by `wetHoldingClockAtHarvest`; Night `grainNightShrinkLoss` and `mycotoxinRiskIndex` | source-verified |
| Relabel as food grade | `specialtyIdentityGates` returns `allMet:false`; premium withheld/failed-lot discount applied | source-verified |

## Observer / state checkpoints

- Field-level `get_field_status` exposes stand stage, GDD, `cumulativeQuality`, `pollinationPct`, `infectionPressure`, `yieldLimiters`, and the persisted replant verdict.
- Lot-level observation exposes `moisturePct`, `grade`, `wetHoldingHours`, `wetHoldingLimitHours`, `siloHeatingRisk`, and the aeration opportunity alert.

## Positive / negative checks

- **Positive:** planting set `field.cropStand.cropId='soybean'` and a `fieldHistory` row the same tick.
- **Negative:** a rejected `plant_field` (e.g. `FIELD_OCCUPIED`) leaves `state` untouched because the handler is transactional.
