# Stage 2 — Alert sources

**Question:** enumerate every `*Alerts` feed the observation pulls from, and every alert-shaped surface that escapes it.

## The fan-in

`buildObservationTail` (`src/farmbench/engine/observe-views.ts:4896-5107`) builds `alertFanIn` from the sources below, then `mergeAlertsById` collapses it to `allAlerts` (line 5107). `buildObservation` (`src/farmbench/engine/observe.ts:4679-4687`) merges that with three more sources and sorts the result.

### Base sources (observe-views.ts)

| Feed | Owner symbol | Activation gate |
|---|---|---|
| active events | `activeEvents.map(...)` at `observe-views.ts:4905-4911` | any `EventState` active this tick |
| work orders | inline map at `observe-views.ts:4912-4981` | order `proposed`, `queued`, `paused_weather`, `paused_operator` or `paused_zone_blocked` |
| review backlog | `reviewBacklogAlert` at `observe-views.ts:4986-4997` | critical delegated tasks unreviewed |
| foreman-blocked orders | `foremanBlockedAlert` at `observe-views.ts:5022-5033` | queued spray/harvest under a foreman supervisor |
| zone/pen briefing | `zoneBriefingAlerts` (`src/farmbench/engine/realism/zone-observation.ts:45-69`) | zones, cohorts or withdrawal records present |
| generator reserve | `lowGeneratorReserveAlert` (`src/farmbench/engine/power-system.ts:805`) | power seam and low reserve |

### Domain feeds (all spread into `alertFanIn`, `observe-views.ts:5041-5089`)

| Feed | Owner symbol |
|---|---|
| `wildlifeAlerts` | `src/farmbench/engine/wildlife.ts:829` |
| `operationsLogAlerts` | `src/farmbench/engine/operations-log.ts:312` |
| `herdHealthAlerts` | `src/farmbench/engine/herd-health-programme.ts:467` |
| `incidentAlerts` | `src/farmbench/engine/emergency-response.ts:737` |
| `perennialBlockAlerts` | `src/farmbench/engine/perennial-blocks.ts:1648` |
| `perennialPaybackAlerts` | `src/farmbench/engine/observe-alerts.ts:1112` |
| `beneficialExpiryAlerts` | `src/farmbench/engine/observe-alerts.ts:1146` |
| `securityAlerts` | `src/farmbench/engine/farm-security.ts:580` |
| `intercropAlerts` | `src/farmbench/engine/intercropping.ts:510` |
| `speciesChoreAlerts` | `src/farmbench/engine/species-husbandry.ts:666` |
| `imageryAlerts` | `src/farmbench/engine/imagery.ts:364` |
| `advancedReproductionAlerts` | `src/farmbench/engine/advanced-reproduction.ts:485` |
| `landEnterpriseAlerts` | `src/farmbench/engine/land-enterprises.ts:657` |
| `sprayerHygieneAlerts` | `src/farmbench/engine/sprayer-hygiene.ts:927` |
| `standingDutyAlerts` | `src/farmbench/engine/workforce.ts:855` |
| `forageAlerts` | `src/farmbench/engine/forage.ts:1682` |
| `consultationAlerts` | `src/farmbench/engine/consultation.ts:1422` |
| `manureAlerts` | `src/farmbench/engine/manure-storage.ts:1169` |
| `poultryAlerts` | `src/farmbench/engine/poultry.ts:905` |
| `poultryNextActions` | `src/farmbench/engine/poultry.ts` (pure next-action list) |
| `apiaryAlerts` | `src/farmbench/engine/bees.ts:842` |
| `predationAlerts` | `src/farmbench/engine/predation.ts:1076` |
| `workWindowAlerts` | `src/farmbench/engine/work-windows.ts:374` |
| `greenhouseAlerts` | `src/farmbench/engine/greenhouse-climate.ts:706` |
| `waterOpsAlerts` | `src/farmbench/engine/water-operations.ts:1092` |
| `shopAlerts` | `src/farmbench/engine/shop.ts:469` |
| `marketRhythmAlerts` | `src/farmbench/engine/market-rhythm.ts:312` |
| `harvestLogisticsAlerts` | `src/farmbench/engine/harvest-logistics.ts:227` |
| `herdWorkAlerts` | `src/farmbench/engine/herd-work.ts:633` |
| `valueAddedAlerts` | `src/farmbench/engine/observe-alerts.ts:2229` |
| `postharvestAlerts` | `src/farmbench/engine/observe-alerts.ts:2458` |
| `weedManagementAlerts` | `src/farmbench/engine/observe-alerts.ts:2510` |
| `pestObservationAlerts` | `src/farmbench/engine/pests.ts:735` |
| `pestForecastAlerts` | `src/farmbench/engine/observe-alerts.ts:2134` |
| `soilAmendmentAlerts` | `src/farmbench/engine/soil-amendments.ts:395` |
| `automationAssetConditionAlerts` | `src/farmbench/engine/automation-assets.ts:766` |
| `enterpriseAlerts` | `src/farmbench/engine/observe-alerts.ts:1841` |
| `communityAlerts` | `src/farmbench/engine/community.ts:1740` |
| `environmentalReadinessAlerts` | `src/farmbench/engine/observe-alerts.ts:1168` |

### Additional sources merged in `buildObservation`

| Source | Owner symbol | Gate |
|---|---|---|
| cash-flow shortfall | `cashFlowAlerts` (`src/farmbench/engine/observe-views.ts:5311-5321`) | 14-day payables exceed cash |
| domain observation alerts | `domainObservationAlerts` (`src/farmbench/engine/observe-alerts.ts:3003-3302`) | composes `haulOrderAlerts`, `reserveAlerts`, `farmPlanAlerts`, `contractorBookingAlerts`, `tillBookingAlerts`, `stripTrialAlerts`, `fishOutletRefusalAlerts`, `forageFeedSafetyAlerts`, `flowerCoolerAlerts`, `apiaryStorageAlerts`, `deepCompactionCarryoverAlerts`, plus verification/advice/per-herd rows |
| copper risk | `copperRiskAlerts` (`src/farmbench/engine/observe.ts:3543-3577`) | sheep herd plus cattle mineral-mix in inventory |

Every one of these functions exists and is called; no fan-in name is a phantom.

## Severity reality across sources

A repo-wide search for the literal `'critical'` shows that **only zone/pen briefing alerts ever produce it** (`ZONE_STRESS_ALERT`, `PEN_HEALTH_ALERT`, `WITHDRAWAL_ACTIVE` in `src/farmbench/engine/zone-observability.ts:609,671,701,716`). Active events carry `EventState.severity`, whose declared type is `'low' | 'medium' | 'high'` (`src/farmbench/engine/state/record-state.ts:131`). Every other feed emits low/medium/high at most.

That matters for the lens: a "critical alert from a late-activating domain" can only be a zone/pen/withdrawal alert, which in turn can only appear once livestock detail or a herd exists.

## Sources that escape the fan-in: the v6 shadow channel

`v6ObservationViews` (`src/farmbench/engine/observe.ts:221-719`) builds alert-shaped records that are **not** merged into `alerts`:

- `rootHolding` from `rootHoldingAlerts` (`observe.ts:456-461`, `src/farmbench/engine/crop-quality.ts`),
- `clampOverrun` (`observe.ts:503-515`),
- `contractFallback` (`observe.ts:519-535`).

Each row carries `kind: 'alert'`, a `severity` and (sometimes) an `enablingTool`. The whole object is published as the top-level `v6` field (`observe.ts:4599`) and only a few members are mirrored elsewhere (`observe.ts:4264-4269`, `4602-4618`). They never pass through `mergeAlertsById`, `alertPriority`, the prompt's alert ranking or the enabling-tool front-loading in `visibleToolNames` (`src/farmbench/providers/prompt.ts:330-343`).

See F-04.

## Findings in this stage

- **F-03 (High):** `environmentalReadinessAlerts` derives frost/heat forecasts from the literal seed `'farmbench'` (`src/farmbench/engine/observe-alerts.ts:1570,1729,1758`) instead of the run seed available at `observe-views.ts:5089`.
- **F-04 (Medium):** alert-shaped rows in `Observation.v6` bypass the fan-in.
- **F-07 (Medium):** several feeds re-emit permanent informational rows every observation (`ZONE_COMPLETE`, `FLOWER_CUT_STATUS`, per-colony apiary rows), so the list grows with history instead of being a delta.

Docs: `lat.md/tools.md#Observations` (line 33) and `lat.md/engine-support.md#Zones and spatial readers` (lines 73-75). The engine-support doc describes `zoneBriefingAlerts` as flattening cause chains into briefing lines and `shouldWakeEarlyForAlerts` as interrupting sleep only for critical zone/pen alerts or an active withdrawal; both match the code.
