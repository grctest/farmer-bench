# Verification — robotic milker

## Method

Direct source reads. No `bun test`, `lat check`, full check chain, live model provider, or fixed-seed dispatcher probe (not authorized). **No claim is labelled `runtime-probed`.**

## Coverage

12 section-3 stages with evidence matrices and complete traces; see README index.

## Symbol presence

| Prompt symbol | Present | Location |
|---|---|---|
| `AUTOMATION_ASSET_KINDS`, `AUTOMATION_ASSET_PROFILES` | yes | `engine/automation-profiles.ts:13/:65` (re-exported `automation-assets.ts:19-20`) |
| `MAX_AUTOMATION_ASSETS`, `scaleFor`, `buyAutomationAsset`, `useAutomationAsset`, `serviceAutomationAsset`, `automationLoadKw`, `automationLoadWithinBackup`, `assetForRule` | yes | `engine/automation-assets.ts:49/:73/:142/:227/:444/:259/:270/:294` |
| `runNightAutomations` (default `'farmbench'`) | yes | `engine/automation.ts:374` |
| `applyAutomationEffect`, `autoMilking` | yes | `engine/automation-effects.ts:507/:215` |
| `AUTOMATION_RULE_KINDS` contains `set_milking` | **yes** | `state/advanced-systems-state.ts:376` — refutes brief claim |
| `powerAvailable`, `generatorUsable`, `advancePowerNight`, `lowGeneratorReserveAlert` | yes | `engine/power-system.ts:155/:124/:232/:605` |
| `missedMilkings` downstream consumer | yes | `engine/livestock-tick.ts:809/:821/:1397` |
| `automationServiceObservation` / `automationAssetConditionAlerts` "test-only" | **refuted** | live callers `operations.ts:954-955`, `observe-views.ts:2905` |
| `runTick`, `buildObservation`, `postLedgerEntry`, `assertStateInvariants` | yes | stage 12 matrix |

## Source-derived checks

- 18,000,000¢ capital + 900,000¢/yr service; labour charged nightly from 1.5 h still-required (`automation-profiles.ts:85`, `automation.ts:157-160`).
- 6 kW load from profile (`:83`), gated by `automationLoadWithinBackup`.
- `autoMilking` creates no inventory lot; milk authority is the gated collect path.

## Not established

- Dispatcher reachability/idempotency, fixed-seed profitability, runtime NAV durability, direct milk production by the asset (absent by design).

## Scope compliance

Only `prompt_results/entity-readiness/automation/robotic-milker/` was written; no source/test/config/`lat.md/` changes.
