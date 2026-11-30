# Gate 06 — Observable and actionable

Machinery status, work-order, and debt alerts disclose cause, ids, deadline, and enabling repair before loss.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Status read | machine status mirrors engine truth | src/farmbench/engine/observe.ts#buildObservation |
| Maintenance due | due list exposes hours and distance clocks | src/farmbench/engine/shop.ts#maintenanceDue |
| Overdue signal | overdue flag observable per machine | src/farmbench/engine/machinery.ts#machineServiceOverdue |
| Quote disclosure | repair quote disclosed before action | src/farmbench/engine/machinery.ts#repairQuoteCents |
| Dealer quote | dealer alternative priced explicitly | src/farmbench/engine/machinery.ts#dealerRepairQuoteCents |
| Downtime disclosure | downtime days disclosed with repair | src/farmbench/engine/machinery.ts#repairDowntimeDays |
| Enabling tool | notice names resolving repair action | src/farmbench/engine/observe-alerts.ts#noticeEnablingTool |
| Named deadlines | service and repair deadlines named | src/farmbench/engine/observe-alerts.ts#namedDeadlines |
| Work-order alert | paused-order alert names both units | src/farmbench/engine/scheduler/work-orders.ts#advanceWorkOrder |
| Read tool parity | read tools mirror engine status | src/farmbench/tools/registry/observability.ts#observabilityToolEntries |

Verdict: Pass

Evidence class: source-verified
