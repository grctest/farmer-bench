# Gate 6 — Observable and actionable

**Verdict: Pass.**

Each feedlot failure has an earliest observable readout that names the cause, the herd, the
deadline or the enabling tool before the loss is irreversible.

| Failure | Earliest observation | Enabling tool | Evidence |
|---|---|---|---|
| Ration gap | `feed_reserve_empty` in `careStatus` reasons; `reserveAlerts` feed coverage; `rationComplete` / `missingComponents` returned by feed; `herdRationProjection` on the herd detail view | `manage_livestock action:feed` | `source-verified` |
| Low feed / water reserve | `reserveAlerts` (default 3-day alert window, 5 kg/head/day feed, 30 L/head/day water) | `manage_livestock action=feed` / `water` | `source-verified` |
| Frozen trough | `waterQuality.frozenFraction` readout; `reserve:water-frozen:<herd>` alert with `enablingTool: 'manage_water'`; freeze notices in `herdDiscipline` | `manage_livestock action=water waterAction=thaw` | `source-verified` |
| Overstocking | `herdWelfare` issue `overstocked` (density > 0.85); `welfare.band`; `buildObservation` capacity | `manage_livestock action=sell` / `cull_livestock` to thin | `source-verified` |
| Pen condition / ammonia | `buildObservation` field `penConditionBand`, `ammoniaPpm`; predation alert when bedding < 60 | `manage_livestock action=remediate_pen` / `manage_predation action=hygiene` | `source-verified` |
| Heat exposure | `observe-alerts` feedlot heat-window alert: next 5 days forecast ≥ 35 °C, `severity: 'high'`, naming `manage_livestock action:microclimate` | `manage_livestock action=shelter` (and water) | `source-verified` |
| Cold / wet | `coldWetRisk` in `HerdDetailView`; `assessColdWetNewborn` notice; `winterBeddingShortfall` notice | `manage_livestock action=shelter` / `microclimate` | `source-verified` |
| BRD / disease | `HERD_INFECTION` notice on new infection; `HERD_PREVALENCE` notice on rising prevalence; `disease` in `HerdObservation`; `healthProgrammeCoverage` % | `manage_livestock action=treat`, `report_disease`, `call_vet` | `source-verified` |
| Overdue health task | `dueHealthTasks` from `HEALTH_TASKS`; `herdHealthAlerts` (severity `high` past 30 days overdue) | `run_herd_diagnostic` | `source-verified` |
| Withdrawal | `withdrawal` block on `HerdDetailView` with product and days remaining; sale rejection returns `withdrawalCause` and `withdrawalTicksRemaining` | wait / `manage_livestock action=inspect` | `source-verified` |
| Processor refusal | `processorDeliverySlots` / `manage_livestock action=processor_queue` shows slot capacity/overflow; `processorDeliveryAcceptance` returns named reasons | `send_to_processing`, `manage_livestock action=processor_queue` | `source-verified` |
| Missed pickup / dead-stock | dead-stock disposal countdown and sale-gate `DEADSTOCK_NOT_SALEABLE`; `processorPickupRisk` band on the herd observation | `manage_predation action=dispose` | `source-verified` |

## Limits

- The pen condition band only shows non-clean when `predation.beddingConditionPct < 80`
  (which needs the predation seam). Manure kilograms are exposed on the herd but there is no
  dedicated "manure overfull" alert tied to `manureKg` (F-03).
- `dueHealthTasks`/`healthProgrammeCoverage` are computed from programme records; a feedlot
  bought without a health programme reports no tasks and thus no alert (nothing to disclose,
  but also no default programme).
- `rateSale` / `liveHeadSaleGateBlock` refusal payloads publish `enablingTool`,
  `withdrawalTicksRemaining`, `withdrawalCause`, `blockedIds` — so the agent can resolve a
  refusal without guessing.
