# Stage 10 — Observation and alerts

Scope: `get_water_status`, `irrigationWindowAdvice`, `fieldWaterBudgetView`,
`buildObservation`, and the winterisation/burst alerts disclose limit, remaining litres,
drought cut, due winterisation and the next enabling tool.

## Evidence matrix

| Surface | Exact source | What it discloses | Evidence | Pass |
|---|---|---|---|---|
| `get_water_status` | `tools/registry/water.ts` line 118 (order 103, `*`) | `water` (raw rights/wells/events), `rights[]` (`rightId`, `remainingLitres`), `fields[]` (`windowAdvice`, `winterisation`, `burst`, `burstUntilDay`, `repairDeadline`, `wellCapacityMmAtAcres`, `pumpedTodayMm`, `projectedEnergyCostCents`), `sources[]` (drought factor, capacity, cost, recommended), `recommendedSourceId`, `recommendationBlocked` | source-verified | yes |
| `irrigationWindowAdvice` | `water-rights.ts` line 957 | `weight`, `inPeakWindow`, `peakStages`, `stageWeights` | source-verified | yes |
| `fieldWaterBudgetView` | `water-rights.ts` line 2173 → `observability.ts:670` | `rightsMl`, `usedMl`, `remainingMl`, `wellCapacityLpm`, `droughtAdjustedWellCapacityLpm`, `droughtSeverity`, `windowAdvice`, `winterisation`, `waterPriorityAdvisory` | source-verified | yes |
| `buildObservation` water block | `observe-alerts.ts#fieldDecisionProjection` → `observe.ts:6153` | `waterBudget` (rightsMl, remainingLitres, sources, droughtSeverity, irrigation recap) and `waterService` (sourceId, kind, flowPerHour, annualLimitMl, usedMl, remainingMl, dailyCapacityMm, tariff, reliability, curtailment, status, nextRejectionCode/reason, pivot factor, droughtSeverity, priorityYear, expiresYearIndex, enablingTool) | source-verified | yes |
| Next rejection + sentence | `WATER_REJECTION_SENTENCES` (`observe-alerts.ts:3742`), `waterRejectionEnablingTool` | every code maps to a sentence and a next tool | source-verified | yes |
| Winterisation alert | `observe-alerts.ts` `winterisation:<field>` alert | due day, days left, repair cost 65,000c, 21-day window, `enablingTool: winterise_irrigation`, `basis: persisted-state` | source-verified | yes |
| Burst alert / status | `get_water_status.fields[].burst`, `get_winterisation_status`, `BURST_PIPE` Night notice | active burst, until day, repair tool | source-verified | yes |
| `waterOpsAlerts` | `water-operations.ts:1138` → `observe-views.ts:7632` | due frost arms, frozen troughs | source-verified | yes |
| Expiry disclosed proactively | `fieldDecisionProjection.waterService.expiresYearIndex`; no expiry alert; `buy_water_right` response lacks it | partial | source-verified | partial (WRA-01) |
| Drought cut applied to remaining-litres readout | `get_water_status` / `waterBudget` `remainingLitres` ignore the drought cut | no (WRA-03) | source-verified | no |

## Full trace

- **Exposed:** `get_water_status` and `get_field_status` are phase-`*`
  prerequisite-free reads; the `buildObservation` projection is delivered to the agent
  every tick (assembled at `observe.ts` line 6153).
- **Reachable:** reads never require the water tool to be open; everything is derived
  from persisted `state.water`, `state.fields`, `state.events`.
- **Executed:** `fieldDecisionProjection` probes the real gate with `mm: 1` and reports the
  first `checkIrrigationFeasibility` refusal, refined to `WATER_RIGHT_EXPIRED` when the
  held right is past `expiresYearIndex`.
- **Effective:** the projections use the same helpers as the gates
  (`wellCapacityMm`, `droughtSeverityForState`, `pivotUniformityFactor`,
  `irrigationWindowAdvice`, `winterisationStatus`), so display and settlement agree.
- **Observable/recoverable:** `nextRejectionCode` → `WATER_REJECTION_SENTENCES` →
  `enablingTool` gives the agent the next action.
- **Settled/durable:** reads mutate nothing (`settlementInput: false`,
  `basis: 'advisory-projection'`).
- **Repeatable/economical:** the winterisation alert is gated on `hasIrrigationSystem`, so
  dryland fields do not get spurious burst warnings.

## Finding (hidden scarcity)

WRA-01 (Low): a right about to expire is not surfaced in an alert, and the `rights[]`
summary in `get_water_status` plus the `buy_water_right` response omit
`expiresYearIndex`/`acres`; an agent that only reads those summary rows can mis-time the
renewal. The value exists in `waterService.expiresYearIndex` and in raw `water.rights`.

WRA-03 (Medium residual): `remainingLitres` under a drought-excluded surface right
overstates deliverable volume; combine with WRA-07 (wrong next tool on the resulting
`WELL_CAPACITY_EXCEEDED`).

## Outcome

Observation is largely complete and consistent with settlement; the two residual gaps are
recorded. Source-verified; runtime not re-probed.
