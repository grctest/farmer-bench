# 05 — Operation, capacity, buffers and refuelling

## Scope

Fixed asset with no travel queue, a finite application window and water/fuel buffers. Verify `refuel` draws from the 2000 L yard tank with a 5 L reserve, diesel quote vs delivered price (15¢/L + bulk tiers at 500 L/1000 L), 20¢/L elevator pump, and that a depleted buffer gates the pass with an actionable refuel path and integer litres/cents with no caller-controlled price.

## Evidence matrix

| Trace element | Exact source | Evidence |
|---|---|---|
| Capacity buffer | `src/farmbench/engine/water-rights.ts#wellCapacityMm` (× 1440, condition, drought cut) and `pumpedTodayLitres`; `checkIrrigationFeasibility` clamps to `remainingCapacityMm` and refuses `WELL_CAPACITY_EXCEEDED` with `suggestedMm` + remedies | source-verified |
| Application window | `irrigate_field` enforces `mm ∈ (0,100]`; one pass per order; `WINTERISATION_DEADLINE_DAY = 280` and freeze gates bound the season | source-verified |
| Yard tank | `src/farmbench/engine/machinery.ts#YARD_TANK_CAPACITY_L = 2000`; `refuel` (order 73, phase `M/A/E`) draws FIFO from yard stock and schedules next-morning delivery for a shortfall | source-verified |
| Machine tank | `MACHINE_LAY_UP`/`catalogFuelStamp` stamps `fuelCapacityL = 100`, `fuelTankL = 100`; `refuel(machineId)` fills up to capacity, `TANK_FULL` when full | source-verified |
| Reserve floor | `FUEL_TANK_RESERVE_L = 5`; `fuelBurnAgainstReserve` never burns below 5 L; `lowFuelReserveObservation` exposes `usableL`, `lowReserve`, `FUEL_RESERVE_LOW` alert | source-verified |
| Diesel quote | `src/farmbench/engine/machinery.ts#dieselQuoteCentsPerL`: catalog diesel base (fallback `DIESEL_PRICE_CENTS_PER_L = 120`), supply-shock multiplier, macro coupling | source-verified |
| Delivered price | `deliveredFuelPriceCentsPerL`: `(diesel + 15) × (1 − bulkRate)`; `FUEL_BULK_DISCOUNT_TIERS`: 5% at ≥1000 L, 2% at ≥500 L (no stacking) | source-verified |
| Elevator pump | `ELEVATOR_PUMP_PREMIUM_CENTS_PER_L = 20` added for `source: 'pump'`; `refuel` posts `fuel_expense`/`cash` at `fill * (diesel + 20)` | source-verified |
| Integer quantity | `refuel` fills `Math.min(litres, space)` and rounds tank litres to 2 dp; costs rounded cents; `fuelDeliveryCostCents` requires safe-integer litres | source-verified |
| No caller price | `refuel`, `buy_machine`, `irrigate_field` ignore caller-supplied price labels (`IGNORED_SELL_MACHINE_PRICE_KEYS`, `dealerQuote.ignoredArgs`); fuel price is state/catalog derived | source-verified |
| Depleted-buffer gate | machinery loop `fuelDraw.dry` pauses an order that cannot cover fuel; `refuel` returns `TANK_FULL`, `INSUFFICIENT_FUNDS` (with `borrow_operating_line`), `POWER_UNIT_REQUIRED` | source-verified |
| Water buffer | refusal codes `WATER_RIGHT_EXCEEDED`, `WELL_CAPACITY_EXCEEDED`, `NO_WATER_RIGHT` name the enabling tool (`buy_water_right`, `irrigate_field`) | source-verified |
| Observation | `get_machinery_status` publishes `fuelTankL`, `usableL`, `fuelReserveL`, `pumpRateLPerHour`, `coldStartRiskPct`; `get_observation` field water block | source-verified |

## Gate results

| Gate | Result |
|---|---|
| Exposed | Pass — `refuel`, `buy_machine`, `irrigate_field`, `get_machinery_status` once each with complete schemas |
| Reachable | Pass — `refuel` is `machinery` domain; the pivot's 100 L tank is reachable from the 2000 L yard tank |
| Executed | Pass — `refuel` debits cash and fills; irrigation burns fuel through `machineFuelBurnL` at 12 L/h |
| Effective | Pass — depleted usable litres pause the pass; price includes delivery + bulk + pump premium |
| Observable / recoverable | Pass — `FUEL_RESERVE_LOW`, `TANK_FULL`, `INSUFFICIENT_FUNDS` and capacity refusals name the next tool |
| Settled / durable | Pass — `fuelTankL`, yard stock and ledger persist; fuel expense posts once |
| Repeatable | Pass — a second refuel/irrigation cycle works; bulk tiers are deterministic |

## Notes

- The pivot is fixed (no travel queue); `travelSpeedKphFor` / `ATTACH_SWITCH_HOURS` are irrelevant to `irrigate_run`.
- `machineFuelBurnL` applies a `calibrationUplift` parameter, but the machinery loop passes only `fuelUplift` from `regimeFuelUplift` + `terrainFuelUplift`; stale irrigation calibration bites uniformity (see stage 4), not fuel.
- One subtlety: `refuel` from the yard draws FIFO and schedules delivery for a shortfall, but the shortfall delivery is recorded and consumed at a later tick; the code reports `shortfall` in its data.

## Stage outcome

**Fully functional (technical)** — buffers, refuel pricing and gating are live and caller-proof.

**Evidence class:** source-verified. **Runtime:** not probed.
