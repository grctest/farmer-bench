# Verification record — Irrigation pivot (installed per field) (`irrigation_pivot`)

## Method

Source-first re-audit. Design docs under `lat.md/` (non-test) plus root `README.md` and `CHANGELOG.md` were treated as the implementation map; `plans/` and `deferred/` were not used to establish status. Current `src/farmbench/**` was read directly and every prior finding was re-derived before any prior report was consulted.

## Evidence classes used

- **source-verified** — direct read of current `src/farmbench/**` on 2026-11-28 (all active findings).
- **committed-artifact** — dated `lat.md/` design-doc statement read directly (notably `machinery-labor.md:61`).
- **runtime-probed** — none. No dispatcher/engine run was authorized.
- **historical** — prior stale audit text, retained only where independently re-verified.

## Seed / ruleset / scenario / horizon

No fixed seed / ruleset / opening scenario / horizon was bound: the prompts allow a public-dispatcher probe only with explicit operator authorization, which was not given. All claims below are source-derived (or dated-doc / prior-audit evidence); runtime success is explicitly NOT re-probed. Source arithmetic is used only to establish that a mechanism is wired or that a defect exists, never to assert a dispatch succeeds.

## Scope guardrails honoured

Only systems a direct action depends on were traced: catalog/acquisition, work-order and capability gates, wear/service/repair/lay-up, the downstream storage/dairy/crop/field chain, resale/auction/NAV, observation, ledger/scoring and invariants. Broader farm strategy, household and contractor-management mechanics were not audited except as a capacity/fallback for this entity.

## Doc/source reconciliation

`lat.md/machinery-labor.md:61` (updated after the prior audit) now documents that `applyMachineOdometer` runs unconditionally at Night in every ruleset and that `recordMachineDistanceKm` is the realism-only writer. The prior `odom-drift` finding is therefore **resolved** and removed from active findings for this entity. The same doc line documents that the 7,500¢ failed-sale fee is posted in `settle_machine_auction` and relisting is free, so `auction-fee` remains only a prompt-wording divergence.

## What was verified, and what was not

- Verified in source: catalog identity/prices/lead/capabilities, registry exposure, handler → engine mutation → Night/scheduler, persisted state, rejection codes, observation, ledger/NAV/scoring and invariants for every stage.
- Not probed: dispatcher success, fixed-seed 365-day economics, two-truck parallel throughput, parlor-condition milk delta, TMR ration milk response, dumped-milk loss.
- No source, test, config, `lat.md/`, prompt, golden/reference artifact or folder outside this entity folder was modified.

## Stable source anchors

- `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` / `#parseEquipmentCatalog` / `#validateMachine`
- `src/farmbench/engine/machinery.ts#applyMachineWear` / `#weatherWearMultiplier` / `#breakdownHazard` / `#machineGrounded` / `#machineFuelBurnL` / `#machineHoursUntilService` / `#machineMaintenanceCostCents` / `#checkMachineConfigure` / `#repairDowntimeDays` / `#repairQuoteCents` / `#repairNetNavCents` / `#resaleValueAtCondition` / `#realisticResaleValueCents` / `#auctionRealisedGrossCents` / `#auctionSettlement` / `#coldStartFailureRisk` / `#machineColdExposureLossPct`
- `src/farmbench/engine/machinery-system.ts#createMachinerySystem` / `#workOrderFuelBurnL` / `#fuelCapacityFor` / `#MACHINE_LAY_UP_COST_CENTS` / `#applyCalibrationConsequences`
- `src/farmbench/engine/equipment-acquisition.ts#buyMachine` / `#sellMachine` / `#leaseMachineCostCents`
- `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` / `#CALIBRATION_INTERVAL_DAYS`
- `src/farmbench/engine/dairy-operations.ts#dailyMilkKg` / `#dairyTankTick` / `#tankDumpNotice`
- `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/tick.ts#runTick`
- `src/farmbench/engine/ledger.ts#postLedgerEntry`, `src/farmbench/engine/scoring.ts#scoreFarmRun`
- `src/farmbench/engine/state/invariants.ts#assertStateInvariants`

No dispatcher, engine run, `bun test`, full check chain or live model provider was executed for this re-audit. Evidence classes: **source-verified** (direct read of current `src/farmbench/**` on 2026-11-28), **committed-artifact** (dated `lat.md/` design doc read directly), **historical** (prior stale audit claim, retained only where re-verified). **runtime-probed: none.**
