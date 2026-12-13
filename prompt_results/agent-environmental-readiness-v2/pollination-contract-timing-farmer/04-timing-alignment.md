# Stage 4 - Timing alignment: rental window versus actual flowering

Verdict: **WORKS** for the gate; **PARTIAL** for the reporting.

## Evidence

- The apiary tick keeps `floweringFieldIds` from the stand stage or
  `stageForGdd` (`bees.ts` 1109-1124).
- For every accepted contract inside its day window, `bloomOverlapDays`
  increments when any contracted colony's seam field is flowering
  (`bees.ts` 1552-1572).
- At settlement, delivery requires the stand to be non-failed, the crop to be
  pollination-sensitive, the stand to be flowering, `bloomOverlapDays > 0`,
  and the colony to be alive (`bees.ts` 1674-1698).
- `stageForGdd` is the same stage authority used by the offer projection
  (`phenology.ts` 465-479), so offer and settlement agree on the band.

## What is broken for an agent

1. `bloomOverlapDays` increments once per tick, not once per day: the apiary
   system runs four phases per day, so a fully overlapping day adds 4. The
   `deliveryBasis` then reports "flowered N day(s)" at four times the real
   count (`bees.ts` 1568, 1797). The `> 0` gate is unaffected, but the
   published number is wrong. See F38-04.
2. Coverage at settlement counts raw delivered colonies
   (`fulfilledColonies`, 1699), while the pollination service the crop gets is
   health-weighted `effectiveHives` (`bees.ts` 700-725, 793-807). A half-dead
   hive satisfies coverage but delivers half service. See F38-05.
3. The agent cannot see `bloomOverlapDays` during the window except through
   the persisted contract field; there is no per-day progress readout.

## Fix

- Increment `bloomOverlapDays` once per day (guard on phase or derive from the
  overlap set), and weight coverage by colony health/placement (F38-04,
  F38-05).
