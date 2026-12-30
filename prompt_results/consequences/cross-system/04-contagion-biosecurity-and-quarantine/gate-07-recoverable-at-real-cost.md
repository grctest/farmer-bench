# Gate 07 — Recoverable at real cost

## Verdict

**Partial** (source-verified). Treatment, vet scripts, diagnostics, disposal, depopulation, residue lab and honey residue clearance are priced and bounded. The material-vector episode has no clearance path, so a herd that once ate a hazardous lot cannot recover the ability to sell.

## Trace tuple

| Element | Evidence |
|---|---|
| Public tool / action and schema | `manage_livestock action=treat` (`product`, `doseMlPerHead`/`doseMgPerKg`, `route`, `durationDays`, `animalIds`); `issue_vet_script` (`herdId`, `kind: vet_visit|euthanasia`); `manage_livestock action=call_vet`; `manage_livestock action=depopulate` (`head`/`all`, `reason`); `husbandry_task action=dispose` (`method: render|compost`); `euthanize_livestock`; `run_residue_test`; `clear_honey_residue`; `dispose_residue_failed_lot`; `manage_bees action=treat`. |
| Registration and availability predicate | `available: (state) => state.livestock.length > 0` for husbandry; `manage_bees` requires apiary; `run_residue_test` is a paid lab tool; phase `M/A/E`. |
| Handler | `treatLivestock` (`src/farmbench/tools/livestock/registry-livestock-husbandry.ts:1004`); `depopulateFollowup` (`src/farmbench/tools/livestock/registry-livestock-followups.ts:556`); `issue_vet_script` (`src/farmbench/tools/registry/animal-care.ts:1578`); `euthanize_livestock` (`:1648`); `dispose` task (`src/farmbench/tools/registry/animal-care.ts:680-745`); `run_residue_test` (`src/farmbench/tools/registry/food-safety-residue-lab.ts:189`). |
| Engine mutation | `assessTreatmentPrecision` (`src/farmbench/engine/livestock-husbandry.ts`) → `recordTreatment` (`src/farmbench/engine/livestock-health.ts:154`) with `withdrawalTicks` derived from label/overdose; `depopulationPlan` (`src/farmbench/engine/livestock-reportable.ts:383`) and `removeHeadAndValue`; `euthanize_livestock` writes a `death` movement and a `dispose` care task; `dispose` records the care task and charges the duty; `clearApiaryResidueViolation` (`src/farmbench/engine/food-safety.ts:1078`). |
| Scheduler / Night caller | `advanceHerdForTick` ages withdrawal and disease; `advanceWasteNightTick` (`src/farmbench/engine/waste-system.ts:487`) charges missed duties; `disposalCompoundCharge` Night compounding; `advanceDiseaseControlZonesNight`. |
| Persisted state | `treatments` (`TreatmentRecord`); `treatmentPrecision`; `withdrawalTicks`; `quarantineUntilDay`; `care.recentTasks` (`dispose`, `vet`, `inspect`); `healthEpisodes`; `inventory[].residueTestResult`; `apiary[].colony.chemicalResidueViolation`. |
| Observation / alert | `herdDecisionProjection.withdrawal` and `saleGate`; `dispose` readout in `observe-views` sales slice; `apiary_hold` alert. |
| Recovery action | Treat, call vet, isolate (`quarantine_herd`), dispose (`husbandry_task`), depopulate, `run_residue_test`, `clear_honey_residue`. |
| Buyer / disposal gate | `livestockSaleGate` re-checks withdrawal after treatment; `lotGradeHoldQuarantineBlock`; `apiarySaleBlocked`. |
| Ledger / NAV settlement | `issue_vet_script` charges `VET_VISIT_FEE_CENTS` via `payCost`; `euthanize_livestock` charges vet fee + disposal (`15_000` + `2_500 * head * multiplier`); `depopulate` books indemnity `DEPOPULATION_INDEMNITY_RATE` and write-off via `postLedgerEntry` (`registry-livestock-followups.ts:620-650`); disposal charges via `chargeWasteDuty` once-keyed; `run_residue_test` charges `RESIDUE_TEST_FEE_CENTS`. |
| Exact source symbols | `recordTreatment`, `withdrawalTicksRemaining`, `checkLivestockSaleAllowed`, `depopulationPlan`, `DEPOPULATION_INDEMNITY_RATE`, `chargeWasteDuty`, `disposeResidueFailedLot`/`dispose_residue_failed_lot`, `clearApiaryResidueViolation`. |
| Evidence class | `source-verified` |

## Cost and bounded gain audit

- **Treatment** — restricted products require a persisted vet script (`RESTRICTED_PRODUCTS` path in `assessTreatmentPrecision`); under-dose fails the cure, overdose extends withdrawal by 1.5× (`treatLivestock`), so a cheap dose cannot buy a shorter hold. `recordTreatment` itself posts no cash, but vet scripts do.
- **Diagnostics** — `run_herd_diagnostic` / `recordHerdDiagnostic` records retained history (bounded by `MAX_HERD_DIAGNOSTICS`); `call_vet` / `issue_vet_script` charge.
- **Disposal** — `chargeWasteDuty` posts one debit to `utilities` and credit to cash, once-keyed; `LATE_DISPOSAL_FINE_CENTS = 15_000` in `disposalClock`; Night compounding via `disposalCompoundCharge` with `DISPOSAL_COMPOUND_CAP_CENTS`.
- **Depopulation** — `depopulationPlan` allows only an active reportable standstill, caps head at herd size, and `depopulateFollowup` forfeits indemnity when `movementEvasionFromHerd(herd) !== null`.
- **Residue lab** — `RESIDUE_TEST_FINE_CENTS = 30_000`, `RESIDUE_TEST_FEE_CENTS = 1_500`, paid re-screen (`retestAttempt`).

## Recovery gaps

1. **Material-vector episode cannot be cleared** — `activeMaterialVectorEpisode` never ends (no `endedYearIndex`/`endedDay` writer), so no paid cleanout/disposal/vet action restores saleability for the same herd id.
2. **Dead-stock clock masks older deaths** — `disposalClock` and `staleDisposalClock` use `Math.max` over remaining death ordinals (`src/farmbench/engine/livestock-husbandry.ts:1520`, `:1604`), so a newer death can hide the stale one from the late-disposal fine and compounding path.

