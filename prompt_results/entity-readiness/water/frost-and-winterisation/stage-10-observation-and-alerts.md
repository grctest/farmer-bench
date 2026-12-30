# Stage 10 — Observation and alerts

## Scope

`get_water_status`, `irrigationWindowAdvice`, `fieldWaterBudgetView`,
`buildObservation` and the winterisation/burst alerts must disclose the right's
limit, remaining litres, drought cut, due winterisation and the next enabling
tool; hidden scarcity is a finding.

## Trace

| Surface | Location | Discloses |
|---|---|---|
| `get_water_status` | `tools/registry/water.ts:118` | raw `water` (rights/wells/events), `rights[].remainingLitres`, `droughtOutletAdvisory`, `recommendedSourceId`, `requiredMl`, `sources[]` (drought severity, availability, reliable flow, capacity, cost), per-field `windowAdvice`, `winterisation`, `burst`, `burstUntilDay`, `repairDeadline`, `wellCapacityMmAtAcres`, `pumpedTodayMm`, projected energy |
| `get_winterisation_status` | `tools/registry/infrastructure.ts:629` | `deadlineDay`, `burstRepairCostCents`, per-field `winterised`, `overdue`, `dueDay`, `daysUntil`, `winterisedDay`, `burstActive`, `burstUntilDay`, `enablingTool` |
| `get_field_status` | `tools/registry/observability.ts:670` | `fieldWaterBudget` (`fieldWaterBudgetView`), plus `burstUntilDay` / `burstRepairDaysRemaining` / `burstRepairEnablingTool` |
| `buildObservation` | `engine/observe.ts:5509` (tail via `observe-views.ts:7459`) | `waterOpsAlerts`, `observation.winterisation` block (`deadlineDay`, `dueCount`, `burstCostEstimateCents`, forecast), and per-field `waterService` (`observe-alerts.ts:4279`) with `annualLimitMl`, `usedMl`, `remainingMl`, `nextRejectionCode` + sentence + enabling tool |
| Winterisation alert | `engine/observe-alerts.ts:1516-1555` | gated on `hasIrrigationSystem`; fires within 14 days of day 280; severity high when overdue; quotes 65,000¢ / 21 days; `enablingTool: winterise_irrigation`; `basis: persisted-state` |
| Frost alert | `waterOpsAlerts` | unresolved due arms → `manage_water_ops action:frost` |
| Winterisation forecast block | `observe-views.ts:4230` | `basis: FORECAST_ADVISORY_BASIS`, `settlementInput: false` |

## Defects

- **FW05-02 (Medium):** no burst alert in `waterOpsAlerts` or `observe-alerts.ts`.
  A live burst is discoverable only by polling status tools; `buildObservation`'s
  alert list never names `repair_burst_pipe`.
- **FW05-03 (Low):** `observation.winterisation.dueCount` counts every overdue
  field, including dryland fields with no irrigation system (unlike the alert,
  which is gated on `hasIrrigationSystem`).
- **FW05-05 (Low):** the 21-day repair window appears only as alert copy, not as a
  numeric field on the status payload.
- **FW05-01 (Medium):** `get_water_status` and `fieldWaterBudgetView` read
  persisted `usedMl` without the year rollover normalization, so remaining litres
  read stale on day 1 of a new season.

## Evidence matrix

| Gate | Evidence | Result |
|---|---|---|
| Right limit / remaining / drought cut visible | `get_water_status`, `waterService` | pass |
| Window advice visible | `irrigationWindowAdvice` on status + observation | pass |
| `fieldWaterBudgetView` exposed | `get_field_status` | pass |
| Due winterisation visible | `get_winterisation_status`, alert, observation | pass |
| Burst visible | status tools + field status | pass (no alert → FW05-02) |
| Next enabling tool named | `enablingTool` on status rows / alerts | pass |
| No hidden scarcity | candidate sources and availability published | pass |

## Status

Evidence class: `source-verified`. Outcome: **partially functional** — one Medium
(no burst alert) and one Low (dueCount) agent-friction defect.

