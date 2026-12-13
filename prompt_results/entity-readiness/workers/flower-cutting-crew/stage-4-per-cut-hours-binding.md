# Stage 4 - Per-cut hours and the work-order binding

Question: does each flower cut book per-cut hours derived from acreage and `stemCutRate` through `dailyLaborCycle`/`updateWorkerDay`, bounded by `OWNER_OPERATOR_BANDS`, `workerWithinDailyShiftCap` and the daily shift cap, with `HOURS_PER_ORDER_PHASE_TICK`/`operatorHoursWorkedOnDay` reconciling? Zero-hour cuts or notice-only hours are Critical.

## Verdict

Partially functional. Per-cut hours are real and bounded, but the crew binding is a machine-operator harvest plus a contractor crew, not a flower-cutter crew, and the completion can still book a cut with zero worker hours via a cash fallback (FCC-03).

## Evidence matrix

| Check | Authority / exact symbol | Evidence class | Result |
| --- | --- | --- | --- |
| Per-acre hours | `src/farmbench/engine/labor.ts#FLOWER_CUT_HOURS_PER_ACRE` 12/8 (19-22), `#flowerCutHoursForAcres` (193-197, capped at 24 h) | source-verified | Pass |
| Per-cut hours from stem rate | `labor.ts#FLOWER_CUT_STEM_CUT_RATE` 2500, `#flowerCutBookedHours` (26-39) | source-verified | Pass |
| Worker hours applied | `postFlowerCutLabour` lines 285-295: `updateWorkerDay(worker, {hoursWorked, overtimeAllowed, overtimeMultiplier: OWNER_OPERATOR_BANDS.overtimeMultiplier})` then `recordOperatorHoursWorked` | source-verified | Pass |
| Daily shift cap | `labor.ts#withinOperatorDailyShiftCap` (536-553): worked + chore + requested <= shiftHours * 1.5 | source-verified | Pass |
| Owner band | `labor.ts#OWNER_OPERATOR_BANDS` from `catalog/data/labour/labour.json` (`max_hours_per_day: 12`, `overtime_multiplier: 1.5`) | source-verified | Pass |
| Hours reconcile with the day seam | `labor.ts#operatorHoursWorkedOnDay` (506-520) reads the same seam `recordOperatorHoursWorked` writes (558+), clamped to 24 | source-verified | Pass |
| Order binding books this crew | The harvest order binds a `machine_operator`; the hand crew is a separate `manage_harvest` booking (`harvest-logistics.ts#bookCustomCrew`); the cut hours are booked only at completion | source-verified | Partial |
| Zero-hour cut impossible | `postFlowerCutLabour` returns a reason when hours <= 0, but `crop-completion.ts:1610-1645` ignores it and still completes with a cash charge | source-verified | **Fail - FCC-03** |
| Owner path | `recordOperatorHoursWorked` is a no-op for `W-owner` (`labor.ts:565-567`) and `ownerLaborCostCents` is 0 (published, `labor.ts:479,619-624`) | source-verified | Design: unpriced owner hours |

## Trace

When a worker posts, `postFlowerCutLabour` derives `hours = min(24, acres × 12 or 8)` from the published per-acre table, checks the day's remaining shift band, advances the worker's fatigue/pay through `updateWorkerDay`, accumulates the hours on the worker seam through `recordOperatorHoursWorked`, and records a keyed `FlowerCutLabourPosting` with the computed pay. Scheduler orders charge `HOURS_PER_ORDER_PHASE_TICK` (2 h) per phase tick through the operator seam independently; the two accumulations share the same day seam, so the cap sees both.

The binding is incomplete: the work order itself is a `harvest` order bound to a machine operator, and the hand crew is a separate contractor booking. No work order carries operation `cut_flowers`, so the cutter specialty crew is never the bound resource. And when no worker posts (owner-only, injured worker rejected by shift cap, missing PPE), completion still mints the lot and books a cash labour charge instead of refusing.

## Findings

- **FCC-03 (High)** - completion ignores the posting refusal and completes the cut.
- **FCC-01 (High)** - the bound operation is `harvest`, not `cut_flowers`.

See [findings-and-fixes.md](./findings-and-fixes.md).
