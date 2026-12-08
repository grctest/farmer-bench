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

## Enhancement pass

- Re-verified against current source: the single `runNightAutomations` caller (`src/farmbench/engine/scheduler/index.ts:2100-2107`), the `wornAssets` guard (`src/farmbench/engine/automation.ts:508,721-732,747-776`), wear-at-most-once (`automation.ts:185-219`; `automation-assets.ts:246-269`), `assetForRule`/`boundAssetIdsForRules` (`automation-assets.ts:313-353`), maintenance and service (`automation-assets.ts:401-503`), power/backup (`power-system.ts:155-162,215-224`), and profile consumers (`automation-profiles.ts:65-190`).
- Corrected: F15-2 Medium -> Low - the service/year-stamp split is documented at `automation-assets.ts:38-43`; the residual waste is the missing no-repair guard (NEW-01).
- New: NEW-01 - `service_automation` charges the full fee at 100% condition (`automation-assets.ts:462-503`; `tools/registry/operations.ts:707-731`).
- Could not be re-verified: realized wear counts, return on automation capital, and the power-outage negative probe - runtime not re-probed (seed 42, standard diversified farm, 365 days).
- Queries: `AUTOMATION_ASSET_PROFILES|applyAutomationEffect|useAutomationAsset|serviceAutomationAsset|powerAvailable|runNightAutomations|boundAssetIdsForRules|assetForRule|lastAutomationNight|installedAutomationLoadKw`.
- Evidence classes: source-verified for all enhanced claims; committed-artifact `README.md:3` (background only); runtime-probed none; historical none.

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days. Runtime not re-probed.
