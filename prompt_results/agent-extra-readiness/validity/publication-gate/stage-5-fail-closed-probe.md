# Stage 5 - Fail-closed probe

With a null verifier result, does the gate fail closed or silently pass?

## What the loop expects

Removing or nulling a verifier result must turn the dependent gate red.

## Evidence matrix

| Stage gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | Verifier fields are optional and nullable (`src/farmbench/validity/gates.ts:100-125`). |
| Reachable | Pass | `evaluateValidityGates({}, {})` is a legal call. |
| Executed | Pass | Source trace; unit-level reasoning. |
| Effective | Pass | V1 `commitmentVerified` is false when the verifier is absent or returns null (`gates.ts:681-687`, `728-736`); V3 marks every archive failed when `verifyArchive` is undefined (`gates.ts:803`); V9 requires `verified` (`gates.ts:946-948`); V13 requires a coverage verifier (`gates.ts:961-980`). |
| Observable/recoverable | Pass | Evidence strings name `verifier missing` (`gates.ts:741`, `820`, `951`, `984`). |
| Settled/durable | Pass | Pure function. |
| Repeatable/economical | Pass | Deterministic. |

## Per-stage trace

- Tool/schema: `validityReleaseReport(evidence, {})`.
- Registration/availability: library export.
- Handler: `evaluateFairness`, `evaluateArchives`, `evaluateSecurity`, `evaluateCoverage`.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: none.
- Observation/alert: failing gate ids in `missingEvidenceSections`.
- Ledger/NAV: none.

## Verdict

Fully functional for V1/V3/V9/V13. Caveat: V6/V7/V2/V4/V5/V8 do not require verifiers, so they trust supplied evidence; that is documented for V1/V3/V9/V13 but leaves V2/V4/V5/V7/V8 self-attested (F-01-03).
