# Stage 8 - Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that fairness is pinned, or is the record advisory?

## What the loop expects

A seed-42 standard diversified farm run should emit the model evidence (hashes + knobs) that V1 checks.

## Evidence matrix

| Stage gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `FairnessModelEvidence` and `ValidityEvidence.v1` exist. |
| Reachable | Pass | Via the validity evidence input. |
| Executed | Not verified | No 365-day dispatcher probe authorized. |
| Effective | Not verified | Depends on runtime-produced hashes. |
| Observable/recoverable | Partial | The gate reports which fields diverge, if evidence exists. |
| Settled/durable | Not verified | Depends on artifact persistence. |
| Repeatable/economical | Not verified | Season run cost not measured. |

## Per-stage trace

- Tool/schema: season/validity evidence surface.
- Registration/availability: present in source.
- Handler: V1 evaluation.
- Engine mutation: would occur in a real run.
- Scheduler/Night caller: Night close in a real run.
- Persisted state/invariants: evidence JSON.
- Observation/alert: V1 gate result.
- Ledger/NAV: not assessed; committed reference is unprofitable for all seeds.

## Verdict

Not verifiable in this audit. Runtime marked "not re-probed"; the gate logic is source-verified but no season evidence was produced.
