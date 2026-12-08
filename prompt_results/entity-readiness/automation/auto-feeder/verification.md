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

## Enhancement pass

Re-verified in this pass (source-verified, no runtime probe; fixed setup if a probe were authorised: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days):

- Purchase gates and posting: `src/farmbench/engine/automation-assets.ts:146-239` - `ALREADY_INSTALLED` (168), `VALIDATION_ERROR` for a feeder without `linkedId` (154-156), `SCALE_NOT_MET` (169-170), `RECORD_CAP_EXCEEDED` (172-173), `INSUFFICIENT_FUNDS` (175-176), `AUTO-ASSET-<n>` (178-190), single equipment/cash posting (191-207), `installGenerator` only for the generator kind (231-236).
- Night path: `src/farmbench/engine/automation.ts:492-812`; advisory `no_execution_seam` + `AUTOMATION_RULE_ADVISORY` (688-703); power gate (704-719); wear only on real work (185-219); second asset pass and `no_enabled_rule` (745-783); scheduler caller `src/farmbench/engine/scheduler/index.ts:2100-2107`.
- Effect: `src/farmbench/engine/automation-effects.ts:76-152` (`AUTO_FEED_KG_PER_HEAD = 2` at 40).
- Condition/service/power: `automation-assets.ts:246-293,313-328,462-503,575`; `power-system.ts:132-152,215-224,342-415,776-799`.
- Observation: `src/farmbench/tools/registry/operations.ts:733-779`; `src/farmbench/engine/observe-views.ts:3391,3431`.
- Settlement seams: `src/farmbench/engine/scoring.ts:221-231,565-573,700-722`; `src/farmbench/engine/scheduler/capacity.ts:507-518`; correct feed-value proration contrast at `src/farmbench/engine/care.ts:654-684`.

Grep/read queries used: `runNightAutomations`, `automationLabourHoursForState`, `feedReserve`, `POWER_BUY_CENTS_PER_KWH`, `automationAssets`, plus direct reads of the files above.

Could not re-verify: runtime execution, profitability, and the 40-head purchase path end to end (no dispatcher probe authorised).

Evidence-class summary: every enhancement finding is source-verified; none is runtime-probed or committed-artifact.
