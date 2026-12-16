# Stage 4 - Alerts and windows

Goal: `transplantAlerts` publishes readiness and expiry with the next enabling tool, and a missed window fails non-destructively.

## Evidence matrix

| Gate | Verdict | Evidence | Class |
|---|---|---|---|
| Exposed | pass | alerts published by `tools/registry/greenhouse.ts` (resolved GRH-05) and the field observation | committed-artifact |
| Reachable | pass | reads only |
| Executed | pass | alert ids are stable per batch | committed-artifact |
| Effective | pass | `TRANSPLANT_EXPIRED` refusal leaves the batch record intact; expired batches pruned only when another is raised | committed-artifact |
| Observable / recoverable | pass | enabling tool named on each refusal | source-verified |
| Settled / durable | pass | no cash moves on expiry | committed-artifact |

## Trace

- Owner symbols: `src/farmbench/engine/transplants.ts#transplantAlerts`.

## Findings

None.
