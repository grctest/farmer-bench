# Stage 8 — Observation and alerts

Status tools and observations must disclose a generator's condition, fuel, due day, overdue days, failed state and next enabling tool.

## Verdict

**Partially functional.** `get_power_status` exposes fuel/outage, `get_infrastructure_status` exposes condition/due/overdue, and the low-reserve alert is wired. But no single infrastructure status row carries fuel, and the tick observation asset view is thin.

## Evidence matrix

| Claim | Location | Class |
|---|---|---|
| `get_infrastructure_status` returns condition, due day, overdue days, service factor, enabling tool | `src/farmbench/tools/registry/infrastructure.ts:364-416` | source-verified |
| It does **not** return generator fuel (fuel lives in `PowerState`) | `src/farmbench/tools/registry/infrastructure.ts:373-398`; `power-system.ts:24-49` | source-verified |
| Power status exposes fuel/outage and the low-reserve alert | `src/farmbench/tools/registry/operations.ts:866` | source-verified |
| Low-reserve alert is added to observations | `src/farmbench/engine/observe-views.ts:3391,3435-3437` | source-verified |
| Infrastructure observation assets expose only `id, kind, conditionPct, dueDay, failed` | `src/farmbench/engine/observe-views.ts:1873-1881` | source-verified |
| Power view in observation exposes grid/outage/fuel/load | `src/farmbench/engine/observe-views.ts:1882-1893` | source-verified |

## Trace

- **Public tool/action:** `get_infrastructure_status`, `get_power_status`.
- **Registration/availability predicate:** none.
- **Handler:** mapping functions.
- **Engine mutation:** read-only.
- **Scheduler/Night caller:** n/a.
- **Persisted state/invariants:** reads asset and power state.
- **Observation/alert:** asset view, power view, reserve alert.
- **Ledger/NAV settlement:** none.
- **Exact symbols:** `get_infrastructure_status`, `lowGeneratorReserveAlert`.
- **Evidence class:** source-verified.

## Notes

The prompt's note that the infrastructure projection has no `assets` array is stale (`observe-views.ts:1873`). The remaining gaps are field completeness (G-06).
