# Stage 2: Tool exposure

Is the consultation request registered, routed and callable from a fixed-seed run?

- Stage gate: Exposed + Reachable + Executed
- Verdict: Functional

## Evidence matrix

| Check | Result | Evidence |
|---|---|---|
| Canonical tool registered | Pass | `tools/registry/consultation.ts:39` `manage_consultation` |
| Documented `request_consultation` name resolves | Pass | alias `tools/registry/consultation.ts:30-32`, `:379-395` |
| Union-rep direct booking exposed | Pass | `tools/registry/consultation.ts:312` `consult_union_rep` |
| Request schema requires specialist/topic/brief | Pass | `consultation.ts` registry `:61-136` |
| Calls the engine, not a stub | Pass | `engine requestConsultation` at registry `:157`, `:334` |

## Trace

- Tool/schema: `manage_consultation`, alias `request_consultation`, `consult_union_rep`.
- Registration/availability: order 92.6 / 92.61 / 92.65, phase `M/A/E`.
- Handler: `request` branch `consultation.ts:148-184`.
- Engine mutation: `requestConsultation` (`engine/consultation.ts:306`).
- Scheduler/Night caller: n/a for request.
- Persisted state/invariants: record appended to `consultations.requests`.
- Observation/alert: request result returns `id`, `costCents`, `arrivalDay`.
- Ledger/NAV: see stage 3.
- Source symbol: `src/farmbench/tools/registry/consultation.ts:157`
- Evidence class: source-verified

## What works

The public name in the docs and the canonical tool share one handler and one ledger path; there is no second dispatcher.

## What is broken or missing for an AI agent

Nothing.
