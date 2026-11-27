# Stage 1: Orientation — body-condition-reserve-farmer

## Stage verdict

Partially functional (source-verified).

## Scope

`get_herd_status`, `get_observation` and `track_condition mode=start|stop` exposing condition, history, trend, reserve days, quality, freeze state, alerts and next actions.

## Evidence chain

| Layer | Current source | Evidence label |
|---|---|---|
| Registry | `track_condition` is a single `animal_care` entry with `action:'track_condition'`; `manage_livestock` is the livestock multi-action entry | source-verified |
| Status payload | `herdStatus` publishes `bodyConditionScore`, `bcsTrend(conditionScoreHistory)`, `conditionScoreFromHealth` and `reserveQualityReport` | source-verified |
| Reserve days | `reserveCoverageDaysForHerd` derives cover days from persisted feed/water and head | source-verified |
| Alerts | `reserveAlerts` and `nutritionShareAlerts` now name `manage_livestock`/`manage_water` | source-verified |
| Observation | `buildObservation` projects herd condition/reserve alerts with enabling tools | source-verified |
| Freeze | `waterFreezeFraction` is reflected in reserve coverage | source-verified |
| Ledger / NAV | Reads post nothing | source-verified |

## Positive path

An agent starts condition tracking, reads BCS plus trend and reserve days, and follows an alert naming the registered `manage_livestock` feed action.

## Negative / guard path

The prior phantom `feed_livestock` enabling tool is **closed**. Standard-detail status still lacks worst-tier/affected-head counts (**BC-02**).

## Exact source citations

- src/farmbench/tools/registry/animal-care.ts#track_condition
- src/farmbench/tools/livestock/livestock.ts#livestockToolEntries
- src/farmbench/tools/registry/foundation.ts#herdStatus
- src/farmbench/engine/livestock-reserves.ts#reserveAlerts#nutritionShareAlerts#reserveCoverageDaysForHerd#waterFreezeFraction

## Evidence labels

**source-verified** for all rows; prior report **historical**. No **runtime-probed** claim.

## Stage-specific findings

- **BC-02 (Medium):** standard status omits tier/head visibility.
