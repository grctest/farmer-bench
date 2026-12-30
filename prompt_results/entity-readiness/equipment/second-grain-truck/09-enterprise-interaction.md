# Stage 9 — Interaction with storage, handling and the enterprise

## Status

**Partially functional.** Storage capacity, moisture handling, wet-holding
clocks, drying, buyer receiving capacity and once-only haul settlement are all
present. The stated fallback — `hire_contractor` hauling when both owned trucks
are out of service — is recorded-only and moves no grain (SGT-F-02).

## Evidence matrix

| Requirement | Public tool / action | Registration / availability predicate | Handler | Engine mutation | Scheduler / Night caller | Persisted state & invariants | Observation / alert | Ledger / NAV | Source symbol (evidence class) |
|---|---|---|---|---|---|---|---|---|---|
| `storageCapacityAvailable` gates over-full bin | `store_grain`, `unload_grain`, `manage_storage` | `storageCapacityAvailable(used, capacity) = max(0, capacity−used)`; `STORAGE_FULL` on overrun | storage handlers | `storedQuantityInStructure` sums inventory by structure; rejects before write | Night spoilage/aging uses structure state | inventory lot storage + structure capacity; invariants | status available/free | no ledger on rejection | `engine/storage-logistics.ts#storageCapacityAvailable`, `#storedQuantityInStructure` (source-verified) |
| `loadGrainHandlingCatalog` resolves handling/elevator profiles | loaded by bundle | `grain-handling` JSON profiles: crop-specific safe-storage moisture; receiving bands in `receiving.json` | `loadGrainHandlingCatalog` | no mutation | market/settlement uses profiles | catalog hash | `get_elevator_matrix` / storage intake rules | — | `catalog/grain-handling.ts#loadGrainHandlingCatalog` (source-verified) |
| Two trucks deliver into available capacity without double-counting a lot | `schedule_delivery` + `haul_load` | `schedule_delivery` books per-buyer capacity with `bookedDeliveryBu` + NPC queue; `haul_load` requires the same-day booking (`SLOT_REQUIRED`); `haulReservedQuantity` prevents a second open haul on the same bushels | `scheduleDelivery` / `haul_load` | booking consumed only after work-order creation (failure leaves booking intact); each haul mints its own `L-<order>-ELEV` (idempotent by `hasHaulReceipt`) | scheduler completes each haul | `scheduled` delivery rows, inventory; `elevator.tickets`; invariants | result shows `acceptedBu`/`deferredBu`/`queueWaitHours` | per-haul handling fee; freight on booking | `tools/registry/logistics.ts#haul_load`, `#remainingReceivingBu`, `engine/crop-haul.ts#applyHaulWorkOrder` (source-verified) |
| `safeStorageMoisture` applies on arrival | `dry_batch`, `manage_storage` | `safeStorageMoisture(moisturePct, maxMoisturePct)`; `grainHandlingProfileForCrop` resolves max; `dryGrainLot` clears wet clock only when safe | storage/drying handlers | moisture gate; wet-holding counters advance nightly; `dryGrainLot` conserves dry matter | `advanceWetHoldingClocks` Night | lot `storageQuality`, `wetHoldingHours`, `aerationEquilibrium*` | `get_storage_status` / aeration alerts | drying fee / fuel in ledger | `engine/drying.ts#safeStorageMoisture`, `#dryGrainLot`, `engine/storage-logistics.ts#advanceWetHoldingClocks` (source-verified) |
| Dryer 500 bu/h, 0.02 gal/bu/point, heat damage only above 60 °C | `dry_batch` | `PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR = 500`, `MAX_DRYER_BUSHELS_PER_CALL = 5000`; `MAX_DRYING_AIR_TEMP_C = 60`; fuel = `dryingFuelGalPerBuPerPoint` | drying handler | `planDryerBatch`, batch fuel, heat damage only for air > 60 °C; records batch | Night dryer controller and `applyCoStoredRiskIndexesNight` | drying batch state + once-key | status shows batch/capacity | fuel cost + commercial fee post once | `engine/drying.ts#PROVISIONAL_DRYER_CAPACITY_BU_PER_HOUR`, `#MAX_DRYING_AIR_TEMP_C`, `#planDryerBatch` (source-verified) |
| `hire_contractor` genuine hauling fallback | `hire_contractor` | external labour policy gate; `hauling`/`trucking` are in `RECORDED_ONLY_CONTRACTOR_SERVICES`, `effectKind: 'recorded_only'` | `hireContractorToolEntry` | books crew-days and debits locked cost; **does not consume or move grain** | `settleDueContractorBookings` Night only settles the locked cost | booking + work order; no inventory change | result `recordedOnly: true`, `nextEnablingTool` | contractor expense/cash | `tools/registry/machinery/hire-contractor.ts#hireContractorToolEntry` (source-verified) — SGT-F-02 |
| Both trucks out of service still allows a haul | `haul_load` | auto-selection skips `outOfService`, no truck → `NO_CAPABLE_EQUIPMENT`; passing an out-of-service id fails activation; no contractor path moves grain | — | no grain movement | — | no order created | `NO_CAPABLE_EQUIPMENT` | — | `tools/registry/logistics.ts#haul_load`, `tools/registry-work-order-activation.ts` (source-verified) — SGT-F-02 |

## Enterprise interaction

- The second truck feeds the same elevator network (per-buyer receiving keys
  from `receiving.json`) as the first; capacity is booked per destination and
  the matrix exposes remaining capacity per buyer.
- A dryer bottleneck (500 bu/h) does cap the benefit of additional hauling
  throughput; the drying seam exists and consumes the same crop/moisture truth.
- A full bin is gated by `STORAGE_FULL`; the elevator receiving structure is a
  virtual id (`ELEVATOR_RECEIVING_STRUCTURE_ID = 'elevator'`) and is not gated
  by `storageCapacityAvailable` — its throughput gate is the per-buyer receiving
  capacity at booking.

## Findings

- **SGT-F-02 (High):** `hire_contractor` hauling is recorded-only and is not a
  genuine fallback when both owned trucks are out of service.
- **SGT-F-01 (High):** the shared queue wait is not settled on the owned haul
  path.

## Assessment

The storage, drying and receiving chain is coherent, but the hauling fallback
advertised in the prompt does not exist at source level.
