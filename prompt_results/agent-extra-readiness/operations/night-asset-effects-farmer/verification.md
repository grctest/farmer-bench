# Verification - night-asset-effects farmer

## What was verified

- The single production caller of `runNightAutomations` (`src/farmbench/engine/scheduler/index.ts:2100-2107`) and its Night-only gate.
- The once-per-asset guard: `wornAssets` at `src/farmbench/engine/automation.ts:508`, `721-732`, `747-776`; wear at `185-219`.
- `applyAutomationEffect` dispatch for all nine kinds (`src/farmbench/engine/automation-effects.ts:567-612`).
- Power gate: `powerAvailable` (`src/farmbench/engine/power-system.ts:215-224`) and every automation check (`src/farmbench/engine/automation.ts:519`, `580`, `649`, `704`, `758`).
- Service gate: `assetForRule` condition filter (`src/farmbench/engine/automation-assets.ts:313-328`), service restore (`462-503`), annual maintenance (`401-459`).
- Profile consumers and the shared `ruleKind` values (`src/farmbench/engine/automation-profiles.ts:65-172`).
- Observability: `get_automation_status` (`src/farmbench/tools/registry/operations.ts:734-779`).

## What was not verified

- No 365-day run and no dispatcher probe (runtime not re-probed).
- No model provider invoked.
- Realized wear counts and return on automation capital are not measured.
- The power-outage negative probe was reasoned from source, not executed.

## Queries used

- `AUTOMATION_ASSET_PROFILES|applyAutomationEffect|useAutomationAsset|serviceAutomationAsset|powerAvailable|runNightAutomations|boundAssetIdsForRules|assetForRule` across `src/farmbench`.
- Direct reads of `automation.ts`, `automation-effects.ts`, `automation-assets.ts`, `automation-profiles.ts`, `power-system.ts` and the automation tool entries.

## Evidence summary

| Evidence class | Used |
|---|---|
| source-verified | All five findings and stage matrices. |
| committed-artifact | `README.md:3` baseline (background only). |
| runtime-probed | None. |
| historical | None. |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed.
