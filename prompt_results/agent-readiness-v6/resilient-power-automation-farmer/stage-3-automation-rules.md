# Stage 3 — Automation rules

`set_automation ruleType=irrigation_timer`, `buy_automation assetKind=irrigation_controller`,
`activate_work_order`: threshold/amount bounds, power gates, stale-order cancellation,
proposed-order creation, qualified activation, actual irrigation settlement.

## Tools / symbols

- `src/farmbench/engine/automation.ts#runNightAutomations`
- `src/farmbench/engine/automation-effects.ts#applyAutomationEffect`
- `src/farmbench/engine/scheduler/index.ts#runScheduler`
- `src/farmbench/tools/registry/scheduler.ts#schedulerToolEntries`
- `src/farmbench/tools/registry/infrastructure.ts#infrastructureToolEntries`

## Evidence matrix

| Gate | Evidence | Class |
|---|---|---|
| Exposed | set_automation / buy_automation / activate_work_order registered | source-verified |
| Reachable | requires controller asset and power | source-verified |
| Executed | `runNightAutomations` is called by the Night pass | source-verified |
| Effective | proposed orders created, activated when qualified | source-verified |
| Observable | automation status + orders | source-verified |
| Settled/durable | irrigation settles on the order | source-verified |
| Repeatable | duplicate-night prevention in scheduler | source-verified |

## Trace

- **Night caller:** `runNightAutomations` runs in the Night phase before `advancePowerNight`
  so outage nights are seen as `gridUp:false` (`power-system.ts:337-341`).
- **Power gate:** automation effects check `powerAvailable` (`power-system.ts:215-224`);
  during an outage without backup, automation is skip-all (`POWER_LOAD_SHEDDING_MODE`).
- **Proposed vs active:** rules create proposed orders; `activate_work_order` binds
  resources.
- **Asset condition:** `assetForRule` stops returning a worn-out asset
  (`automation-assets.ts:241-269`), making upkeep a real obligation.

## Assessment

**Functional (source).** Rules run from a live Night caller, are power-gated, and settle
real irrigation. Exact per-rule bounds were not exhaustively re-read; see verification.md.
