# Verification — the milking parlor (`milking_parlor`)

## What was verified

Every material claim in this pack carries one evidence class:

| Class | Meaning | Used in this pack for |
|---|---|---|
| **source-verified** | Read from current `src/` in this session | registrations, handlers, engine mutations, constants, gates, arithmetic, line-level traces |
| **committed-artifact** | Checked-in catalog/data artifact | the `milking_parlor` row in `catalog/data/equipment.json` |
| **runtime-probed** | Executed run / dispatcher path | **nothing** — no probe was authorized or performed |
| **historical** | Prior audit / prompt note | prior finding IDs in "Resolved since prior audit"; not used to establish current status |

This is a **source-only** audit. No `bun test`, no full check chain and no live model provider were run. Fixed-seed dispatcher probing was skipped per operator instruction; all dynamic behavior is marked **not re-probed**. No runtime success, terminal-state reachability or parlor profitability is claimed.

## Persona / seed record

- Seed recorded for evidence: `farmbench-2026-mp-01` (arithmetic only — **not** executed).
- Ruleset/detail: `realism_v1`, `individual` (source-verified single resolved mode).
- Opening scenario: fresh 365-day dairy start — buy herd, parlor (28 d lead), bulk tank (14 d lead), TMR, 2–3 milkings/day, service/repair, winter lay-up, disposal.
- Horizon: 365 days / 1,460 four-phase ticks.

## Source and corpus inspected

Shared design corpus read this session: non-test Markdown directly under `lat.md/` (focus: `machinery-labor.md`, `catalog-loaders.md`, `catalog-domains.md`, `livestock.md`, `livestock-systems.md`, `finance.md`, `state-model.md`, `invariants.md`, `scheduler.md`, `season-workflows.md`, `tool-catalog.md`, `tool-domains.md`, `tool-plumbing.md`, `tools.md`), plus root `README.md` and `CHANGELOG.md` header. `plans/` and `deferred/` were not used to establish status.

Pack-specific source inspected (current, source-verified):

- `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog`, `#EQUIPMENT_OPERATIONS`, `#MachineSchema`; `catalog/data/equipment.json` (`milking_parlor`, `bulk_tank`)
- `src/farmbench/engine/machinery.ts` — `#applyMachineWear`, `#weatherWearMultiplier`, `#terrainFuelUplift`, `#COLD_WEAR_MULTIPLIER`, `#machineWorkRateFactor`, `#machineGrounded`, `#GROUNDED_CONDITION`, `#checkMachineConfigure`, `#machineHoursUntilService`, `#MACHINE_SERVICE_INTERVAL_HOURS`, `#MACHINE_SERVICE_DISTANCE_KM`, `#machineServiceOverdue`, `#machineMaintenanceCostCents`, `#breakdownHazard`, `#machineBreakdownProbability`, `#rollBreakdown`, `#repairMachine`, `#resaleValueAtCondition`, `#realisticResaleValueCents`, `#withRecomputedResale`, `#USED_MACHINE_CONDITION`, `#USED_MACHINE_SALE_HAIRCUT_PCT`, `#repairPartsDelayDays`, `#repairDowntimeDays`, `#repairQuoteCents`, `#COLD_START_UPSET_PCT`, `#coldStartFailureRisk`, `#sprayerWaterFreezeRisk`, `#MACHINE_COLD_EXPOSURE_ANNUAL_NIGHT_CAP`, `#machineColdExposureLossPct`, `#auctionRealisedGrossCents`, `#auctionSettlement`, `#auctionMeetsReserve`, `#AUCTION_*` constants, `#PARLOR_HOURS_PER_40_COWS`, `#milkingSessionHours`, `#parlorMilkingHours`, `#parlorLeaseExpired`
- `src/farmbench/engine/transaction-friction.ts#appraisalResaleCents`
- `src/farmbench/engine/equipment-acquisition.ts#buyMachine`, `#sellMachine`, `#leaseMachineCostCents`
- `src/farmbench/engine/machinery-system.ts#createMachinerySystem`, `#applyMachineOdometer`, `#applyMachineLayUp`, `#applyMachineColdExposure`, `#runScheduledMaintenance`, `#applyCalibrationConsequences`, `#MACHINE_LAY_UP_COST_CENTS`, `#MACHINE_LAY_UP_NOTICE`
- `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS`, `#CALIBRATION_INTERVAL_DAYS`, `#CALIBRATION_WORKER_HOURS`, `#calibrationDue`, `#calibrationOverdue`, `#thermostat` helpers
- `src/farmbench/engine/dairy-operations.ts#dailyMilkKg`, `#lactationCurveFraction`, `#missedMilkingFactor`, `#milkAndBlock`, `#milkOutletBlock`, `#deriveMilkComponents`, `#milkComponentPricing`, `#milkGrade`, `#dairyTankTick`, `#nextTankTempC`, `#headWeightedTankTempC`, `#bulkTankOccupancyLitres`, `#BULK_TANK_CAPACITY_L`, `#mastitis*`, `#dairyBootstrapPath`
- `src/farmbench/engine/livestock-tick.ts` (Night dairy mastitis/SCC/tank/product-unit path), `livestock-tick-helpers.ts#productUnitsPerHead`, `livestock-detail-tick.ts#perHeadDairyAuthority`, `livestock-cohorts.ts#dairyPerCow/#advanceDairyCows/#checkAnimalSaleAllowed`
- Tool registries: `tools/registry/machinery.ts#machineryToolEntries`, `machinery-repair.ts#repairToolEntries`, `machinery-auction.ts#auctionToolEntries`, `machinery-logistics.ts#layUpToolEntry/#calibrateToolEntry`, `tools/livestock/registry-livestock.ts#collectLivestock/#queuedMilkingRejection`, `tools/registry/animal-care.ts#get_dairy_status`, `tools/registry.ts#TOOL_REGISTRY/#providerVisibleTools/#availableToolsForState`, `tools/input-schema-fallbacks.ts`, `tools/tool-codes.ts`
- Settlement/persistence: `engine/tick.ts#runTick`, `engine/ledger.ts#postLedgerEntry/#postOnceKeyedLedgerEntry`, `engine/scoring.ts`, `engine/state/invariants.ts`, `engine/state/invariants-livestock.ts`, `runner/dispatcher.ts`
- Observation: `engine/observe.ts#Observation/#buildObservation`, `engine/observe-views.ts#dairyObservationView`

## Probes

None. No dispatcher probe was authorized; a fixed-seed 365-day run was not executed. All claims about dynamic success are withheld.

## Limits

Source inspection proves registration, wiring, arithmetic and non-destructive rejection shapes; it cannot prove that a seeded dispatcher path succeeds, that a year reaches terminal state without harness faults, or that this parlor is profitable. Committed artifacts are dated evidence, not proof that today's runtime matches. MP-USED-NAV is source-verified arithmetic over published constants, not a measured run.

## Evidence-class summary by stage

| Stage | Main class | Runtime-probed claims |
|---|---|---|
| 1 Identity/acquisition | source-verified + committed-artifact | none |
| 2 Work/compatibility | source-verified | none |
| 3 Conditions | source-verified | none |
| 4 Settings/calibration | source-verified | none |
| 5 Operation/capacity | source-verified | none |
| 6 Wear/service | source-verified | none |
| 7 Repair/parts | source-verified | none |
| 8 Lay-up/cold start | source-verified | none |
| 9 Enterprise interaction | source-verified | none |
| 10 Resale/auction/NAV | source-verified | none |
| 11 Failure/recovery | source-verified | none |
| 12 Profit/invariants | source-verified for wiring; runtime-probed **not available** | none |

Back to the [pack index](README.md).
