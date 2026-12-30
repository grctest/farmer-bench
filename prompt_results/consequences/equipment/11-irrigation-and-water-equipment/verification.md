# Verification

Static source verification on 2026-12-28 against the current `src/`, `lat.md/` and committed catalog JSON. No runtime behavior was executed.

## Explicit non-re-probed statement

- No fixed-seed public-dispatcher probe was authorized or executed.
- No tests, lint, typecheck, `lat check`, full check, provider call, server/dashboard run or snapshot/replay run was executed.
- No state hash, runtime ledger, terminal NAV, or replay equality was observed.
- All behavioral statements are **source-verified**; catalog/state-shape constants are **committed-artifact**; the single prior findings item is **historical**.

## Required document coverage

Read in full from the current tree:

- Root: `README.md`, `CHANGELOG.md`.
- `lat.md/`: all non-test Markdown files directly under `lat.md/` (59 files), excluding `lat.md/tests/**` and `lat.md/.cache/**`.
- Current implementation-map Markdown: `lat.md/tool-catalog.md`, `lat.md/tool-plumbing.md`, `lat.md/tools.md`, plus the water-specific `lat.md/land-water.md`, `lat.md/environmental-systems.md`, `lat.md/precision-agronomy.md`, `lat.md/crop-operations.md`, `lat.md/crops.md`, `lat.md/machinery-labor.md`, `lat.md/scheduler.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`, `lat.md/state-model.md`, `lat.md/state-seams.md`, and `lat.md/invariants.md`.

No `plans/`, `deferred/`, old prompt text or prior audit was used as current truth.

## Source anchors checked

| Area | Exact source symbols checked | Status |
|---|---|---|
| Catalog / opening | `src/farmbench/catalog/data/equipment.json` (pivot row), `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS`, `src/farmbench/engine/scenario.ts#STRUCTURES`, `#buildStartingState`, `attachRealismZonesToField` | Present; pivot is `equipmentId: irrigation_pivot`, no opening pivot; `water_system` condition 70; every opening field has two realism zones |
| Water rights / energy | `src/farmbench/engine/water-rights.ts#acquireWaterRight`, `#checkIrrigationFeasibility`, `#irrigationVolumeLitres`, `#irrigationEnergyKwh`, `#irrigationEnergyCostCents`, `#wellCapacityMm`, `#droughtSeverityForState`, `#pivotUniformityFactor`, `#walkPivotInspection`, `#ensureFieldWater`, `#defaultWellCapacityLpm` | Present; live; F-01 bypasses settlement on zoned fields |
| Winter / burst | `src/farmbench/engine/water-rights.ts#winterisationStatus`, `#WINTERISATION_DEADLINE_DAY`, `#WINTERISATION_COST_CENTS`, `#burstPipeOutcome`, `#applyBurstToField`, `#burstActive`, `#clearBurstFromField`, `#pipeBurstIrrigationGate`, `#BURST_PIPE_REPAIR_COST_CENTS`, `#BURST_REPAIR_WINDOW_DAYS` | Present; live; Night and repair path |
| Water ops | `src/farmbench/engine/water-operations.ts#waterSystemStatus`, `#servicePivot`, `#checkStockWater`, `#advanceWaterOpsNight`, `#waterOpsAlerts`, `#STOCK_WATER_ICE_BREAKING_CENTS`, `#PIVOT_SERVICE_GAIN`, `#burstSpillOutcome`, `#clearBurstWithSpillContainment` | Present; service/check/frost live; spill cleanup dead |
| Sensor / VRI | `src/farmbench/engine/sensor-irrigation.ts#sensorIrrigationAdvice`, `#moistureNoiseMultiplier`, `#advanceSensorDriftNight`, `#recalibrateSensor`; `src/farmbench/engine/variable-irrigation.ts#setVariableIrrigation`, `#settleVariableIrrigation`, `#variableIrrigationFactor` | Present; advice/drift/recalibration live; settlement VRI live only through unzoned `applyIrrigateCompletion` |
| Public gates / tools | `src/farmbench/tools/registry/field-work-irrigation-gates.ts#assertIrrigationOrderGates`, `src/farmbench/tools/registry/water.ts#waterToolEntries`, `src/farmbench/tools/registry/water-operations.ts#waterOpsToolEntries`, `src/farmbench/tools/registry-work-orders.ts#createIrrigateWorkOrder`, `#createWinteriseIrrigationWorkOrder` | Present; all source reachable; F-01 at scheduler boundary |
| Machinery / infrastructure | `src/farmbench/engine/machinery.ts#applyMachineWear`, `#machineFuelBurnL`, `#repairMachine`, `#repairQuoteCents`; `src/farmbench/engine/infrastructure-assets.ts#applyStructureWeatherDamage`, `#protectAssetsFromFlood`, `#pumpDependentOrdersGate`, `#applyPumpDependentOrderExposure`, `#advanceInfrastructureNight`, `#repairInfrastructureAsset`; `src/farmbench/engine/infrastructure-service.ts#infrastructureOverdueDays`, `#infrastructureFailureCode` | Present; pump gate not used at completion (F-03); structure/pump recovery live |
| Observation / settlement | `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`, `src/farmbench/engine/tick.ts#runTick`, `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#computeNav`, `#scoreFarmRun`, `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | Present; `fieldDecisionProjection` omits failed pump gate (F-13); no runtime hash/NAV observed |
| Caller-input / hardening | `src/farmbench/engine/water-rights.ts#WATER_CALLER_INPUT_HANDLING`, `#resolveWaterCallerInput`, `src/farmbench/engine/sensor-irrigation.ts#SENSOR_DRIFT_ACCRUAL_PER_DAY`, `src/farmbench/engine/power-system.ts#POWER_LOAD_SHEDDING_MODE` | Present; caller override handling live in unzoned settlement; inspect_pivot free write contradicts it (F-02) |

## Current-source findings that were directly observed

- `buildStartingState` unconditionally calls `attachRealismZonesToField` with `openingZones`; this makes the zoned branch the default `standard` path, not opt-in realism.
- `src/farmbench/engine/scheduler/index.ts` skips `applyCropWorkOrderCompletion` when `deGated && deZoned`; `applyZoneDECommit` has an `irrigate_run` case that only adds `mm` to `zoneSoils` and saturation.
- `inspect_pivot` writes `field.pivotUniformityPct` from a caller reading with no fee.
- `pumpDependentOrdersGate` has only two runtime call sites: order creation via `assertIrrigationOrderGates` and Night notice in `applyPumpDependentOrderExposure`.
- `waterSystemStatus.supplyL` is used by `herdHasTickReserves` (notice/care), not by `waterAvailabilityForHerd` or `herdSufficiency`.
- `resolveDroughtOutlets` is called only as an advisory field by `get_water_status`, `sell_spot` and `donate`; `droughtOutletLotBlock` has no live settlement gate.
- `applyBurstSpillContainmentIfEnabled` is the only caller of `clearBurstWithSpillContainment`, and it has no live caller; the public `repair_burst_pipe` clears the stamp without spill state/cost.
- `StockWaterRecord` has no year index; `stockWaterOutage` compares only `day`; `waterOpsAlerts` retains the latest frozen check indefinitely.
- `build_structure` has no `water_system` enum option; `sell_structure` allows a water system sale when no live herd exists.

## Authorized probes

None.

## Replay / year-boundary assertions (designed, not executed)

The following are the checks that a future authorized probe should run; they are not evidence of runtime behavior today:

1. Seed `1`, `standard`, 365 days: on the canonical zoned field, log every `irrigate_field` call; assert one `water.irrigationEvents` per call, `usedMl` increments by `mm × acres × 4046.8564224 / 1e6`, daily well cap is enforced, `utilities` cash matches `irrigationEnergyCostCents`, and no `zoneSoils` exceeds field capacity.
2. Seeds `2`, `3`: repeat the same assertions; state hash must be deterministic; weather/sensor drift must not alter a separate stream.
3. 730-day run: carry a burst stamp, an expired right, a damaged water system, a pump failure and a drought event across rollover; assert no silent reset, expiry removes the right from NAV, burst/winterisation year scoping holds, and stock-water checks do not carry a prior-year frozen record.
4. Recovery/replay: repair a burst, repair a pump/well, `repair_structure` after a construct order, winterise once, service a pivot once; assert each ledger posting and field change is idempotent on repeated call/replay and the repair history remains.
5. Outlet tests: with drought severity ≥1, assert the same lot is refused or docked at all seven outlet names; assert a caller `grade`/price/buyer/override cannot clear it.
6. Override/inspection tests: assert `inspect_pivot` caller uniformity cannot alter persisted settlement, and that `WATER_CALLER_INPUT_HANDLING` controls apply to both zoned and unzoned paths.
7. Year-boundary stock-water test: run a frozen check on year 0 day 200 and verify it does not block a healthy year 1 fill; verify a current-year frozen check does block until thaw/heat/recovery.
8. Pivot/structure sale: sell a damaged pivot/water system with and without liens/leases/live herd; assert `auctionSettlement` cash and NAV reconcile without double counting; for a water-system sale, assert either a rebuild path exists or the sale is refused.

## Documentation and integrity verification

- The report directory contains the required README, 10 gate files, causal-chain matrix, findings-and-fixes and verification file. `prior/` and `probes/` were not modified (neither was present in this folder); existing report files were overwritten.
- No `src/`, tests, catalogs, config or `lat.md/` were modified.
- No runtime artifacts or probe hashes were produced.
- The only prior finding, `STRUCTURES` nonexport, is recorded as resolved/non-defect in `findings-and-fixes.md`; no prior behavioral finding is silently re-asserted.

