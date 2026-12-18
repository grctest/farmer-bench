# Stage 4 - Mowing blackout

Question: when a bloom crop is mown, does nectar actually blackout and honey
gain fall, or is it cosmetic?

## What works (source-verified)

- `bloomBonusForField` checks the cut first (`apiary-quality.ts` 912-923):
  within 0-45 days of a cut it returns `FORAGE_DEARTH_FLOOR` (0.3), regardless
  of crop bloom, with the note "flower strip mown with the forage: dearth
  rations until regrowth".
- The colony tick passes the seam field's cut ordinal (`bees.ts` 1259-1266)
  and the blackout multiplies daily nectar (1268-1304); sustained dearth also
  debits health after the grace ticks (1328-1338).
- `lastForageCutDay` is written by a forage cut (`forage.ts#beginForageCut`,
  535-546) and by `manage_pasture cut` (`field-work.ts` 1663-1672).
- `fieldNectarWindow` (`observe-views.ts` 704-741) and
  `apiaryObservationProjection` (`apiary-quality.ts` 1198-1314) publish
  `nectarBlackout`, `cutBlackoutUntilDay` and a basis, so the consequence and
  its counterfactual are visible in observation and `manage_bees inspect`.

## Gaps for an agent

- **A blooming cash crop cannot stamp the blackout.** `terminate_crop`
  (`crop-completion.ts` 1778-1789) clears the stand without a stamp, and
  `terminate_cover` (`crop-operations.ts` 1621-1639) does not stamp either -
  even though the same cover_mix stand stamps when mown through `mow_forage`.
  The field is documented as "last pasture/forage cut"
  (`state/field-state.ts` 133-135). R-M1.
- **`cutBlackoutUntilDay` can exceed 365** for a late cut (day 350 -> 395)
  because it is `cutDay + 45` with no year wrap (R-L2; `observe-views.ts` 733,
  `apiary-quality.ts` 1265).
- **The blackout hint is wrong:** `enablingTool: 'harvest_field'` while
  harvesting cannot clear the blackout (R-L6).
- **The blackout is binary for 45 days**, with no regrowth curve (R-L1).
- `lat.md/land-water.md` does not document mowing a standing crop; the cut
  semantics live in `lat.md/crop-operations.md` and `lat.md/crops.md`.

## Verdict

**Functional for forage and pasture, cosmetic for other bloom crops.** A
forage/pasture cut really blacks out nectar; terminating any other blooming
crop does not.
