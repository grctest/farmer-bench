# Stage 10 - Observation and alerts (domestic well)

**Verdict: Partially functional** [source-verified]. The observation surface is unusually complete for this entity: `get_water_status` publishes rights, per-field capacity, burst/winterisation state and drought-adjusted source rows; `get_field_status` publishes `fieldWaterBudgetView`; the field projection publishes a `waterService` block with a 1 mm probe of the real gate, the first rejection code, a sentence and an enabling tool; and an overdue-winterisation alert fires in `buildObservation`. The gaps are thinner per-right disclosure (no limit/source/expiry in the compact `rights[]` row, curtailment ignored), a per-field `waterBudget` that actually sums the whole farm, and no burst alert once a burst exists.

Persona record: seed `3`, ruleset `standard`, opening `home_place_40`, 365-day horizon. Runtime **not re-probed**.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | pass | `get_water_status` (`*`), `get_field_status`, `get_observation`, `get_winterisation_status`, `manage_water_ops action=status`. |
| Reachable | pass | All read tools are admitted with no state predicate. |
| Executed | pass | Each handler is a real projection of persisted state or the same feasibility function settlement uses. |
| Effective | partial | `waterService.nextRejectionCode` is the gate's own first refusal; `waterBudget` is farm-wide, not field-wide; `rights[].remainingLitres` ignores curtailment/allocation. |
| Observable | pass | Right limit, remaining volume, drought factor, due winterisation and next enabling tool are all present somewhere on the surface (see the disclosure matrix). |
| Settled | n/a | Read-only. |
| Repeatable | pass | Pure projections. |

## Trace

| Seam | Detail |
|---|---|
| Tool/schema | `get_water_status` (103, `*`); `get_field_status`/`get_observation` (`observe`); `get_winterisation_status` (59.97); `manage_water_ops` status (105.1). |
| Registration/availability predicate | Admitted; `*` for reads; `M/A/E` for `manage_water_ops`. |
| Handler | `src/farmbench/tools/registry/water.ts#waterToolEntries`; `src/farmbench/tools/registry/observability.ts`; `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`; `src/farmbench/engine/observe-views.ts#projectInfrastructureView`; `src/farmbench/engine/water-operations.ts#waterOpsAlerts`. |
| Engine mutation | None. |
| Scheduler/Night caller | None (the Night pass that produces the observed state is stage 7/9). |
| Persisted state/invariants | Reads `state.water`, `state.fields`, `state.events`, `state.extendedSystems.waterOps`, sensors, market neighbours. |
| Observation | `get_water_status`: `water` (raw rights/wells/events), `rights[] {rightId, remainingLitres}`, `fields[] {fieldId, windowAdvice?, winterisation, burst, burstUntilDay, repairDeadline, wellCapacityMmAtAcres, pumpedTodayMm, projectedEnergyCostCents?}`, `sources[]`, `droughtSeverity`, `recommendedSourceId`, `requiredMl`, `requiredDailyLpm?`, `droughtOutletAdvisory`. `get_field_status`: `fieldWaterBudget {rightsMl, usedMl, remainingMl, wellCapacityLpm, droughtAdjustedWellCapacityLpm, droughtSeverity, lastIrrigation*, windowAdvice, winterisation, waterPriorityAdvisory}`. `get_observation`: `waterService {sourceId, kind, flowPerHour, tariffCentsPerUnit, tariffUnit, reliabilityPct, curtailment, status, nextRejectionCode?, nextRejectionReason?, probeMm, pivotUniformityPct, pivotUniformityFactor, pivotClogged, droughtSeverity, priorityYear, expiresYearIndex, basis, settlementInput, enablingTool}` plus `waterBudget` and the infrastructure `winterisation` block. Alerts: `winterisation:<field>` when overdue; `drainage:blowout:<field>`; water-ops frost/trough alerts. |
| Ledger/NAV settlement | None. |
| Exact source symbols | `src/farmbench/tools/registry/water.ts#waterToolEntries`; `src/farmbench/engine/water-rights.ts#irrigationWindowAdvice`, `#fieldWaterBudgetView`, `#waterPriorityAdvisory`, `#remainingMlForRight` (private); `src/farmbench/engine/observe.ts#FieldWaterServiceObservation`, `#buildObservation`; `src/farmbench/engine/observe-alerts.ts#fieldDecisionProjection`, `#WATER_REJECTION_SENTENCES`, `#waterRejectionEnablingTool`; `src/farmbench/engine/observe-views.ts#projectInfrastructureView`, `#winterisationFreezeForecast`; `src/farmbench/engine/water-operations.ts#waterOpsAlerts`; `src/farmbench/tools/registry/w3-read-tools.ts#waterBudgetFor` (explicitly farm-level). |
| Evidence class | source-verified. |

## Disclosure matrix (what the agent can actually see)

| Question | Where | Complete? |
|---|---|---|
| Right limit | raw `water.rights[].annualLimitMl`; `waterBudget.rightsMl`; `fieldWaterBudget.rightsMl` | yes |
| Remaining volume | `rights[].remainingLitres` = `max(0, annualLimitMl - usedMl) x 1e6`; `fieldWaterBudget.remainingMl` uses `remainingMlForRight` (allocation x (1 - curtailment) - used) | two different formulas; the compact row ignores curtailment (DW-13) |
| Drought cut | `sources[].availabilityFactor/capacityLpm`, `fields[].wellCapacityMmAtAcres`, `waterService.droughtSeverity` | yes |
| Due winterisation | `winterisation {winterised, overdue, dueDay}`, `daysUntil`, overdue alert | yes |
| Expiry | `waterService.expiresYearIndex`; raw `water.rights[].expiresYearIndex` | not in `fieldWaterBudget` (DW-15) |
| Next enabling tool | `waterService.enablingTool`, `get_winterisation_status.enablingTool`, `get_drainage_status.enablingTool` | yes for these; missing from direct feasibility payloads (stage 3) |
| Active burst | `fields[].burst/burstUntilDay/repairDeadline`, `get_winterisation_status.burstActive`, `PIPE_BURST_ACTIVE` on an irrigation attempt | no alert in `buildObservation` once a burst exists |

## Findings

- **DW-13 (Low)** - compact rights/curtailment readout and hidden planned-depth arguments. See [findings-and-fixes.md](findings-and-fixes.md#dw-13).
- **DW-15 (Low)** - expiry/term missing from `fieldWaterBudgetView`. See [findings-and-fixes.md](findings-and-fixes.md#dw-15).
- **DW-20 (Low)** - per-field `waterBudget` is farm-wide. See [findings-and-fixes.md](findings-and-fixes.md#dw-20).

## Hidden-state check

There is no hidden scarcity: the annual limit, used volume, drought factor, capacity, expiry (in `waterService`) and winterisation deadline are all disclosed. The one genuinely hidden state is an active burst's existence until the agent reads a water status tool or attempts irrigation; `buildObservation` has an overdue-winterisation alert but no `burst:<field>` alert. `waterService.sourceId` also carries the right id (`WR-<field>`), not a catalog source id, while `kind` and `reliabilityPct` come from the catalog row - an agent must cross-reference `get_water_status.sources[]` to recover `domestic_well`.
