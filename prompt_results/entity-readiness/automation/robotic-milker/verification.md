# Verification - robotic milker

## Method

Source-first audit of the current tree. Verified in this session:

- `AUTOMATION_ASSET_PROFILES.robotic_milker` = 18,000,000c / 900,000c / 6 kW / 4 h saved / 1.5 h hands / min 40 head / dairy only / rule `set_milking` (`automation-profiles.ts`).
- `AUTOMATION_RULE_KINDS` now includes `set_milking` (`state/advanced-systems-state.ts:371-378`).
- `runNightAutomations` resolves the asset, checks power/backup, wear and executes once per asset per night; advisory and power paths change no state (`automation.ts`).
- `applyAutomationEffect` case `robotic_milker` -> `autoMilking`, which stamps `missedMilkings: 0`, `lastMilkDay`, `lastMilkYear` and mints no milk (`automation-effects.ts:262-294`).
- `missedMilkingFactor` = 15% cut per missed session (`dairy-operations.ts:167`).
- `buyAutomationAsset` gates, id, posting; `useAutomationAsset` wear; `serviceAutomationAsset`; `automationLoadKw`/`automationLoadWithinBackup`.
- Live observation callers in `operations.ts` and `observe-views.ts`.

## Not verified

- Any runtime execution or economic outcome (no probe).
- Automation asset resale.
- The session filesystem intermittently returned I/O errors; retries succeeded where results are cited.

## Enhancement pass

Re-verified source-only against the current tree (no runtime probe authorised; fixed setup if runtime is ever used: seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days).

Re-verified:
- Profile 18,000,000c / 900,000c / 6 kW / 4 h / 1.5 h / 40 head / dairy / `set_milking` (`automation-profiles.ts:79-90`).
- `set_milking` in `AUTOMATION_RULE_KINDS` (`advanced-systems-state.ts:371-378`).
- `autoMilking` stamp-only mutation (`automation-effects.ts:262-294`); `missedMilkingFactor` consumed at `livestock-tick.ts:1021-1033` and `livestock-tick-helpers.ts:525`.
- Wear 1/night (`automation-assets.ts:246-269`); observation callers live (`operations.ts:768-769`, `observe-views.ts:3431`); resale live (`operations.ts:685-696`, `automation-assets.ts:505-569`).

New issues:
- NEW-01: `executeAutomationAsset` passes `asset.linkedId` only (`automation.ts:194-199`); `autoMilking` scopes on `linkedId` (`automation-effects.ts:262-272`); `set_automation` requires `herdId` only for `auto_feeder` (`operations.ts:427-433`); `buyAutomationAsset` does not require a milker link (`automation-assets.ts:146-190`).
- NEW-02: `lastMilkDay` written without a milk lot (`automation-effects.ts:281-282`) feeds `daysUncollected` at milk sale (`registry-livestock-sales.ts:1132-1147`) into `milkSpoilageShare` (`dairy-operations.ts:579-595`).

Grep/read queries used: `missedMilkingFactor|missedMilkings`, `lastMilkDay`, `pivotUniformityPct` (cross-check), `automationAssets`, `sellAutomationAsset`, `set_automation|AUTOMATION_RULE_KINDS`, `assetForRule`, `useAutomationAsset`.

Stage documents edited: stage-09 (verdict Partially functional -> Fully functional, resale live), stage-04 (scope and spoilage notes appended).

Evidence-class summary: all enhanced claims source-verified; no runtime probe; no committed artifact used.
