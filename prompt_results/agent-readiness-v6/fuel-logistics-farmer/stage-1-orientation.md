# Stage 1 — Orientation

Persona question: before a work window, can the agent see machine tanks, usable fuel above reserve, yard diesel lots, pending deliveries, burn demand, work windows and shock warnings?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass (source-verified) | `get_machinery_status` (`machinery.ts:632`), `get_input_market` (`markets.ts:1884`), `get_supply_shocks` (`advanced-systems.ts:301`), `get_action_capacity` (`scheduler.ts:192`), `get_observation` (`observe.ts:315`) |
| Reachable | Pass | read-only |
| Executed | Pass (source-verified) | handlers read pinned state |
| Effective | Pass | observation quotes diesel via `dieselQuoteCentsPerL` (`observe.ts:249`) |
| Observable/recoverable | Pass | `lowFuelReserveObservation` publishes usable litres and `FUEL_RESERVE_LOW` |
| Settled/durable | N/A (read-only) | no mutation |
| Repeatable/economical | Not verifiable | no probe |

## Trace

- **Tool/schema:** the five read tools.
- **Registration/availability:** one entry each.
- **Handler:** status reads.
- **Engine mutation:** none.
- **Scheduler/Night caller:** none.
- **Persisted state/invariants:** machine `fuelTankL`/`fuelCapacityL`, yard diesel lots, `state.scheduled` fuel deliveries, `state.supplyShocks`.
- **Observation/alert:** `lowFuelReserveObservation` (`machinery.ts:1375`); shock warnings from `get_supply_shocks`.
- **Ledger/NAV:** none.
- **Source symbols:** `lowFuelReserveObservation`, `dieselQuoteCentsPerL`, `FUEL_TANK_RESERVE_L`, `YARD_TANK_CAPACITY_L`.
- **Evidence class:** source-verified.

## Notes

Usable fuel is tank minus the 5 L unreachable reserve (`fuelBurnAgainstReserve`, `machinery.ts:1399-1419`). Pending yard deliveries are visible as `fuel_delivery` scheduled items consumed by `deliverDueFuel`.
