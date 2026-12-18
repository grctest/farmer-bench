# Stage 4 — Automation skip

Question: do standing rules genuinely skip when the grid is down?

## What works

- **source-verified** `src/farmbench/engine/automation.ts#runNightAutomations`
  (automation.ts:547) gates each powered rule/asset on `powerAvailable(next)` before
  execution: the irrigation timer at automation.ts:635-660, the bound-asset path at
  automation.ts:768-783, and the unbound-asset sweep at automation.ts:820-835. A skip is
  recorded as an execution with `reason: 'power_unavailable'`, not a silent no-op.
- **source-verified** skips are persisted: every execution becomes a
  `NOTICE-AUTO-<year>-<day>-<n>` notice (`src/farmbench/engine/scheduler/index.ts:2316-2338`),
  and `lastAutomationNight` keeps the last Night's executions
  (`automation.ts:860-874`), readable through `get_power_status.lastNightExecutions`.
- **source-verified** an unbound asset records `no_enabled_rule` and a rule with no serviced
  asset records `no_execution_seam` plus an `AUTOMATION_RULE_ADVISORY` notice
  (automation.ts:743-767), so a rule never runs without both.
- **source-verified** the pause is visible before it bites:
  `pausedAutomationAssetsForState` (`automation-assets.ts:300-314`) lists every powered
  asset the gate would pause, projected in `infrastructure.power`.
- **source-verified** skips have real side-effects beyond automation: the vaccine fridge
  warms during an outage (`herd-work.ts:592-630`), powered security controls stop
  (`farm-security.ts:218,467,502`), cameras stop counting for theft deterrence
  (`automation-assets.ts:318-325`) and the digester cannot be built
  (`diversified-enterprises.ts:1140-1150`).

## Gaps

- **source-verified** the skip notices are re-appended every night under new day-indexed
  ids: `appendAutomationNotice` (`automation.ts:167-193`) always appends with
  `${prefix}-${year}-${day}` and the scheduler adds one `NOTICE-AUTO` row per execution.
  The provider prompt keeps only the last 25 notices (`providers/prompt.ts:701-708`), so a
  multi-night outage evicts every pre-outage notice within a few nights. A 30-night outage
  with five rules can erase the outage-start, incident and exhaustion notices.
- **source-verified** `!powerAvailable(next) || !automationLoadWithinBackup(next)` is the
  same predicate twice (`automationLoadWithinBackup` is literally `powerAvailable`,
  automation-assets.ts:284-286) at automation.ts:574, 768 and 820. Harmless but misleading:
  it reads as two independent gates.
- **source-verified** load shedding is all-or-nothing: `POWER_LOAD_SHEDDING_MODE` is
  `'skip_all'` (power-system.ts:759-785), so a 20 kW generator sheds ventilation/frost heat,
  cold-chain and cameras together when total installed load exceeds capacity. There is no
  critical-circuit priority.
- **source-verified** when the irrigation controller asset is skipped for power, no
  execution row is written for the controller itself (automation.ts:573-585 has no else);
  only the later timer branch records the skip.

## Fix

- Key the outage-skip notice on `(ruleId, year, cause)` and update it in place with a
  `nightsSkipped` counter instead of appending one per night; keep the `NOTICE-AUTO`
  execution log but stop fanning power skips into the prompt-window notices.
- Replace the duplicated predicate with `powerAvailable(next)` (or publish a distinct
  `backupLoadShortfallKw()` if a second gate is intended).
- Add a published critical-load rank (at minimum ventilation/frost heat, cold chain,
  security) and shed in that order; document the rank next to `POWER_LOAD_SHEDDING_MODE`.
- Record the controller skip in the irrigation branch when the asset exists but cannot run.
