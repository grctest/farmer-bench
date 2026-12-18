# Stage 6 - Yield and profit

## Assessment

- N lost to denitrification and leaching leaves the pool that crop uptake
  draws from: `applyCropNutrientUptake` returns a nutrient sufficiency,
  agronomy folds it into `nutrientQuality` (`agronomy.ts` ~1433, ~2017-2019),
  and `dailyQualityProduct` compounds it into harvested yield. Lost N also
  forces replacement fertilizer spend - a real profit channel
  (source-verified through stages 2-5).
- Wet-spring retention now **reaches settlement**:
  `fertilizer.ts#nitrogenRetentionForApplication` (~31-47) is applied to the
  N actually added by `crop-operations.ts#applyFertilizerWorkOrder`
  (~561-575) and the zoned commit (`crop-zone-commit.ts` ~1397-1408). This
  resolves the previous L1.
- But the spring-rain input is still caller-asserted and defaults to 0
  (`work-order-planning.ts` ~425), the inhibitor flag is free
  (`nutrient-timing.ts` ~48), and the factor is invisible after booking. The
  incentive is inverted: under-declaring spring rain keeps more N, and the
  state-derived helper `wetSpringRetentionFromHistory` is uncalled. (F1)
- Controlled drainage - the obvious water-management lever - currently drains
  *more* than a free outlet near field capacity, so using it suppresses the
  anaerobic window instead of managing it. (F2)
- No fixed-seed 365-day run was executed in this audit. The committed
  reference year is unprofitable on all seeds
  (`docs/reference/scripted-year-baseline.json`, **committed-artifact**:
  opening NAV 35,110,638 cents vs terminal 12,064,668 cents on seed 1), so it
  cannot demonstrate an N-loss-responsive edge.

## Assessment of the edge

The edge is real if the agent can (a) see impending loss, and (b) act before
it. Today (a) is only current-state (F8), (b) has a working free-outlet
drainage lever but an inverted controlled-drainage lever (F2), and the
wet-spring planning input rewards misreporting (F1). The most valuable fixes
are state-derived spring rain at settlement, a corrected controlled-drainage
threshold, and a forecast-aware loss-risk read.
