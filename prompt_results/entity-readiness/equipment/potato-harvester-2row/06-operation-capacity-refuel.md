# Stage 6 — Operation, capacity, buffers and refuel

**Stage verdict: Fully functional.** Evidence: **source-verified**. No runtime probe.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | `refuel`, `get_machinery_status`, `store_root_crop`, work-order tools registered once |
| Reachable | PASS | phase `M/A/E`; `lowFuelReserve`/`usableFuelL` disclosed; dry tank pauses with enabling tool |
| Executed | PASS | nightly burn draws against reserve; scheduler scales progress; completion books the lot |
| Effective | PASS | 2 ac/h from catalog, condition/weather scale it; diesel/bulk/reserve math live |
| Observable and recoverable | PASS | dry tank → `machine refuel — tank dry` pause; `lowFuelReserve`, `fuelReserveL` |
| Settled and durable | PASS | inventory/ledger persist; post-call invariants |
| Repeatable and economical | NOT VERIFIED | no fixed-seed run |

## Complete trace

- **Public tool/action + schema:** `refuel { machineId?, litres?, ... }` (`tools/registry/machinery-logistics.ts#refuelToolEntry`); work-order tools create/bind the harvest pass; `store_root_crop` handles cwt lots.
- **Registration/availability:** registry + `availableToolsForState` phase gates.
- **Handler/engine mutation:** `refuelTank(current, amount, capacity)` caps at capacity with `TANK_OVERFILL`; `fuelBurnAgainstReserve(machine.fuelTankL, burnL)` returns `dry`/`lowReserve`/`tankAfterL`; `machineFuelBurnL(hours, rate, calibrationUplift, terrainUplift, qualityUplift)`.
- **Scheduler/Night caller:** `machinery-system.ts` resolves burn via `fuelRateLPerHour(machine, equipment)` (tractor 14 L/h from catalog) or road burn; `dry` set pauses the active order; `scheduler/index.ts` applies `machineWorkRateFactor` × slip to `productiveHours`.
- **Persisted state/invariants:** `machine.fuelTankL`, `lastProgressHours`, inventory lot `L-<order id>`; post-call invariants.
- **Observation/alert:** `get_machinery_status#usableFuelL`, `#lowFuelReserve`, `#fuelReserveL`, `#setupHint`; `lowFuelReserveObservation`.
- **Ledger/NAV:** `dieselQuoteCentsPerL` (catalog base/120c fallback), `fuelDeliveryCostCents` (15c/L; 2% at 500 L, 5% at 1000 L via `FUEL_BULK_DISCOUNT_TIERS`); `FUEL_TANK_RESERVE_L = 5`.
- **Symbols:** `engine/machinery.ts#machineFuelBurnL`, `#refuelTank`, `#dieselQuoteCentsPerL`, `#FUEL_TANK_RESERVE_L`, `#YARD_TANK_CAPACITY_L`; `engine/fuel-pricing.ts#FUEL_BULK_DISCOUNT_TIERS`, `#fuelDeliveryCostCents`; `engine/scheduler/index.ts` progress scaling.

## Entity-specific checks

- No grain tank: the potato lot/capacity is the buffer. `storageCapacityAvailable` gates acceptance into a structure; the cwt full-store gap is tracked at stage 10 (PH-STORE-PREFLIGHT).
- The harvester has `fuel_capacity_l: null` (tractor-fed); the 150 hp tractor carries the tank (250 L) and 14 L/h burn. The dry-tank pause checks `order.machineId` (the power unit), so an empty tractor tank stalls the lift with an actionable `refuel` path rather than silently completing.
- `machineWorkRateFactor` and weather `terrainFuelUplift` scale the 2 ac/h rate and burn; a partial field stops at the stored boundary via zone/field completion.
- Litres and cents are integer/half-even rounded; no caller price reaches settlement.

## Findings

No stage-specific finding (root-store capacity gap is PH-STORE-PREFLIGHT at stage 10). Back to the [index](README.md).
