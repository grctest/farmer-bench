# Stage 08 — Observation and alerts (pump)

**Intent.** Condition, due day, overdue days, failed state, next tool and water service disclosed.

| Gate | Current source | Result |
|---|---|---|
| Status tool | `get_infrastructure_status` (59.94, *): fields + overdue/daysUntilDue/enablingTool/serviceFactor + `waterServiceAvailable` for pump | Pass |
| Enabling logic | failed -> repair; overdue -> inspect; else null | Pass |
| Notice map | `noticeEnablingTool` maps base `INFRASTRUCTURE_FAILED` only; due/kind codes undefined | F-04 |
| Observation view | `projectInfrastructureView` has no asset array | F-04 |

**Evidence matrix:** status disclosure [source-verified Pass]; enabling logic [source-verified Pass]; due-notice unmapped [source-verified F-04]; observation omits assets [source-verified F-04].

**Findings:** F-04 (Medium). **Regression:** + due notice offers inspection, failed notice offers repair, observation includes pump/water status; - healthy pump no enabling tool.
