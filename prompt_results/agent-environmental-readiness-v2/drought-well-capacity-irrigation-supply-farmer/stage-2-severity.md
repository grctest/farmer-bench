# Stage 2 - Severity

Does `droughtSeverityForState` derive severity from active event state, not a caller label?

## Verdict: Fully functional

## Evidence matrix

| Check | Result | Evidence | Class |
|---|---|---|---|
| Event gate | returns 0 when no active `drought` event | `src/farmbench/engine/water-rights.ts:308` | source-verified |
| Reads active event | finds event with `startTick <= ticks < expiresAtTick` | `src/farmbench/engine/water-rights.ts:309-314` | source-verified |
| Severity band | `eventSeverityMagnitude(active)` clamped 0..1 | `src/farmbench/engine/water-rights.ts:315` | source-verified |
| Shipped high-severity stays 1 | absent severity -> 1 | `src/farmbench/engine/water-rights.ts:315` | source-verified |
| Caller cannot relabel | `droughtSeverity` is a refused override key | `src/farmbench/engine/water-rights.ts:324-337` | source-verified |
| Tool passes state value | feasibility gets `droughtSeverityForState(state)` | `src/farmbench/tools/registry/field-work-irrigation-gates.ts:79` | source-verified |

## Per-stage trace

- **Tool / schema:** pure engine read, also used by `get_water_status`.
- **Registration / availability:** exported from `water-rights.ts`.
- **Handler:** `droughtSeverityForState(state)`.
- **Engine mutation:** none.
- **Scheduler / Night caller:** event start/expiry drives it through the clock.
- **Persisted state / invariants:** reads `state.events` and `state.clock.ticks`; output [0,1].
- **Observation / alert**: surfaced in water status.
- **Ledger / NAV:** indirect through capacity and grade ceilings.

## Notes

The magnitude comes from persisted event state; a caller-supplied `droughtSeverity` is echoed as ignored at outlet boundaries. Complete for declared `drought` events. Enhancement note: a drought *climate regime* yields severity 0 here (`water-rights.ts:307-316` is event-only), so "fully functional" does not extend to regime-only drought; that is the same root cause as F-H1 in `drought-pasture-failure-livestock-farmer`.
