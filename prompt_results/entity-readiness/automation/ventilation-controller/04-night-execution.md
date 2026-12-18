# Stage 4: Night execution and the advisory trap

**Stage verdict: Fully functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | No rule-execution tool is exposed; the Night pass is engine-internal and reached from the scheduler system. |
| Reachable | PASS | `createSchedulerSystem` calls `runNightAutomations` on every Night tick (`scheduler/index.ts`, lines 2307-2314). |
| Executed | PASS | A rule executes its bound asset only when the asset is serviced (`conditionPct > 0`) and power reaches it; otherwise the branch records a reason. |
| Effective | PASS | Execution calls `applyAutomationEffect` and then wears the asset once per asset per Night. |
| Observable and recoverable | PASS | `lastAutomationNight.executions[]`, `AUTOMATION_EXECUTED` notices and `AUTOMATION_RULE_ADVISORY` / `POWER_UNAVAILABLE` notices publish the outcome and next step. |
| Settled and durable | PASS | The execution log persists on `extendedSystems.lastAutomationNight`; the effect state persists. |
| Repeatable and economical | NOT VERIFIED | Economics are in stage 12. |

## Trace

| Link | Exact source |
|---|---|
| Caller | `scheduler/index.ts#createSchedulerSystem` -> `runNightAutomations(state, completedClock, seed)` at Night only |
| Entry | `src/farmbench/engine/automation.ts#runNightAutomations` (lines 547-876), default seed `'farmbench'` |
| Pre-passes | `advanceInfrastructureNight`, `advanceDrainageNight`, `advanceWasteInspectionNight`, `chargeAutomationAnnualMaintenance`, `chargeAutomationLabourNight` |
| Rule loop | enabled rules only; `irrigation_timer` has its own branch; every other kind resolves through `assetForRule` |
| Asset resolution | `automation-assets.ts#assetForRule` -> `assetsForRuleKind` (profile `ruleKind` match, `conditionPct > 0`) |
| Missing asset | records `reason: 'no_execution_seam'` and appends `AUTOMATION_RULE_ADVISORY` with `set_automation`/`buy_automation` guidance |
| Power gate | `powerAvailable(next)` and `automationLoadWithinBackup(next)` (the same predicate); refusal records `reason: 'power_unavailable'` and appends `POWER_UNAVAILABLE` |
| Execution | `executeAutomationAsset(next, asset, clock, seed)` -> `automation-effects.ts#applyAutomationEffect` -> notices -> `useAutomationAsset` only when `didWork` |
| Once per asset | `wornAssets` set; a second rule using the same asset logs `asset_already_executed_tonight:<id>` |
| Unbound asset | second loop logs `no_enabled_rule` for an installed asset no enabled rule binds |
| Persisted state | `extendedSystems.lastAutomationNight = { yearIndex, day, executions[] }` (overwritten each Night); asset condition; effect state |
| Power tail | `advancePowerNight(next)` runs after rules so the reported outage is seen as down by every consumer that Night |
| Notice surface | `AUTOMATION_EXECUTED` per execution (scheduler wrapper), plus effect/advisory/power notices |
| Evidence class | source-verified |

## Entity-specific checks

- **Serviced + powered gate.** For `frost_heater`, a ventilation controller at `conditionPct > 0` binds; the power gate runs after binding. If no controller exists, the advisory path runs and nothing else changes.
- **Advisory is not a working loop.** The execution row is `applied: false` with `reason: 'no_execution_seam'`; `AUTOMATION_RULE_ADVISORY` is a notice, not a settlement. No labour, feed, health, cash or NAV variable changes through it. (The notice itself is appended to `state.notices`; no farm variable is touched.)
- **No silent double execution.** One asset executes at most once per Night even when several rules share it; wear is charged at most once.
- **Idle is not wear.** `AUTOMATION_VENTILATION_IDLE` (warm Night) is in `NO_OP_EFFECT_CODES`, and `didWork` is false, so the controller keeps its condition. On a frost Night with every targeted herd already at 100 health, `autoVentilation` returns the same state and no note, so it also stays unworn.
- **Seed.** The default `'farmbench'` is only a fallback: `facade.ts` passes `{ seed: run.seed }` into `runTick`, which the scheduler forwards, so a real run uses its own seed; `heaterFrostTonight` prefers the passed seed and falls back to `runConfig.weatherSeed`.
- **Control Night.** With no automation assets, no rules and no power seam: `chargeAutomationAnnualMaintenance` returns early (no assets), `chargeAutomationLabourNight` returns early (`assetCount === 0`), both loops are empty and `advancePowerNight` returns the input unchanged (`power === undefined`). The automation subsystem is a strict no-op. The enclosing Night pass is not globally a no-op on the opening farm because `advanceInfrastructureNight` independently stamps grain-bin/silo due notices - that is infrastructure state, not the controller.

## Notes (not ranked findings)

- Every Night with an enabled rule appends at least one `AUTOMATION_EXECUTED` notice, and an idle ventilation controller adds `AUTOMATION_VENTILATION_IDLE` on every warm Night. `state.notices` has no pruning invariant, so this is steady state growth (prompt-side display is capped). Not ranked because it is a general notice-stream design property rather than a controller defect.
- Prior finding NEW-01 ("ventilation wears condition on nights where it changes nothing") **no longer reproduces** in current source: `autoVentilation` returns the original herd object when `healthPct >= 100` and returns the input state with no notes when no herd changed (`automation-effects.ts`, lines 575-584), so `didWork` is false and no wear is charged. A capped herd is also a no-op with no note. `tests/unit/engine/enh-slice-27.test.ts` pins the capped-herd case (test source, not run).

## Findings

- F-VC-03/F-VC-04 (scope and per-asset visibility) are documented in stages 3 and 9.
- F-VC-15 (Low): the unbound-rule advisory has no structured enabling tool.

Back to the [pack index](README.md).
