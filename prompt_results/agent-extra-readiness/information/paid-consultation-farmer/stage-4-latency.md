# Stage 4: Latency

Does `advanceConsultationNight` deliver a reply only after the promised number of nights elapses?

- Stage gate: Executed + Effective
- Verdict: Functional

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Arrival day = request day + specialist lag | Pass | `engine/consultation.ts:415-418` via `addInfoDays` |
| Reply held until arrival | Pass | `engine/consultation.ts:539-545` returns early while `now < arrival` |
| Night driver calls it | Pass | `engine/finance-system.ts:196` `advanceConsultationNight(next, ctx.clock, ctx.seed)` |
| Out-of-horizon booking refused | Pass | `engine/consultation.ts:419-431` rejects if arrival wraps past the run year |
| Late reply is not lost | Pass | resolution runs on any night at or after arrival |

## Trace

- Tool/schema: n/a.
- Registration/availability: n/a.
- Handler: `advanceConsultationNight` (`engine/consultation.ts:527`).
- Engine mutation: fills `confidence`, `suggestion`, deliverables on the record.
- Scheduler/Night caller: `finance-system.ts:196`.
- Persisted state/invariants: `arrivalYearIndex`/`arrivalDay`.
- Observation/alert: `CONSULT_REPLY_READY` notice (`engine/consultation.ts:685-693`).
- Ledger/NAV: no further fee at delivery.
- Source symbol: `src/farmbench/engine/consultation.ts:527`
- Evidence class: source-verified

## What works

A reply cannot appear before its promised night, and a booking that would resolve after the horizon is refused up front rather than charging for an unreachable reply.

## What is broken or missing for an AI agent

Nothing.
