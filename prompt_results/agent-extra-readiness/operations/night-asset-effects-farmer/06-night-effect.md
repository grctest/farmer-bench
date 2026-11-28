# Night effect

**Audit lens:** night asset effects farmer  
**Stage verdict:** Works  
**Evidence:** source-verified

## What the design promises

`lat.md/scheduler.md#Capital automation:73` lists feed, eggs, milking-clock, manure, ventilation, pivot, drying, camera and generator effects.

## What I checked against current source

- `applyAutomationEffect` (`automation-effects.ts:507`) is called by `executeAutomationAsset` (`automation.ts:127`) from `runNightAutomations` (source-verified).
- Effects mutate inventory/herd through existing seams; `AUTOMATION_SECURITY_MONITORED`/`AUTOMATION_GENERATOR_READY` are no-ops that no longer trigger wear (source-verified).
- The rule-bound execution set is derived from `state.automation.rules` (`automation-assets.ts#boundAssetIdsForRules`) (source-verified).

## Verdict

Works.

## Related findings

F1 (telemetry)
