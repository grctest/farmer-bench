# Stage 8 — Observation and alerts

Status tools and observations must disclose each pump's condition, due day, overdue days, failed state and the next enabling tool.

## Verdict

**Partially functional.** `get_infrastructure_status` is rich and correct. The always-on observation projection is thin (no overdue days, no enabling tool, no water-service flag per asset), so an agent relying on the tick observation cannot see how overdue a pump is or what to call next; it must open the status tool.

## Evidence matrix

| Claim | Location | Class |
|---|---|---|
| `get_infrastructure_status` returns asset fields + `overdueDays`, `daysUntilDue`, `enablingTool`, `serviceFactor`, `serviceAvailable`, and `waterServiceAvailable` for pump/well | `src/farmbench/tools/registry/infrastructure.ts:364-416` | source-verified |
| Observation infrastructure view includes an `assets` array with only `id, kind, conditionPct, dueDay, failed` | `src/farmbench/engine/observe-views.ts:1873-1881` | source-verified |
| Infrastructure view is attached to the observation | `src/farmbench/engine/observe-views.ts:2892,3229` | source-verified |
| Notice enabling tools are honoured in observation | `src/farmbench/engine/observe-views.ts` (projection consumes `notice.enablingTool`; see notes in prompt) | source-verified |
| Generator low-reserve alert is wired into observation | `src/farmbench/engine/observe-views.ts:3391,3435-3437` | source-verified |

## Trace

- **Public tool/action:** `get_infrastructure_status` (phase `*`).
- **Registration/availability predicate:** none.
- **Handler:** maps persisted assets.
- **Engine mutation:** none (read-only).
- **Scheduler/Night caller:** n/a.
- **Persisted state/invariants:** reads asset array.
- **Observation/alert:** `assets[]` view plus notices.
- **Ledger/NAV settlement:** none.
- **Exact symbols:** `get_infrastructure_status`, `projectInfrastructureView`.
- **Evidence class:** source-verified.

## Notes

The prompt's "Current implementation notes" say the infrastructure projection still has no `assets` array. That is stale: `observe-views.ts:1873` now emits one. The remaining gap is the *fields* it omits (finding P-09).
