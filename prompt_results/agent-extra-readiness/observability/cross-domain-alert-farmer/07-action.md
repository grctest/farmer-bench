# 07 — Action

**Question:** can the agent act on a critical alert through a real tool and
settle it?

## What the design says

`lat.md/tools.md#Tool contracts and perception` says `noticeEnablingTool`
normalises every alert/notice hint so a text-only agent never follows a phantom
tool; `lat.md/tools.md#Observations` says an alert carries `enablingTool` and
`requires`. `lat.md/engine-support.md#Zones and spatial readers` says
`WITHDRAWAL_ACTIVE` is sale-blocking.

## Source (source-verified)

- `src/farmbench/tools/livestock/livestock.ts:131` registers `manage_livestock`
  with actions including `treat` (Handled by
  `registry-livestock-husbandry.ts:1003` `treatLivestock`), and
  `available` requires `state.livestock.length > 0` (`prerequisite:
  'livestock'`).
- `zoneBriefingAlerts` attaches `enablingTool: 'manage_livestock'` for
  `WITHDRAWAL_ACTIVE` (`zone-observability.ts:610-616` guidance table).
- Every alert's `enablingTool` is validated at read time; the resolution path is
  `enabling-tool-integrity.ts#validateRegisteredToolReference`.

## Live evidence (runtime-probed, `--seed 1`)

**The hint resolves to a live tool.** On the 36-alert day-3 observation, all
`enablingTool` references resolved through
`validateRegisteredToolReference`: `invalidEnablingRefs: []`.
The critical row's tool is `manage_livestock` (plain, action-less) and its
`requires` is `"wait out withdrawal ticks or sell only clean head"`.

**The agent can mutate state through it.**
`manage_livestock { action: 'treat', herdId: 'H-002', product: 'wormer',
doseMlPerHead: 4, route: 'oral', withdrawalTicks: 48 }` returned `OK` with
`{ withdrawalTicks: 48, doseAssessment: 'on_label', directCharge: true,
choreCount: 1 }`, persisted a treatment record on the herd, and created the
critical `WITHDRAWAL_ACTIVE:H-002` alert.

**The alert settles (is not cosmetic).** Calling
`end_phase { wake_in_days: 12, interrupt: 'none' }` advanced from day 1 to day
13 (48 ticks), and the following `get_observation` returned:
`criticalAfter []` and `withdrawalAfter []`. The 48-tick withdrawal cleared via
the same agent-visible clock tool.

**No shortcut tool.** Delivery is time-based by design (`withdrawalTicks`
minimum 48 for `wormer`; trying `withdrawalTicks: 1` returned
`WITHDRAWAL_TOO_SHORT` with `minimumWithdrawalTicks: 48`). The agent cannot
clear a withdrawal early; it waits or sells clean head. This is an intentional
gate, not a dead end.

**The fresh-observation loop closes.** Each `get_observation` re-derives alerts
from persisted state (`buildObservation` is pure over state); after the in-game
clock advanced, the alert vanished without any cache invalidation.

## Status

- **Pass.** The critical alert names a registered, callable tool; the tool
  mutates state; the alert clears when the underlying condition elapses and the
  agent re-reads the observation.
- Evidence class: `runtime-probed`.

