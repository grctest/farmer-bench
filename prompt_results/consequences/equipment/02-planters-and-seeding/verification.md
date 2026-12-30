# Verification — planters and seeding

## Method

Source-derived verification only. No runtime probe was authorized, and per the prompt no tests, lint, typecheck, `lat check`, full checks or live providers were run.

Checks performed (via ripgrep / file reads on `src/farmbench` and `lat.md`):

1. Catalog and opening fleet values in `src/farmbench/catalog/data/equipment.json` (three planter rows, caps, power, weight, price, crop scope).
2. Opening state construction in `src/farmbench/engine/scenario.ts#buildStartingState` (fleet `machineId` = `equipmentId`, fuel capacity, resale basis).
3. Calibration constants and readers: `src/farmbench/engine/calibration.ts` (`CALIBRATION_KINDS`, `CALIBRATION_INTERVAL_DAYS`, `UNCALIBRATED_SEED_ERROR_PCT`, `UNCALIBRATED_PLANTER_FUEL_UPLIFT_PCT`, `planterSeedErrorPct`, `unevenEmergencePenaltyPct`, `calibrationOverdue`, `calibrationFuelUpliftPct`).
4. Planting completion: `src/farmbench/engine/crop-completion.ts#applyCropWorkOrderCompletion` (seed error, emergence, plate/meter, frost, compaction, seed consumption).
5. Window/frost: `src/farmbench/tools/work-order-planning.ts#plantingWindowsForCrop`, `#outsideCatalogWindowWarning`, `#plantingWindowDeadlines`, `#plantingFrostStandFails`; `timing-curves.ts#calibratedPlantingYieldFactor`, `#FINAL_PLANTING_VOID_FACTOR`.
6. Configuration: `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`; `src/farmbench/engine/machinery.ts#checkMachineConfigure`, `#MACHINE_FACTORY_OPTIONS`, `#machineWeightFuelUpliftPct`.
7. Wear / failure: `machinery.ts#applyMachineWear`, `#breakdownHazard`, `#machineHoursUntilService`, `#machineServiceOverdue`; `machinery-system.ts#createMachinerySystem` Night flow.
8. Repair / shop / value: `machinery.ts#repairMachine`, `#repairQuoteCents`, `#machineSaleQuoteCents`, `#auctionSettlement`; `shop.ts#orderParts`, `#openRepairJob`, `#completeRepairJob`; `machinery-repair.ts#repairToolEntries`; `machinery-logistics.ts#layUpToolEntry`, `#unLayUpToolEntry`, `#drawMachineFromLayupToolEntry`.
9. Fouling: `machinery.ts#implementFoulingPct`, `#foulingWearUpliftPct`; `machinery-logistics.ts#cleanImplementToolEntry`, `#implementCleaningGate`.
10. Fire/spill: `machinery-system.ts#rollMachineFireIgnition`, `#settleMachineSpills`; `machinery.ts#applyMachineFireDamage`, `#machineFireObservation`; `emergency-response.ts#settleMachineFireCleanup`, called from `advanceIncidentsNight` → `labor-system.ts`.
11. Dispatcher / scheduler: `scheduler/index.ts#operatorQualifiedForOperation`, `machine-capability.ts#machineCapabilityVerdict`, `work-orders.ts#customHireWindowAvailable`, `carry-over.ts#autoResumeDecision`.
12. Ledger/NAV: `ledger.ts#postLedgerEntry`, `#postOnceKeyedLedgerEntry`, `#hasLedgerOnceKey`; `scoring.ts#computeNav`, `#forcedLiquidationNav`, `#scoreFarmRun`.

## Authorized probes

None. There is no fixed-seed public-dispatcher probe authorization for this prompt, so no `invokeTool`/Night calls were executed. No hashes recorded.

## Source-level findings verified by grep

| Check | Result |
|---|---|
| `seedLotExitGate` callers in `src/` | 0 (definition only at `crop-completion.ts:307`) |
| Writers of `SeedLotState.contamination` in `src/` | 0 |
| `PLANTER_UNCALIBRATED` notice has `enablingTool` | no (compare `COMBINE_UNCALIBRATED`) |
| Night burn passes implement to `regimeFuelUplift` | no (call at `machinery-system.ts` ~396 has 4 args; `workOrderFuelBurnL` ~981 passes implement) |
| `configure_machine` weight overwrite | `machinery-configure.ts:541-543` `stampedWeightKg = optionsAdjust.weightKg` when option added without weight |
| `implementFoulingPct` without `lastCleanoutDay` | returns 0 (`machinery.ts:711-717`) |
| `clean_implement` baseline set | `machinery-logistics.ts` stamps `lastCleanoutDay/Year`, `foulingPct=0` |
| Fire cleanup caller | `advanceIncidentsNight` from `labor-system.ts:563`; once-keyed by `fireEventId` |
| Sale guards | lease, lien (both ids), in-use, sprayer residue/spill; ignores caller price |
| No reset at year boundary | no code zeroes `condition`, `engineHours`, `calibrationDays`, `compaction`, `cropStand` |

## Replay and year-boundary assertions (source-derived, not executed)

- **Replay repair:** `repair_machine` pre-checks `hasLedgerOnceKey(state.ledger, settlementKey)` and returns `ALREADY_SETTLED`; `applyIdempotentRepair` returns `duplicate:true` without healing condition.
- **Replay shop job:** `completeRepairJob` returns `ALREADY_CONTAINED` when `job.complete`; other-open-job guard keeps machine down until last job.
- **Replay fire/spill:** `machineFireCleanupOnceKey(fireEventId)` and `spill-contain/spill-cleanup:${machineId}:${onsetTick}` short-circuit repeat postings.
- **Replay planting seed:** `seedSettlementRequired` + `markPlantingSeedSettled` prevent duplicate consumption; `seedInventoryConsumed` computed from lots preceding the post.
- **Year boundary (365/730):** `field.compaction`, `calibrationDays` (absolute day ordinals), `engineHours`, `lastCleanoutDay`, `cropStand`, `fieldHistory` persist; `layUpThroughYearIndex = year + 1` carries lay-up protection to spring.
- **NAV:** `computeNav`/`forcedLiquidationNav` value planter at `realisticResaleValueCents`; repair charges are floored at NAV gain in `runScheduledMaintenance` (`costCents = machineMaintenanceCostCents`); no unbacked NAV creation found.

## Non-re-probed statements

- Not probed: seeds 2 and 3; 730-day run; `realism_v1` zone/grid paths; N1–N8 and P1–P4 scenarios; ledger/NAV reconciliation under live replay; snapshot round-trip.
- Not probed: any browser/provider path, any live model, any CLI/tool dispatcher call.
- The prompt's four scenarios N4 and the fouling refusal (N8/P4) cannot be probed even if authorized until findings F2 and F4 are fixed, because the seam/state producer does not exist.
- The prompt's baseline "repeat seeds 2 and 3" claim is therefore a design expectation, not an observed result.

## Confidence / caveats

- All verdicts are based on current source read on 2026-12-28; `lat.md` was used as an intent map and any divergence is noted in the gate docs.
- Where the prompt names `lay_up_machine` and `draw_machine_from_layup`, both exist in `src/farmbench/tools/registry/machinery-logistics.ts` (order 72.8 and 72.86). `unlay_machine` (order 72.85) also exists and charges the storage-prep price; `draw_machine_from_layup` is free.
