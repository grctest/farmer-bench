# Stage 2 - Alert sources

## Contract

Enumerate every `*Alerts` feed the observation pulls from
(`lat.md/tools.md#Observations`; `lat.md/engine-support.md#Zones and spatial
readers` for zone alerts).

## What works (source-verified)

`src/farmbench/engine/observe-views.ts#buildObservationTail` builds
`allAlerts` (lines 4386-4455) from:

- local feeds: active events and non-terminal work orders (4254-4340),
  review backlog (4341-4356), foreman-blocked orders (4357-4385);
- `zoneBriefingAlerts` (4389), `wildlifeAlerts`, `operationsLogAlerts`,
  `herdHealthAlerts`, `incidentAlerts`, `perennialBlockAlerts`,
  `perennialPaybackAlerts`, `securityAlerts`, `intercropAlerts`,
  `speciesChoreAlerts`, `imageryAlerts`, `advancedReproductionAlerts`,
  `landEnterpriseAlerts`, `sprayerHygieneAlerts`, `standingDutyAlerts`,
  `forageAlerts`, `consultationAlerts`, `manureAlerts`, `poultryAlerts`,
  `poultryNextActions`, `apiaryAlerts`, `predationAlerts`,
  `workWindowAlerts`, `greenhouseAlerts`, `waterOpsAlerts`, `shopAlerts`,
  `marketRhythmAlerts`, `harvestLogisticsAlerts`, `herdWorkAlerts`,
  `valueAddedAlerts`, `postharvestAlerts`, `weedManagementAlerts`,
  `pestObservationAlerts`, `pestForecastAlerts`, `soilAmendmentAlerts`,
  `automationAssetConditionAlerts`, the generator reserve alert,
  `enterpriseAlerts`, `communityAlerts`, `environmentalReadinessAlerts`
  (4390-4438).

Then `engine/observe.ts#buildObservation` appends `cashFlowAlerts`,
`domainObservationAlerts` (itself 11+ sub-feeds, `observe-alerts.ts:2788-2817`)
and `copperRiskAlerts` (3964-3972).

## What is broken or missing

- **A-02 (Medium):** the raw zone alert severity `critical` exists only on
  `ZoneAlert` (`zone-observability.ts:481`); `zoneBriefingAlerts` converts it
  to `high` before it enters the merged list
  (`realism/zone-observation.ts:45-50`). `AlertObservation.severity` is typed
  as `EventState['severity']` = `low | medium | high`
  (`engine/observe.ts:1699`; `state/record-state.ts:136`), so the merged list
  can never actually hold a `critical` alert.
- **A-03 (Medium):** after building the list, each alert's `enablingTool` is
  inferred from `typed.enablingTool ?? salesAlertEnablingTool(typed) ??
  typed.requires ?? /call ([a-z][a-z0-9_]*)/.exec(message)` with no registry
  validation (`observe-views.ts:4440-4451`). `cashFlowAlerts`,
  `domainObservationAlerts` and `copperRiskAlerts` are appended after that
  normalization (`observe.ts:3964-3972`).
- **A-04 (Medium):** `pestForecastAlerts(state, options.seed)` and
  `environmentalReadinessAlerts(state, todayWeather)` depend on the seed and
  weather (`observe-views.ts:4427,4437-4438`), which are undefined in the
  provider prompt path (`providers/prompt.ts:520`), so those feeds are computed
  from neutral inputs there.

## Evidence

| Claim | Source |
| --- | --- |
| Fan-in list | `observe-views.ts:4386-4455` |
| Appended feeds | `observe.ts:3964-3972`; `observe-alerts.ts:2788-2817` |
| Severity types | `zone-observability.ts:481`; `observe.ts:1699`; `record-state.ts:136` |
| Unvalidated tool inference | `observe-views.ts:4440-4451` |
| Seedless prompt | `providers/prompt.ts:520` |

Which feeds fire in a seeded year: **not re-probed**.
