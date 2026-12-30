# Automation skip

## Scope

`runNightAutomations`; do standing rules genuinely skip when the grid is down?

## What works

- `runNightAutomations` (`src/farmbench/engine/automation.ts`) evaluates enabled rules only. For
  `irrigation_timer`, when `powerAvailable` is false it records
  `{applied: false, reason: "power_unavailable"}`, appends an `IRRIGATION_POWER_UNAVAILABLE` notice,
  and does not create a work order. For every other rule path (and the bound-asset loop) it records
  `power_unavailable` after the per-night `POWER_UNAVAILABLE` notice.
- `pausedAutomationAssetsForState` and `projectInfrastructureView` name exactly which power-gated
  assets are paused during an outage; `get_power_status` exposes `lastNightExecutions` and
  `get_automation_status` exposes the rules and `loadWithinBackup`.
- Runtime probe (seed 1): with an `irrigation_timer` rule on `F-001`, `report_grid_outage {days: 3}`
  then `advance_one_day` logged
  `lastAutomationNight.executions: [{ruleId: "AUTO-IRR", kind: "irrigation_timer",
  applied: false, reason: "power_unavailable"}]` and an `IRRIGATION_POWER_UNAVAILABLE` notice, with
  no new work order. (`runtime-probed`)
- After installing a generator mid-outage, the next Night executed the rule instead of skipping,
  showing the gate is the real power decision. (`runtime-probed`)

## What is broken or missing for an AI agent

- `IRRIGATION_POWER_UNAVAILABLE` is emitted as a raw notice without an `enablingTool` field (the
  message names `buy_automation`, while the observation alert map points at `get_power_status`).
  Minor inconsistency with the `POWER_UNAVAILABLE` notice, which does carry `enablingTool:
  "refuel_generator"`. (`source-verified`, Low)
- The existing test `tests/unit/engine/enh-power-continuity.test.ts` expects `pausedAutomation`
  entries without the new `reason` field, so that test currently fails (F-06, test maintenance).
- Outages only gate automation when a power seam exists; with no seam `powerAvailable` is true and
  rules run. This is documented additive behavior. (`source-verified`)

## Fix

- Add `enablingTool: 'buy_automation'` (or `'refuel_generator'`) to the
  `IRRIGATION_POWER_UNAVAILABLE` notice in `automation.ts`.
- Update the stale expected `pausedAutomation` literal in
  `tests/unit/engine/enh-power-continuity.test.ts` to include `reason: 'power_unavailable'`.
