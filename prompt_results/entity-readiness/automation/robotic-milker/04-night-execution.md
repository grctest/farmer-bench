# Stage 4 — Night execution and the advisory trap

**Verdict: Partially functional.** The Night loop executes a bound, serviced, powered milker and honestly records an advisory when it cannot. The advisory path is not counted as a working loop. The effect-level defects are in stage 5.

## Caller and clock

`src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` runs `runNightAutomations(state, completedClock, seed)` only when `completedClock.phase === 'night'`. Because `runTick` passes the *pre-advance* clock as `completedClock`, the pass runs once per day on the night→morning transition. `runNightAutomations` defaults `seed` to `'farmbench'` when the scheduler has no seed (`automation.ts#runNightAutomations` signature).

## Rule execution trace

For each enabled rule (`automation.ts#runNightAutomations`):

| Situation | Execution record | State effect |
|---|---|---|
| `rule.kind === 'irrigation_timer'` | separate branch, out of scope except that it shows the loop shape | proposes `irrigate_run` work orders |
| `assetForRule(next, kind, herdId ?? fieldId, assetId)` is `undefined` | `applied: false, reason: 'no_execution_seam'` | appends one `AUTOMATION_RULE_ADVISORY` notice naming either the ambiguous serviced assets or that none exists, with `buy_automation`/`set_automation` in the message. No herd, cash or inventory change. |
| Asset exists but `!powerAvailable(next) \|\| !automationLoadWithinBackup(next)` | `applied: false, reason: 'power_unavailable'` | appends a `POWER_UNAVAILABLE` notice; no wear, no effect |
| Asset already executed this Night under another rule | `applied: false, reason: 'asset_already_executed_tonight:<id>'` | none |
| Otherwise | `executeAutomationAsset` → `applyAutomationEffect` → notes → wear only if `didWork` | the asset effect runs once per asset per Night (`wornAssets` set) |

After the rule loop, a second pass over installed assets records `no_enabled_rule` for assets no enabled rule binds and `power_unavailable` for bound assets without power; an asset that already ran is skipped. This is what makes the rule layer authoritative rather than “capital assets run continuously”.

## The advisory trap

An advisory rule is recorded as `applied: false` and changes only the notice list. `projectAutomationView` reports the last execution and `automationRuleAssets()` reports the engine's real rule/asset pairs, so an advisory-only rule is not presented as a working loop. The audit does **not** count it as one.

## Control Night

For a state with no automation rules or assets, no power seam, no drainage, waste or infrastructure state, `runNightAutomations` returns the input object unchanged: `chargeAutomationAnnualMaintenance` and `chargeAutomationLabourNight` early-return, the rule and asset loops are empty, `advancePowerNight` returns the state when `power` is undefined, and `lastAutomationNight` is not written because `executions` is empty. In the full opening state other Night systems (infrastructure and livestock) still mutate their own state, so a whole-state “unchanged” claim belongs to the automation seam, not to the whole farm.

## Evidence matrix

| Claim | Class | Exact source |
|---|---|---|
| Night pass runs once per day from the scheduler system | source-verified | `scheduler/index.ts#createSchedulerSystem`; `tick.ts#runTick` |
| No serviced asset → `no_execution_seam` + advisory notice | source-verified | `automation.ts#runNightAutomations` |
| Power-unavailable path does not wear or apply the effect | source-verified | same |
| One execution per asset per Night | source-verified | same (`wornAssets`) |
| Unbound assets record `no_enabled_rule` | source-verified | `automation-assets.ts#boundAssetIdsForRules`; `automation.ts#runNightAutomations` |
| Advisory is not a success | source-verified | `applied: false` in the execution log |

## Findings

None at this stage. RM-06 (binding schema) is a stage-3 defect; RM-05/RM-08 are stage-5/8 effects.
