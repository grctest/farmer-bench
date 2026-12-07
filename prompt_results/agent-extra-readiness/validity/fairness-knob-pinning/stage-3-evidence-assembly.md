# Stage 3 - Evidence assembly

Is each fairness-relevant knob backed by a pinned evidence section, or left implicit?

## What the loop expects

`buildValidityEvidence` should carry v1 from `committedSeedSetHash` + `models`, and the publication gate should inject a ranked count and real verifiers.

## Evidence matrix

| Stage gate | Status | Evidence |
|---|---|---|
| Exposed | Pass | `buildValidityEvidence` (`src/farmbench/validity/evidence.ts:109-178`). |
| Reachable | Pass | Used by `collectAutomatedValidityEvidence` (`evidence.ts:414-462`) and `evaluatePublicationGate` (`publish-gate.ts:62`). |
| Executed | Pass | Source trace. |
| Effective | Partial | v1 is emitted only when both `committedSeedSetHash` and `models` are supplied (`evidence.ts:113-126`); otherwise V1 is missing and fails. Catalog/calibration are not represented. |
| Observable/recoverable | Pass | Missing sections surface in `missingEvidenceSections` (`evidence.ts:386-393`). |
| Settled/durable | Pass | Evidence JSON. |
| Repeatable/economical | Pass | Deterministic. |

## Per-stage trace

- Tool/schema: `ValidityEvidenceInput`.
- Registration/availability: exported from `evidence.ts`.
- Handler: `buildValidityEvidence`.
- Engine mutation: none.
- Scheduler/Night caller: nightly evidence is a separate optional section (`evidence.ts:157`).
- Persisted state/invariants: artifact JSON.
- Observation/alert: `missing` array.
- Ledger/NAV: none.

## Verdict

Partially functional. Assembly is fail-closed for the sections it knows, but it cannot pin a catalog hash because the fairness record has no such field (F-02-01).
