# Verification

Re-verified source-first on **2026-12-29** against the current `src/` and `lat.md/` tree; remediation pass **2027-01-02**.

- Audit pass: no runtime probe was executed. There is no fixed-seed dispatcher run in this report, so no `runtime-probed` claim is made.
- Audit pass: `bun test`, the full check chain and a live provider run were not executed (per prompt instructions).
- Remediation pass (2027-01-02): targeted unit tests were executed against the current tree and all pass — see **Remediation pass results** below. Still not executed: whole-repo typecheck, full suite, builds, golden regeneration and any live provider run.

## Remediation pass results (2027-01-02)

`tests/unit/entity-readiness/equipment-second-grain-truck.test.ts` was repaired
(4 stale fixtures needed the source lot in inventory) and extended so every
finding SGT-F-01..11 has a regression. Result: **25 pass / 0 fail**.

| Command | Result |
|---|---|
| `bun test tests/unit/entity-readiness/equipment-second-grain-truck.test.ts` | 25 pass / 0 fail |
| `bun test tests/unit/entity-readiness/equipment-grain-truck-25t.test.ts` | 25 pass / 0 fail |
| `bun test tests/unit/entity-readiness/workers-logistics-driver.test.ts` | 36 pass / 0 fail |
| `bun test tests/unit/agent-sales-readiness-v2-haul-booking-queue.test.ts` | 16 pass / 0 fail |
| `bun test tests/unit/engine/physical-delivery-hauling.test.ts` | 4 pass / 2 fail (pre-existing unrelated drift: competitor-arena `queuedBu` default 4500 vs 2250, and an `INVARIANT_VIOLATION` in the wholesale `sell_spot` path) |

Findings verified as already fixed in the tree: SGT-F-01 (queue idle settles
once), SGT-F-02 (contractor hauling moves grain), SGT-F-03 (route-distance
fuel), SGT-F-04 (used NAV on paid-price basis), SGT-F-05 (`unload_grain` cargo
bed + `transport_machine` operation), SGT-F-06 (per-unit trailer config),
SGT-F-08 (breakdown condition clause), SGT-F-10 (legacy auction constants
removed), SGT-F-11 (crop test weight in load gates). Changed this pass:
SGT-F-07 (`haul_load` publishes `freightBasis: 'transport_driver_charge'` +
`machineOwned`; tool description and `lat.md/marketing-channels.md` state the
185 c/km/load line is a commercial transport/driver charge that ownership does
not waive) and SGT-F-09 (`lat.md/machinery-labor.md` names `haulLoadGate` +
`haulComplianceVerdict` as the haul binding authorities).

## Source symbol anchors (audit pass, 2026-12-29)

| Anchor | File present | Symbol present | Exported / live | Occurrences in `src/` | Evidence class |
|---|---|---|---|---|---|
| `src/farmbench/catalog/equipment.ts#parseEquipmentCatalog` | yes | yes | exported | live | source-verified |
| `src/farmbench/catalog/equipment.ts#EQUIPMENT_OPERATIONS` | yes | yes | exported | live | source-verified |
| `src/farmbench/catalog/equipment.ts#validateMachine` | yes | yes | exported | live | source-verified |
| `src/farmbench/catalog/grain-handling.ts#loadGrainHandlingCatalog` | yes | yes | exported | live | source-verified |
| `src/farmbench/engine/machinery.ts#applyMachineWear` | yes | yes | exported | live | source-verified |
| `src/farmbench/engine/machinery.ts#weatherWearMultiplier` | yes | yes | exported | live | source-verified |
| `src/farmbench/engine/machinery.ts#breakdownHazard` | yes | yes | exported | live | source-verified |
| `src/farmbench/engine/machinery.ts#machineGrounded` | yes | yes | exported | live | source-verified |
| `src/farmbench/engine/machinery.ts#GROUNDED_CONDITION` | yes | yes | exported | live | source-verified |
| `src/farmbench/engine/machinery.ts#machineFuelBurnL` | yes | yes | exported | live | source-verified |
| `src/farmbench/engine/machinery.ts#machineHoursUntilService` | yes | yes | exported | live | source-verified |
| `src/farmbench/engine/machinery.ts#machineMaintenanceCostCents` | yes | yes | exported | live | source-verified |
| `src/farmbench/engine/equipment-acquisition.ts#buyMachine` | yes | yes | exported | live | source-verified |
| `src/farmbench/engine/equipment-acquisition.ts#leaseMachineCostCents` | yes | yes | exported | live | source-verified |
| `src/farmbench/engine/equipment-acquisition.ts#sellMachine` | yes | yes | exported | live | source-verified |
| `src/farmbench/engine/machinery.ts#checkMachineConfigure` | yes | yes | exported | live | source-verified |
| `src/farmbench/engine/machinery.ts#repairDowntimeDays` | yes | yes | exported | live | source-verified |
| `src/farmbench/engine/machinery.ts#repairQuoteCents` | yes | yes | exported | live | source-verified |
| `src/farmbench/engine/machinery.ts#repairNetNavCents` | yes | yes | exported | live | source-verified |
| `src/farmbench/engine/machinery.ts#resaleValueAtCondition` | yes | yes | exported | live | source-verified |
| `src/farmbench/engine/machinery.ts#realisticResaleValueCents` | yes | yes | exported | live | source-verified |
| `src/farmbench/engine/machinery.ts#auctionRealisedGrossCents` | yes | yes | exported | live | source-verified |
| `src/farmbench/engine/machinery.ts#auctionSettlement` | yes | yes | exported | live | source-verified |
| `src/farmbench/engine/calibration.ts#CALIBRATION_KINDS` | yes | yes | exported | live | source-verified |
| `src/farmbench/engine/calibration.ts#CALIBRATION_INTERVAL_DAYS` | yes | yes | exported | live | source-verified |
| `src/farmbench/engine/machinery.ts#coldStartFailureRisk` | yes | yes | exported | live | source-verified |
| `src/farmbench/engine/machinery.ts#machineColdExposureLossPct` | yes | yes | exported | live | source-verified |
| `src/farmbench/engine/machinery-system.ts#createMachinerySystem` | yes | yes | exported | live | source-verified |
| `src/farmbench/engine/machinery-system.ts#applyMachineLayUp` | yes | yes | **not exported** | live via `createMachinerySystem` | source-verified |
| `src/farmbench/engine/machinery-system.ts#runScheduledMaintenance` | yes | yes | **not exported** | live via `createMachinerySystem` | source-verified |
| `src/farmbench/engine/machinery-system.ts#MACHINE_LAY_UP_COST_CENTS` | yes | yes | exported | live | source-verified |
| `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` | yes | yes | exported | live | source-verified |
| `src/farmbench/engine/drying.ts#safeStorageMoisture` | yes | yes | exported | live | source-verified |
| `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL` | yes | yes | exported | live | source-verified |
| `src/farmbench/tools/registry/machinery-logistics.ts#refuelToolEntry` | yes | yes | exported | live | source-verified |
| `src/farmbench/tools/registry/machinery.ts#machineryToolEntries` | yes | yes | exported | live | source-verified |
| `src/farmbench/engine/observe.ts#buildObservation` | yes | yes | exported | live | source-verified |
| `src/farmbench/engine/tick.ts#runTick` | yes | yes | exported | live | source-verified |
| `src/farmbench/engine/ledger.ts#postLedgerEntry` | yes | yes | exported | live | source-verified |
| `src/farmbench/engine/scoring.ts#scoreFarmRun` | yes | yes | exported | live | source-verified |
| `src/farmbench/engine/state/invariants.ts#assertStateInvariants` | yes | yes | exported | live (dispatcher + night + snapshots) | source-verified |
| `src/farmbench/engine/machinery.ts#COLD_START_UPSET_PCT` | yes | yes | exported | live | source-verified |
| `src/farmbench/engine/machinery.ts#COLD_WEAR_MULTIPLIER` | yes | yes | exported | live | source-verified |
| `src/farmbench/tools/registry/machinery-logistics.ts#lay_up_machine` (entry `layUpToolEntry`) | yes | yes | exported entry, tool name provider-visible | live | source-verified |
| `src/farmbench/engine/crop-quality.ts#publishedTestWeightBandForCrop` | yes | yes | exported | live | source-verified |
| `src/farmbench/tools/input-schema-fallbacks.ts#fallbackArgKeysFor` | yes | yes | exported | live | source-verified |
| `src/farmbench/engine/machinery-system.ts#applyMachineOdometer` | yes | yes | **not exported** | live (every tick) | source-verified |

## Source files cited

`src/farmbench/catalog/equipment.ts`, `src/farmbench/catalog/grain-handling.ts`,
`src/farmbench/engine/calibration.ts`, `src/farmbench/engine/crop-haul.ts`,
`src/farmbench/engine/crop-quality.ts`, `src/farmbench/engine/drying.ts`,
`src/farmbench/engine/equipment-acquisition.ts`, `src/farmbench/engine/freight.ts`,
`src/farmbench/engine/ledger.ts`, `src/farmbench/engine/machinery-system.ts`,
`src/farmbench/engine/machinery.ts`, `src/farmbench/engine/observe.ts`,
`src/farmbench/engine/scoring.ts`, `src/farmbench/engine/state/invariants.ts`,
`src/farmbench/engine/storage-logistics.ts`, `src/farmbench/engine/tick.ts`,
`src/farmbench/engine/task-assignments.ts`, `src/farmbench/engine/calibrated-livestock.ts`,
`src/farmbench/runner/dispatcher.ts`, `src/farmbench/tools/input-schema-fallbacks.ts`,
`src/farmbench/tools/registry-work-order-activation.ts`, `src/farmbench/tools/registry-work-orders.ts`,
`src/farmbench/tools/registry/logistics.ts`, `src/farmbench/tools/registry/machinery.ts`,
`src/farmbench/tools/registry/machinery-logistics.ts`, `src/farmbench/tools/registry/machinery-repair.ts`,
`src/farmbench/tools/registry/machinery-auction.ts`, `src/farmbench/tools/registry/machinery-configure.ts`,
`src/farmbench/tools/registry/machinery/hire-contractor.ts`, `src/farmbench/tools/registry/scheduler.ts`,
`src/farmbench/engine/scheduler/index.ts`, `src/farmbench/engine/scheduler/capacity.ts`,
`src/farmbench/engine/scheduler/machine-capability.ts`.

## Catalog row verification (`src/farmbench/catalog/data/equipment.json`)

| Field | `grain_truck_25t` | `grain_truck_second` |
|---|---|---|
| id / name | `grain_truck_25t` / Grain truck + trailer (25 short tons) | `grain_truck_second` / Second grain truck |
| kind / mount / tier | truck / self_propelled / T1 | truck / self_propelled / T1 |
| payload_tons | 25 | 25 |
| fuel_l_per_km / fuel_capacity_l | 0.35 / 300 | 0.35 / 300 |
| purchase_price_cents | 4,000,000 | 4,500,000 |
| used_price_cents | 2,100,000 | 2,362,500 |
| lease_cents_per_month | 90,000 | 101,250 |
| lead_time_days | 7 | 7 |
| capabilities | haul, unload_grain, transport_machine | haul, unload_grain, transport_machine |
| in `starting_fleet` | yes | **no** (must be acquired) |

## lat.md references checked

`lat.md/machinery-labor.md`, `lat.md/catalog-domains.md`, `lat.md/catalog.md`,
`lat.md/catalog-loaders.md`, `lat.md/crop-operations.md`, `lat.md/marketing-channels.md`,
`lat.md/compliance-trade.md`, `lat.md/weather.md`, `lat.md/land-water.md`,
`lat.md/finance.md`, `lat.md/finance-night.md`, `lat.md/scoring.md`,
`lat.md/tool-catalog.md`, `lat.md/tool-domains.md`, `lat.md/tool-plumbing.md`,
`lat.md/tools.md`, `lat.md/core-primitives.md`, `lat.md/state-model.md`,
`lat.md/invariants.md`, `lat.md/simulation.md` — all present and read.

## What was not verified at runtime

- A fixed-seed 365-day run with and without the second truck.
- Actual dispatcher registration / schema-round-trip execution for each tool.
- Whether the second truck actually moves bushels alongside the first in a live scheduler tick.
- Economic break-even and repeatability across a second season.
- The source-derived road-haul fuel-distance defect (F-SGT-03) and the queue-settlement gap
  (F-SGT-01) are static conclusions; a fixed-seed probe would confirm the realised numbers.
