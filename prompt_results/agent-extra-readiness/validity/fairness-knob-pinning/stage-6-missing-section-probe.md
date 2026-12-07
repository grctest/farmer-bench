# Stage 6 - Missing-section probe

Drop one evidence section and check whether publication fails closed.

## What the loop expects

A missing required section should produce a failing gate, not a warning.

## Evidence matrix

| Stage gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | Optional sections in `ValidityEvidence` (`src/farmbench/validity/gates.ts:196-262`). |
| Reachable | Pass | Any JSON without a section is accepted. |
| Executed | Pass | Source trace of `evaluateValidityGates`. |
| Effective | Partial | Mandatory sections (V1-V9, V13) yield `missing()` with `pass: false` (`gates.ts:469-533`, `999-1002`). But V11 and V12 are **omitted** when absent (`gates.ts:537-551`); the default profile therefore does not fail on a missing disclosure section. |
| Observable/recoverable | Pass | `missingEvidenceSections` lists failing ids (`src/farmbench/validity/evidence.ts:386-393`). |
| Settled/durable | Pass | Pure function. |
| Repeatable/economical | Pass | Deterministic. |

## Per-stage trace

- Tool/schema: `ValidityEvidence`.
- Registration/availability: library.
- Handler: `evaluateValidityGates`.
- Engine mutation: none.
- Scheduler/Night caller: V11 is synthesized from the nightly verifier on the release path (`gates.ts:443-461`).
- Persisted state/invariants: none.
- Observation/alert: gate list.
- Ledger/NAV: none.

## Verdict

Partially functional. Mandatory sections fail closed. Conditional V12 does not, and that is documented (`lat.md/design-decisions.md:63`) but still leaves a fairness check optional in the default profile (F-02-02, F-02-04).
