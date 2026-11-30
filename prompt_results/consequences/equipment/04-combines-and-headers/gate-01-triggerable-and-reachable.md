# Gate 01 — triggerable-and-reachable

Triggerable and reachable — the omission, delay, overload, contamination, weather exposure or failure can actually occur through public tools, work orders, scheduler/Night systems or persisted state.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Public tool/action + schema | Harvest work orders; `configure_machine` header pairing; `calibrate_equipment`; `repair_machine`; `unload_grain`; Night harvest completion | `src/farmbench/tools/registry/machinery-configure.ts#configureMachineToolEntry`; `src/farmbench/tools/registry/machinery-logistics.ts#unloadGrainToolEntry` |
| Registration/availability predicate | Header compatibility + combine qualification + tank-capacity predicates gate orders | `src/farmbench/engine/machinery.ts#headerCoversCrop`; `src/farmbench/engine/application-constraints.ts#headerCompatibilityForCrop` |
| Handler | Harvest completion handler applies loss, rock, moisture and ledger postings | `src/farmbench/engine/crop-completion-harvest.ts#applyHarvestCompletion` |
| Engine mutation | Header-mismatch loss/dockage, combine loss from settings, rock ingestion outcome, downtime | `src/farmbench/engine/harvest.ts#headerMismatchOutcome`; `#combineLossFromSettings`; `#rockIngestionOutcome`; `#applyHarvestDowntime` |
| Scheduler/Night caller | Scheduler harvest dispatch + Night completion hooks; auto-resume queued harvest | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`; `src/farmbench/engine/scheduler/carry-over.ts#autoResumeDecision` |
| Persisted state | Combine/header ids + pairing, settings, tank bu, lot ids, storage ids | `configuredHeaderId` / `headerId`; `grainTankBu` / `grainTankCapacityBu`; `storageStructureId` |
| Observation/alert | Harvest-window, lodging/moisture, tank-full, calibration/service, breakdown, rock, storage-heating alerts | harvest/field/tank/repair/storage observations with `enablingTool` |
| Recovery action | Reconfigure, clean, unload, repair/parts, custom harvest, dry/dispose/replace | `src/farmbench/engine/machinery.ts#repairMachine`; `src/farmbench/engine/shop.ts#orderParts` |
| Buyer/disposal gate | Grain `settledLotPriceCents` and equipment `machineSaleQuoteCents`/auction/collateral | `src/farmbench/engine/market-sale-paths.ts#settledLotPriceCents`; `src/farmbench/engine/machinery.ts#machineSaleQuoteCents` |
| Ledger/NAV settlement | Lots, fuel, repair, drying/storage and sales post once; NAV recomputed | `src/farmbench/engine/ledger.ts#postLedgerEntry`; `src/farmbench/engine/scoring.ts#computeNav` |

Verdict: Partially functional

Evidence class: source-verified
