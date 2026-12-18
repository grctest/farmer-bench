# Stage 4: Night execution and the advisory trap

**Stage verdict: Fully functional** - evidence class **source-verified** (no runtime probe was performed).

## Evidence matrix

| Gate | Status | Evidence |
|---|---|---|
| Exposed | PASS | Night has no tool call: the loop runs inside the scheduler tick. The rule and asset layers it reads are the ones stage 3 writes. |
| Reachable | PASS | `createSchedulerSystem` runs `runNightAutomations` whenever the completed phase is `night`. |
| Executed | PASS | A non-irrigation rule executes only when `assetForRule` resolves a serviced asset, power is available and the asset has not already run this Night. |
| Effective | PASS | The advisory path records `no_execution_seam` and changes no state beyond one notice; the asset path calls `executeAutomationAsset` -> `applyAutomationEffect`. |
| Observable and recoverable | PASS | Executions persist in `extendedSystems.lastAutomationNight` and surface through `get_power_status.lastNightExecutions` and `projectAutomationView.lastNight`. |
| Settled and durable | PASS | `lastAutomationNight` is validated by `assertAutomationAndAnimalSeams`; rules and assets persist in farm state. |
| Repeatable and economical | NOT VERIFIED | No run executed. |

## Trace

| Element | Record |
|---|---|
| Tool/schema | No agent-facing tool: the Night tick is non-interactive (`PHASE_WINDOWS.night.interactive === false`, zero rounds). The persisted read is `get_power_status` (operations order 80, phase `*`). |
| Registration/availability | `src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` (system name `scheduler`, canonical slot 3) calls `runNightAutomations` at `completedClock.phase === 'night'` with `context.seed` or `undefined`. |
| Handler | `src/farmbench/engine/automation.ts#runNightAutomations(state, clock, seed = 'farmbench', containment?)`. |
| Engine mutation | Preamble Night passes (`advanceInfrastructureNight`, `advanceDrainageNight`, `advanceWasteInspectionNight`, `chargeAutomationAnnualMaintenance`, `chargeAutomationLabourNight`), then per-rule execution and a per-asset pass. Non-irrigation rule with no asset: `executions.push({ applied: false, reason: 'no_execution_seam' })` + `AUTOMATION_RULE_ADVISORY`. With asset but no power: `power_unavailable` + `POWER_UNAVAILABLE`. Already executed: `asset_already_executed_tonight:<id>`. Unbound asset: `no_enabled_rule`. |
| Scheduler/Night caller | Scheduler slot; `runNightAutomations` runs before paused-order carry-over and dispatch in the same Night tick. |
| Persisted state/invariants | `extendedSystems.lastAutomationNight = { yearIndex, day, executions }`; `extendedSystems.automationAssets` (condition decremented once); `state.automation.rules` unchanged by the loop. |
| Observation | `get_power_status` (`lastNightExecutions`), `projectAutomationView.lastNight.executions` and per-asset `lastRun`, plus `NOTICE-AUTO-*` notices appended by the scheduler for every execution. |
| Ledger/NAV settlement | Advisory path: none. Executed path: the egg lot ledger posting and one condition point of wear (stage 5/6). |
| Exact source symbol | `src/farmbench/engine/automation.ts#runNightAutomations`; `#executeAutomationAsset`; `src/farmbench/engine/automation-assets.ts#assetForRule`, `#boundAssetIdsForRules`. |
| Evidence class | **source-verified**. |

## Entity-specific checks

- Default seed is the literal `'farmbench'` in the parameter list; the scheduler passes `context.seed` when it is a string, so a run seed overrides it and a bare engine call is deterministic.
- Advisory trap: an enabled `overnight_work_continuation` rule with no collector produces exactly one advisory notice and one `no_execution_seam` row; no inventory, herd, cash or condition changes. `applied: false` is not counted anywhere as a working loop (`automationLabourHoursForState` counts assets, not executions - see EC-F3 for the converse problem).
- A serviced collector with no enabled rule records `no_enabled_rule` and is not executed by the asset pass, so a rule notice alone cannot make the collector run.
- Two rules resolving to the same asset execute it once: `wornAssets` (an executed-this-night set despite the name) is checked before the effect and added after, so the second rule records `asset_already_executed_tonight`.
- A worn-out collector (`conditionPct <= 0`) is excluded by `assetsForRuleKind`, so the rule falls to the advisory path instead of executing.

## Findings

None at this stage; the advisory notice's missing `enablingTool` is recorded as EC-F7 under stage 3.

Back to the [pack index](README.md).
