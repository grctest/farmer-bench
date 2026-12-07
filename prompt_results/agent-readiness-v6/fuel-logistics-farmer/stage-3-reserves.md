# Stage 3 — Yard and machine reserves

Persona question: are the 2,000 L yard capacity (including incoming orders), machine capacity, 5 L unreachable reserve, and full-tank rejection real, and is there any enforceable yard reserve floor?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass (source-verified) | `refuel` result exposes `fuelReserveL` and `usableL` (`machinery-logistics.ts:926-930`) |
| Reachable | Pass | machine/tank state |
| Executed | Pass (source-verified) | `refuelTank` clamps to capacity (`machinery.ts:598-620`) |
| Effective | Pass | reserve floor enforced by `fuelBurnAgainstReserve` (`:1399`) |
| Observable/recoverable | Pass | `TANK_FULL` rejection names capacity; winter swap exception is explicit |
| Settled/durable | Partial | yard capacity vs incoming orders only partially verified |
| Repeatable/economical | Not verifiable | no probe |

## Trace

- **Tool/schema:** `refuel` (no `machineId` = yard order; with `machineId` = fill).
- **Registration/availability:** one entry.
- **Handler:** space = capacity − tank; `winterSwap` allowed when full and grade winter (`machinery-logistics.ts:852`); else `TANK_FULL` (`:853-859`).
- **Engine mutation:** `refuelTank` at `machinery.ts:598` (overloads) clamps tank to capacity; `FUEL_TANK_RESERVE_L = 5` (`:1298`); `YARD_TANK_CAPACITY_L = 2000` (`:1292`).
- **Scheduler/Night caller:** yard deliveries from `deliverDueFuel`.
- **Persisted state/invariants:** `fuelTankL` ≤ capacity; `usableL = max(0, tank − 5)`.
- **Observation/alert:** `FUEL_RESERVE_LOW` (`FUEL_RESERVE_LOW_ALERT_CODE`, `machinery.ts:1363`).
- **Ledger/NAV:** fuel inventory and prepaid expense.
- **Source symbols:** `refuelTank`, `YARD_TANK_CAPACITY_L`, `FUEL_TANK_RESERVE_L`, `fuelBurnAgainstReserve`, `lowFuelReserveObservation`.
- **Evidence class:** source-verified.

## Notes

No explicit enforceable *yard* reserve floor constant was found beyond the machine 5 L reserve; the prompt asked not to assume one. I did not find one, so the yard reserve is a persona choice, not an engine invariant. Whether the 2,000 L yard cap nets pending incoming orders was not fully traced.
