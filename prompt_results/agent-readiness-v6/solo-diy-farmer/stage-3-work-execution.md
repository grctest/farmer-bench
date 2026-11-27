# Stage 3 — Work execution

**Question:** Can a single owner bind and execute work orders, advance phases/days, reflect and close the day without silent crew supplementation or round-budget truncation?

## Evidence matrix

| Claim | Source | Class | Status |
|---|---|---|---|
| `PHASE_WINDOWS`, `MAX_ROUNDS_PER_DAY`, `MAX_REFLECTION_ROUNDS` defined | `src/farmbench/engine/clock.ts` lines 20,54,52 | source-verified | Pass |
| `parseSleepRequest`, `MAX_END_DAY_TRANSITIONS` defined and used | `src/farmbench/runner/phase-controller.ts` lines 53,26; `runner/dispatcher.ts:1519,1319` | source-verified | Pass |
| `invokeToolCore` applies guards including owner-injury capability | `runner/dispatcher.ts#invokeToolCore`; `lat.md/tools.md#Dispatcher sessions` | source-verified | Pass |
| Clock tools register end_phase/end_day/reflect | `src/farmbench/tools/registry/clock.ts#clockToolEntries` (orders 78–80) | source-verified | Pass |
| `advance_one_day` registered | `tools/registry/labor.ts#laborToolEntries` (v4 fix) | source-verified | Pass |
| `rest_until_fit` is dispatcher-owned | `tool-catalog.md:47` | source-verified | Pass |
| Owner-only slots derive from owner hours and serviceable fleet | `engine/scheduler/capacity.ts#capacityResourcesForState` line 194, `#ownerHoursForState` line 370; `remediation-state.md` states crew = 1 + employed | source-verified | Pass |
| Night automations and carry-over run in scheduler | `engine/scheduler/index.ts#runScheduler` line 599; `runNightAutomations` at line 1858 | source-verified | Pass |

## Trace

- **Public tools/actions:** `start_work_order`/`activate_work_order` with `operatorId` = owner, `get_action_capacity`, `verify_field`, `manage_*` chores, `end_phase`, `advance_one_day`, `reflect`, `end_day`.
- **Schema:** clock tools have closed schemas; `wake_in_days` validated as integer 1–30 and clamped to horizon (`dispatcher.ts#clampSleepToHorizon`).
- **Handler/dispatcher:** guards in fixed order (call-id, serializability, size, 3-strike lock, phase, external labor, dry-run, undefined, owner injury, domain, bankruptcy, schema), then handler result committed.
- **Engine mutation:** owner hours consumed, machine/fuel bound, work-order progress advanced at scheduler dispatch.
- **Night caller:** scheduler Night automations plus labor Night passes (`labor-system.ts#runNightDomainPasses`).
- **Observation:** phase locks report `lockedUntilPhase`; round budgets surfaced in the prompt.
- **Ledger/NAV:** owner labor cost is zero (`engine/labor.ts#OWNER_LABOR_COST_CENTS_PER_HOUR = 0` line 280), so the constraint is hours, not wages.

## What works

The clock and dispatcher enforce real time accounting: multi-day sleep is clamped to the horizon, reflection is capped at three rounds, and an identical failing call is locked after three strikes. Owner-only capacity is derived from owner hours and the serviceable fleet, so a solo farm is not silently given phantom crew slots.

## What is broken or missing

Round budgets can truncate work if an agent spends calls on discovery; `MAX_ROUNDS_PER_DAY` is a fixed constant and no tool reports remaining rounds. `advance_one_day` skips interactive phases by design, so an agent that overuses it can miss per-phase opportunities (events, market windows). No runtime probe confirmed terminal-day reachability for a no-hire season.

## Fix

Add `roundsRemaining` and `phaseRoundsRemaining` to `get_action_capacity`, and include a `skippedPhases` preview in `advance_one_day` results.

## Regression scenarios

- **Positive:** owner-operated `activate_work_order` succeeds with capacity derived from owner hours and a bound machine.
- **Negative:** a 31-day `wake_in_days` is rejected/clamped, and an identical failing call three times returns `LIMIT_REACHED` with `lockedUntilPhase: 'next phase'`.
