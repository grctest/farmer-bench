# Stage 3 — Night runner

## Question

Does `runNightAutomations` fire every enabled rule in the documented order, and is that execution live rather than a no-op?

## Intended contract (docs)

`lat.md/scheduler.md#Standing night automations` (line 49) states that `runNightAutomations` applies enabled rules after the scheduler pass: `irrigation_timer` proposes an `irrigate` work order with a `needs_activation` notice naming `activate_work_order`, while other kinds record `no_execution_seam` rather than inventing physics. `lat.md/scheduler.md#Capital automation` (line 61) adds that non-irrigation rules execute only when a serviced asset exists and power reaches it, and that continuous automation runs every Night without a rule. `lat.md/weather.md#Climate regimes` (line 29) also names the function as the standing Night-rule executor.

## What works

- `src/farmbench/engine/automation.ts#runNightAutomations:58-283` is a real state transition, not a stub: it returns `{ state, executions }`, iterates `state.automation.rules` in array order (`:73`), skips disabled rules (`:74`), and emits one `AutomationExecution` per rule.
- `--seed 1` P1 probe registered all five rule kinds in enum order; after the Night tick the five `AUTOMATION_EXECUTED` notices appeared in exactly that order (`irrigation_timer`, `frost_heater`, `auto_feeder`, `security`, `overnight_work_continuation`).
- The irrigation branch is live and proposes real work: with `triggerPct:100`, `--seed 1` P2 probe produced `WO-AUTO-AUTO-IRR-FORCE-0-1`, `operation:"irrigate_run"`, `status:"proposed"`, `effectData:{kind:"irrigate_field",mm:6}`, plus the exact `needs_activation … call activate_work_order with machine_id and operator` notice. Next-morning observation (`--seed 1` P3 probe) surfaces that order with `enablingTool:"activate_work_order"`.
- Capital rules are live when the asset exists: `--seed 1` P2 probe with `auto_feeder` + `security_camera` installed produced `asset_executed:auto_feeder:0.5h_hands_required` and `asset_executed:security_camera:0h_hands_required` and moved herd feed `0 → 96.845 kg`.
- Continuous automation is live without rules (`automation.ts:255-278`): `--seed 1` P4 probe bought one `auto_feeder`, registered **0** rules, and still saw feed delivered and the asset wear to 99%.
- Asset wear is once per asset per Night via the `wornAssets` set (`:72`, `:222`, `:257`), and `advancePowerNight` runs after rule evaluation (`:281`).

## What is broken or missing for an AI agent

- **The runner itself has no phase guard.** A direct call at morning/afternoon/evening still processes every rule: `--seed 1` P3 trace called `runNightAutomations` at each phase and got the same `no_execution_seam` executions every time. Correctness depends entirely on the single caller in `scheduler/index.ts:990` checking `phase === 'night'`. Any new caller would fire night rules mid-day.
- **Within one Night tick the runner emits a crash for duplicated assets.** `applyAssetEffect` builds effect-notice ids from `kind` only (`automation.ts:43`); two installed assets of the same kind produce identical ids and `assertStateInvariants` throws `TypeError: state contains duplicate notice IDs`. `--seed 1` P2 probe: two `buy_automation security_camera` calls both OK, the night tick threw (full chain and fix in [findings-and-fixes.md](findings-and-fixes.md#F1)).
- **Execution results are only notices.** The `executions` array is consumed by the scheduler system at `scheduler/index.ts:998-1013` and converted to `AUTOMATION_EXECUTED` notices; there is no structured execution log or read tool that returns applied/reason per rule.

## Fix

1. Add an explicit `if (clock.phase !== 'night') return { state, executions: [] };` guard at the top of `runNightAutomations` (or assert the phase) so the contract is enforced at the function boundary, not only at `scheduler/index.ts:990`.
2. Make effect-notice ids unique per asset (pass `asset.id` into `applyAssetEffect` or reuse `uniqueNoticeId` as the irrigation branch already does at `automation.ts:136`).
3. Return a bounded `automationExecutions` view from `buildObservation` / a `get_automation_log` tool, sourced from the `executions` array rather than string notices.

## Evidence citations

`--seed 1` P1 `nightAutomationNotices` (5 in order), P2 `irrigation.autoWorkOrders` / `capital.automationNotices` / `duplicateAssets.phaseSteps`, P3 `tickTrace.phases`, P4 `feedAfter`/`assetCondition`; `src/farmbench/engine/automation.ts#runNightAutomations:58`, `#applyAssetEffect:29-54`, `#wornAssets:72`; `src/farmbench/engine/scheduler/index.ts:989-1013`; `src/farmbench/engine/state/invariants.ts:826-829`.
