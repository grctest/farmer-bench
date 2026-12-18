# Stage 7 - Profit

Question: does a fixed-seed 365-day year reward aligning hives to bloom
windows and punish mowing blooming nectar, or is the calendar inert?

## Assessment (source-verified, no run executed)

- **Crop bloom pays, but asymmetrically.** A hive seamed to a flowering
  `BLOOM_CROPS` stand gets 1.25x nectar; the same hive outside anthesis gets
  0.7x (bare/between blooms) or 0.3x (45-day cut blackout), and weather forage
  falls to 0.3 when the linked field is not blooming
  (`apiary-quality.ts` 484, 902-946; `bees.ts` 1246-1304). Linking during bloom
  is a ~25% gain; linking at the wrong time is a 60-90% loss.
- **The best honey strategy is to avoid linking.** Unlinked colonies get full
  flow for the whole catalog season (days 60-240) with no bloom penalty, and
  `near_bloom` pays 1.15 with no bloom requirement (R-H1, R-M6). A rational
  agent keeps hives in the yard, which defeats the bloom-calendar persona.
- **The wildflower calendar is not a profit lever.** It never adds nectar; it
  only discounts linked hives outside its windows (R-H1).
- **Mowing punishment is partial.** Forage/pasture cuts trigger the 45-day
  blackout; terminating other blooming crops does not (R-M1).
- **The named counterfactual does not test this.** `bloom-calendar-farmer` in
  `runner/lifecycle-drivers-environmental.ts` (1121-1124) patches corn yield
  (165 vs 75 bu/ac), not honey (R-L10).
- No fixed-seed 365-day run was executed in this audit. The previous report's
  note that reference seeds are unprofitable is
  `docs/reference/scripted-year-baseline.json` - committed-artifact, not
  re-verified here.

## Assessment of the edge

The mechanics that could make bloom timing profitable exist but currently
favour ignoring them. The agent's edge would be calendar knowledge; today the
engine rewards not linking, penalises linking outside bloom, and ignores
wildflower windows. Fixing R-H1 (calendar as a nectar source), R-M6
(bloom-gated placement), R-M7 (unlink) and R-M1 (blackout on terminated bloom
crops) is the priority, and R-L10 should price a honey counterfactual so the
lens has evidence at all.
