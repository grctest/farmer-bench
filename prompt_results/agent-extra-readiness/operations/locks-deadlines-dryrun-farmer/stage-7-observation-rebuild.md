# Stage 7 - Observation rebuild

Does `buildObservation` reflect deadline/lock state after each call?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | Observation fields. |
| Reachable | Yes | Rebuilt per round by the provider loop. |
| Executed | Yes | `observe.ts#buildObservation` (2485, 3520). |
| Effective | Partial | Deadlines yes; locks only through `get_observation` telemetry. |
| Observable | Partial | `deadlines`, `alerts`, `notices`; `phaseLocks` only via `withObservationRounds`. |
| Settled/durable | N/A | Read-only. |
| Repeatable | Yes | Deterministic. |

## Trace

- **Tool/schema:** `get_observation`.
- **Handler:** `buildObservation`.
- **Engine mutation:** none.
- **Scheduler/Night caller:** N/A.
- **Persisted state/invariants:** reads state.
- **Observation/alert:** `deadlines` from `observe-views.ts` 3459-3475 and `observe.ts` 3180-3198.
- **Source symbol:** `src/farmbench/engine/observe.ts#buildObservation`.
- **Evidence class:** source-verified.

## Result

Partial. Deadlines are rebuilt from state every call. Failure locks live in the session, not in `FarmState`, so `buildObservation` cannot see them; `withObservationRounds` bridges session telemetry into only the `get_observation` payload (`dispatcher.ts`, 1539-1545; `tool-codes.ts`, 121-143). Finding F10-3.
