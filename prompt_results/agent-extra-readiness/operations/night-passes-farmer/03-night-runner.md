# Stage 3 — Night runner

**Question:** does `runNightAutomations` fire every rule in the documented order?

## Live caller chain

`src/farmbench/engine/facade.ts#endPhase` → `src/farmbench/engine/tick.ts#runTick` →
`src/farmbench/engine/systems.ts#createStandardSystems` →
`src/farmbench/engine/scheduler/index.ts#createSchedulerSystem` →
`src/farmbench/engine/automation.ts#runNightAutomations`.

The only call site is `scheduler/index.ts` lines 2307–2314, guarded by
`completedClock.phase === 'night'`. No other module calls the runner (grep: only its definition,
the call site, and an `@lat` doc comment).

## What works (source-verified)

The function is a fixed ordered pipeline (`automation.ts#runNightAutomations`, lines 547–876):

1. `advanceInfrastructureNight` (line 556).
2. `advanceDrainageNight` (line 557) — nightly pond depth, annual maintenance on day 1, optional
   containment seam (default byte-identical).
3. `advanceWasteInspectionNight` (line 558) — no-op without a waste seam.
4. `chargeAutomationAnnualMaintenance` (line 559) — once per asset per year, stamped.
5. `chargeAutomationLabourNight` (line 560) — books residual human hours at
   `DIRECT_LABOUR_CENTS_PER_HOUR` when assets exist.
6. Rule loop over `state.automation?.rules ?? []` (lines 561–803): `if (!rule.enabled) continue;`
   then the `irrigation_timer` branch or the non-irrigation asset branch. Each executed or skipped
   rule pushes one `AutomationExecution` record.
7. A post-rule asset sweep (lines 807–845) reports `no_enabled_rule` / `power_unavailable` for
   assets not consumed by a rule and executes any still-bound asset.
8. `advanceProtectedNight` (lines 846–856), then `advancePowerNight` (line 859), then persistence
   of `lastAutomationNight.executions` (lines 862–874).

Every enabled rule is visited exactly once; the `wornAssets` set ensures a shared asset is only
executed once per Night and a later rule records `asset_already_executed_tonight` (lines 785–793).
The execution log is returned to the caller and turned into `AUTOMATION_EXECUTED` notices
(`scheduler/index.ts` lines 2316–2340).

## What is broken or missing for an agent

- **Order is storage order, not a published canonical order.** The loop simply iterates the
  persisted `state.automation.rules` array (line 564), and `set_automation` appends new rules or
  replaces in place (`operations.ts#set_automation`, lines 544–545). Two rules that resolve to the
  same asset give different results depending on the order the agent happened to register them:
  the first executes, the second is recorded `asset_already_executed_tonight`. No doc publishes a
  kind order, and no assertion pins it. Finding **F3**.
- **The post-rule asset sweep's execution arm is effectively dead.** `boundAssetIdsForRules`
  (`automation-assets.ts#boundAssetIdsForRules`, lines 378–394) uses the same `assetForRule`
  resolution as the rule loop, so every bound asset is already in `wornAssets` by the time the
  sweep runs; only its `no_enabled_rule` / `power_unavailable` reporting branches are reachable
  in practice. Finding **F7**.
- The docs disagree about where the runner sits relative to the scheduler pass:
  `lat.md/scheduler.md#Standing night automations` says "applies enabled rules **after** the
  scheduler pass", while `lat.md/scheduler.md#Scheduling loop` and the code say the runner fires
  **before** carry-over and dispatch. Finding **F6**.

## Fix

Sort rules by `(kind, id)` (or explicitly document insertion order as the contract and expose
`ruleOrder` in `projectAutomationView`), remove the unreachable execution arm of the asset sweep,
and correct the `lat.md/scheduler.md` line 82 wording.

## Evidence

`lat.md/scheduler.md#Scheduling loop`, `#Standing night automations`; `lat.md/simulation.md#Tick ordering`;
`src/farmbench/engine/automation.ts#runNightAutomations`;
`src/farmbench/engine/scheduler/index.ts#createSchedulerSystem`.
Runtime was not re-probed (static evidence only).
