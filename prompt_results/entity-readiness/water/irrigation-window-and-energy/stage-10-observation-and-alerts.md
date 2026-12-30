# Stage 10 — Observation and alerts

**Prompt scope.** Verify `get_water_status`, `irrigationWindowAdvice`, `fieldWaterBudgetView`,
`buildObservation` and the winterisation/burst alerts disclose the right's limit, remaining litres,
drought cut, due winterisation and the next enabling tool; hidden scarcity is a real agent-friction
finding.

## Evidence matrix

| Surface | What it publishes | Source symbol | Evidence |
|---|---|---|---|
| `get_water_status` | `water` (rights, wells, events), per-right `remainingLitres`, per-source drought/capacity/tariff, per-field `windowAdvice`, `winterisation`, `burst`, `burstUntilDay`, `repairDeadline`, `wellCapacityMmAtAcres`, `pumpedTodayMm`, `recommendedSourceId`, `recommendationBlocked.enablingTool` | `tools/registry/water.ts` | source-verified |
| `get_field_status.fieldWaterBudget` | `rightsMl`, `usedMl`, `remainingMl`, `wellCapacityLpm`, `droughtAdjustedWellCapacityLpm`, `droughtSeverity`, `windowAdvice`, `winterisation`, `waterPriorityAdvisory` | `water-rights.ts#fieldWaterBudgetView` | source-verified |
| `buildObservation` field block | `waterBudget.irrigationWindowAdvice`, `waterBudget.droughtSeverity`, `waterBudget.sources[]`, year-to-date `irrigation.{events,volumeMl,energyKwh,costCents,last}`, `waterService` (`sourceId`, `flowPerHour`, `dailyCapacityMm`, `tariffCentsPerUnit`, `reliabilityPct`, `curtailment`, `nextRejectionCode`, `nextRejectionReason`, `enablingTool`) | `observe-alerts.ts` (`fieldDecisionProjection`), `observe.ts` | source-verified |
| `get_winterisation_status` | deadline day 280, `daysUntil`, `overdue`, `burstActive`, `burstUntilDay`, `enablingTool` | `tools/registry/infrastructure.ts` | source-verified |
| Alerts | `waterOpsAlerts` (due frost, frozen trough), observation alert when `hasIrrigation && !winterised && daysTo <= 14` quoting the 65,000¢ bill, `TILE_BLOWOUT`, `BURST_PIPE` notices with enabling tool | `water-operations.ts`, `observe-alerts.ts`, `agronomy-field-weather.ts` | source-verified |
| Rejection sentences | every water rejection code maps to a sentence and enabling tool | `observe-alerts.ts#WATER_REJECTION_SENTENCES`, `waterRejectionEnablingTool` | source-verified |

## Hidden-scarcity check

Scarcity is disclosed: remaining litres (per right), annual limit, used, drought severity, drought
availability factor per source, cut well capacity and the next rejection code are all present.
`recommendationBlocked` names the enabling tool when no source meets demand.

## Defects

- **IEW-04 (Medium):** `get_water_status` accepts `plannedMm`/`plannedAcres` in its handler but its
  generated closed read schema does not include them, so the `projectedEnergyCostCents` advisory
  cannot be requested through the dispatcher.
- **IEW-05 (Medium):** `fieldDecisionProjection` computes `flowPerHour`/`dailyCapacityMm` with
  `wellCapacityMm(serviceWell, field.acres, droughtSeverity)` (default source type `'well'`), so a
  surface right's published capacity uses the 25% well cut rather than the surface cutoff curve.
- **IEW-14 (Low):** `waterService.tariffCentsPerUnit` is `waterSourceCostCents(source, 1)` (ideal
  kWh/ML × ¢/kWh, e.g. 21.6¢/ML for the well), while settlement divides by pump efficiency (33.2¢/ML).
  `get_water_status` correctly publishes both `costCentsPerMl` and `settledCostCentsPerMl`.
- **IEW-12 (Low):** `windowAdvice.stageWeights` omits the `planted/emergence 0.7` and
  `mature/failed 0.5` fallback bands.

## Result

**Partially functional** for observation: the required disclosures are all present, but two of the
published read-outs (projected energy, surface flow) are wrong or unreachable. No runtime probe executed.
