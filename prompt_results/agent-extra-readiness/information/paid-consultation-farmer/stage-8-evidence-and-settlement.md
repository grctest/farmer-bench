# Stage 8: Evidence and settlement

Does a fixed-seed 365-day year produce observable evidence that all four guarantees held?

- Stage gate: Repeatable/economical + Observable
- Verdict: Not verifiable

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Fee, latency, scope and cap are deterministic functions of state + seed | Pass | `engine/consultation.ts:306-722` use `SimClock` and the `consult.reliability` stream |
| A season was run and diffed | **Not run** | no dispatcher probe authorized; runtime not re-probed |
| Cap blocked a real 7th request in a season | **Not observed** | requires runtime |

## Trace

- Tool/schema: all consultation actions.
- Registration/availability: stage 2.
- Handler: request + night.
- Engine mutation: record + ledger.
- Scheduler/Night caller: `finance-system.ts:196`.
- Persisted state/invariants: `consultations.requests`.
- Observation/alert: `consultationAlerts`.
- Ledger/NAV: fee debit at request.
- Source symbol: `src/farmbench/engine/consultation.ts:527`
- Evidence class: source-verified for determinism; runtime unavailable

## What works

All four guarantees are enforced in code paths that share one seeded stream, so a replay is reproducible.

## What is broken or missing for an AI agent

No committed artifact demonstrates a full-season run. That is an evidence gap, not a code defect.

## How to verify later

With authorization, run the standard scenario at seed 42, book one consult per specialist, confirm the fee debit and the arrival night, then issue a seventh request in the same year and confirm `RECORD_CAP_EXCEEDED` with no additional fee. Not run here.
