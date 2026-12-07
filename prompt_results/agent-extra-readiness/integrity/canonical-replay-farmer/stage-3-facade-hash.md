# Stage 3 - Facade hash

Trace `stateHash` and confirm it delegates to the canonical hash rather than a divergent path.

## Evidence matrix

| Gate | Status | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Yes | source-verified | `facade.ts:447` |
| Reachable | Yes | source-verified | 14 call sites across season/validity/runner/cli |
| Executed | Not re-probed | - | runtime not re-probed |
| Effective | Yes | source-verified | one-line delegation |
| Observable/recoverable | Yes | source-verified | returned in snapshots |

## Stage trace

- Tool/schema: run API.
- Registration/availability: exported (`public/engine.ts`).
- Handler: `stateHash(state) { return canonicalHash(state); }` (`facade.ts:447-449`).
- Engine mutation: none.
- Scheduler/Night caller: used by `nightly-harness`, `season/attempt`, `scripted`, `lifecycle-drivers`, `runtime-reprobe`, `cli/commands/replay`.
- Persisted state/invariants: not itself persisted.
- Observation/alert: n/a.
- Source symbol: `src/farmbench/engine/facade.ts#stateHash`.
- Evidence class: source-verified.

## Assessment

Fully functional at this layer: the facade hash is exactly `canonicalHash`, no divergence. The divergence is downstream, in persistence, which does not use `stateHash` (stage 6 / FB10-H1).
