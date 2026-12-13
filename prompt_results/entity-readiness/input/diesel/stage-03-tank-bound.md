# Stage 3 - Tank bound

`refuelTank` must respect tank capacity and the 5 L reserve, and an overfill must fail cleanly without minting litres.

**Verdict: Partial.**

## Evidence matrix

| Gate | Status | Evidence class | Exact source evidence |
| --- | --- | --- | --- |
| Capacity is never exceeded | Pass | source-verified | `src/farmbench/engine/machinery.ts#refuelTank:668-681` returns `min(capacity, current + amount)` |
| Overfill is reported | **Fail at the tool** | source-verified | `withResult: true` yields `TANK_OVERFILL` (`machinery.ts:677-680`), but no caller uses it; the tool computes `fill = min(litres, space)` and returns `OK` (`src/farmbench/tools/registry/machinery-logistics.ts:948-950`, `1172-1205`) |
| Full tank is rejected | Pass | source-verified | `TANK_FULL` when `space <= 0` and no winter swap (`machinery-logistics.ts:940-947`) |
| Yard tank cap | Pass | source-verified | `TANK_CAPACITY` when on-hand + incoming + requested exceeds 2,000 L (`machinery-logistics.ts:1037-1051`, `1390-1410`; `machinery.ts#YARD_TANK_CAPACITY_L`) |
| Reserve is kept | Pass | source-verified | `src/farmbench/engine/machinery.ts#fuelBurnAgainstReserve:1562-1582` never burns below `FUEL_TANK_RESERVE_L`; `#lowFuelReserveObservation:1538-1554` publishes usable litres |
| No litres are minted | Pass | source-verified | Every write goes through `refuelTank`, which caps at capacity |
| No litres are destroyed | **Fail** | source-verified | On a full tank with `grade: winter`, `fill` is charged/consumed (`machinery-logistics.ts:948-950`, `986-997`, `1103`) while the tank is written as `refuelTank(0, tankBefore, capacity) = tankBefore` (`:986-993`, `1103-1108`) |

## Full trace

- **Public tool:** `refuel` (`machinery-logistics.ts:828-1208`).
- **Handler:** `refuel` invoke (`:837-1206`).
- **Mutation:** `machinery.machines[i].fuelTankL`, `winterDiesel`, `coldStartRiskPct` (`:982-998`, `1092-1121`); inventory consumption (`:1064-1067`); scheduled delivery (`:1149-1169`).
- **Night caller:** `deliverDueFuel` (`src/farmbench/engine/machinery-system.ts:1146-1220`).
- **Observation:** `fuelTankL`, `usableL`, `fuelReserveL`, `litres`, `delivery` (`machinery-logistics.ts:1172-1205`).
- **Ledger effect:** pump `fuel_expense`/`cash` (`:965-981`); yard `fuel_expense`/`inventory` for consumed value (`:1122-1141`); delivery `prepaid_expenses`/`cash` (`:1320-1332`).
- **Source symbols:** `refuelTank`, `RefuelTankResult`, `TANK_OVERFILL_CODE`, `fuelBurnAgainstReserve`, `YARD_TANK_CAPACITY_L`, `FUEL_TANK_RESERVE_L`.
- **Evidence class:** source-verified.

## Analysis

The physical cap holds everywhere, and the yard tank has an explicit rejection. The machine tank does not: an overfill request is quietly shrunk to the available space, so an agent sees `OK` with fewer litres than it asked for rather than a named refusal. Worse, the winter-swap branch deliberately bypasses the space check and then writes the tank back at its old level while consuming yard stock or cash for the requested litres. The litres leave inventory (or cash) and enter nothing - the tank is unchanged. That is a conservation defect, not a cosmetic one.

## Stage findings

- **D-01 (High):** the full-tank winter swap charges/consumes litres without adding any.
- **D-03 (Medium):** overfill is silently clamped instead of rejected.
