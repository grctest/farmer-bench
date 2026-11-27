# Verification record — Generator auto-transfer (`generator_auto_transfer`)

## What was actually done

- Read the design docs named by the prompt (non-test `lat.md/*.md`, root `README.md`, `CHANGELOG.md`) and the cited `src/farmbench/engine/*`, `src/farmbench/tools/registry/*`, `src/farmbench/runner/tool-validation.ts` files directly.
- Traced every named symbol to a live caller where one exists; stale or absent symbols were recorded as findings.
- **No runtime probe was executed.** No `bun test`, full check chain, live model provider or fixed-seed dispatcher run. All conclusions are source-verified or explicitly marked not verifiable.

## Persona / seed record

Seed 1 (recorded, not probed), standard ruleset, opening scenario: standby switch with a seeded grid outage, opening day 1, 365-day horizon; horizon 365 days. `runNightAutomations` uses default seed `'farmbench'` in source. This scenario is recorded for reproducibility, not claimed as a probe.

## Evidence class inventory

| Claim category | Class | Note |
|---|---|---|
| Profile/scale/purchase gates | source-verified | `automation-profiles.ts`, `automation-assets.ts` |
| Night execution & advisory trap | source-verified | `automation.ts` |
| Effect mutation | source-verified | `automation-effects.ts` |
| Power & fuel | source-verified | `power-system.ts` |
| Tool registration/schema | source-verified | `operations.ts`, `registry.ts`, `tool-validation.ts` |
| NAV & invariants | source-verified | `scoring.ts`, `invariants-extra.ts` |
| Alert callers | source-verified (test-only suspicion refuted) | `operations.ts` |
| 365-day profitability / second season | not probed | no runtime evidence |

## Source symbols checked

`AUTOMATION_ASSET_KINDS`, `AUTOMATION_ASSET_PROFILES`, `AUTOMATION_POWER_KW`, `MAX_AUTOMATION_ASSETS`, `scaleFor`, `scaleForAsset`, `buyAutomationAsset`, `useAutomationAsset`, `serviceAutomationAsset`, `automationLoadKw`, `automationLoadWithinBackup`, `installedSecurityCameras`, `assetForRule`, `boundAssetIdsForRules`, `automationLabourHoursForState`, `chargeAutomationAnnualMaintenance`, `automationServiceObservation`, `automationAssetConditionAlerts`, `AUTOMATION_SERVICE_DUE_CONDITION_PCT`, `runNightAutomations`, `NO_OP_EFFECT_CODES`, `executeAutomationAsset`, `chargeAutomationLabourNight`, `applyAutomationEffect`, asset effect function, `powerAvailable`, `generatorUsable`, `installGenerator`, `advancePowerNight`, `reportGridOutage`, `lowGeneratorReserveAlert`, `operationsToolEntries`, `exportToolSchemas`, `toolViewFor`, `validateToolArgs`, `automationCapitalCents`, `assertLeverageState`, `runTick`.

## Limitations

A source-only audit can establish a defect or an impossibility but cannot establish that a dispatcher path succeeds. No claim in these documents should be read as a runtime success report.
