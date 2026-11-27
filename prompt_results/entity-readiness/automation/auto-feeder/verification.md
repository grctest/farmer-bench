# Verification — auto feeder

## Method

Direct source reads. No `bun test`, `lat check`, full check chain, live model provider, or fixed-seed dispatcher probe (not authorized). **No claim is labelled `runtime-probed`.**

## Coverage

12 section-3 stages with evidence matrices and complete traces; see README index.

## Symbol presence

| Prompt symbol | Present | Location |
|---|---|---|
| `AUTOMATION_ASSET_KINDS`, `AUTOMATION_ASSET_PROFILES` | yes | `engine/automation-profiles.ts:13/:65` (re-exported `automation-assets.ts:19-20`) |
| `MAX_AUTOMATION_ASSETS`, `scaleFor`, `buyAutomationAsset`, `useAutomationAsset`, `serviceAutomationAsset`, `automationLoadKw`, `automationLoadWithinBackup`, `assetForRule` | yes | `engine/automation-assets.ts:49/:73/:142/:227/:444/:259/:270/:294` |
| `AUTOMATION_SERVICE_DUE_CONDITION_PCT` | yes | `automation-assets.ts:488` |
| `runNightAutomations` (default seed `'farmbench'`) | yes | `engine/automation.ts:374-378` |
| `applyAutomationEffect`, `AUTO_FEED_KG_PER_HEAD=2` | yes | `engine/automation-effects.ts:507/:36` |
| `powerAvailable`, `generatorUsable`, `advancePowerNight`, `lowGeneratorReserveAlert` | yes | `engine/power-system.ts:155/:124/:232/:605` |
| `buyAutomationAsset` tool | yes | `tools/registry/operations.ts:848` |
| `automationServiceObservation` / `automationAssetConditionAlerts` "test-only" | **refuted** | live callers `operations.ts:954-955`, `observe-views.ts:2905` |
| `runTick`, `buildObservation`, `postLedgerEntry`, `assertStateInvariants` | yes | stage 12 matrix |

## Source-derived arithmetic

- Capital 2,500,000¢ + service 180,000¢/yr; labour charged nightly from `labourHoursStillRequiredPerDay=0.5` (`automation-profiles.ts:74`, `automation.ts:157-160`).
- `auto_feeder` effect: 2 kg/head × head, drawn from `cattle-grain/hay/silage/soy-meal` lots and mirrored into `feedReserveKg`.

## Not established

- Dispatcher reachability/idempotency, fixed-seed profitability, runtime NAV durability.

## Scope compliance

Only `prompt_results/entity-readiness/automation/auto-feeder/` was written; no source/test/config/`lat.md/` changes.
