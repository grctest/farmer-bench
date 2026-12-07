# Verification

## What was verified

- `manage_shop` is registered once (`src/farmbench/tools/registry/shop.ts:23`) and
  spreads into `machineryToolEntries` (`src/farmbench/tools/registry/machinery.ts:1580`).
- Parts ordering, on-hand gating, maintenance-due, repair open/complete and the stable
  full-condition valuation basis were traced in `src/farmbench/engine/shop.ts` and
  `src/farmbench/engine/machinery.ts`.
- `withRecomputedResale` is the canonical condition write and has live callers for wear,
  repair, fire, harvest loss and event damage (`machinery.ts:295,454,2378`;
  `crop-completion-harvest.ts:316`; `events.ts:1029`).
- MSH-12 is resolved in current code: event damage recomputes resale
  (`src/farmbench/engine/events.ts:1029-1032`).
- `schedule_maintenance` and `repair_machine` are registered
  (`src/farmbench/tools/registry/machinery.ts:1584`;
  `src/farmbench/tools/registry/machinery-repair.ts:43-47`).

## What was not verified

- No fixed-seed 365-day dispatcher run; runtime is **not re-probed**.
- Preventive-vs-reactive economics are **not established**.
- I did not run `bun test`, the check chain, a model provider or the lat CLI.

## Queries used

- `grep "condition: 0|applyMachineFireDamage|withRecomputedResale" src/farmbench/engine`
- `grep "schedule_maintenance|repair_machine|repairToolEntries" src/farmbench/tools`
- `grep "serviceMachines|serviceDue|maintenanceScheduled" machinery-system.ts`
- Direct reads of `lat.md/machinery-labor.md`, `lat.md/scheduler.md`,
  `src/farmbench/engine/shop.ts`, `src/farmbench/tools/registry/shop.ts`,
  `src/farmbench/engine/machinery.ts` (value basis) and `src/farmbench/engine/events.ts`.

## Evidence summary

| Class | Count |
| --- | --- |
| source-verified | all gates and 6 findings |
| committed-artifact | 0 |
| runtime-probed | 0 |
| historical | 0 |

## Fixed setup

Seed 42, current ruleset, opening scenario "standard diversified farm", horizon 365 days.
Runtime: not re-probed.
