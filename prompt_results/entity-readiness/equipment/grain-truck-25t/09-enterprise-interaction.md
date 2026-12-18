# Stage 9 — Interaction with storage/handling or the enterprise it serves

**Stage verdict: Partially functional**
Evidence: **source-verified** + **committed-artifact**. No runtime probe.

## Evidence matrix

| # | Claim | Exact source symbol | Result | Class |
|---|---|---|---|---|
| 9.1 | `storageCapacityAvailable` gates an over-full bin | `storage-logistics.ts#storageCapacityAvailable`, `#storedQuantityInStructure`; used by `machinery-logistics.ts#unload_grain#683-701` (`TANK_CAPACITY`) | Pass | source-verified |
| 9.2 | Elevator resolved on arrival / queue bounded | `catalog/grain-handling.ts#loadGrainHandlingCatalog#88-94`; `logistics.ts#receivingCapacityBu#133-168`, `#unifiedReceivingQueue#547-570`; `crop-haul.ts#ELEVATOR_RECEIVING_STRUCTURE_ID` on received lot `#583` | Pass | source-verified |
| 9.3 | Wet holding and `safeStorageMoisture` apply on arrival | `drying.ts#safeStorageMoisture#409`; `crop-haul.ts#applyHaulWorkOrder#651-656` carries `wetHoldingHours`/`wetHoldingLimitHours` onto the received lot; `crop-quality.ts#settlementGradeCapForLot#2693-2730` reads them | Pass | source-verified |
| 9.4 | Dryer 500 bu/h, 0.02 gal/bu/point, heat damage above 60 °C reaches persisted lot quality | `crop-operations.md` intent; `drying.ts#MAX_DRYER_BUSHELS_PER_CALL` (500 bu/h × 10 h); lot stamps `heatDamageShare`/`heatDamageApplied` carried in `crop-haul.ts#600-605` | Pass (scope-limited) | source-verified |
| 9.5 | Bin/silo failure adds 0.25 spoilage each | `storage-logistics.ts` spoilage helpers and `drying.ts` spoilage rate; applied at storage settlement, not at truck haul | Pass (scope-limited) | source-verified |
| 9.6 | `hire_contractor` hauling is a genuine grain-moving fallback when the truck is out of service | `machinery/hire-contractor.ts#64-70` (`RECORDED_ONLY_CONTRACTOR_SERVICES` includes `hauling`), `#651 effectKind: 'recorded_only'`, `#697 enablingTool: haul_load`; `lat.md/machinery-labor.md#Contractor capacity` states grain moves only through delivery tools | **Fail** — TR-CONTRACTOR-FALLBACK | source-verified |
| 9.7 | No grain arrives from a haul that never ran | `crop-haul.ts#applyHaulWorkOrder` only runs from a completed `haul_grain` work order; recorded-only contractor booking posts no lot | Pass | source-verified |

## Complete trace

- **Public tool / action + schema.** `haul_load` (`logistics`, `haul_load`, `M/A/E`); `unload_grain` (`machinery`, `unload_grain`, `M/A/E`); `schedule_delivery` (`logistics`, `schedule_delivery`, `M/A/E`); `settle_elevator` (`logistics`), `dry_batch`/`manage_storage` (storage/drying domains); `hire_contractor` (`machinery`, `hire_contractor`, `M/A/E`) for capacity only.
- **Registration and availability.** Each single-registered; `unload_grain` requires a `grainTankCapacityBu` machine (truck lacks one — see stage 2); receiving tools require catalog slots and capacity; `hire_contractor` requires an enabled external-labour scenario and a named service.
- **Handler.** `haul_load#946-1291` requires a delivery booking, resolves the ranked buyer and queue, calls `haulLoadGate`, creates and activates a `haul` work order, posts freight. `applyHaulWorkOrder#463-710` is the completion writer: dedupes on `haulReceiptLotId`, checks trailer carryover and pest gate, posts handling fee, moves bushels with full quality provenance, fulfils the delivery booking, increments `elevator.tickets`. `unload_grain#616-793` moves combine-tank lots into a bounded bin. `hire_contractor` books crew-days with `effectKind: recorded_only` for hauling/trucking.
- **Engine mutation.** `state.inventory` source lot decremented and received lot minted; `state.scheduled` delivery consumed; `state.elevator.tickets` incremented; `state.machinery.machines[].grainTankBu` decreased by `unload_grain`; no lot minted by a recorded-only contractor haul.
- **Scheduler / Night caller.** `applyHaulWorkOrder` fires through both field-operation and work-order completion hooks in one tick, protected by the deterministic receipt id (`crop-haul.ts#458-462`); Night drying/storage passes apply moisture/spoilage to persisted lots; contractor recorded-only bookings settle only locked cost + standing.
- **Persisted state and invariants.** Received lot id `L-<order.id>-ELEV`, source lot quantity/value, `storageStructureId: ELEVATOR_RECEIVING_STRUCTURE_ID`, quality stamps (moisture, test weight, grade, DON, heat damage, wet holding, harvest report, origin structure); `assertStateInvariants` post-invoke/post-tick.
- **Observation / alert.** `haul_load` data discloses `dest`, `rankedBuyerId`, `queueWaitHours`, `queueIdleCents`, `acceptedBu`, `deferredBu`, `truckLoads`, `distanceKm`, `freightCents`, `workOrderId`, enabling tool; `settle_elevator` refuses with `NOT_AT_ELEVATOR` + `enablingTool: haul_load` (`logistics.ts#1510-1515`); contractor hauling response discloses `recordedOnly: true` and `enablingTool: haul_load` (`hire-contractor.ts#1288-1300`).
- **Ledger / NAV settlement.** Handling fee `storage` debit / `cash` credit (`crop-haul.ts#555-564`); freight `marketing` debit / `cash` credit (`logistics.ts#1230-1245`); elevator settlement prices the graded lot from `settledLotPriceCents`/`GRADE_DISCOUNTS`; contractor recorded-only posts locked cost only. Idle cents remain unposted (TR-QUEUE-IDLE).
- **Exact source symbols.** `catalog/grain-handling.ts#88-122`; `engine/crop-haul.ts#463-710`; `engine/storage-logistics.ts#storageCapacityAvailable`; `engine/drying.ts#409, #MAX_DRYER_BUSHELS_PER_CALL`; `engine/crop-quality.ts#2693-2730`; `engine/market-sale-paths.ts#settledLotPriceCents`; `tools/registry/logistics.ts#946-1291, #1440-1630`; `tools/registry/machinery-logistics.ts#616-793`; `tools/registry/machinery/hire-contractor.ts#64-70, #628-700, #1288-1300`.
- **Evidence class.** source-verified; catalog handling profiles committed-artifact.

## Gate assessment

Exposed ✓ · Reachable ✓ · Executed ✓ (haul chain) · Effective ✓ (grain moves only on a real haul) · Observable ✓ · Settled ✓ (idle exception) · Repeatable ✓. The contractor "fallback" is explicitly recorded-only — it is capacity, not grain movement (TR-CONTRACTOR-FALLBACK).

Back to the [pack index](README.md).
