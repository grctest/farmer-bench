# Stage 5 — Operation, capacity, buffers and refuelling (TMR mixer wagon)

Buffers, refuelling and integer pricing are shared machinery seams; entity-specific capacity and burn are cited below.

## Evidence matrix

| Claim | Evidence class | Evidence |
|---|---|---|
| Refuel authority | source-verified | `tools/registry/machinery-logistics.ts:484-700` validates integer litres, source and grade, quotes one shared diesel price (`:516-527`), draws the 2,000 L yard tank with a 5 L reserve and schedules next-morning delivery for shortfalls. |
| Price authority | source-verified | `engine/fuel-pricing.ts` publishes 120¢/L + 15¢/L delivery, 2% at 500 L and 5% at 1,000 L; `engine/machinery.ts:1099-1110` `deliveredFuelPriceCentsPerL` is the single effective-price authority. |
| Reserve | source-verified | `engine/machinery.ts:1121,1198-1241` `FUEL_TANK_RESERVE_L=5`; `fuelBurnAgainstReserve` stalls the order with a `FUEL_RESERVE_LOW` alert rather than going negative. |
| Mixer tank | source-verified | `tools/registry/inputs.ts:945-958,1030-1044` uses `TMR_DEFAULT_TANK_CAPACITY_L` rather than the catalog. See tmr-tank. |

## Complete trace

- **Exposed** — single `refuel` registry entry (`machinery-logistics.ts:484`).
- **Reachable** — M/A/E phase; `POWER_UNIT_REQUIRED` for null-capacity implements.
- **Executed** — yard draw, pump premium and delivery booking mutate insurance/finance state.
- **Effective** — tank litres, cash and ledger move together; no caller can set price.
- **Observable** — status exposes `fuelTankL`, `usableFuelL`, `lowFuelReserve` (`machinery.ts:775-791`).
- **Recoverable** — fuel-outage rejections name `refuel`.

## Stage verdict: **Partially functional**

Applicable findings: tmr-tank.

No dispatcher or engine run was executed for this audit; every row above is a direct read of current `src/` (source-verified) or a dated design document (committed-artifact). Runtime success for this entity is **not re-probed**.
