# Stage 4 — Automation skip

The pivotal question: do standing Night rules genuinely skip while the grid is down? **Yes** — this is the strongest part of the loop. `runNightAutomations` checks `powerAvailable` on every execution path and records an explicit `power_unavailable` reason plus notices. The gaps are narrow: only one rule kind has a real work-order effect, and the last nominal outage night is not skipped.

## What works

- `runNightAutomations` (`src/farmbench/engine/automation.ts:59-281`) calls `advancePowerNight` at the top (`:67-70`) and then evaluates `powerAvailable(next)` on all three paths:
  - **Irrigation timer** (`:76-199`): after field/threshold/stale checks, `!powerAvailable(next)` yields execution reason `power_unavailable` (`:125-131`) and a `IRRIGATION_POWER_UNAVAILABLE` notice (`:132-150`) before any `irrigate_run` work order is created (`:181-198`). The work order itself is real (`createWorkOrder`, `:181-191`).
  - **Other enabled rules** (`:200-250`): a non-irrigation rule requires a serviced capital asset (`assetForRule`, `:203-211`); with no asset it records `no_execution_seam`, and with no power it records `power_unavailable` (`:213-221`) — no asset effect is applied.
  - **Continuous automation** (`:252-279`): a serviced, powered asset acts every Night even without a rule, but each asset is gated by `!powerAvailable(next)` (`:259-267`).
- The scheduler invokes this system on every Night tick (`src/farmbench/engine/scheduler/index.ts:986-996`) and turns executions into `AUTOMATION_EXECUTED` notices (`:998-1009`), so a skipped rule is auditable. [[lat.md/scheduler#Work scheduling#Standing night automations]]
- The skip is genuinely protective: a powered irrigation timer creates a `proposed` work order needing `activate_work_order` (`:196`), whereas a power-down night creates none — so no machine/operator is bound and no fuel/seed is spent on work that cannot run. [[lat.md/tools#Agent tools#Dispatcher sessions]]
- Power also stops other real seams during an outage: vaccine fridges warm and log `fridgeExcursions` (`src/farmbench/engine/herd-work.ts:331-349`), powered security controls are skipped (`src/farmbench/engine/farm-security.ts:363`), and the diversified field-to-energy path is rejected with `power_unavailable` (`src/farmbench/engine/diversified-enterprises.ts:563-571`). These are state mutations, not just notices.

## What is broken or missing for an AI agent

- **F-03 — the final outage night is not skipped.** `advancePowerNight` runs before the rules (`automation.ts:67-70`) and sets `gridUp = remaining === 0` (`power-system.ts:93`). For a reported 3-day outage, evaluation sees: night N → remaining 2 (skip), N+1 → remaining 1 (skip), N+2 → remaining 0 / grid up (rules execute). A "3-day" outage therefore produces **two** skip nights while fuel is debited for all three (see [stage 3](stage-3-fuel-burn.md)). The agent is told `outageDaysRemaining: 3` but experiences two dark nights.
- **Narrow rule coverage.** Only `irrigation_timer` has a direct work-order effect. `AUTOMATION_RULE_KINDS` (`src/farmbench/engine/state/advanced-systems-state.ts#AUTOMATION_RULE_KINDS`; `operations.ts:290`) includes `frost_heater`, `auto_feeder`, `security`, `overnight_work_continuation`; without a matching capital asset they record `no_execution_seam` (`automation.ts:204-211`). So "standing automation skips safely" is observable mainly for irrigation and asset-backed rules; a crop-only storm farmer with no assets has one meaningful rule kind.
- **No dedicated skip alert/observation.** The skip appears only as `AUTOMATION_EXECUTED` and `IRRIGATION_POWER_UNAVAILABLE` notices; `buildObservation` has no automation-skip alert (see [stage 1](stage-1-orientation.md)), so an agent reading only the compact observation cannot see that rules were skipped.
- **`set_automation` is write-only.** `operations.ts:285-373` mutates `state.automation.rules`, but no tool returns the rules, making "ensure standing rules skip safely" hard to verify after the fact.

## How to fix

1. Move `advancePowerNight` to *after* rule evaluation (or decrement before but keep `gridUp:false` until the final night has been skipped), and add a seeded assertion that a 3-day outage yields three `power_unavailable` executions.
2. Add `skippedRules`/`powerSkippedCount` to the Night execution data and a `power_skip` alert in `buildObservation` naming `get_power_status` and `buy_automation`.
3. Return `rules` from `get_automation_status` so the agent can audit what it set.

## Evidence

`automation.ts:59-281`; `scheduler/index.ts:986-1009`; `power-system.ts:43-48,80-100`; `operations.ts:285-373`; `herd-work.ts:331-349`; `farm-security.ts:363`; `diversified-enterprises.ts:563-571`; `tick.ts:18-35`. Runtime probe unavailable (environment EIO), see folder README.
