# 03 — Night runner

## Question

Does `runNightAutomations` fire every rule in the documented order, with real
effects and a complete execution log?

## Contract and source trace

`lat.md/scheduler.md#Standing night automations` says
`runNightAutomations` "applies enabled rules after the scheduler pass" and
that `irrigation_timer` proposes an `irrigate` work order while other kinds
execute the serviced asset they bind. `lat.md/scheduler.md#Scheduling loop`
says the scheduler "at Night it first runs `runNightAutomations`, then ...
and only then dispatches queued work".

Source path:

- `src/farmbench/engine/automation.ts#runNightAutomations` (line 565) runs, in
  this exact internal order:
  1. `advanceInfrastructureNight`
  2. `advanceDrainageNight`
  3. `advanceWasteInspectionNight`
  4. `chargeAutomationAnnualMaintenance`
  5. `chargeAutomationLabourNight`
  6. the enabled-rule loop (in persisted `state.automation.rules` order)
  7. the unbound-asset loop (`no_enabled_rule`)
  8. `advanceProtectedNight` when protected structures exist
  9. `advancePowerNight`
  10. `lastAutomationNight` stamp, only when `executions.length > 0`
- The rule loop is at lines 580–840. `irrigation_timer` is handled first
  (lines 587–756); every other rule goes through
  `assetForRule` / `assetsForRuleKind` / `applyAutomationEffect`.

## Probe evidence

- `probe-night-passes-rules.seed1`: six rules registered in order
  `irrigation_timer`, `frost_heater`, `auto_feeder`, `security`,
  `overnight_work_continuation`, `set_milking`; the recorded executions appear
  in exactly that order with `ruleId`s `R0`…`R5`.
- `probe-night-passes-capital.seed1`: three asset-bound rules executed in
  registration order (`R-feed`, `R-frost`, `R-security`), each showing
  `asset_executed:<kind>:<labour>h_hands_required`.
- `probe-night-passes-multiday.seed1`: every one of five consecutive Nights
  produced an `executions` array in the same rule order.

## What works

- The runner is live and deterministic: it iterates every enabled rule once,
  preserves the persisted list order in both the state and the execution log,
  and records `applied`/`reason` for each.
- Disabled rules are skipped; assets are executed at most once per Night even
  if several rules bind them (`wornAssets` / `asset_already_executed_tonight`).
- Ledger effects (maintenance, labour) run even with no rules and are
  idempotent per year/day.
- Real effects were observed for an asset-bound feeder and ventilation
  controller (feed drawn, health moved), beyond notices.

## What is broken or missing

- **Order documentation is contradictory** (F5): the "after the scheduler
  pass" claim conflicts with both the same doc's `#Scheduling loop` section
  and `src/farmbench/engine/scheduler/index.ts` (line 2324, runner before
  carry-over and dispatch).
- **No internal phase guard** (F8): unlike `advanceDrainageNight` and
  `advanceWasteInspectionNight`, `runNightAutomations` itself does not check
  `clock.phase === 'night'`. The only live caller passes the night
  `completedClock`, so standard play is safe, but direct callers (replay
  harnesses, tests) can run a Night without entering Night.
- **Not every rule produces work**: five of six kinds log `no_execution_seam`
  with no asset (F2). The runner "fires" them only as advisory records.
- **Same-asset conflicts quietly reorder the effect**: if two enabled rules
  bind the same asset, the first executes and the second records
  `asset_already_executed_tonight`; the agent is not warned at registration.
- `lastAutomationNight` retains only the most recent Night (F7).

## Fixes

- Correct the `lat.md/scheduler.md#Standing night automations` sentence and
  document the ten-step internal pass order.
- Add a `clock.phase !== 'night'` early return at the top of
  `runNightAutomations`.
- Validate duplicate `assetId` bindings in `set_automation` (or warn) so the
  agent knows a later rule will be skipped.
- Add the missing foreground ordering note to `lat.md/scheduler.md`.

## Status

- Evidence class: `source-verified`, `runtime-probed`, `docs-verified`
- Outcome: **partial** — live and ordered; documentation and edge guards need
  work.
