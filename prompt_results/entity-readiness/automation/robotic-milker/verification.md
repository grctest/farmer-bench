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
