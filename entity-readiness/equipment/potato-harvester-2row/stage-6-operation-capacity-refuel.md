# Stage 6 — Operation, capacity, buffers and refuel

**Stage verdict:** Partially functional (`PH2-002`, `PH2-006`, `PH2-011`, `PH2-012`). All claims `source-verified`; runtime **not re-probed**. Persona: seed `17`, `standard`, opening day 1, 365-day horizon.

## Evidence matrix

| Claim | Source symbol / location | Evidence class | Gate | Result |
|---|---|---|---|---|
| Scheduler progress applies `machineWorkRateFactor`, slip and owner factor; hours × `areaRateAcH` advance acres | `engine/scheduler/index.ts:587-620`; `engine/scheduler/work-orders.ts:847,863` | `source-verified` | Executed | Pass for the rate seam, but the rate input is caller-supplied (`PH2-002`) |
| `storageCapacityAvailable` gates `store_root_crop` intake | `engine/storage-logistics.ts#storageCapacityAvailable:229-234`; `tools/registry/storage.ts:711-717,1128-1160` | `source-verified` | Executed | Pass for the storage tool |
| Harvest lot acceptance does **not** consult storage capacity or a storage structure | `engine/crop-completion.ts#harvestToInventory call:1152-1184` → `engine/harvest.ts#harvestToInventory:418-476`; no `storageCapacityAvailable` import in `crop-completion.ts` | `source-verified` | Effective | **Fail — `PH2-006` (Medium)** |
| Partial field cannot be booked | `tools/registry-work-order-harvest.ts:102-109` (`acres !== field.acres` → `VALIDATION_ERROR`) | `source-verified` | Reachable | **Fail — `PH2-011` (Medium)** |
| Diesel 120¢/L + 15¢ delivery, bulk 2% at 500 L / 5% at 1000 L, 5 L reserve | `engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS:4`, `#fuelBulkDiscountRate:15`, `#fuelDeliveryCostCents:30`; `engine/machinery.ts#deliveredFuelPriceCentsPerL:797-808`, `#FUEL_TANK_RESERVE_L:819`, `#fuelBurnAgainstReserve:912-932`; `tools/registry/machinery-logistics.ts#refuelToolEntry:182-470` | `source-verified` | Effective | Pass |
| Empty tank pauses the order instead of silently completing | `engine/machinery-system.ts:253-288` (`draw.dry` → `pauseWorkOrder(..., 'machine refuel — tank dry')`); `FUEL_RESERVE_LOW` notice `:943-960` | `source-verified` | Recoverable | Pass for machines in the fuel regime |
| Refuel manufactures a 100 L tank for the null-capacity trailed harvester | `tools/registry/machinery-logistics.ts#catalogFuelCapacity:505-528` returns `defaultFuelCapacityL('specialist')` (`machinery.ts:953-968` default 100) for `fuel_capacity_l:null` | `source-verified` | Effective | **Partial — `PH2-012` (Low)** |

## Full end-to-end trace

- **Public tool / exact schema:** `harvest_field` (`implementWidthM`, `speedKmh`, `acres` in generated schema), `refuel` (`machineId`, `litres`, `source`, `grade`), `store_root_crop` (`lotId`, `structureId`), `get_machinery_status` (`usableFuelL`, `lowFuelReserve`).
- **Registration / availability predicate:** all provider-visible; `harvest_field` in `fieldWorkToolEntries`, `refuel`/`store_root_crop` in machinery/storage groups; no harvester-specific availability predicate.
- **Handler:** `createHarvestWorkOrder` plans from caller width/speed (`tools/registry-work-orders.ts:317-319`), then activates/queues; `refuel` quotes one shared diesel price, draws yard stock FIFO and schedules next-morning delivery; `store_root_crop` checks `storageCapacityAvailable`.
- **Engine mutation:** `workOrder.areaRateAcH`/`progressPct` from `planOperation`; machine `fuelTankL`, `winterDiesel`, `fuelCapacityL`; inventory lots appended at harvest completion (`crop-completion.ts:1349`).
- **Scheduler / Night caller:** `createSchedulerSystem` posts fuel/wear (`scheduler/index.ts:1566-1585`); `createMachinerySystem` applies tank draw and pauses dry orders (`machinery-system.ts:253-288`); `deliverDueFuel` arrives next morning (`:535-612`).
- **Persisted state + invariants:** fuel reserve floor 5 L, safe-integer lot quantity, balanced fuel postings; `assertStateInvariants` at `tick.ts:102-104`.
- **Observation / alert:** `FUEL_RESERVE_LOW`, `FUEL_GELLING_RISK`, `get_machinery_status.usableFuelL`; no full-store alert at lift time.
- **Ledger / NAV settlement:** `fuel`/`inventory` balanced postings (`machinery.ts#fuelConsumptionPosting:770-794`); lot value minted from settled grade.
- **Callers / rollback / duplicates / units:** `TANK_FULL`, `TANK_CAPACITY`, `INSUFFICIENT_FUNDS`, `CAPACITY_EXCEEDED` non-destructive; source-only.

## Finding references

- `PH2-002` — catalog 2 ac/h dead (High).
- `PH2-006` — storage gate bypassed at harvest (Medium).
- `PH2-011` — partial field rejected (Medium).
- `PH2-012` — invented fuel tank (Low).
