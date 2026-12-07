# Stage: score integrity

## Claim under test

"NAV and terminal outcome remain finite and reconcilable after every rejected probe."

## Evidence matrix

| Axis | Evidence |
| --- | --- |
| Tool/schema | `computeNav(state, pricers?, openingState?)` (`src/farmbench/engine/scoring.ts:777-783`). |
| Registration/availability | Exported scoring primitive; consumed by dispatcher `snapshotCached` (`dispatcher.ts:655`). |
| Handler | `navCore` → `assembleNav` (`scoring.ts:674-773`). |
| Engine mutation | NAV is a pure fold; a rejected probe restores state, so NAV recomputes from the same state. |
| Scheduler/Night caller | Covenant pass consumes `computeNav(next).total` (`lat.md/finance-night.md#Lending and covenants`). |
| Persisted state/invariants | `parsePersistedScore` requires safe-integer totals and `profitCents` reconciled to opening/terminal NAV (`lat.md/provenance-integrity.md#Snapshot integrity`). |
| Observation/alert | `RunResultRecord` validation asserts NAV reconciliation and integer profit (`lat.md/provenance-integrity.md#Manifest and result sealing`). |
| Ledger/NAV | `assembleNav` rounds each bucket with `Math.round`. |
| Source symbol | `src/farmbench/engine/scoring.ts#assembleNav`; `#computeNav`. |
| Evidence class | source-verified |

## Trace

1. Rejected probes return before `session.run` is replaced, so NAV is unchanged
   (see the rollback probe).
2. `assembleNav` sums integer buckets and haircut-rounded values.
3. There is no terminal assertion that `total` is finite/safe before it is returned
   (`scoring.ts:700-754`); it relies on upstream state invariants and integer pricers.
4. Publication-side validation rejects non-integer or unreconciled totals later.

## Verdict

**Partially functional.** NAV stays finite in practice because inputs are invariantly checked,
but `assembleNav` does not fail closed on a non-finite total. See LOW-1.
