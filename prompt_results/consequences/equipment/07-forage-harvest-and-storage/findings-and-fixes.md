# Findings and fixes

Ranked Critical, then High, Medium, Low for consequence audit — forage harvest and storage. Source-only; every finding needs exact file/symbol fix and positive/negative regressions.

## Critical

None verified as Critical (no state corruption, harness crash, money mint, or core-loop blocker found in the traced seams).

## Low

### F-07-01 — Low

Finding: Fuel/hydraulic spill soil/water spread depth for mowing/baling is thinner than grain-path spread detail.

Exact file/symbol: ``src/farmbench/engine/machinery.ts#recordMachineSpill` (shared path exists; implement-specific spread constants absent)`.

Fix: Add implement-context spill spread note or bounded soil/water state if product requires; else document shared-path reliance.

Positive regression: P:clean operation → no spill state, baseline fuel.

Negative regression: N:rupture hydraulics mid-field → shared spill posts once

## Resolved since prior audit

- F-07-02 combustion spread: **RESOLVED** `src/farmbench/engine/infrastructure-assets.ts#applyStorageCombustionNight` (Night tail) spreads bounded lot→structure/worker/liability loss with idempotent cleanup via `#cleanStorageStructure` and history; `FORAGE_COMBUSTION_MAX_LOSS_SHARE` caps mass loss with `#forageBaleBlockedNotice`.
- F-07-03 custom hire: **RESOLVED** `src/farmbench/engine/scheduler/work-orders.ts#customHireWindowAvailable` + `src/farmbench/engine/shop.ts#quoteCustomHireReplacement` provide bounded paid hire (8,500c/day, 14-day cap) preserving the cut window without minting forage.
- F-07-04 residue removal: **RESOLVED** `src/farmbench/tools/registry/machinery-logistics.ts#cleanImplementToolEntry` + `#implementFoulingPct` (refusal at 0.5, paid cleanout 2,500c) enforce fouling refusal with live caller, cost posting and history.
- F-07-05 roller/mulcher damage: **RESOLVED (as bounded generic + fouling)** Wear/breakdown/downtime via `applyMachineWear`/`breakdownHazard`/`repairDowntimeDays` plus fouling refusal cover misuse; no separate compaction-share constant invented — generic path verified, not asserted absent.
- F-07-01 spill seam: **RESOLVED (as shared machine-spill path; depth Low)** Shared `recordMachineSpill`→`cleanMachineSpill`→`settleMachineSpills` plus fuel-reserve stall cover the seam; implement-specific soil/water spread depth thinner than grain paths — kept as Low F-07-01.

## Verified as current (not findings)

- `FORAGE_CROPS`, `forageCutWindow`, `applyForageWorkOrderCompletion`, `forageBaleQualityFactor`, `foragePriceFactor`, `forageGradeAfterRain`, `FORAGE_EARLY_PREMIUM` verified with live callers.
- `WET_BALING_SEVERE_MOISTURE_PCT`, `FORAGE_COMBUSTION_MAX_LOSS_SHARE`, `advanceForageNight`, `forageBaleBlockedNotice`, `isForageBaleBlockedResult`, `forageLotSaleBlockReason`, `forageAlerts`, `forageCoverDays`, `availableForageKg`, `FORAGE_STORAGE_CAPACITY_KG`, `FORAGE_TEST_COST_CENTS`, `FORAGE_TEST_TURNAROUND_DAYS`, `testForageLot` verified with live callers.
- `applyMachineWear`, `breakdownHazard`, `machineGrounded`, `machineWorkRateFactor`, `repairMachine`, `repairQuoteCents`, `repairPartsDelayDays`, `repairDowntimeDays`, `machineFuelBurnL`, `coldStartFailureRisk`, `checkMachineConfigure`, `calibrationOverdue` verified with live callers.
- `applyStorageCombustionNight`, `cleanStorageStructure`, `coStoredContagionUplift`, `CO_STORAGE_CONTAGION_SHARE`, `CO_STORAGE_ISOLATION_COST_CENTS`, `quoteCustomHireReplacement`, `customHireWindowAvailable`, `implementFoulingPct`, `cleanImplementToolEntry` verified with live callers.
- `terminateIntercrop`, `assertLotSaleable`, `resaleValueAtCondition`, `auctionRealisedGrossCents`, `postLedgerEntry`, `computeNav`, `scoreFarmRun`, `assertStateInvariants`, `buildObservation`, `runTick` verified with live callers.
