# Stage 11 — Observation and the next enabling tool

**Stage verdict: Partially functional** — the pending consult and reply notice are observable, but the status readout omits `briefQuality` and budget usage and the alert does not name a concrete next tool.

## Public tool / action and exact schema

`manage_consultation action=status` (read-only, same closed schema) returns `specialists`, and for each request `id, specialistId, topic, brief, arrivalYearIndex, arrivalDay, confidence, suggestion, conflictOfInterest` (`tools/registry/consultation.ts:64-83`).

## Registration / availability predicate

Same single tool as stage 1; `status` has no charge and no herd prerequisite.

## Handler / engine mutation

No mutation. The status handler maps `consultationsFor(state)` directly.

## Scheduler / Night caller

`CONSULT_REPLY_READY` notice is appended by `advanceConsultationNight` (`consultation.ts:333-343`) inside the Night finance pass (`finance-system.ts:139`).

## Persisted state and invariants

`Observation` is rebuilt per round (`engine/observe.ts:1669`); `consultationAlerts` is merged at `observe-views.ts:2147`. Notices are capped and actionable notices retained first (`observe.ts:1756-1758`; `lat.md/agent-readiness.md`).

## Observation / alert

Published:
- Pending/reply `event` alerts via `consultationAlerts` (`consultation.ts:348-369`) — severity low before arrival, medium after.
- `CONSULT_REPLY_READY` notice (`consultation.ts:340`) in `Observation.notices`.
- Suggestion vocabulary is the closed five (`consultation.ts:111-117`); low confidence → `seek_second_opinion` (`:319-322`).
- Herd health/quarantine via `get_herd_status` (`lat.md/livestock.md:11`).

Missing (finding `VET-02`, Medium):
- `briefQuality` stored on each record (`consultation.ts:132,243`) but **not returned** by status.
- 24/6 budget consumed is not published; it must be inferred from the requests array length.
- The alert message contains no `enablingTool`/next-tool hint such as `call_vet`, a care task or a diagnostic; `buildObservation` opportunies (`observe.ts:1731-1745`) are fed by `profit-opportunities.ts`, which has no vet consult entry.

## Ledger / NAV settlement

No settlement on read; `cashCents` and `postings` are published alongside (`observe.ts:1730`, `1701`).

## Exact source symbols

| Symbol | File:line |
|---|---|
| `manage_consultation status` | `src/farmbench/tools/registry/consultation.ts:64-83` |
| `consultationAlerts` | `src/farmbench/engine/consultation.ts:348-369` |
| Observation merge | `src/farmbench/engine/observe-views.ts:2147` |
| `buildObservation` opportunity/notice projection | `src/farmbench/engine/observe.ts:1669-1758` |
| `CONSULT_REPLY_READY` | `src/farmbench/engine/consultation.ts:333-343` |

## Evidence matrix

| Gate | Check | Result | Evidence class |
|---|---|---|---|
| Observable | Pending consult + reply day disclosed | Pass | source-verified |
| Observable | Suggestion and notice disclosed | Pass | source-verified |
| Observable | `briefQuality` / 24-6 budget disclosed | **Fail** | source-verified |
| Observable | Next enabling tool named | **Fail** | source-verified |
| Recoverable | Status read cannot mutate or charge | Pass | source-verified |

## Regression scenarios

- **Positive:** After `VET-02` fix, a booked vet consult's status shows `briefQuality` and `requestsUsed:1`, `perSpecialistUsed:{vet:1}`, and the pending alert names `manage_livestock action=call_vet` (or the suggestion's concrete next tool).
- **Negative:** On a fresh state, status returns `requests:[]`, zeroed budget counters and no enabling tool; `buildObservation` does not throw.

Runtime: **not re-probed**. See `VET-02` in `findings-and-fixes.md`.
