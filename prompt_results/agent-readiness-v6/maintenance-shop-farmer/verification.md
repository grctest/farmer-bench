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

## Enhancement pass

Re-verified against current source (read/grep only; no dispatcher probe, no runtime):

- MSH-01: `upgradeShopBayHours` (`engine/shop.ts:115-132`) returns `costCents: 0` and
  never calls `pay(...)`; the `upgrade` action is exposed at `registry/shop.ts:102-112`.
  Confirmed.
- MSH-02: `orderParts` re-stamps a merged line with `line.arrivesDay ?? arrival.day`
  (`engine/shop.ts:189-194`); `onHandParts` reads the single stamp (`:214-221`).
  Confirmed.
- MSH-03: `openRepairJob` has no per-machine guard (`:289-331`), and
  `completeRepairJob` sets `outOfService: false, readyTick: 0` unconditionally
  (`:423-438`). Corrected scope: breakdown (`machinery-system.ts:502-508`) and fire
  (`machinery.ts:2379-2381`) own the same fields, so completion erases their downtime
  too; `bookCustomHireReplacement` overwrites `workshopJobId` (`shop.ts:778-789`).
- MSH-04: replacement records carry `conditionGain: 0` (`shop.ts:744-756`) and are
  completed through the same repair path (`:423-438`). Confirmed.
- MSH-05: infrastructure overdue is `asset.dueDay < state.clock.day` (`shop.ts:278`).
  Confirmed.
- MSH-06: bay hours, part decrement and `outOfService: true` are applied even when
  `appliedGain` is 0 (`shop.ts:305-334`). Confirmed.
- NEW-01: every `quoteRepairReplacementCover` caller passes `bookedCrewDays: 0`
  (`shop.ts:399,524`), so `customHireWindowAvailable`'s capacity gate
  (`:591-605`) is inert. New Low.

Could not verify: the on-hand/arrival behaviour was read statically only; no dispatcher
probe was authorized, so repeat-order timing is not runtime-probed. Preventive-vs-reactive
economics remain unproved.

Queries used in this pass: `grep` for `workshopJobId|partsStatus`, `repairTimeDays`,
`outOfService: true`, `machineGrounded`, `withRecomputedResale`; reads of
`engine/shop.ts` (whole file), `tools/registry/shop.ts` (whole file),
`engine/machinery.ts:288-302,538-570,695-707,2368-2384`,
`engine/machinery-system.ts:490-529` and `engine/events.ts:1022-1036`.

Evidence classes: source-verified only. No committed artifact or runtime evidence was
used in this pass.
