# Stage 4 - Fairness evidence shape

Trace the fairness evidence record. Does it enumerate knobs with exact pinned values?

## What the loop expects

`FairnessModelEvidence` should carry exact values (hashes and knob values), and `evaluateFairness` should reject nulls and cross-model divergence.

## Evidence matrix

| Stage gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | Interface at `src/farmbench/validity/gates.ts:51-64`. |
| Reachable | Pass | Consumed by `ValidityEvidence.v1`. |
| Executed | Pass | `evaluateFairness` (`gates.ts:653-743`). |
| Effective | Pass | `mismatches` compares every field to model 0 (`gates.ts:667-680`); `knobsPresent` rejects any null (`gates.ts:688-699`); `pass` requires no mismatches and knobs present (`gates.ts:728-736`). |
| Observable/recoverable | Pass | Mismatch model keys and `runKnobsPinned` in the evidence string (`gates.ts:741`). |
| Settled/durable | Pass | Evidence is serialized in the validity artifact. |
| Repeatable/economical | Pass | Deterministic. |

## Per-stage trace

- Tool/schema: `FairnessModelEvidence`.
- Registration/availability: `ValidityEvidence.v1.models`.
- Handler: `evaluateFairness`.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: evidence JSON.
- Observation/alert: V1 result.
- Ledger/NAV: none.

## Verdict

Partially functional. The shape is exact and null-rejecting for the fields it has, but `settingsHash` is an opaque string that no verifier recomputes, and the record omits the catalog hash (F-02-01, F-02-05).
