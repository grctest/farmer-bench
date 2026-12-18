# Stage 3 — Tank bound

Question: does `refuelTank` respect tank capacity and the 5 L reserve, and does an
overfill fail cleanly without minting litres?

## Gate assessment

| Gate | Result | Basis |
|---|---|---|
| E — Exposed | Pass | Single `refuel` tool path with integer `litres`, `source`, optional `grade`. |
| R — Reachable | Pass | Opening lot 1,000 L, yard cap 2,000 L, cash 10,000,000c, machines stamped with catalog tank capacity. |
| X — Executed | Pass | `refuel` writes `machine.fuelTankL`; `deliverDueFuel` writes one inventory lot; both bounded. |
| F — Effective | Pass | `refuelTank` clamps to capacity; `fuelBurnAgainstReserve` keeps 5 L floor and reports `dry`. |
| O — Observable / recoverable | **Partial** | Tank, reserve, usable L and `enablingTool` are published; a too-large machine top-up is silently truncated rather than refused (D-03). |
| S — Settled / durable | Pass | `invariants-foundation.ts` bounds `fuelTankL ≤ fuelCapacityL`; ledger postings survive the tick. |
| P — Repeatable | **Partial** | Double-credit guard is live; a fractional shortfall throws a harness error (D-02). |

## Evidence matrix

| Claim | Source symbol | Class |
|---|---|---|
| Yard capacity 2,000 L; machine reserve 5 L | `src/farmbench/engine/machinery.ts#YARD_TANK_CAPACITY_L:1394`, `#FUEL_TANK_RESERVE_L:1400` | source-verified |
| `refuelTank` clamps to capacity; structured overload exists but is not used by the live handler | `machinery.ts#refuelTank:613-643`, `#TANK_OVERFILL_CODE:597`, `#RefuelTankResult:599-610` | source-verified |
| Live handler truncates `litres` to `space` and returns `OK` | `tools/registry/machinery-logistics.ts:917`, `:954`, `:1063-1065` | source-verified |
| Full machine tank refuses with `TANK_FULL` before any grade write | `machinery-logistics.ts:903-916` | source-verified |
| Yard over-refill refuses with `TANK_CAPACITY` (on-hand + incoming + requested) | `machinery-logistics.ts#orderYardFuel:1343-1363`, machine shortfall branch `:998-1012` | source-verified |
| Burn draws only above the 5 L reserve; `dry` when request exceeds usable | `machinery.ts#fuelBurnAgainstReserve:1493-1513` | source-verified |
| Observation publishes tank, reserve, usable L, `lowReserve`, `alertCode` | `machinery.ts#lowFuelReserveObservation:1470-1486`, `observe.ts:266-278` | source-verified |
| State invariant rejects `fuelTankL > fuelCapacityL + 1e-9` | `engine/state/invariants-foundation.ts:326-332` | source-verified |
| Helper-level overfill refusal is tested but not wired to the tool | `tests/fuel-pricing.test.ts:38-61` | committed-artifact |
| Prior D-01 litre destruction on a full-tank winter swap | prior `findings-and-fixes.md` | historical |

## Complete trace

- **Public tool:** `refuel` (`machinery-logistics.ts:796-804`), machine branch `:865-990` (pump) and `:991-1163` (yard).
- **Handler:** validates `litres` as a positive safe integer (`:808-811`); resolves `space = capacity - tankBefore` (`:900-903`); `TANK_FULL` guard (`:904-916`); `fill = Math.min(litres, space)` (`:917`); writes `fuelTankL` via `refuelTank(0, tankBefore + fill, capacity)` (`:954` pump, `:1062-1065` yard).
- **Mutation:** `state.machinery.machines[index].fuelTankL`, `fuelCapacityL`, `winterDiesel`, optionally `coldStartRiskPct`; yard draw also reduces diesel inventory lots via `consumeDiesel` (`:1025-1028`).
- **Night / system caller:** `createMachinerySystem.run` computes burn and applies `fuelBurnAgainstReserve` (`machinery-system.ts:413-419`, `:506-527`); a dry tank pauses the order (`:511-516`, `:531+`).
- **Observation:** `buildObservation.fuel` (`observe.ts:266-287`) and `get_observation`; refuel result returns `fuelTankL`, `fuelReserveL`, `usableL`, `fuelTankL` on `TANK_FULL`/`TANK_CAPACITY` paths.
- **Ledger effect:** pump refuel posts `fuel_expense` debit / `cash` credit (`:932-948`); yard draw posts `fuel_expense` debit / `inventory` credit for the consumed book value (`:1079-1097`); shortfall delivery posts `prepaid_expenses` debit / `cash` credit; burn posts through `postWorkOrderCosts`/`fuelConsumptionPosting` (see Stage 4).
- **Exact authority symbols:** `machinery.ts#refuelTank`, `#fuelBurnAgainstReserve`, `#lowFuelReserveObservation`, `#YARD_TANK_CAPACITY_L`, `#FUEL_TANK_RESERVE_L`, `machinery-logistics.ts:TANK_FULL`, `TANK_CAPACITY`, `invariants-foundation.ts:326-332`.

## Findings touching this stage

- **D-02 (High):** fractional shortfall → `RangeError` from `fuelDeliveryCostCents` (`machinery-logistics.ts:1013`); dispatcher records a harness error.
- **D-03 (Medium):** a top-up above machine-tank capacity is silently truncated to `space` and returns `OK`; the structured `refuelTank(..., true)` / `TANK_OVERFILL` result exists but is not used by the handler. There is no minted litre and no overcharge (both sides use `fill`), so the defect is the missing specific refusal.
- **D-07 (Medium):** winter grade is a boolean overwrite — the pump branch stamps `winterDiesel: pumpGrade === 'winter'` and clears `coldStartRiskPct` without reconciling residual summer litres in the tank (`:955-958`, `:987`); the yard branch re-stamps from `drawnGrade` (`:1068-1071`). This is a grade-state consistency gap, not litre destruction.

## Resolved since prior audit

**D-01 (prior) — full-tank winter swap destroys litres: resolved.** Current source
returns `TANK_FULL` before writing `winterDiesel` when `space <= 0`
(`machinery-logistics.ts:903-916`), and no live tool zeroes on-board diesel to
switch season. The residual grade-consistency problem is reported as D-07 instead.
