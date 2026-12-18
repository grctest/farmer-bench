# Stage 2 - Placement

## What works (source-verified)

- `manage_bees place` and `reposition` are real state-changing actions
  (`registry-livestock-bees-actions.ts#manageBeesPlace`,
  `#manageBeesReposition`); a second `place` is refused and `reposition` is the
  follow-up path.
- Siting geography comes from persisted seams, not caller labels:
  `apiary-quality.ts#apiaryGeographyFromLandscape` reads the field/stand plan
  and water check, `#geographyForageFactor` prices bloom distance, water,
  shade and windbreak, and the result is stored as `geographyBasis`.
- `bloomBonusForField` adds a 1.25x nectar multiplier for blooming fields over
  the `FORAGE_CUT_NECTAR_WINDOW_DAYS` window, and the colony tick multiplies it
  into nectar flow (`bees.ts#createApiarySystem`).
- Unplanned moves cost health (`bees.ts#hiveMoveStress`), and
  `assessHiveSiting` prices stock-route, water-point and spray-adjacent hazards.

## Gaps for an agent

- **Medium - BEE-14:** `BLOOM_CROPS` (apiary-quality) omits soybean, apple and
  other crops that `CROP_POLLINATION` (bees) pays for. Placement near them is
  scored as 3 km from bloom (geography x0.6) and fed dearth rations.
- **Medium - BEE-10:** move cost is priced from caller `labourRateCentsPerHour`
  (0 makes it free), `distanceKm` is unvalidated (negative -> `HARNESS_ERROR`),
  and the move-stress cost is not quoted before the move.
- **Low:** `placementFactor` is stamped once and never re-derived as the field's
  crop or bloom changes; `get_apiary_quality` does not publish the effective
  placement factor (only the basis), and the `place` refusal for an already
  configured colony names no enabling tool (`reposition`).

## Verdict

**Reachable and functional**: siting and bloom set a real nectar baseline,
with a crop-list split and caller-priced move costs to fix.
