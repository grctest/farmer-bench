# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year show state unaffected by catalog edits, or can a held reference silently mutate stored runs?

## Evidence matrix

| Gate | Status | Evidence class | Source |
| --- | --- | --- | --- |
| Exposed | Yes | source-verified | restore hash gate |
| Reachable | Yes | source-verified | facade + store |
| Executed | Not re-probed | - | no dispatcher probe authorized |
| Effective | Partial | source-verified | facade yes, raw commit no |
| Settled/durable | Partial | source-verified | persistence boundary unguarded |

## Stage trace

- Tool/schema: season runner + run store.
- Registration/availability: standard.
- Handler: `endPhase` then `commitPhase`.
- Engine mutation: tick systems.
- Scheduler/Night caller: night close.
- Persisted state/invariants: commit does not re-run the catalog-reference guard.
- Observation/alert: agent sees a count only when the facade throws.
- Ledger/NAV: not implicated.
- Source symbol: `src/farmbench/persistence/run-store.ts#commitPhase`.
- Evidence class: source-verified.

## Assessment

Evidence is split. The facade path is effective and observable; the durable commit path is not independently guarded, and detection can misfire. Conclusion: Partially functional. A real 365-day `--seed` run would still not prove the raw-store path safe because the guard is simply not there.
