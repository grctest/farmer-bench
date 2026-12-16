# Stage 1 - Exposed

**Gate:** exactly one registry entry; correct phase/domain; provider-visible; schema admits every handler action, argument, alias and required alternative; no placeholder or shadow registration.

## Evidence matrix

| Check | Evidence | Class |
|---|---|---|
| Role string `foreman` is a valid hire role | `hire_worker` valid role list includes `'foreman'` (`src/farmbench/tools/registry/labor.ts:342-347`) | source-verified |
| Promotion path exists once | `promote_worker` entry, order 47.1, domain labor, phase M/A/E (`labor.ts:758-812`) | source-verified |
| Owner stays root | `orgChart` always emits `W-owner` first (`src/farmbench/engine/delegation.ts:108-117`) | source-verified |
| Foreman is a distinct non-owner node | `orgChart` maps employed workers into nodes with their role (`delegation.ts:119-129`) | source-verified |
| Exactly one foreman span authority | `FOREMAN_SPAN_OF_CONTROL = 5` (`delegation.ts:38`), consumed by `spanFor` (`:87-91`) | source-verified |

## Trace

- Public tool/action: `hire_worker` (role `foreman`), `promote_worker`.
- Registry entry: `laborToolEntries` (`labor.ts`), delegation entries.
- Schema: role enum validated in handler; `workerId`/`worker_id` aliases.
- Availability predicate: `hire_worker` requires the labor domain; `promote_worker` requires an employed hand.
- Handler: hire handler → `hireWorker`; promote handler mutates `role` to `'foreman'`.
- Engine mutation: `labour.workers[].role`.
- Scheduler/Night caller: `createLaborSystem`.
- Persisted state/invariants: `WorkerState.role`.
- Observation/alert: `get_org_chart`, `get_worker_performance`.
- Ledger/NAV settlement: wage accrual at Night.
- Exact source symbols: `hireWorker`, `promote_worker`, `FOREMAN_SPAN_OF_CONTROL`.
- Evidence class: source-verified.

## Assessment

Pass: both hire and promote paths exist and mutate real `WorkerState`; the owner node cannot be produced by either path (`promote_worker` rejects `W-owner`, `labor.ts:781-788`).
