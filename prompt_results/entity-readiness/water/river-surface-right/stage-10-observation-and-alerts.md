# Stage 10 — Observation and alerts

Verdict: **Partially functional** — all required readouts and alerts exist, but the held surface right's drought-adjusted capacity is reported on the well curve (RS-03). **source-verified**.

## Persona

Seed `7`, ruleset `standard`, pivot farm, 365-day horizon. Runtime not re-probed.

## Evidence matrix

| Claim | Source symbol | Class | Verdict |
|---|---|---|---|
| `get_water_status` discloses rights, remaining litres, drought cut, winterisation, burst | `tools/registry/water.ts:113-314` | source-verified | pass |
| `fieldDecisionProjection` discloses source, flow, tariff, reliability, curtailment, expiry, next rejection | `observe-alerts.ts:3427-3894` | source-verified | pass (flow basis wrong — RS-03) |
| `buildObservation` includes field decision, alerts, deadlines, notices, opportunities | `observe.ts:4413`, `:3184-3190` | source-verified | pass |
| winterisation alert with enabling tool | `observe-alerts.ts:1285-1292` | source-verified | pass |
| `fieldWaterBudgetView` advisory reader is live | `observability.ts:635` | source-verified | pass |
| observed surface capacity uses surface drought cutoff | `water.ts:237`; `observe-alerts.ts:3812` | source-verified | **RS-03 open** |

## Complete trace

- **Exposed.** `get_water_status` (order 103, phase `*`), `get_field_status` (observability, order 1.5), `manage_water_ops action:status`, `get_drainage_status`, `get_observation` and `get_notices`.
- **Reachable.** All reads phase `*` or M/A/E with no prerequisites; `buildObservation` is rebuilt per round by the provider session (`lat.md/tools.md#Observations`).
- **Executed.** `get_water_status` publishes the whole `state.water`, both catalog sources with `availabilityFactor`/`capacityLpm`/`settledCostCentsPerMl`, `recommendedSourceId`, per-field `wellCapacityMmAtAcres`, `pumpedTodayMm`, `winterisation`, `burst`/`repairDeadline` and projected energy (`water.ts:190-310`). `fieldDecisionProjection` publishes `waterService` with `sourceId`, `kind`, `flowPerHour`, `tariffCentsPerUnit`, `reliabilityPct`, curtailment, status, `nextRejectionCode`+sentence, `expiresYearIndex`, drought severity, pivot uniformity, and `basis: 'advisory-projection'`, `settlementInput: false` (`observe-alerts.ts:3843-3882`).
- **Effective.** Read-only: no mutation. The observation is explicitly labelled advisory so it does not enter settlement; however the *number* it advertises is inconsistent with the live gate (RS-03). At severity 0.30 a 315 LPM design surface right is shown as ~291 LPM (well cut) while the gate delivers ~116 LPM (surface cut).
- **Observable and recoverable.** `WATER_REJECTION_SENTENCES` and `waterRejectionEnablingTool` cover burst, no-right, expired-right and capacity refusals (`observe-alerts.ts:3313-3340`); `recommendationBlocked` names `buy_water_right`; over-winterisation names `winterise_irrigation`; burst names `repair_burst_pipe`.
- **Settled and durable.** Observation is derived, never persisted; `buildObservation` keeps advisory ids disjoint from `settlementBasis.persistedIds` (`lat.md/tools.md`).
- **Repeatable and economical.** Deterministic derivation from the same state; bounded slice caps prevent payload blowups.

## Exact source symbols

`tools/registry/water.ts#waterToolEntries (status)` · `engine/observe-alerts.ts#fieldDecisionProjection/#WATER_REJECTION_SENTENCES/#waterRejectionEnablingTool` · `engine/observe.ts#buildObservation` · `engine/water-rights.ts#fieldWaterBudgetView/#waterPriorityAdvisory` · `tools/registry/observability.ts#getFieldStatus`.

## Gaps

RS-03 (High). RS-05 (Low) covers the unexposed `plannedMm`/`plannedAcres` arguments.
