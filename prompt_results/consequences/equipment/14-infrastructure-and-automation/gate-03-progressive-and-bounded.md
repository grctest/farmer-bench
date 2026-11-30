# Gate 03 — Progressive and bounded

Decay, overdue debt, flood/escape risk, drift and outage cost worsen under explicit clamps with integer settlement.

| Trace item | Evidence | Source symbol / state |
|---|---|---|
| Failed line | Failed at condition 20 | src/farmbench/engine/infrastructure-service.ts#STRUCTURE_FAILED_CONDITION_PCT |
| Derates | Bounded service derates | src/farmbench/engine/infrastructure-service.ts#INFRASTRUCTURE_SERVICE_DERATES |
| Overdue | Due-day + overdue math | src/farmbench/engine/infrastructure-service.ts#infrastructureOverdueDays |
| Due day | Per-kind due day | src/farmbench/engine/infrastructure-service.ts#infrastructureDueDay |
| Failure code | Bounded failure codes | src/farmbench/engine/infrastructure-service.ts#infrastructureFailureCode |
| Asset cap | 100-asset cap | src/farmbench/engine/infrastructure-assets.ts#MAX_INFRASTRUCTURE_ASSETS |
| Outage cap | Max outage days | src/farmbench/engine/power-system.ts#MAX_OUTAGE_DAYS |
| Generator line | Failed-condition pct | src/farmbench/engine/power-system.ts#GENERATOR_FAILED_CONDITION_PCT |
| Service due | 10 pct service line | src/farmbench/engine/automation-assets.ts#AUTOMATION_SERVICE_DUE_CONDITION_PCT |
| Drift clamp | Drift clamped 0..1 | src/farmbench/engine/sensor-irrigation.ts#SENSOR_DRIFT_ACCRUAL_PER_DAY |

Verdict: Pass — progression is clamped and integer-settled.

Evidence class: source-verified
