# Stage 5: Confidence scope

Is the reply limited to the specialist's domain rather than omniscient across the farm?

- Stage gate: Effective
- Verdict: Functional

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Topic must be a known consult topic | Pass | `engine/consultation.ts:322-324` |
| Topic must belong to the specialist | Pass | `engine/consultation.ts:325-337` against `SPECIALIST_TOPICS` (`:158-167`) |
| Confidence bounded 0.3..1 | Pass | `engine/consultation.ts:557-565` clamps |
| Confidence built from accuracy/bias/brief, not farm truth | Pass | `engine/consultation.ts:555-565` |
| No hidden truth on the record | Pass | `ConsultationRecord` (`:211-259`) has no truth field |
| Vet standing can scale confidence | Pass | `engine/consultation.ts:535-537`, `:556` |

## Trace

- Tool/schema: request + night resolution.
- Registration/availability: n/a.
- Handler: `advanceConsultationNight`.
- Engine mutation: writes bounded suggestion/confidence.
- Scheduler/Night caller: `finance-system.ts:196`.
- Persisted state/invariants: `ConsultationRecord.confidence`.
- Observation/alert: alert message includes `suggestion` and `confidence` (`engine/consultation.ts:1377`).
- Ledger/NAV: none.
- Source symbol: `src/farmbench/engine/consultation.ts:325`
- Evidence class: source-verified

## What works

Out-of-scope requests are rejected at booking, and the answer is a bounded reliability draw rather than a leak of farm truth.

## What is broken or missing for an AI agent

Nothing. The reply is deliberately generic within the specialist's topic; that is the documented contract, not a defect.
