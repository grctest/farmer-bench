# Stage 5 — Operation, capacity, buffers and refuelling

**Stage verdict: Partially functional** — burn, tank, pricing and gates are fully source-wired; the 420-bu fill level is not observable (C9-TANK-OBS).

Persona seed `combine-c9-audit`, ruleset `standard`, horizon 365 days. No runtime probe.

## Evidence matrix

| Claim | Source symbol | Evidence class | Status |
|---|---|---|---|
| Burn 45 L/h from 700 L tank | catalog `fuel_l_per_hour:45`, `fuel_capacity_l:700`; `machinery.ts#machineFuelBurnL`; `machinery-system.ts#fuelBurnAgainstReserve` | source-verified / committed-artifact | Confirmed |
| Holds 420 bu before unload | catalog `grain_tank_bu:420`; `land-state.ts`; `machine-capability.ts#GRAIN_TANK_FULL` | source-verified | Confirmed |
| `refuel` draws 2,000 L yard tank with 5 L reserve | `machinery.ts#YARD_TANK_CAPACITY_L = 2000`, `#FUEL_TANK_RESERVE_L = 5`; `machinery-logistics.ts#refuelToolEntry` | source-verified | Confirmed |
| `dieselQuoteCentsPerL` catalog base with 120¢/L fallback + shock + macro | `machinery.ts#dieselQuoteCentsPerL`; `fuel-pricing.ts#DIESEL_PRICE_CENTS_PER_L = 120`; refuel handler (845–853) | source-verified | Confirmed |
| Delivery 15¢/L; bulk 2% @500 L, 5% @1000 L; elevator +20¢/L | `fuel-pricing.ts#FUEL_DELIVERY_FEE_CENTS_PER_L = 15`, `#FUEL_BULK_DISCOUNT_TIERS`; `ELEVATOR_PUMP_PREMIUM_CENTS_PER_L` | source-verified | Confirmed |
| Grain-tank-full / fuel-outage gate with actionable path | `machine-capability.ts` (323–333) `GRAIN_TANK_FULL`→`unload_grain`; `machinery-system.ts` dry-tank pause; `observe-alerts.ts` `DRY_TANK`/`GRAIN_TANK_FULL` maps | source-verified | Confirmed (fill not observable — C9-TANK-OBS) |
| Bushels and cents integers, no caller price | `unload_grain` positive-integer check (659–673); price keys echoed ignored in refuel auction/quote paths | source-verified | Confirmed |

## Complete trace

- **Public tool / schema.** `refuel` (`machinery-logistics.ts:796`, order 73, phase `M/A/E`) accepts `machineId`, `litres` (positive safe integer), `source` (`yard`|`pump`), optional `grade` (echoed ignored for yard). `unload_grain` (`machinery-logistics.ts:613`, order 71.5) accepts `machineId`, `structureId`/`binId`, optional `bushels`/`bushels_bu` (positive integer).
- **Registration / availability.** Single registrations; `POWER_UNIT_REQUIRED` for implements with no catalog tank; `TANK_FULL` when the machine tank is already full; `VALIDATION_ERROR` for non-integer litres/bushels.
- **Handler / engine mutation.** Refuel: `dieselQuoteCentsPerL` (catalog diesel product base, supply shock, macro), yard draw FIFO from `yardDieselLitres` with shortfall scheduled as next-morning delivery (`orderYardFuel`), bulk tiers and 15¢/L delivery via `fuelDeliveryCostCents`; pump path adds `ELEVATOR_PUMP_PREMIUM_CENTS_PER_L` and posts `fuel_expense`/`cash`. `unload_grain`: validates machine has a tank, destination is a bu-capacity structure, `storageCapacityAvailable` gate, then splits only real onboard lots (tracked via `L-<harvest-order.id>` and `grainTankRemainderOf` lineage) and updates `grainTankBu`.
- **Scheduler / Night caller.** `createMachinerySystem` Night pass debits burn against reserve (`fuelBurnAgainstReserve`) and pauses orders on dry tank; `applyDeliveryNotices` posts pending fuel arrivals. `machine-capability.ts` refuses binds on full tank.
- **Persisted state / invariants.** `MachineState.fuelTankL`, `.fuelCapacityL`, `.grainTankBu`, `.grainTankCapacityBu`; yard diesel lots and pending deliveries; `invariants-foundation.ts:335–340` bounds grain tank.
- **Observation / alert.** `get_machinery_status` publishes `fuelTankL`, `fuelCapacityL`, `fuelReserveL`, `usableFuelL`, `lowFuelReserve`, `combineSettings` — but **not** `grainTankBu`/`grainTankCapacityBu`, and `GRAIN_TANK_FULL` has no alert emitter (C9-TANK-OBS, Medium). Dry-tank refuel path is disclosed via enabling tools.
- **Ledger / NAV.** Fuel posts `fuel_expense`/`cash`; unload moves lot `storageStructureId` (no cash mint), preserving graded value. No caller price trusted in either path.
- **Rejection / rollback.** `GRAIN_TANK_EMPTY`, `TANK_CAPACITY` (bin full), `NO_GRAIN_TO_UNLOAD`, `POWER_UNIT_REQUIRED`, `TANK_FULL`, `INSUFFICIENT_FUNDS` — all specific and non-destructive.

## Source-verified arithmetic

- Full tank 700 L at 45 L/h ≈ 15.6 operating hours before refuel (5 L reserve → ~15.4 h usable), before terrain/calibration/quality uplifts.
- Grain tank 420 bu buffers longer than the class-7 (350 bu), but the fill level is only discoverable through a rejected bind (C9-TANK-OBS).

Back to the [pack index](README.md).
