# Stage 08 — Observation and alerts (gate)

**Intent.** Condition, due day, overdue days, failed state and next tool are disclosed.

| Gate | Current source | Result |
|---|---|---|
| Status tool | `get_infrastructure_status` (infrastructure.ts 59.94, phase *): asset fields + `overdueDays`, `daysUntilDue`, `enablingTool`, `serviceFactor`, block data | Pass |
| Enabling logic | Failed -> repair; overdue -> inspect; else null (349-354) | Pass |
| Notice map | `noticeEnablingTool` maps `INFRASTRUCTURE_FAILED` only; due/kind codes -> undefined | F-04 |
| Observation view | `projectInfrastructureView` (observe-views.ts 1539-1637) has no asset array | F-04 |

**Evidence matrix:** status disclosure [source-verified Pass]; enabling logic [source-verified Pass]; due-notice code emitted but unmapped [source-verified F-04]; observation omits assets [source-verified F-04].

**Findings:** F-04 (Medium). **Regression:** + due notice offers inspection, failed notice offers repair, observation includes gate; - healthy gate publishes no enabling tool.
