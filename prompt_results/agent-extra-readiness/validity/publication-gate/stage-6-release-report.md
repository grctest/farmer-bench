# Stage 6 - Release report

Trace the aggregate release report and confirm publication is denied when a required verifier is absent.

## What the loop expects

`validityReleaseReport` aggregates gate results; `evaluatePublicationGate` ANDs the report with verifier satisfaction and evidence completeness.

## Evidence matrix

| Stage gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `validityReleaseReport` (`src/farmbench/validity/gates.ts:559`) and `evaluatePublicationGate` (`publish-gate.ts:47`). |
| Reachable | Pass | CLI `publish`/`validity` dispatch (`src/farmbench/cli.ts:273-307`). |
| Executed | Pass | Source trace. |
| Effective | Pass | `allowed = report.publishable && verifiersSatisfied && evidenceComplete && !strictProfileFailed` (`publish-gate.ts:76-80`). |
| Observable/recoverable | Pass | `reason` distinguishes gates failed / verifier mismatch / incomplete evidence (`publish-gate.ts:81-92`). |
| Settled/durable | Pass | Decision returned, no artifact emitted (`src/farmbench/cli.ts:287-299`). |
| Repeatable/economical | Pass | Deterministic. |

## Per-stage trace

- Tool/schema: `PublicationGateResult`.
- Registration/availability: CLI command `publish`/`validity`.
- Handler: `evaluatePublicationGate`.
- Engine mutation: none.
- Scheduler/Night caller: nightly verifier folded into V11.
- Persisted state/invariants: nothing published; the CLI reports `emitted: false` on success.
- Observation/alert: JSON decision printed on both success and refusal.
- Ledger/NAV: none.

## Verdict

Fully functional. The aggregate report is not cosmetic: a null verifier makes `report.publishable` false and `allowed` false.
