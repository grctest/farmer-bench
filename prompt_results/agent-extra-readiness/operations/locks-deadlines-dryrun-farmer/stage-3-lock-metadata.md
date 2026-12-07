# Stage 3 - Lock metadata

Does a locked tool report `lockedUntilPhase` so the agent knows when to retry?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | On the `LIMIT_REACHED` rejection payload. |
| Reachable | Yes | Third identical failing call. |
| Executed | Yes | Pre-check at `dispatcher.ts` 1239-1255; post-failure lock at 1592-1597. |
| Effective | Yes | Locked calls stay rejected for the phase. |
| Observable | Yes | `lockedUntilPhase: 'next phase'`, `clearingPhase`, `expectedRecoveryTick`. |
| Settled/durable | Partial | In-memory; cleared at phase advance (793-795, 1406-1408, 1555-1557, 1581-1583). |
| Repeatable | Yes | Failure key is `name:canonicalHash(args)`. |

## Trace

- **Tool/schema:** any tool.
- **Handler:** `invokeToolCore`.
- **Engine mutation:** `session.failureCounts` / `session.lockedCalls`.
- **Scheduler/Night caller:** N/A.
- **Persisted state/invariants:** session-only, not persisted.
- **Observation/alert:** rejection payload; `get_observation` `phaseLocks` (`PhaseLockView`, `tool-codes.ts` 113-119).
- **Source symbol:** `src/farmbench/runner/dispatcher.ts#phaseLockRecovery` (150-159), `#invokeToolCore` (1239-1255, 1592-1597).
- **Evidence class:** source-verified.

## Result

Functional. `lockedUntilPhase` is a literal `'next phase'`, accompanied by the derived `clearingPhase` and `expectedRecoveryTick`. Note `phaseLockRecovery` for a reflection phase loops until `morning` (154-158), so the reported clearing phase is actionable.
