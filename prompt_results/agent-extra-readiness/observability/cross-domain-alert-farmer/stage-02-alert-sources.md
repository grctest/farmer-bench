# Stage 2 — Alert sources

**Claim under test:** enumerate every `*Alerts` feed pulled into the observation.

**Source-verified.** `src/farmbench/engine/observe-views.ts#buildObservationTail` lines 2867–2915 spreads roughly 35 feeds: base `alerts`, `reviewBacklogAlert`, `foremanBlockedAlert`, `zoneAlerts` (`zoneBriefingAlerts`), `wildlifeAlerts`, `operationsLogAlerts`, `herdHealthAlerts`, `incidentAlerts`, `perennialBlockAlerts`, `perennialPaybackAlerts`, `securityAlerts`, `intercropAlerts`, `speciesChoreAlerts`, `imageryAlerts`, `advancedReproductionAlerts`, `landEnterpriseAlerts`, `lettersAlerts`, `sprayerHygieneAlerts`, `standingDutyAlerts`, `forageAlerts`, `consultationAlerts`, `manureAlerts`, `poultryAlerts`, `apiaryAlerts`, `predationAlerts`, `workWindowAlerts`, `greenhouseAlerts`, `waterOpsAlerts`, `shopAlerts`, `marketRhythmAlerts`, `harvestLogisticsAlerts`, `herdWorkAlerts`, `valueAddedAlerts`, `postharvestAlerts`, `weedManagementAlerts`, `pestObservationAlerts`, `soilAmendmentAlerts`, `automationAssetConditionAlerts`, `generatorReserveAlert`, `enterpriseAlerts`, `communityAlerts`, `environmentalReadinessAlerts`. Plus `cashFlowAlerts` appended in `buildObservation` at observe.ts lines 2655–2659. `lat.md/engine-support.md#Zones and spatial readers` names the zone reads specifically.

**Runtime-probed.** Day 1 produced 16 alerts; zone/pen/withdrawal feeds contributed 0 in standard (no zones/cohorts), consistent with the additive contract.

**Verdict:** PASS — feed list is exhaustive and all are spread into one array.
