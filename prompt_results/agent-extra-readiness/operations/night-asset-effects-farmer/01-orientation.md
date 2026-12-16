# Stage 1 — Orientation

Question: does the agent see automation profiles, power status and service state before each night?

## What works

- **source-verified** `automationServiceObservation` (automation-assets.ts:620-700) reports each asset's `conditionPct`, `serviceDue`, `wornOut`, lowest condition and the service cost, and `automationAssetConditionAlerts` (:770-800) publishes alert ids with `enablingTool: 'service_automation'`.
- **source-verified** `AUTOMATION_ASSET_EFFECTS` and `automationRuleAssets()` (:708-752) publish each rule kind's asset kinds and effect class, and `tools/registry/operations.ts:865,890` surface them to the agent.
- **source-verified** power state is in `extendedSystems.power` (`gridUp`, `generatorKw`, fuel) and `powerAvailable`/`installedAutomationLoadKw` are read by the capacity and automation paths; outages are reported by `reportGridOutage`.
- **source-verified** `lastAutomationNight` records the previous Night's executions on the state (automation.ts:850-865).

## Gaps

- The observation does not publish the per-night wear that will be charged or the kW load versus backup capacity as a single readiness block.

## Fix

- Add `automationReadiness: { powerAvailable, loadKw, backupKw, perAssetWearNextNight, serviceDueIds }` to the observation.
