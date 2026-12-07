# Verification - auto feeder

## Method

Source-first audit of the current tree. Verified in this session (`src/farmbench/engine/automation-assets.ts`, `automation.ts`, `automation-effects.ts`, `power-system.ts`, `src/farmbench/tools/registry/operations.ts`, `src/farmbench/engine/observe-views.ts`):

- `buyAutomationAsset` (line 146) with `SCALE_NOT_MET` (170), `RECORD_CAP_EXCEEDED` (173), `INSUFFICIENT_FUNDS` (176), `AUTO-ASSET-${sequence}` id (179-184), `installGenerator` (232).
- `useAutomationAsset` (246): condition -1, undefined at 0.
- `automationLoadKw` (278), `automationLoadWithinBackup` (289), `assetForRule` (313), `serviceAutomationAsset` (462), `AUTOMATION_SERVICE_DUE_CONDITION_PCT = 10` (575).
- `applyAutomationEffect` (567) dispatches `auto_feeder` -> `autoFeed` (76), which draws `AUTO_FEED_KG_PER_HEAD = 2` (40) kg/head from inventory and computes a delivery share.
- `runNightAutomations` (492): advisory path pushes `{applied:false, reason:'no_execution_seam'}` and `AUTOMATION_RULE_ADVISORY` with no state change; power gate returns `power_unavailable`.
- Labour hours saved/still required and a direct-labour upkeep cost are consumed (`automationLabourHoursForState`, `automation.ts`).
- `automationServiceObservation`, `automationAssetConditionAlerts`, `lowGeneratorReserveAlert` are called from live operation/observation paths.

## Not verified

- Any runtime execution or profitability (no probe): a fixed-seed 365-day run is needed to show the feeder's net effect on NAV and labour.
- Exact service interval arithmetic (condition 100 -> 0 over executed nights) and the 40-head scale computation were read as gates but not exercised.
- The session filesystem intermittently returned I/O errors; retries succeeded where results are cited.
