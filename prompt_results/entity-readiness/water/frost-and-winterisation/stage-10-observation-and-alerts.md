# Stage 10 — Observation and alerts

Verdict: **Partially functional** [source-verified]. The read surfaces disclose the right limit, remaining litres, drought cut, winterisation deadline and enabling tools. Two material disclosure defects remain: the winterisation alert/`dueCount` fire on dryland fields (FW-01) and an active burst has no proactive alert (FW-06).

## Evidence matrix

| Gate | Result | Evidence |
|---|---|---|
| Exposed | Pass | `get_water_status`, `get_winterisation_status`, `manage_water_ops status`, `get_field_status`, `get_observation`. |
| Reachable | Pass | All observation tools phase `'*'`. |
| Executed | Pass | Handlers project persisted state via engine helpers; no settlement mutation. |
| Effective | Partial | Correct fields disclosed; over-alert on dryland (FW-01) and silent burst (FW-06) distort decisions. |
| Observable/recoverable | Partial | Enabling tools present on status reads and rejection sentences; no burst alert with `repair_burst_pipe`. |
| Settled/durable | Pass | Advisory blocks labelled `settlementInput: false`, `basis: 'advisory-forecast'`. |
| Repeatable/economical | Pass (static) | Deterministic projections from persisted state. |

## Complete trace

- **Public tools/actions & schema**: `get_water_status` (`water.ts:117`), `get_winterisation_status` (`infrastructure.ts:593`), `manage_water_ops action:status` (`water-operations.ts:346`), `get_field_status` (`observability.ts`), `get_observation`.
- **Handler/read projections**:
  - `get_water_status`: `rights[].remainingLitres`, `requiredMl`, `sources[]` (availabilityFactor, reliableFlowLpm, capacityLpm, costCentsPerMl, recommended), `recommendedSourceId`, `recommendationBlocked.enablingTool: buy_water_right`, per-field `windowAdvice`, `winterisation` (with `dueDay`), `burst`, `burstUntilDay`, `repairDeadline`, `wellCapacityMmAtAcres`, `pumpedTodayMm`, `projectedEnergyCostCents` labelled advisory.
  - `get_winterisation_status`: `deadlineDay`, `burstRepairCostCents`, per-field `daysUntil`, `winterised`, `overdue`, `dueDay`, `burstActive`, `burstUntilDay`, `enablingTool` (filtered by `hasIrrigationSystem`).
  - `manage_water_ops status`: `frostArms`, `frostArmCapacity` (max/used/remaining), `troughChecks`, `frostGuards`, `pivots`, `outlets`, `alerts: waterOpsAlerts(state).map(a => a.id)`.
  - `get_field_status`: `fieldWaterBudget: fieldWaterBudgetView(state, field)` — rights, used/remaining ML, well capacity (raw + drought-adjusted), drought severity, last irrigation, `windowAdvice`, `winterisation`, `waterPriorityAdvisory`.
  - `get_observation`: `extendedSystems.winterisation` with `deadlineDay`, `dueCount`, `burstCostEstimateCents`, `forecastMinC`, `freezeRiskTonight`, `basis: 'advisory-forecast'`, `settlementInput: false`.
- **Scheduler/Night caller**: observations rebuilt per dispatcher round; not a settlement caller.
- **Persisted state/invariants**: all projections are pure reads (`fieldWaterBudgetView` at `water-rights.ts:2173` writes nothing).
- **Observation/alert defects**:
  - **FW-01**: `observe-alerts.ts:1275-1293` high-severity `winterisation:<field>` alert for every field with `overdue`, no `hasIrrigationSystem`; `observe-views.ts:2938-2950` `dueCount` likewise. The recovery tool refuses dryland with `NO_IRRIGATION_SYSTEM` (`tools/registry-work-orders.ts:2458-2472`).
  - **FW-06**: no `burstActive` alert in `observe-alerts.ts`/`observe.ts`/`water-operations.ts#waterOpsAlerts`; only the `PIPE_BURST_ACTIVE` rejection sentence (`:3314`) and enabling-tool map (`:3335`), plus the Night `BURST_PIPE` notice.
- **Enabling-tool integrity**: `enabling-tool-aliases.ts`/`enabling-tool-integrity.ts` validate notice/deadline tool references against provider-visible names; `noticeEnablingTool` normalises alert hints.
- **Exact symbols**: `observe-alerts.ts#fieldDecisionProjection`, `observe-alerts.ts:1275` (winterisation alert), `:3314`/`:3335` (burst sentence/tool); `observe-views.ts:2933-2954` (winterisation advisory block); `water-rights.ts#fieldWaterBudgetView`, `#irrigationWindowAdvice`; `water-operations.ts#waterOpsAlerts`.
- **Evidence class**: source-verified.

## Notes

- `fieldDecisionProjection`'s `nextRejectionCode` comes from a 1 mm `checkIrrigationFeasibility` probe and is refined to `WATER_RIGHT_EXPIRED` for an expired held right (`land-water.md:39`) — source-verified in `observe-alerts.ts`.
- `WATER_REJECTION_SENTENCES` maps every feasibility code to a sentence; the burst sentence explicitly says “repair it before watering” but does not surface as an alert.
