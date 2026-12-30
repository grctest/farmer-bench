# 02 — Alert sources

**Question:** enumerate every `*Alerts` feed that the observation pulls from.

## What the design says

`lat.md/tools.md#Observations` describes the merged alert/notice/deadline slices
of `buildObservation`; `lat.md/engine-support.md#Zones and spatial readers`
describes `zoneBriefingAlerts` (which flattens `buildZoneAlerts` into briefing
alerts) and the wake helpers that read the zone feed.

## Fan-in source map (source-verified)

The observation pulls alerts from two sites:

1. `src/farmbench/engine/observe-views.ts:7597-7670` (`buildObservationTail`)
   concatenates the 44 direct sources below into `alertFanIn`, sorts, then
   calls `mergeAlertsById`.
2. `src/farmbench/engine/observe.ts:6549-6554` concatenates three more:
   `cashFlowAlerts` (critical `cash_flow:payable_wall`),
   `domainObservationAlerts(state, seed)` and `copperRiskAlerts(state)`,
   then re-merges and re-sorts.

`domainObservationAlerts` (`src/farmbench/engine/observe-alerts.ts:3418`) is
itself a nested fan-in of 12 feeds plus inline advice/power/blacklist/elevator/
forecast alerts.

### Direct sources in `observe-views.ts` (44)

| # | Source | File |
|---|---|---|
| 1 | active events + work-order alerts | `observe-views.ts:7467` (inline) |
| 2 | review-backlog alert | `observe-views.ts:7549` |
| 3 | foreman-blocked alert | `observe-views.ts:7585` |
| 4 | `zoneBriefingAlerts` (→ `buildZoneAlerts`) | `engine/realism/zone-observation.ts:53` |
| 5 | `wildlifeAlerts` | `engine/wildlife.ts:920` |
| 6 | `operationsLogAlerts` | `engine/operations-log.ts:348` |
| 7 | `herdHealthAlerts` | `engine/herd-health-programme.ts:497` |
| 8 | `incidentAlerts` | `engine/emergency-response.ts:818` |
| 9 | `perennialBlockAlerts` | `engine/perennial-blocks.ts:1872` |
| 10 | `perennialPaybackAlerts` | `engine/observe-alerts.ts:1343` |
| 11 | `beneficialExpiryAlerts` | `engine/observe-alerts.ts:1377` |
| 12 | `securityAlerts` | `engine/farm-security.ts:627` |
| 13 | `intercropAlerts` | `engine/intercropping.ts:507` |
| 14 | `speciesChoreAlerts` | `engine/species-husbandry.ts:669` |
| 15 | `imageryAlerts` | `engine/imagery.ts:364` |
| 16 | `advancedReproductionAlerts` | `engine/advanced-reproduction.ts:513` |
| 17 | `landEnterpriseAlerts` | `engine/land-enterprises.ts:688` |
| 18 | `sprayerHygieneAlerts` | `engine/sprayer-hygiene.ts:1011` |
| 19 | `standingDutyAlerts` | `observe-views.ts` |
| 20 | `forageAlerts` | `engine/forage.ts:1760` |
| 21 | `consultationAlerts` | `engine/consultation.ts:1605` |
| 22 | `manureAlerts` | `engine/manure-storage.ts:1162` |
| 23 | `poultryAlerts` | `engine/poultry.ts:934` |
| 24 | `poultryNextActions` | `engine/poultry.ts` |
| 25 | `apiaryAlerts` | `engine/bees.ts:943` |
| 26 | `predationAlerts` | `engine/predation.ts:1091` |
| 27 | `workWindowAlerts` | `engine/work-windows.ts:374` |
| 28 | `greenhouseAlerts` | `engine/greenhouse-climate.ts:806` |
| 29 | `waterOpsAlerts` | `engine/water-operations.ts:1138` |
| 30 | `shopAlerts` | `engine/shop.ts:486` |
| 31 | `marketRhythmAlerts` | `engine/market-rhythm.ts:355` |
| 32 | `harvestLogisticsAlerts` | `engine/harvest-logistics.ts:230` |
| 33 | `herdWorkAlerts` | `engine/herd-work.ts:856` |
| 34 | `valueAddedAlerts` | `engine/observe-alerts.ts:2540` |
| 35 | `postharvestAlerts` | `engine/observe-alerts.ts:2803` |
| 36 | `weedManagementAlerts` | `engine/observe-alerts.ts:2855` |
| 37 | `pestObservationAlerts` | `engine/pests.ts:749` |
| 38 | `pestForecastAlerts` | `engine/observe-alerts.ts:2445` |
| 39 | `soilAmendmentAlerts` (`amendmentAlerts`) | `engine/soil-amendments.ts:388` |
| 40 | `automationAssetConditionAlerts` | `engine/automation-assets.ts:844` |
| 41 | `generatorReserveAlert` | `observe-views.ts` |
| 42 | `enterpriseAlerts` | `engine/observe-alerts.ts:2139` |
| 43 | `communityAlerts` | `engine/community.ts:1831` |
| 44 | `environmentalReadinessAlerts` | `engine/observe-alerts.ts:1399` |

### Nested sources in `domainObservationAlerts` (12)

`haulOrderAlerts`, `reserveAlerts`, `farmPlanAlerts`, `contractorBookingAlerts`,
`tillBookingAlerts`, `stripTrialAlerts`, `fishOutletRefusalAlerts`,
`forageFeedSafetyAlerts`, `flowerCoolerAlerts`, `apiaryStorageAlerts`,
`storageAerationAlerts`, `deepCompactionCarryoverAlerts`
(`src/farmbench/engine/observe-alerts.ts:3418-3435`), plus inline
verification/advice/power/blacklist/elevator/forecast rows.

### Domain-gated late sources (source-verified)

`lat.md/state-model.md#Active domains` says livestock activates on a non-empty
herd, apiary/bees on colonies, machinery on machines, storage on structures,
manure on a filed MMP `initialFiledAt`, aquaculture on ponds. The alert feeds
for apiary (`apiaryAlerts`), aquaculture (`waterOpsAlerts`) and manure
(`manureAlerts`) are read on every observation; they yield rows only when the
domain's state exists, which is the "late-activating" seam.

## Dead published helper

`nutritionShareAlerts` (`src/farmbench/engine/livestock-reserves.ts:903`) is
exported but has **no live caller in `src/`** — the only reference is
`tests/unit/w2-nutrition.test.ts:254`. This is the one published
`*Alerts` helper with a zero live-caller chain (see findings F1).

## Status

- **Works** for the live fan-in: every feed listed above is called from
  `buildObservationTail` or `domainObservationAlerts`, and the two
  `*Alerts` helpers named by the prompt (`zoneBriefingAlerts`,
  `buildZoneAlerts`) are live.
- Evidence class: `source-verified` (caller chain) and `runtime-probed`
  (36 alerts returned from a seeded session).

