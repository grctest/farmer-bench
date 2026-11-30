# Gate 06 — Observable and actionable

BuildObservation, alerts, and enabling tools disclose damage, cost, and deadline before the recovery window closes.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Damage status | observation mirrors engine damage | src/farmbench/engine/observe.ts#buildObservation |
| Enabling tool | recovery action named per alert | src/farmbench/engine/observe-alerts.ts#noticeEnablingTool |
| Named deadlines | withdrawal and window deadlines named | src/farmbench/engine/observe-alerts.ts#namedDeadlines |
| Quote disclosure | repair and drying cost disclosed | src/farmbench/engine/machinery.ts#repairQuoteCents |
| Sale eligibility | withdrawal countdown observable | src/farmbench/engine/livestock-health.ts#checkLivestockSaleAllowed |
| Contamination view | field debit visible per field | src/farmbench/engine/sprayer-hygiene.ts#contaminationFactor |
| Drying view | post-dry grade preview disclosed | src/farmbench/engine/drying.ts#estimateDrying |
| Block alerts | perennial payback alerts name blocks | src/farmbench/engine/perennial-blocks.ts#perennialBlockAlerts |
| Duty view | waste duty cost disclosed | src/farmbench/engine/waste-system.ts#wasteDutyCostCents |
| Read parity | reads mirror engine basis | src/farmbench/tools/registry/observability.ts#observabilityToolEntries |

Verdict: Pass

Evidence class: source-verified
