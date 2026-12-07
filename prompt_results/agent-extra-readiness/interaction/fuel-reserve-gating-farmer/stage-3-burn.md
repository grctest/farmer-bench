# Stage 3: Burn

`machineFuelBurnL` must drive a real per-operation tank draw, not a display
number.

## Evidence matrix

| Gate | Status | Evidence |
| --- | --- | --- |
| Exposed | Pass | Burn helper (engine/machinery.ts:1458-1489) |
| Reachable | Pass | Live callers machinery-system.ts:414, inputs.ts:968 |
| Executed | Not re-probed | runtime not re-probed |
| Effective | Pass (source) | Tank drawn at machinery-system.ts:423-430, 528-530 |
| Observable | Pass | Tank after burn in status; dry/low-reserve flags |
| Settled | Pass | Persisted `fuelTankL` |
| Repeatable | Pass | Deterministic from hours and uplift |

## Trace

- Tool/schema: work via `end_phase`/work orders.
- Registration/availability: `machineFuelBurnL` used by
  `workOrderFuelBurnL` (machinery-system.ts:936).
- Handler: `machineFuelBurnL` (engine/machinery.ts:1458).
- Engine mutation: `fuelBurnAgainstReserve` clamps to usable litres and returns
  `tankAfterL` and `dry` (1399-1419); the machinery tick writes it back
  (machinery-system.ts:528-530) and pauses a dry order (514-520).
- Scheduler/Night caller: machinery tick each phase.
- Persisted state/invariants: tank non-negative.
- Observation/alert: `FUEL_RESERVE_LOW` notice
  (machinery-system.ts:2275-2304).
- Ledger/NAV: burn money posted separately by the scheduler (stage 6).
- Source symbol: `machineFuelBurnL` in `src/farmbench/engine/machinery.ts`.
- Evidence class: source-verified.

## Notes

`workOrderFuelBurnL` and the machinery tick use the same
`machineFuelBurnL(hours, rate, uplift)` basis with the same capped uplift
(machinery-system.ts:412-418 vs 931-936), so the posted litres and the physical
draw share one formula.
