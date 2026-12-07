# Stage 1: Orientation

`get_machinery_status`, `get_inventory` and `buildObservation` must show tank
level, capacity, diesel stock and burn forecast.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | Status fuel fields (tools/registry/machinery.ts:717-733) |
| Reachable | Pass | Registered machinery/inventory tools |
| Executed | Not re-probed | runtime not re-probed |
| Effective | Pass (source) | Reads persisted tank and catalog capacity |
| Observable | Pass | `fuelTankL`, `fuelCapacityL`, `fuelReserveL`, `usableFuelL`, `lowFuelReserve` (717-733) |
| Settled | Pass | Read-only |
| Repeatable | Pass | Phase `*` |

## Trace

- Tool/schema: `get_machinery_status`, `get_inventory`.
- Registration/availability: machinery registry.
- Handler: maps machine tank fields and `lowFuelReserveObservation`
  (engine/machinery.ts:1375-1391).
- Engine mutation: none.
- Scheduler/Night caller: n/a.
- Persisted state/invariants: tank bounded in foundation invariants.
- Observation/alert: `FUEL_RESERVE_LOW` alert code in the status.
- Ledger/NAV: read-only.
- Source symbol: `get_machinery_status` in
  `src/farmbench/tools/registry/machinery.ts`.
- Evidence class: source-verified.

## Notes

Burn forecast is not a stored number; it is derivable from `machineFuelBurnL`
at work activation (`workOrderFuelBurnL`, machinery-system.ts:887-937), which
the activation tool reports as `projectedBurnL`
(registry-work-order-activation.ts:989).
