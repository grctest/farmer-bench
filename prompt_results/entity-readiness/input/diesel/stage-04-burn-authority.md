# Stage 4 - Burn authority

Field operations must debit litres from the persisted tank through the documented per-hour rate, never from a caller quantity.

**Verdict: Fully functional for the litres authority; Partial for the pricing basis.**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Burn derives from hours x published rate | Pass | source-verified | `src/farmbench/engine/machinery.ts#machineFuelBurnL:1621-1652`; called with the machine's catalog rate at `src/farmbench/engine/machinery-system.ts:414-420` |
| Caller cannot supply litres | Pass | source-verified | `refuel` accepts `litres` only for filling (`machinery-logistics.ts:840-843`); work-order burn is computed from `hours` and `fuelRateLPerHour` (`machinery-system.ts:414-420`, `:941`) |
| Draw comes from the persisted tank | Pass | source-verified | `machinery.ts#fuelBurnAgainstReserve:1562-1582` over `machine.fuelTankL` (`machinery-system.ts:425-432`) |
| 5 L reserve is respected | Pass | source-verified | `fuelBurnAgainstReserve` caps at `before - FUEL_TANK_RESERVE_L`; a dry draw pauses the order (`machinery-system.ts:429-431`) |
| Dry burn does not accrue wear/hours | Pass | source-verified | Comment and ordering at `machinery-system.ts:422-432` |
| Fuel is valued on the quote basis | **Fail** | source-verified | `postWorkOrderCosts` prices the burn with `deliveredFuelPriceCentsPerL` (`src/farmbench/engine/scheduler/index.ts:2042-2084`; `machinery.ts:1439-1450`) after computing `dieselQuoteCentsPerL` - the delivery fee and bulk tier are applied to consumption |

## Full trace

- **Public tool:** work-order execution (`start_work_order`/`activate_work_order` path) and `refuel`.
- **Handler:** scheduler completion -> `postWorkOrderCosts` (`scheduler/index.ts:2053-2094`); machinery tick `machinery-system.ts:395-432`.
- **Mutation:** `machine.fuelTankL` draw and engine hours (`machinery-system.ts:425-432`).
- **Night caller:** `src/farmbench/engine/machinery-system.ts#createMachinerySystem` per-tick fleet pass.
- **Observation:** `lowFuelReserveObservation`, `FUEL_RESERVE_LOW` notices (`machinery.ts:1526-1554`; `machinery-system.ts:430-431`).
- **Ledger effect:** `fuel` debit / `inventory` credit for the burned value (`machinery.ts:1400-1436`; `scheduler/index.ts:2092-2096`).
- **Source symbols:** `machineFuelBurnL`, `fuelBurnAgainstReserve`, `postWorkOrderCosts`, `deliveredFuelPriceCentsPerL`, `dieselQuoteCentsPerL`.
- **Evidence class:** source-verified.

## Analysis

Litres are honest: they come from operating hours times the machine's own catalog rate, with terrain/quality uplift, and are drawn from persisted tank state above a hard 5 L reserve. The value of those litres is not: the scheduler computes the correct catalog/shock/macro quote and then prices the burn through the delivery helper, which adds a 15c/L delivery fee and applies a bulk discount keyed to the burn size. A large burn is therefore treated as if it were a bulk delivery.

## Stage findings

- **D-04 (Medium):** consumption is priced on the delivered basis instead of the shared quote.
