# Stage 5 - Observable and recoverable

**Gate:** observations disclose state, prerequisites and the next enabling tool; rejections are specific and non-destructive; retry/recovery works.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Status discloses worker detail | hire market and worker status publish skill, certs, reliability, no-show, comp, escalation contact (`src/farmbench/tools/registry/labor.ts:700-752`) | source-verified |
| CDL exemption visible | `observe-views.ts:4724` publishes `cdlExemptMiles` | source-verified |
| Specific codes | `OPERATOR_EXHAUSTED`, `VALIDATION_ERROR` with field/reason/range, `HEADCOUNT_EXCEEDED` | source-verified |
| Non-destructive | refusals return original state | source-verified |

## Trace

- Public tool/action: `get_hire_market`, `get_worker_performance`, `get_action_capacity`.
- Registry entry: observe/labor entries.
- Schema: read-only.
- Availability predicate: `'*'`.
- Handler: observation builders.
- Engine mutation: none.
- Scheduler/Night caller: none.
- Persisted state/invariants: read-only.
- Observation/alert: worker fields above.
- Ledger/NAV settlement: none.
- Exact source symbols: `noShowProbFor`, `reliabilityScoreFor`.
- Evidence class: source-verified.

## Assessment

Pass: an agent can see certs, fatigue, shift, no-show probability and the exempt miles before binding.
