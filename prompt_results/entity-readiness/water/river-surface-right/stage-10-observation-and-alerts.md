# Stage 10 — Observation and alerts

## Result

**Partially functional.** The status tool, `get_field_status`, the alerts and the water-service
block all disclose the right, limit and use, but the observation block **mis-applies the well drought
curve to a surface right** (RS-03) and understates the settled tariff (RS-08).

## Evidence matrix

| Check | Source symbol | Verdict | Evidence |
|---|---|---|---|
| Status tool | `get_water_status` | pass | `sources[]` (drought severity + availability), `rights[].remainingLitres`, `fields[].wellCapacityMmAtAcres`, `pumpedTodayMm`, `winterisation`, `burst`, `burstUntilDay`, `repairDeadline`, `projectedEnergyCostCents` |
| Drought cut visibility | `get_water_status` | pass | per-source `availabilityFactor` derived from `waterSourceDroughtAvailability`; threshold not printed (agent must infer) |
| Window advice | `irrigationWindowAdvice` | pass | on `get_water_status` field rows and `fieldWaterBudgetView` |
| Field budget view | `fieldWaterBudgetView` | pass | live `get_field_status` caller; publishes `rightsMl/usedMl/remainingMl/wellCapacityLpm/droughtAdjustedWellCapacityLpm/droughtSeverity/windowAdvice/winterisation/waterPriorityAdvisory` |
| Observation block | `engine/observe-alerts.ts#fieldDecisionProjection` → `waterService` | **fail** | `flowLpm` calls `wellCapacityMm(serviceWell, field.acres, droughtSeverity)` **without** the `sourceType` argument, so it defaults to `'well'` (25 % curve) even for a held `surface` right (RS-03) |
| Observation remaining | same | partial | `remainingMl = max(0, annualLimitMl − usedMl)`; ignores `curtailmentPct` and the transient drought cut (`remainingMlForRight` is the authority) (RS-06) |
| Observation curtailed status | same | partial | `status: 'curtailed'` only when persisted `curtailmentPct > 0`, which no engine writer sets |
| Observation tariff | same | **fail** | `tariffCentsPerUnit = waterSourceCostCents(servedSource, 1)` (9.9 → 10 ¢/ML); settlement charges `energy / 0.65 × 11` = 15.23 ¢/ML (RS-08) |
| Next rejection code | same | pass | 1 mm probe of `checkIrrigationFeasibility`, retagged to `WATER_RIGHT_EXPIRED` when the held right is past `expiresYearIndex`, with `WATER_REJECTION_SENTENCES` + `waterRejectionEnablingTool` |
| Alert prose | `WATER_REJECTION_SENTENCES` | pass | all 7 gate codes + `WATER_RIGHT_EXPIRED` |
| Winterisation alert | `observe-alerts.ts:1516` | pass | pre-deadline (14 days) and overdue, severity high, names the cost, gated on `hasIrrigationSystem` |
| Burst alert prose | `observe-views.ts:5426` | pass | `burstRepairEnablingTool: 'repair_burst_pipe'` |
| Water-ops alerts | `water-operations.ts#waterOpsAlerts` | pass | frost arms due, frozen troughs |
| Pivot uniformity visibility | `waterService.pivotUniformityPct/Factor/Clogged` | pass | from `pivotUniformityFactor(field.pivotUniformityPct)` |
| Expiry visibility | `waterService.expiresYearIndex` | pass | from persisted right |

## Trace of the observation defect (RS-03)

`engine/observe-alerts.ts` (fieldDecisionProjection → waterService):

```ts
const flowLpm =
  serviceWell !== undefined && serviceWell.capacityLpm > 0
    ? (wellCapacityMm(serviceWell, field.acres, droughtSeverity) *  // ← sourceType omitted
        field.acres * LITRES_PER_ACRE_MM) / 1_440
    : servedSource === undefined
      ? 0
      : waterSourceDailyCapacityLpm(servedSource, droughtSeverity);
```

`wellCapacityMm(well, acres, droughtSeverity = 0, sourceType = 'well')` therefore applies the
`1 − 0.25·severity` well curve. With a held `surface` right at `severity = 1`, the real gate
capacity is 0 but the observation reports `flowPerHour = round(315 × 0.75 × 60) = 14,175 L/h`
and `dailyCapacityMm` ≈ 2.9 mm/day. The gate itself (Stage 4) is correct; only the report is wrong.

## Findings referenced

- RS-03 (High), RS-06 (Medium), RS-08 (Low), RS-07 (Low).
