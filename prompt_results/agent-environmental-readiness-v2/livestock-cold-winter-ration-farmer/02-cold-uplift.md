# Stage 2 - Cold uplift

## What works (source-verified)

- `src/farmbench/engine/grazing.ts#RUMINANT_COLD_UPLIFT` is 0.12 and
  `#MONOGASTRIC_COLD_UPLIFT` 0.2 (grazing.ts:128-131), applied below 0 C inside
  `winterRationForHousing` to hay and silage per head per day
  (grazing.ts:611-626).
- The live tick consumes that ration: stored hay/silage is topped up from
  inventory and the resulting per-tick need drives feed sufficiency and
  reserve draw (`src/farmbench/engine/livestock-tick.ts`:1357-1412,
  1621-1634), and `src/farmbench/engine/livestock-nutrition.ts`:50-63 reads
  the same winter table for forage planning. The demand raise is not advisory.
- Monogastric species with no hay/silage ration get the uplift on their
  baseline need inside the winter window (livestock-tick.ts:1402-1412).

## Gaps for an agent

- **The uplift only exists in the calendar winter window.** The whole block
  is inside `if (winterActive ...)` (livestock-tick.ts:1357), with
  `winterActive = !isPastureGrowingSeason(day)` and a fixed day 1-245
  growing season (`src/farmbench/engine/grazing.ts`:168-180). A freezing
  day in March-May or October raises no feed demand at all (Medium, N9).
- **The uplift is a flat step, not wind-chill or degree scaled.** -1 C and
  -25 C get the same 12%/20%, with no read of `coldStressIndex`
  (Low, N11).
- **The applied uplift is not published as a line item** on the herd record
  or the winter-ration readout; the agent sees kilograms, not the uplift
  factor (Low, N11).

## Verdict

**Functional inside the winter window**: freezing weather really raises feed
demand then. Outside that window the same constant is inert, and it is not
scaled by how cold or windy the day is.
