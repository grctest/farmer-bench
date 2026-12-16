# Stage 1 — Orientation

**Verdict: fully functional.** The state a fuel quartermaster needs before a work window is exposed through public reads.

## Evidence matrix

| Gate | Result | Evidence | Class |
|---|---|---|---|
| Exposed | pass | `get_machinery_status`, `get_input_market`, `get_supply_shocks`, `get_action_capacity`, `get_observation` registered in the tool registry | source-verified |
| Reachable | pass | all are read-only tools with no phase lock beyond provider visibility; availability via `availableToolsForState` | source-verified |
| Executed | pass | reads call `buildObservation`-backed views | source-verified |
| Effective | partial | machine tank litres/reserve readouts are published; yard on-hand is aggregated from diesel lots; shock warnings are read from active records | source-verified |
| Observable | pass | `lowFuelReserveObservation` publishes `FUEL_RESERVE_LOW` with `reserveL`, `usableL` | source-verified |
| Settled/durable | n/a | read-only stage | source-verified |

## Trace

- Public tools: `get_machinery_status`, `get_input_market`, `get_supply_shocks`, `get_action_capacity`, `get_observation`.
- Registration: tool registry entries; provider-visible through `providerVisibleTools`/`exportToolSchemas`.
- Handler/engine read: `src/farmbench/engine/observe.ts#buildObservation`, `src/farmbench/engine/observe-views.ts`, machinery status views.
- Reserve readout: `src/farmbench/engine/machinery.ts#lowFuelReserveObservation` (`FUEL_RESERVE_LOW_ALERT_CODE`, `FUEL_TANK_RESERVE_L` = 5 L).
- Yard stock read: diesel lots filtered by `productId === 'diesel'` in observation views.
- Persisted state: `machinery.machines[].fuelTankL`, `inventory` diesel lots, `scheduled` fuel deliveries, `supplyShocks`.
- Invariants: tank litres never below `FUEL_TANK_RESERVE_L` through `fuelBurnAgainstReserve`.
- Ledger/NAV: none at this stage.

## Notes

Orientation is honest: tank level, usable litres and reserve alert are visible before a window. What is *not* visible is a yard reserve floor, because none exists (FL-4), and the grade of a delivered lot is absent from lots entirely (FL-1), so an agent cannot see in advance that a delivered lot will be refused.
