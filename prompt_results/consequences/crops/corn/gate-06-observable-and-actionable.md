# Gate 6 — Observable and actionable

Re-verified 2026-12-29 against current source (unchanged since the 2026-12-28 prior audit).

Verdict: **Partially functional.** Corn-specific alerts and field reads expose
most causes with ids, severity and enabling tools before irreversible loss
(crust, frost, shatter, heat, infection, storage heating/aeration, wet-holding
limit). Two coverage gaps: planting-window deadlines are only in
`get_upcoming_obligations` (not in `buildObservation`/`get_field_status`), and
unharvested corn has no rollover alert (F1). `get_field_status` also omits a
direct `shatterPct`/`daysPastMaturity` field (only the alert carries the number).

Run identity: seed `1`, ruleset `standard`, canonical `standard` opening, full
observability, herd detail, baseline perturbation, standard difficulty,
pragmatist stance, 365-day horizon. Evidence class `source-verified`.

## Trace tuple

| Field | Live evidence |
|---|---|
| Public tool/action and schema | `get_field_status`; `get_observation`; `get_upcoming_obligations`; `get_crop_guide`; `get_replant_advice`; `get_corn_mrtn_n_rate_band`; `manage_storage` (read actions); `get_storage_status`; `get_weather_forecast`. |
| Registration / availability | `observeToolEntries` (order 0 etc.), `observabilityToolEntries`, `storageToolEntries`; all `'*'` except `manage_storage` `M/A/E`. |
| Handler | `observability.ts#get_field_status` handler; `observeToolEntries`; `registry/finance.ts#get_upcoming_obligations`; `registry/storage.ts#manage_storage`. |
| Engine mutation | Read-only; no mutation is claimed from these tools. `observe-alerts.ts` builds alerts; `observe.ts#buildObservation` merges `allAlerts` and `deadlines`. |
| Scheduler / Night caller | `buildObservation` is rebuilt per round; `runTick`'s observation system and provider prompt rebuild. |
| Persisted state | Read state: `cropStand`, `fieldHistory`, `soil`, `inventory`, `storageStructureId`, `wetHoldingHours`, `notices`. |
| Observation / alert | See table below. Every issuing notice uses a stable id and `noticeEnablingTool` is validated by `enabling-tool-integrity.ts`. |
| Recovery action | Alert messages name `harvest_field`, `spray_field`, `get_spray_stop_status`, `manage_storage`, `get_replant_advice`, `plant_field`, `get_field_microclimate`, `end_day`, `install_tile`, `manage_work_windows`. |
| Buyer / disposal gate | Use of the observation is read-only; sale gate is separate (`effectiveGradeForLot`). |
| Ledger / NAV settlement | None (observations are advisory; `settlementBasis` separates projections from persisted settlement inputs). |
| Exact source symbol | `src/farmbench/engine/observe.ts#buildObservation`; `src/farmbench/engine/observe-alerts.ts#cropAlerts` (via `fieldAlerts`), `#noticeEnablingTool`; `src/farmbench/tools/registry/observability.ts#get_field_status`; `src/farmbench/tools/work-order-planning.ts#plantingWindowDeadlines`, `#deadlineObservation`; `src/farmbench/tools/registry/finance.ts` (`get_upcoming_obligations`). |
| Evidence class | `source-verified`. |

## Observation/actionability map

| Failure | Earliest signal | Cause/severity/ids/deadline/enabling tool | Evidence |
|---|---|---|---|
| Wet seedbed/crusting | `crop:crust` alert when `crustLossPct ≥ 10`, plus `plant_field` cold-seedbed warning | message names field and percent; `get_replant_advice`; `get_field_status` projects `crustLossPct` and `emergedPlantsPerAcre` | `observe-alerts.ts`; `observability.ts` |
| Frost damage | `crop:frost:<field>` alert when `frostDamagePct`; `plant_field` frost gate warning | `get_field_microclimate`; `get_field_status` exposes `frostDamagePct` and `frostEscape` | `observe-alerts.ts`; `observe-views.ts` |
| Frost/heat kill | `stage:'failed'` + `deathCause`; `get_replant_advice` returns `replantRecommended` and `replantFeasible`; `plant_field` returns `REPLANT_REQUIRED` when not asking to replant | `plant_field`/`terminate_crop` | `registry-work-order-planting.ts` `REPLANT_REQUIRED`; `observability.ts#get_replant_advice` |
| Flowering heat | `crop:flowering_heat:<field>` alert; `floweringHotDays`, `floweringHeatFactor`, `predictedFloweringDay`; remedy `irrigate_field` or next-season timing | `get_field_status`; `irrigate_field` | `observe-alerts.ts` lines ~1615–1640 |
| Drought/water stress | `get_field_status` / `buildObservation` publish `waterStressKyDiagnostics` (`ky`, `kyStageFallback`) and `etWaterQualityCounterfactual` (rainfed vs irrigated) | `irrigate_field` | `agronomy.ts#waterStressKyDiagnostics`; `observe.ts`; `observability.ts` |
| Disease/insect pressure | `crop:infection:<field>` when `infectionPressure ≥ 0.5`; `crop:spray_window` for a label-compliant window; `get_spray_stop_status` | `spray_field`; `scout_field` | `observe-alerts.ts` lines ~1669–1730 |
| Standing shatter | `crop:standing_shatter:<field>` when mature and `shatterPct ≥ 5`; severity high at ≥15 | `harvest_field` | `observe-alerts.ts` lines ~1642–1664 |
| Never harvest (past Nov 10) | Same standing-shatter alert; **no** catalog-window/horizon alert and **no** unharvested rollover alert for corn | `harvest_field` | `observe-alerts.ts`; `field-history.ts#UNHARVESTED_HISTORY_MARKERS` |
| Wet bin / heating | `storage:aeration:<lot>` when moisture > equilibrium; `NOTICE-SILO-HEATING-*`; `NOTICE-WET-LIMIT-*` | `manage_storage` (aerate, dry, dry_batch, move) | `observe.ts` / `market-system.ts`; `drying.ts` risk readout |
| Planting-window deadline | `get_upcoming_obligations.planningDeadlines` (only when the field has zone cropId/history); no `buildObservation` deadline; no opening fallow deadline | `plant_field`, `get_replant_advice` | `work-order-planning.ts#plantingWindowDeadlines`; `registry/finance.ts` line ~1232 |

## Enabling-tool integrity

`observe-alerts.ts#noticeEnablingTool` / `enabling-tool-integrity.ts` validate
references against registered tools before emission; unknown references are
filtered. The alert strings above use registered names. `get_field_status`'s
`enablingTool` / hints are likewise from the registry. This was not re-probed but
all referenced ids resolve in `TOOL_REGISTRY` (verified by identifier search).

## Coverage gaps

1. **No observation-only planting deadline in the round view.** `plantingWindowDeadlines`
   is called only from `get_upcoming_obligations` (`registry/finance.ts`), and
   `buildObservation` never merges it; an agent that does not call that finance
   tool sees no corn planting deadline or late-tier warning in its per-round
   observation. `outsideCatalogWindowWarning` only appears as a tool response
   warning when `plant_field` is already called.
2. **Unharvested corn rollover is invisible.** `observe-alerts.ts` has the
   carry-over branch only for `unharvested_pumpkin` / `unharvested_dry_bean`,
   and `UNHARVESTED_HISTORY_MARKERS` omits `corn`/`corn_early`, so the day-365
   scenario has no carryover notice for corn.
3. **Direct shatter field is absent from `get_field_status`.** The alert gives
   the percent and `harvest_field`, but the field readout itself does not return
   `shatterPct`/`daysPastMaturity`; an agent must read the alert text or infer
   from `frostEscape`/stage.
4. **No corn harvest-window alert.** `outsideCatalogWindowWarning` fires only on
   the `harvest_field` call, not before Nov 10; the only live loss signal is
   shatter ≥5%, which is after the first few days of delay.
