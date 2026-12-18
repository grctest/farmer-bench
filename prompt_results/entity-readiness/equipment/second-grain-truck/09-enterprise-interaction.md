# Stage 9: Interaction with storage/handling or the enterprise it serves

**Stage verdict: Partially functional.** Evidence class: **source-verified**. No runtime probe was performed.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `haul_load`, `schedule_delivery`, `settle_elevator`, `store_grain`, `dry_grain`, `hire_contractor` single entries. |
| Reachable | PASS | Storage capacity, receiving slots, cash and operator gates admit correct work. |
| Executed | PASS | Completion moves real lots; dryer/drying tools run through real handlers. |
| Effective | PARTIAL | Grain moves and storage/dryer gates bite; queue idle not posted on non-sale paths and contractor hauling is recorded-only. |
| Observable and recoverable | PASS | Bin free capacity, receiver bands, queue wait and enabling tools published. |
| Settled and durable | PASS | Received lot with quality provenance and ledger fees persist. |
| Repeatable and economical | NOT VERIFIED | No fixed-seed run. |

## Complete trace

- **Public tool/action and schema.** Logistics tools (`src/farmbench/tools/registry/logistics.ts#logisticsToolEntries`), `unload_grain` (`machinery-logistics.ts`, 616–790), `store_grain`/`dry_grain` (`src/farmbench/tools/registry/storage.ts`), `hire_contractor` (`src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry`, 199–314).
- **Registration/availability.** All admitted via `providerVisibleTools`; `hire_contractor` gated by `available: externalLaborAllowed` (hire-contractor.ts 206).
- **Handler.** `applyHaulWorkOrder` (`src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder`, 463–700+) is the completion writer: idempotent by `haulReceiptLotId(order.id)` (469–470), subtracts from the source lot (565–575), creates a received lot in `ELEVATOR_RECEIVING_STRUCTURE_ID` carrying full quality provenance (577–666), fulfils the delivery booking (667–697), posts the handling fee (555–564). `loadGrainHandlingCatalog` (`src/farmbench/catalog/grain-handling.ts#loadGrainHandlingCatalog`, 88) supplies receiving profiles.
- **Engine mutation.** `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable` (762–767) gates over-full bins; `#advanceWetHoldingClocks` (795+) advances wet-holding timers. `src/farmbench/engine/drying.ts#safeStorageMoisture` (409), `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR = 500` (372), `MAX_DRYING_AIR_TEMP_C = 60` (1893) with heat damage above 60 °C (1931+); drying fuel `DRYER_FUEL_GALLONS_PER_BU_PER_POINT` = 0.02 midpoint (`calibrated-livestock.ts#dryingFuelGalPerBuPerPoint`, 688–697).
- **Scheduler/Night caller.** Completion invoked from `src/farmbench/engine/crop-completion.ts#applyWorkOrderCompletion` (1799–1801); receiving-band dispatch from `logistics.ts#schedule_delivery` (1346–1379); wet-holding/drying clocks advance in Night systems (`machinery-system.ts`/`storage-logistics.ts`).
- **Persisted state/invariants.** Inventory lots, `scheduled[]` bookings, elevator tickets (crop-haul.ts 684–686); invariants guard elevator settlement replay (invariants.ts 755–783).
- **Observation/alert.** `get_elevator_matrix` per-buyer remaining capacity/queue (logistics.ts 797–930); `get_machinery_status` contractor quotes for 8 weeks (659–665); storage observations expose bin free space.
- **Ledger/NAV settlement.** Handling fee `storage/cash` at delivery (crop-haul.ts 555–564); queue idle `marketing/cash` at `settle_elevator` (logistics.ts 1964–1985); contractor hire debits a locked cost (hire-contractor.ts).
- **Exact source symbols.** `src/farmbench/catalog/grain-handling.ts#loadGrainHandlingCatalog`; `src/farmbench/engine/crop-haul.ts#applyHaulWorkOrder`, `#haulReceiptLotId`; `src/farmbench/engine/storage-logistics.ts#storageCapacityAvailable`, `#advanceWetHoldingClocks`; `src/farmbench/engine/drying.ts#safeStorageMoisture`, `#PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR`, `#MAX_DRYING_AIR_TEMP_C`; `src/farmbench/tools/registry/logistics.ts#receivingDestinationCapacities`; `src/farmbench/tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry`.

## Entity-specific checks

- Two trucks can deliver into available receiving capacity without double-counting a lot: each order has its own `haulReceiptLotId`; `applyHaulWorkOrder` checks `hasHaulReceipt(state, order.id)` before mutating (470).
- `storageCapacityAvailable` gates an over-full bin; the received lot carries moisture, test weight, DON/Fusarium, heat damage and wet-holding provenance so `safeStorageMoisture` and wet-holding clocks apply on arrival (crop-haul.ts 584–663).
- The dryer is a genuine bottleneck that can cap the benefit of a second truck: 500 bu/h provisional capacity and 0.02 gal/bu/point with heat damage only above 60 °C (`drying.ts` 372, 1893, 1931).
- **Contractor fallback nuance:** `hire_contractor` is a real priced capacity booking, but `hauling`/`trucking` are explicitly *recorded-only* — they book crew-days and debit one locked cost and **move no grain** (tool description, hire-contractor.ts 208). Actual grain movement still needs `haul_load`. So when both owned trucks are out of service, a contractor can be hired, but the agent must still call `haul_load`/`schedule_delivery` to move bushels; it is not a one-call grain substitute.

## Findings

- No new stage-specific finding beyond TR2-QUEUE-IDLE-UNPOSTED (stage 5) and the contractor recorded-only nuance documented above.

Back to the [pack index](README.md).
