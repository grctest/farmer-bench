# Stage 6 — Operation, capacity, buffers and refuel

**Stage verdict:** Partially functional (`BDL-003`, `BDL-004`, `BDL-007`, `BDL-011`). All claims `source-verified`; runtime **not re-probed**. Persona: seed `3`, `standard`, opening day 1, 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| No grain tank on the set; root storage is the buffer | `catalog/data/equipment.json:785` (`grain_tank_bu: null`); `tools/registry/storage.ts#store_root_crop:1328-1502` | `source-verified` | Exposed | Pass |
| Capacity gate on root storage acceptance (actionable `build_root_storage`) | `tools/registry/storage.ts:1437-1456` (`rootOccupancyCwt` vs `capacityCwt`, code `CAPACITY_EXCEEDED`); `engine/storage-logistics.ts#storageCapacityAvailable:229-234` is the **bushel** helper used by grain paths (`storage.ts:1128,1156`) | `source-verified` | Effective | Pass, but via a different helper than the prompt names |
| 10–30 day clamp hold persisted | `engine/crop-quality.ts#rootHoldingDays:177-186` (catalog root profile → clamp 10–30), `#sugarBeetStorability:251-275` stamps `curingDays`; no held-day/clamp state seam | `source-verified` | Settled | **Fail — `BDL-003` (High)** |
| Frost protection changes quality over nights at Night tick | `engine/agronomy.ts:1363-1366` calls `engine/crop-quality.ts#advanceStoredCropQuality:465-511`, which takes no weather/frost/protection input | `source-verified` | Effective | **Fail — `BDL-003`** |
| Diesel 120¢/L + 15¢ delivery, 2% at 500 L, 5% at 1000 L | `engine/fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L:10`, `#FUEL_DELIVERY_FEE_CENTS_PER_L:12`, `#FUEL_BULK_DISCOUNT_TIERS:4-7`; posted at `engine/scheduler/index.ts:1203-1235` | `source-verified` | Settled | Pass |
| 5 L reserve enforced | `engine/machinery.ts#FUEL_TANK_RESERVE_L:819`, `#fuelBurnAgainstReserve:912-932`, `#lowFuelReserveObservation:889-905` | `source-verified` | Executed | Pass for tank-bearing machines; **not for this set** (below) |
| The set has no on-board tank, so reserve/refuel queue never applies to it | `catalog/data/equipment.json:797` (`fuel_capacity_l: null`); `engine/machinery-system.ts#fuelCapacityFor:407-413`; burn drawn only when `machine.fuelTankL !== undefined` (`:192-203,253-258`); dry tank pauses order (`:276-288`) | `source-verified` | Effective | **Fail — `BDL-005` (High, stage 7)** |
| Condition, service countdown and weather scale the 2.5 ac/h rate | `engine/scheduler/index.ts:598-602` uses `machineWorkRateFactor(condition)`; `machineHoursUntilService` is observation/shop only; rate itself is not 2.5 (stage 3) | `source-verified` | Effective | **Fail — `BDL-004`** |
| Partial field stops at a stored boundary | `WorkOrderState` coverage/cell masks in `engine/scheduler/work-orders.ts:301,445,847-863`; `assertCoverageInvariants` | `source-verified` | Executed | Pass |
| Empty tank queues refuel rather than silently completing | `engine/machinery-system.ts:276-288` pauses active order with reason `machine refuel — tank dry`; `observe-alerts.ts#NOTICE_FUEL_RESERVE_LOW` | `source-verified` | Recoverable | Pass for tank-bearing machines; `BDL-005` for this set |

## Full end-to-end trace

- **Public tool / exact schema:** `store_root_crop` (action `store_root_crop`, phase M/A/E, hand-written closed schema with `lotId`, `structureId`; result echoes `curingDays`, storage temperature/humidity, delivery slots); `refuel` (generated schema `litres`, `machineId`, `source`, `grade`, `dry_run`); `harvest_field` (schema as stage 3).
- **Registration / availability predicate:** `storageToolEntries` (`tools/registry/storage.ts`), `refuelToolEntry` (`machinery-logistics.ts:185`) single registrations; `availableToolsForState` no storage predicate.
- **Handler:** `store_root_crop.invoke` validates root profile, unit, quality record, structure capacity, then stamps `storageStructureId` and preserves `storedYearIndex`/`storedDay`; `refuel.invoke` prices through `fuelDeliveryCostCents`/`fuelBulkDiscountRate`.
- **Engine mutation:** inventory lot gains `storageStructureId` + `storageQuality`; structure occupancy derived from lots; ledger posts fuel on work progress, not at storage.
- **Scheduler / Night caller:** `engine/agronomy.ts:1363-1366` ages stored lots on night tick; `engine/machinery-system.ts#createMachinerySystem` draws fuel only for tank-bearing machines; scheduler posts fuel cost for all bound work (`postWorkOrderCosts`).
- **Persisted state + invariants:** `storageQuality` includes `storability`, `curingDays`, `storedYearIndex`, `storedDay`, `storageLossPct`; no clamp/frost-protection field exists in state types; quantity integer in cwt/t.
- **Observation / alert:** `store_root_crop` result echoes quality once; `buildObservation` has no persistent sugar/tare/clamp-day readout (`BDL-007`); `FUEL_RESERVE_LOW` notice exists for tank-bearing machines.
- **Ledger / NAV settlement:** stored root lots keep their graded value and decay in `advanceStoredCropQuality`; sale settles from the stored lot value; fuel posts `fuel` debit / `inventory` credit, then cash through obligations.
- **Callers / rollback / duplicates / units:** `NON_ROOT_CROP`, `INVALID_ROOT_UNIT`, `NO_ROOT_QUALITY`, `CAPACITY_EXCEEDED`, `UNSAFE_STORAGE` all non-destructive and name `build_root_storage`; no caller-supplied fuel price; bulk tiers integer litres. Source-only.

## Finding references

- `BDL-003` — clamp hold/frost protection absent (High).
- `BDL-004` — catalog rate dead (High).
- `BDL-005` — set outside the fuel/reserve regime (High).
- `BDL-007` — clamp quality observability (Medium).
- `BDL-011` — leased-machine repair quote floor (Low, stage 8).
