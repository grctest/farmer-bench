# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that the protections hold, or is it cosmetic?

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Yes | Locks, deadlines, previews all reachable through tools. |
| Reachable | Yes | In every phase. |
| Executed | Not re-probed | No runtime probe authorized. |
| Effective | Source-verified | Stages 2-7. |
| Observable | Yes | Rejection codes, observation deadlines, preview payloads. |
| Settled/durable | N/A | Locks are in-memory; deadlines are state-backed. |
| Repeatable | Yes | Deterministic seed/state. |

## Trace

- **Tool/schema:** `get_observation`, any tool for strikes, dry-run-domain tools.
- **Handler:** dispatcher guards and `dry-run.ts`.
- **Engine mutation:** failure counters only; previews none.
- **Scheduler/Night caller:** phase advance clears locks (`dispatcher.ts`, 793-795, 1406-1408, 1555-1557, 1581-1583).
- **Persisted state/invariants:** locks not persisted; deadlines from state.
- **Observation/alert:** as above.
- **Source symbol:** `src/farmbench/runner/dispatcher.ts#invokeTool`.
- **Evidence class:** source-verified; runtime evidence not collected.

## Result

Not verifiable at runtime in this audit. Source evidence shows the protections are not cosmetic: the lock changes the next call's result, the deadline list is state-derived, and the preview returns the original state. The missing runtime step is a `--seed 1` 365-day script that deliberately repeats a failing call three times and previews a mutating tool while checking `stateHash` before/after.
