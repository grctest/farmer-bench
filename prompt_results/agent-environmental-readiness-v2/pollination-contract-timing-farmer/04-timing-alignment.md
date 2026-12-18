# Stage 4 - Timing alignment

Re-audit, source-verified; no runtime probe was run.

## What works

- Each phase inside the window, `bees.ts#createApiarySystem` increments
  `bloomOverlapDays` by `1/PHASES_PER_DAY` when any contracted colony's seam
  field is in `floweringFieldIds` (lines 1559-1580). `floweringFieldIds` is
  built from live stand state - persisted `stand.stage` or
  `stageForGdd(stand.gddAccrued, stand.gddTarget)` (lines 1095-1110).
- Overlap is measured against real stand state, not the offer's projection,
  and is persisted on the contract each tick. It is day-equivalent: the system
  runs every phase and adds `1/PHASES_PER_DAY`, so four phases make one day
  (the older F38-04 "counts ticks" concern is resolved).
- Acceptance cannot happen after the window starts, so the whole rental
  window is in the future when signed.

## Gaps for an agent

- **Overlap is not projected before acceptance** and the two published
  projections disagree (offer: one day's GDD; field: fixed 12 GDD/day) (M2).
- **Overlap is not priced.** `bloomOverlapDays` is a boolean gate at
  settlement (`> 0`), not a factor; one overlapping day pays the same as
  thirty (H2).
- **End-day trap.** Delivery also requires the stand to be `flowering` on the
  contract end day, which is the 70% GDD boundary - so under the offer's own
  projection the stand is already `grain_fill` at settlement and the contract
  settles as booking despite overlap (H2).
- **Wrong-year overlap.** `contractsWithOverlap` does not check
  `contract.yearIndex === completedClock.yearIndex`, so a next-year contract
  can accrue overlap during the current year's bloom (part of M9).
- Flowering is judged with raw `stageForGdd` rather than the stand's own
  `stageForStandGdd`/`stand.stage` in several places (L4).

## Verdict

**Aligned at settlement, but not predictable and not graded.** The gate reads
real flowering; the agent cannot forecast it, and the end-day boundary can
turn a real overlap into a booking.

## Fix

Define delivery as `bloomOverlapDays > 0` with live colonies (or extend the
window past the flowering boundary), publish a projected overlap per offer,
and add the year check to overlap accrual.
