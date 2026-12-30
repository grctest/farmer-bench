# Stage 10 — Observation and alerts

## Scope

Verify `get_water_status`, `irrigationWindowAdvice`, `fieldWaterBudgetView`, `buildObservation`, and the winterisation/burst alerts disclose the right's limit, remaining litres, drought cut, due winterisation and the next enabling tool. Hidden scarcity is a real agent-friction finding.

## Trace matrix

| Readout | What it publishes | Caller | Class |
|---|---|---|---|
| `get_water_status` (order 103, `*`) | catalog `sources[]` with `droughtSeverity`, `availabilityFactor`, `reliableFlowLpm`, `capacityLpm`, `costCentsPerMl`, `settledCostCentsPerMl`, `recommended`; `recommendedSourceId`/`recommendationBlocked {reason, enablingTool:'buy_water_right'}`; held `rights[] {rightId, remainingLitres}` and raw rights (expiry, limit); per-field `windowAdvice`, `winterisation`, `burst`, `burstUntilDay`, `repairDeadline`, `wellCapacityMmAtAcres`, `pumpedTodayMm`, `projectedEnergyCostCents` | agent directly | source-verified |
| `irrigationWindowAdvice` | `{weight, inPeakWindow, peakStages, stageWeights}` from the single `IRRIGATION_STAGE_WEIGHTS` table; used by `get_water_status`, `fieldWaterBudgetView` and `inspect_pivot` | multiple | source-verified |
| `fieldWaterBudgetView` | `rightsMl`, `usedMl`, `remainingMl` (curtailment-aware via `remainingMlForRight`), `wellCapacityLpm`, `droughtAdjustedWellCapacityLpm`, `droughtSeverity`, last irrigation date, `windowAdvice`, `winterisation`, `waterPriorityAdvisory` | `get_field_status` (`observability.ts:668`) — live read-only caller | source-verified |
| `buildObservation` water block | `fieldDecisionProjection.waterService { sourceId, kind, flowPerHour, annualLimitMl, usedMl, remainingMl, dailyCapacityMm, tariffCentsPerUnit, reliabilityPct, curtailment{rightPct, advisoryRisk}, status, nextRejectionCode, nextRejectionReason, pivotUniformityPct, pivotUniformityFactor, pivotClogged, droughtSeverity, priorityYear, expiresYearIndex, enablingTool }` plus `waterLedger` totals (events, volumeMl, energyKwh, costCents) | `buildObservation` → every observation | source-verified |
| Winterisation alert | day 266+ (`daysToWinterisation ≤ 14`): `{dueDay:280, daysUntilDue, repairCostCents:65000, repairWindowDays:21, enablingTool:'winterise_irrigation', settlementInput:false}`; escalates to `high` at/after day 280 | `observe-alerts.ts:1516-1550` | source-verified |
| Burst alert | `BURST_PIPE` notice `enablingTool:'repair_burst_pipe'` at Night; `get_winterisation_status` per-field `burstActive`/`burstUntilDay`; `get_water_status` per-field `burst`/`repairDeadline` | multiple | source-verified |
| Water-ops alerts | `waterOpsAlerts`: pending frost arms (`manage_water_ops action:frost`), frozen troughs (`manage_water_ops action:trough`) | `manage_water_ops action:status` | source-verified |
| Drought visibility | the active drought severity and each source's availability factor are in `get_water_status`; `fieldDecisionProjection` includes `droughtSeverity`; a `drought` event also appears in the event readout | multiple | source-verified |

## Gate verdicts

- **Exposed** — pass. Every readout is reachable in `*` or `M/A/E`.
- **Reachable** — pass: `get_water_status` and `get_status` are `*`; `get_winterisation_status` is `*`.
- **Executed** — pass (read paths).
- **Observable** — **pass with one caveat**. Scarcity is disclosed (availability, drought severity, per-field capacity, remaining litres, next rejection). Caveat: `fieldDecisionProjection.waterService.remainingMl` computes `annualLimitMl − usedMl` without curtailment, whereas `get_water_status` and `fieldWaterBudgetView` use `remainingMlForRight` (curtailment-aware). Under a foundation curtailment these disagree (DW-07, Low).
- **Recoverable** — pass. Every blocking readout carries `enablingTool` / `nextRejectionCode`; unavailability of a source has a named next tool.

## Findings

- **DW-07 (Low)** — inconsistent remaining-volume arithmetic between the observation projection (no curtailment) and the status/budget readers (curtailment-aware).
