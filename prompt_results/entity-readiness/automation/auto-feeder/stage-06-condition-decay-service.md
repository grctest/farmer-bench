# Stage 6 - Condition decay and service

**Verdict: Partially functional.** Decay, wear-out exclusion and alerts work; repair pricing multiplies the advertised annual upkeep (AF-M2) and the engine-level service function lacks the full-condition guard.

## Evidence matrix

| Gate | Result | Evidence class | Evidence |
|---|---|---|---|
| Wear per executed Night | Pass | source-verified | `src/farmbench/engine/automation-assets.ts#useAutomationAsset` (249-272): `conditionPct - 1`; called only when the effect did work (`src/farmbench/engine/automation.ts:188-222`) |
| Worn-out returns undefined | Pass | source-verified | `asset.conditionPct <= 0` -> undefined (259) |
| Worn asset stops executing | Pass | source-verified | `assetsForRuleKind` filters `conditionPct > 0` (349-358), used by `assetForRule` and `boundAssetIdsForRules` |
| Service restores to 100 | Pass | source-verified | `#serviceAutomationAsset` (530-571) sets `conditionPct: 100` (554) |
| Service cost | Pass, with defect | source-verified | cost = `annualMaintenanceCents` = 180,000 on every call (539-540); no proration or same-year guard in the engine |
| Full-condition refusal | Tool only | source-verified | `service_automation` refuses at 100% with `PRECONDITION_FAILED`/`NO_REPAIR_NEEDED` (`src/farmbench/tools/registry/operations.ts:758-764`); the engine function has no such guard |
| Service-due threshold | Pass | source-verified | `#AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10` (643), used by `automationServiceObservation` (668-708) |
| Alerts | Pass | source-verified | `#automationAssetConditionAlerts` (801-827) emits `AUTOMATION_ASSET_WORN_OUT` / `AUTOMATION_SERVICE_DUE` with `enablingTool: service_automation` |
| Annual maintenance | Pass | source-verified | `#chargeAutomationAnnualMaintenance` (469-527) posts utilities/cash once per asset-year via `lastMaintenanceYearIndex` (473-500) |

## Trace

Wear: Night effect -> `didWork` -> `useAutomationAsset` -> condition -1. At 0 the asset is invisible to `assetForRule`, so the rule becomes advisory and the asset pass reports `no_enabled_rule`; the condition alert remains. Service: tool guard -> `serviceAutomationAsset` -> equipment debit / cash credit -> condition 100. The annual charge is separate (day 1 Night).

## Defect

**AF-M2 (Medium).** Condition falls one point per working night, so a nightly feeder needs service roughly every 100 nights (~3.65 services/year) at 180,000 each, plus the 180,000 annual charge: ~837,000/year against the advertised 180,000/year. Fix: price the repair from condition restored (or fold one repair into the annual charge) and keep the annual stamp separate. Positive regression: two repairs in one year cost less than 2x the annual fee while the annual charge posts once. Negative: a 100% asset still refuses service; a worn asset serviced once returns to 100 and the year stamp still blocks a second annual charge.

**AF-L7 (Low).** Move the `NO_REPAIR_NEEDED` guard into `serviceAutomationAsset` so direct engine callers cannot pay 180,000 for no benefit.
