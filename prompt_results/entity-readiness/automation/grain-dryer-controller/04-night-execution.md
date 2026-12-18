# Stage 4: Night execution and the advisory trap

**Stage verdict: Partially functional** - evidence class **source-verified** (no runtime probe was performed in this audit).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | The Night loop is inside `createSchedulerSystem`; no new tool is needed to run it. |
| Reachable | PASS | A serviced, powered, bound `grain_dryer_controller` reaches `executeAutomationAsset`. |
| Executed | PARTIAL | The loop runs and logs an execution, but the dryer effect returns the input state unchanged whenever `state.dryer` is absent - which is every production run (GDC-01). |
| Effective | FAIL | No drying, no moisture change, no fuel posting, no condition wear occurs; `applied` is false even though the reason reads `asset_executed:grain_dryer_controller`. |
| Observable and recoverable | PARTIAL | An `AUTOMATION_NO_DRYER` notice is appended and the execution log records `applied:false`; the advisory for an unbound rule carries no enabling tool. |
| Settled and durable | PASS | `lastAutomationNight` persists the execution list; notices and the log are canonical state. |
| Repeatable and economical | FAIL | Repeating the Night repeats the no-op and the notice; the asset charges maintenance and labour without producing anything. |

## Trace

| Element | Value | Evidence class |
|---|---|---|
| Public tool/action and schema | No direct tool; the agent pre-commits `set_automation` in `M/A/E` and the scheduler resolves it at Night. | source-verified |
| Registration/availability predicate | `runNightAutomations` is called only when `completedClock.phase === 'night'` in `createSchedulerSystem`. | source-verified |
| Handler | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` → `runNightAutomations(state, completedClock, seed)`. | source-verified |
| Engine mutation | For a non-irrigation rule: `assetForRule` → power gate → `executeAutomationAsset` → `applyAutomationEffect` → `useAutomationAsset` only when `didWork`. | source-verified |
| Scheduler/Night caller | `createSchedulerSystem` at the `scheduler` slot; `runNightAutomations` default seed is `'farmbench'`. | source-verified |
| Persisted state/invariants | `extendedSystems.lastAutomationNight = { yearIndex, day, executions }`; notices appended with `uniqueNoticeId`; asset condition 0..100 invariant. | source-verified |
| Observation | `AUTOMATION_EXECUTED` notices; `get_power_status.lastNightExecutions`; `projectAutomationView.lastNight`; `AUTOMATION_NO_DRYER` notice. |
| Ledger/NAV settlement | No posting on a no-op; labour and maintenance post in the same Night loop regardless (`chargeAutomationLabourNight`, `chargeAutomationAnnualMaintenance`). | source-verified |
| Exact source symbol | `src/farmbench/engine/automation.ts#runNightAutomations`, `src/farmbench/engine/automation-effects.ts#autoGrainDrying`, `#applyAutomationEffect`. | source-verified |

## Entity-specific checks

- **Powered execution gate.** The non-irrigation path checks `!powerAvailable(next) || !automationLoadWithinBackup(next)` and records `power_unavailable` with a `POWER_UNAVAILABLE` notice; on the default opening there is no power seam, so `powerAvailable` returns true. With an outage and no usable generator it is false.
- **Serviced-asset gate.** `assetForRule` only considers assets with `conditionPct > 0`; a worn-out asset is treated as absent and the rule logs `no_execution_seam`.
- **Advisory trap is real.** With a rule but no serviced asset the loop pushes `{ applied: false, reason: 'no_execution_seam' }` and appends `AUTOMATION_RULE_ADVISORY`. It does not wear the asset, but it does persist a notice each Night (GDC-14). An advisory-only rule is therefore not counted as a working loop: `applied` stays false and no effect state changes.
- **Dryer no-op.** `autoGrainDrying` returns `AUTOMATION_NO_DRYER` when `state.dryer === undefined` (`src/farmbench/engine/automation-effects.ts#autoGrainDrying`). That code is in `NO_OP_EFFECT_CODES`, so `didWork` is false and the asset is not worn. The execution reason is nevertheless the generic `asset_executed:grain_dryer_controller` (GDC-13).
- **Once per asset per Night.** `wornAssets` prevents a second execution when several rules bind the same asset.
- **Default seed.** `runNightAutomations(state, clock, seed = 'farmbench')`; the scheduler forwards the tick seed when it is a string, so a seeded run replaces the default deterministically.

## Findings

- `GDC-01` **Critical** - the dryer fixed asset has no production acquisition path, so the Night effect can never dry a lot (see stage 5).
- `GDC-07` **Medium** - advisory has no enabling tool and misdirects worn-asset recovery.
- `GDC-13` **Low** - execution log says `asset_executed` even when `applied:false`.
- `GDC-14` **Low** - advisory Nights persist an unbounded notice series, so "changes no state" is not literal.

Back to the [pack index](README.md).
