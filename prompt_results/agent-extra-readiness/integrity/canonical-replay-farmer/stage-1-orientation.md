# Stage 1 - Orientation

Do observation tools surface the current canonical state hash before and after actions?

## Evidence matrix

| Gate | Status | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Yes | source-verified | `facade.ts#snapshot` returns `stateHash` |
| Reachable | Yes | source-verified | `snapshot(run)` used by runner/dispatcher |
| Executed | Not re-probed | - | runtime not re-probed |
| Effective | Yes | source-verified | hash is recomputed uncached |
| Observable/recoverable | Yes | source-verified | `RunSnapshot.stateHash` |

## Stage trace

- Tool/schema: `snapshot` run view; not a standalone tool but returned in session/run summaries.
- Registration/availability: public run API (`engine/facade.ts`).
- Handler: `snapshot(run)` computes `stateHash(run.state)` plus NAV (`facade.ts:435-443`).
- Engine mutation: none.
- Scheduler/Night caller: called around phase advance in the runner.
- Persisted state/invariants: hash is derived from state.
- Observation/alert: agent can compare before/after hashes.
- Source symbol: `src/farmbench/engine/facade.ts#snapshot`, `#stateHash`.
- Evidence class: source-verified.

## Assessment

The hash is exposed and recomputed on demand ("without a stale identity cache", `facade.ts:446`), so before/after comparison is meaningful. However the *persisted* snapshot rows expose a differently-defined hash (stage 6), so an agent comparing a live hash to a stored replay hash sees a mismatch - see FB10-H1.
