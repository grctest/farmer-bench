# Stage 9 — Observation and alerts

## Scope

Verify scouting observations, `scout_field`, `buildObservation` and any threshold alert disclose current pressure, the economic threshold, the stage window and the next enabling tool; a hidden outbreak is agent friction.

## Verdict: Partially functional (source-verified)

## Evidence matrix

| Check | Source symbol | Evidence class | Result |
|---|---|---|---|
| Scouting publishes pressure + threshold | `field-work.ts#scout_field` (707) → `field-work-advisory.ts#pestEpidemiologyAdvice` (116) | source-verified | pass — `epidemiology` block has `profileId`, `pressureSource`, `actionThreshold`, `economicThreshold`, `degreeDayShare`, `leafWetnessHours`, `treatment.{treat, netBenefitCentsPerAcre}`, `advisoryOnly:true`, and `forecast` (or `forecastUnavailableReason`) |
| Scouting persists a treatment decision | `field-work.ts:934–955` | source-verified | pass — `scoutingHistory[].treatment = {treat, economicThreshold, currentPressure, profileId}` |
| Threshold alert in observation tail | `pests.ts#pestObservationAlerts` (749) → `observe-views.ts:7640` | source-verified | pass — above-threshold scouting read yields `pest:threshold:<field>:<profileId>` with `enablingTool:'spray_field'`, `severity` by pressure, and a `catalog`/`provisional_flat_proxy` crop-value disclosure |
| Next-day forecast alert | `observe-alerts.ts#pestForecastAlerts` (2445) | source-verified | pass — `pest:forecast:<field>:<profile>` with `enablingTool:'scout_field'` and `forecastBand` |
| Leaf-wetness disease alert | `observe-alerts.ts:1659` | source-verified | pass — `crop:infection:<field>` at `infectionPressure >= 0.5`, `enablingTool:'get_spray_stop_status'` |
| Crop-bound fungicide window (barley) | `pests.ts#CROP_SPRAY_WINDOWS.barley` (1365) + `cropSprayWindowAlert` (1421) → `observe-alerts.ts:1705` | source-verified | pass — alert names the, deadline and `enablingTool:'spray_field'` while inside the -7/+7 d flowering window at `actionPressure 0.16` |
| Crop-bound fungicide window (winter wheat) | `CROP_SPRAY_WINDOWS` has no `winter_wheat` key | source-verified | **finding F-02** — `cropSprayWindowAlert` returns `null` for wheat; no window/deadline alert |
| Desk pest read | `observe-alerts.ts:4605–4660` | source-verified | pass — `pestPressure` block with `profileId`, `pressure`, `economicThreshold`, `degreeDayShare`, `enablingTool:'scout_field'`, `basis:'advisory-projection'`, `settlementInput:false` |
| Incident advisory | `pests.ts#pestIncidentAdvisory` (217) → `observe.ts:6152` | source-verified | pass — observation-only, never a state member |
| `buildObservation` aggregates alerts | `observe.ts#buildObservation`; `observe-views.ts:7605–7660` fan-in | source-verified | pass — `pestObservationAlerts` + `pestForecastAlerts` are merged into the alert list, sorted and deduped by id |
| Enabling tool present on every alert | each alert carries `enablingTool` | source-verified | pass — `spray_field`, `scout_field`, `get_spray_stop_status` |
| Stage window disclosure for wheat | `epidemiology` includes `stageSusceptible` indirectly via the profile; the stage-window alert is missing | source-verified | partial — F-02 |

## Operational trace

- **Public tool/action + schema:** `scout_field` (`field_work`, phase `*`); read-only observation via `get_field_status`, `get_scouting_history`, `get_notices`, and the session observation.
- **Registration/availability:** scout_field available in every phase; observation is delivered via the session snapshot rather than a tool.
- **Handler:** `field-work.ts#scout_field`; alerts built by `pests.ts#pestObservationAlerts`, `observe-alerts.ts#cropAlerts`, `pestForecastAlerts`.
- **Engine mutation:** scouting writes `scoutingHistory` (max 12), stamps zone `lastScoutedDay` / `pestLevel` when zone-scoped.
- **Scheduler / Night:** `runTick` rebuilds the observation each tick; alerts are recomputed from persisted stand/scouting state.
- **Persisted state:** `field.scoutingHistory`, `field.cropStand.{infectionPressure,leafWetnessHours,predictedFloweringDay}`, `field.cropQuality.settledPestProfileId`.
- **Observation / alert:** all alerts above.
- **Ledger / NAV / scoring:** none (alerts are free reads).
- **Exact symbol:** `pests.ts#pestObservationAlerts`, `#cropSprayWindowAlert`, `#CROP_SPRAY_WINDOWS`, `field-work-advisory.ts#pestEpidemiologyAdvice`.
- **Evidence class:** `source-verified`.

## Assessment

The core outbreak is not hidden: the persisted `infectionPressure` produces `crop:infection` at ≥0.5, scouting publishes the profile + economic threshold, and `pest:threshold` carries `spray_field`. The friction is on winter wheat, where there is no crop-bound window deadline unlike barley.
