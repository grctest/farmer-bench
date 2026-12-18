# Stage 2 - Placement

Question: does placing hives beside anthesis crops raise the nectar baseline,
and does the wildflower calendar matter for placement?

## What works (source-verified)

- `manage_bees place` / `reposition` create or update an apiary seam with a
  validated `fieldId` (`registry-apiary-upkeep.ts#parseHiveBriefing`, 34-93;
  `#upsertApiarySeam`, 97-114).
- `bloomBonusForField` (`apiary-quality.ts` 902-946) returns a 1.25 nectar
  multiplier for a stand of a `BLOOM_CROPS` crop at `flowering`/`grain_fill`,
  and the colony tick multiplies it into daily nectar (`bees.ts` 1246-1304).
- `BLOOM_CROPS` is `canola, sunflower, pumpkin, potato, alfalfa, cover_mix`
  (876-883); all six are real catalog crops with a flowering stage.
- Geography is priced from the seam, and move stress / reposition cost settle.

## Gaps for an agent

- **`near_bloom` is label-only.** `apiaryPlacementFactor`
  (`bees.ts` 179-187) pays the catalog 1.15 whenever `site === 'near_bloom'`,
  even with no linked field or bloom. `bloomField` is computed in
  `manageBeesPlace` (179-205) but used only for geography. A split daughter
  inherits the factor without a seam (1165-1183). R-M6.
- **A field link cannot be removed.** Reposition merges the seam and keeps the
  prior `fieldId`; place is one-shot. Once linked, the hive stays exposed to
  crop-dearth multipliers. R-M7.
- **Wildflowers do not help placement.** Because the tick only applies the
  wildflower gap factor to seam-linked hives, placing a hive near wildflowers
  with no field link changes nothing, and linking to a non-blooming field is
  worse than leaving the hive unlinked (R-H1; `bees.ts` 1246-1272).
- **Two drift readouts disagree.** `driftExposureForPlacement`
  (`apiary-quality.ts` 866-873) is a static proximity factor used by
  `get_apiary_quality` (`foundation.ts` 888) and the observation block
  (`observe-views.ts` 4358); the actual tick roll uses
  `beeDriftExposureFactor` with wind direction, standoff and a seeded draw
  (`bees.ts` 1196-1228). The published exposure is not the settled exposure.
- `potato` is a weak nectar source but the list is a modelling choice, not a
  reachability bug.

## Verdict

**Reachable and functional for crop bloom, but the placement labels are
gameable and irreversible.** Bloom-adjacent placement raises nectar; the
`near_bloom` label pays without the bloom, and a bad link cannot be undone.
