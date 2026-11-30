# Gate 04 — Propagating

Alerts and projections name every affected entity reached by the real coupling path, not just the first one.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Field fan-out | every hit field named | src/farmbench/engine/spatial/weather-field.ts#hailSwathForDay |
| Herd fan-out | every cohort named in projection | src/farmbench/engine/observe-alerts.ts#herdDecisionProjection |
| Field projection | field decisions name affected fields | src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection |
| Pest fan-out | pressure alerts name fields | src/farmbench/engine/observe-alerts.ts#pestForecastAlerts |
| Postharvest fan-out | storage alerts name lots | src/farmbench/engine/observe-alerts.ts#postharvestAlerts |
| Perennial fan-out | payback alerts name blocks | src/farmbench/engine/observe-alerts.ts#perennialPaybackAlerts |
| Value-added fan-out | processing alerts name batches | src/farmbench/engine/observe-alerts.ts#valueAddedAlerts |
| Weed fan-out | weed alerts name fields | src/farmbench/engine/observe-alerts.ts#weedManagementAlerts |
| Readiness fan-out | readiness alerts name enterprises | src/farmbench/engine/observe-alerts.ts#environmentalReadinessAlerts |
| Prompt slice | ranked alerts lead the day prompt | src/farmbench/providers/prompt.ts#buildDayPrompt |

Verdict: Pass

Evidence class: source-verified
