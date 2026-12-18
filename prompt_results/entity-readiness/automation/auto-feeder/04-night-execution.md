# Stage 4: Night execution and the advisory trap

**Stage verdict: Fully functional** — evidence class **source-verified** (no runtime probe was performed).

The Night loop executes a bound `auto_feeder` only when a serviced, powered asset exists; a rule without an asset records `no_execution_seam` and an advisory notice without changing farm state beyond the notice and the Night execution log.

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | Night is a normal phase tick; no tool call is needed to run the loop. The Evening prompt names `set_automation` as an Evening-committable rule tool (`lat.md/scheduler.md` line 80). |
| Reachable | PASS | `createSchedulerSystem` calls `runNightAutomations` whenever `completedClock.phase === 'night'` (scheduler/index.ts lines 2307–2314). |
| Executed | PASS | Rule loop: `assetForRule` → power gate → `executeAutomationAsset` → `applyAutomationEffect`; second loop runs bound assets that no rule already executed (automation.ts lines 743–845). |
| Effective | PASS | The `auto_feeder` branch of `applyAutomationEffect` moves real inventory into the herd reserve (stage 5). |
| Observable and recoverable | PASS | Executions are recorded in `extendedSystems.lastAutomationNight` (862–874), surfaced by `get_power_status.lastNightExecutions` and the automation desk; `get_automation_status` shows the rules but not the executions (AF-L2). |
| Settled and durable | PASS | `lastAutomationNight` is invariant-checked (`invariants-extra.ts` lines 2912–2951) and persisted with extended systems. |
| Repeatable and economical | PASS (mechanics) | Once-per-asset-per-night is enforced by `wornAssets`; a second rule on the same asset logs `asset_already_executed_tonight:<id>` instead of re-running. |

## Trace

`src/farmbench/engine/automation.ts#runNightAutomations(state, clock, seed = 'farmbench', containment?)` (lines 547–876):

1. Pre-passes: `advanceInfrastructureNight`, `advanceDrainageNight`, `advanceWasteInspectionNight`, `chargeAutomationAnnualMaintenance`, `chargeAutomationLabourNight` (556–560). See stage 6 for the two automation charges.
2. Rules snapshot from the input state (561); `executions` array (562); `wornAssets` set (563).
3. For each enabled rule:
   - `irrigation_timer` gets its own work-order branch (566–739), outside this entity's scope except that it also wears the controller through `executeAutomationAsset`.
   - Other kinds resolve `asset = assetForRule(next, rule.kind, rule.herdId ?? rule.fieldId, rule.assetId)` (743–748).
   - No asset: push `{ applied: false, reason: 'no_execution_seam' }`, append `AUTOMATION_RULE_ADVISORY` (749–767), continue. No inventory, herd, cash or condition change.
   - No power or load beyond backup: push `{ applied: false, reason: 'power_unavailable' }`, append `POWER_UNAVAILABLE` (768–783), continue.
   - Already worn/executed this Night: `asset_already_executed_tonight:<id>` (785–793).
   - Otherwise `executeAutomationAsset(next, asset, clock, seed)`; the result's `applied` is `outcome.didWork` (794–802).
4. Second loop over installed assets (807–845): an asset not worn and not bound by any enabled rule logs `no_enabled_rule`; a bound asset re-checks power and executes.
5. `advancePowerNight(next)` after evaluation (859), so every Night reported in the log was seen as grid-down by consumers.
6. `lastAutomationNight` is written when any execution row exists (862–874).

`src/farmbench/engine/automation.ts#executeAutomationAsset` (226–262): evaluates the effect first, appends only bounded notices, derives `didWork` from a real state change or a non-no-op note (with two honest exceptions: generator standby during a carried outage, camera monitoring while powered), and wears the asset through `useAutomationAsset` only when `didWork`.

`src/farmbench/engine/automation.ts#NO_OP_EFFECT_CODES` (151–164) includes `AUTOMATION_NO_FEED`, `AUTOMATION_FEED_HELD`, `AUTOMATION_NO_HERD`, `AUTOMATION_NO_PIVOT`, `AUTOMATION_NO_CASH`, `AUTOMATION_NO_DRYER`, `AUTOMATION_NO_DRYER_FUEL`, `AUTOMATION_DRYER_UNSERVICED`, `AUTOMATION_NO_MANURE_STORAGE`, `AUTOMATION_VENTILATION_IDLE`, `AUTOMATION_SECURITY_MONITORED`, `AUTOMATION_GENERATOR_READY`.

Seed: the scheduler passes `context.seed` when it is a string, otherwise `undefined`; the default parameter then supplies `'farmbench'` (scheduler/index.ts line 2312, automation.ts line 550).

## Entity-specific checks from the prompt

- Rule called only when a serviced, powered asset exists: yes.
- Otherwise `no_execution_seam` with `AUTOMATION_RULE_ADVISORY` and no state change: yes for farm state; the notice and `lastAutomationNight` are appended, and `advancePowerNight` may still advance an unrelated outage clock.
- Advisory-only rule is not counted as a working loop: `applied` is false and the reason is explicit. Note that the labour-saving credit is still granted for the installed (possibly unbound) asset by a separate helper (AF-M1), which is the one place an advisory asset has a real benefit.
- The prompt's earlier AF-03/AF-04 concerns are not reproducible: `applied` comes from `didWork`, which excludes every no-op note code, and an unlinked feeder idles with `AUTOMATION_NO_HERD`.

Back to the [pack index](README.md).
