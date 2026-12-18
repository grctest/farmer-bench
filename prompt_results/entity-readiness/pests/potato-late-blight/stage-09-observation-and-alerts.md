# Stage 9 — Observation and alerts

**Result: fully functional.** Evidence class: **source-verified**. No runtime probe.

## Gate matrix

| Gate | Status | Basis |
|---|---|---|
| Exposed | Pass | `scout_field`, `get_field_status`, `get_observation`, `get_work_orders`, `get_inventory` are provider-visible phase-`*` reads; alerts in observation tail. |
| Reachable | Pass | No hidden prerequisite; `pestObservationAlerts` and `cropSprayWindowAlert` published in every observation build. |
| Executed | Pass | `observe-alerts.ts#1444` builds the potato window alert; `observe-views.ts#5077` spreads `pestObservationAlerts`. |
| Effective | Pass | Alerts disclose pressure, threshold, deadline and a registered enabling tool; `scout_field` persists the decision used by the spray gate. |
| Observable/recoverable | Pass | `SCOUT_REQUIRED`, stale read, resistance limit, forecast-unavailable reason, and enabling tools all disclosed. |
| Settled/durable | Pass | Observation is derived from persisted state; no advisory number posted to ledger. |
| Repeatable/economical | Pass | Stable alert ids (`pest:threshold:<field>:<profile>`, `crop:spray_window:<crop>:<field>`) prevent duplicates. |

## Evidence matrix

| Claim | Exact symbol / location | Evidence class |
|---|---|---|
| Scouting exposes profile and state-derived numbers | `field-work.ts#956–1025`: `disease`, `blightPressure`, `blightPressureSource`, `pestQuality`, `expectedLossPct`, `resistance`, `resistanceVisiblePressure`, `beneficialReleases`, `epidemiology` with `todayDegreeDays`, `leafWetnessHours`, `degreeDayShare`, `economicThreshold`, `treatment`, forecast | source-verified |
| Threshold alert with enabling tool | `pests.ts#pestObservationAlerts` (`:735–800`): `pest:threshold:<field>:<profile>`, message names `scout_field then spray_field`, `enablingTool:'spray_field'` (`:791–797`) | source-verified |
| Protectant window alert with deadline | `pests.ts#cropSprayWindowAlert` (`:1395–1457`): `crop:spray_window:potato:<field>`, `deadlineDay`, `windowStartDay`, `treatmentCostCentsPerAcre`, `advisory:false`, `enablingTool:'spray_field'` | source-verified |
| Alert is wired to observation | `observe-alerts.ts#1433–1451` builds `sprayWindowPressure = cropQuality.blightPressure ?? stand.infectionPressure` for potato and pushes the alert; `observe-views.ts#5077` spreads `pestObservationAlerts(state)` | source-verified |
| Field status discloses window | `observability.ts#868–888`: `blightProtectantWindow` with startDay, endDay, blightPressure, enablingTool, note | source-verified |
| Pest incident readout | `observe.ts#4412` publishes `pestIncidentAdvisory` derived from `pests.ts#pestIncidentAdvisory` (`:217`) / `#pestPressureIncidentView` (`:195`); observation-only seam, never a `FarmState` member | source-verified |
| Advisory basis labels | `observe.ts#ADVISORY_PROJECTION_BASIS`, `#FORECAST_BASIS`, `ADVISORY_PROJECTION_BASIS` with `settlementInput:false`; `observe-alerts.ts#pestProfileDisclosure` + `PROVISIONAL_PEST_LABEL` | source-verified |
| Enabling-tool integrity | `engine/enabling-tool-integrity.ts#validateRegisteredToolReference` checks hints against provider-visible names; `observe-alerts.ts#noticeEnablingTool` normalises | source-verified / committed-artifact |

## Complete trace

- **Public tool / action and schema:** read tools `get_observation` (`observe.ts#observeToolEntries`, order 0), `get_field_status` (order 1.5), `get_fields`, `get_work_orders`, `get_inventory`, all phase `*` with generated closed schemas restricted to ids/filters/paging; `scout_field` action with generated schema.
- **Registration and availability predicate:** single entries; `availableToolsForState` applies phase only; `isAgentAdmitted` filters placeholders.
- **Handler / engine mutation:** `scout_field.invoke` persists `scoutingHistory` and returns the epidemiology block; observation builders only read state.
- **Scheduler/Night caller:** `observe.ts#buildObservation` is the reporting slot in `tick.ts#CANONICAL_SYSTEM_ORDER` (`:42`); no mutation.
- **Persisted state / invariants:** alert ids stable and deduped; notice volume bounded by `MAX_OBSERVED_OPPORTUNITIES`/notice slice (`lat.md/tools.md#Observations`); `pestIncidentAdvisory` rebuilds a bounded accumulator from persisted scouting history.
- **Observation / alert:** this stage is the observation itself. Forecast unavailability is disclosed as `forecast_inputs_unavailable` or `horizon` (`field-work-advisory.ts#278–284`); forecast alerts say "scout_field before spraying" (`observe-alerts.ts#2208`).
- **Ledger / NAV settlement:** none; all numbers here are labelled observation/settlement-input or advisory. The `cropSprayWindowAlert.data.advisory:false` flag means the window data (pressure/cost/deadline) is state-derived, not that the alert posts cash.
- **Exact source symbols:** `pests.ts#pestObservationAlerts`, `#cropSprayWindowAlert`, `#CROP_SPRAY_WINDOWS`, `#pestIncidentAdvisory`; `observe-alerts.ts#1444`, `#2208`; `observe-views.ts#5077`; `observe.ts#buildObservation`, `#ADVISORY_PROJECTION_BASIS`; `field-work.ts#scout_field`; `observability.ts#getFieldStatus`.

## Resolved since prior audit

V-04 is resolved in the helper (`pestCropValueCentsPerAcre`) and in settlement reuse (`crop-completion-harvest.ts#1396`). `observe-views.ts#5077` still calls `pestObservationAlerts(state)` without the catalog, so the alert falls back to the flat 100,000¢/acre value; this is recorded as a residual caveat in `findings-and-fixes.md` and is **not** re-ranked as open per the prompt's instruction.

## Findings

None for this stage. PLB-01/PLB-03 affect the *numbers* displayed (advisory degree-day band, provisional flag), not the disclosure mechanism.
