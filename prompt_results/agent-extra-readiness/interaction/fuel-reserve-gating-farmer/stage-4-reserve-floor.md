# Stage 4: Reserve floor

`FUEL_TANK_RESERVE_L` must be consumed by burn/refuel/gating, not be a dead
constant.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | Constant published at engine/machinery.ts:1298 |
| Reachable | Pass | Used by burn, observation and gate |
| Executed | Not re-probed | runtime not re-probed |
| Effective | Pass (source) | `fuelBurnAgainstReserve` subtracts it (1410) |
| Observable | Pass | `reserveL`, `usableL` in status (machinery.ts:726-730) |
| Settled | Pass | Tank never falls below the floor from work burn |
| Repeatable | Pass | Pure arithmetic |

## Trace

- Tool/schema: internal constant.
- Registration/availability: exported by the machinery domain.
- Handler: `lowFuelReserveObservation` (1375-1391),
  `fuelBurnAgainstReserve` (1399-1419).
- Engine mutation: applied burn is `min(requested, tank - reserve)` (1410-1412).
- Scheduler/Night caller: machinery tick.
- Persisted state/invariants: tank remains >= reserve after a burn.
- Observation/alert: `FUEL_RESERVE_LOW` when usable is zero.
- Ledger/NAV: none directly.
- Source symbol: `FUEL_TANK_RESERVE_L` in
  `src/farmbench/engine/machinery.ts`.
- Evidence class: source-verified.

## Notes

It is not a dead floor. It also gates work activation: a tank at or below the
reserve is refused with `FUEL_EMPTY` (scheduler/machine-capability.ts:285-300).
