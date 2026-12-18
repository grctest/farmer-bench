# Stage 7 - Profit

Whether a fixed-seed 365-day year rewards synchronising sensitive stages with
light and thermal time through yield, or whether day length is cosmetic. No
full-season run was executed for this audit; the figures below are
**committed-artifact** and **source-verified** only.

## Assessment

- Thermal time is the scheduler of the season: GDD-driven stage decides when a
  crop flowers, fills, matures and can be harvested, and therefore when
  frost/heat/pest hazards hit and when cash arrives. That is economically
  load-bearing (stages 3 and 6).
- The light-specific edge (photoperiod, vernalization) is confined to the one
  long-day crop, winter wheat, and that crop cannot be harvested inside the
  365-day horizon: its planting window is Aug 25-Oct 5 and its harvest window is
  July 5-20 of the following year (`winter_wheat.json`, ~11-58). For profit
  purposes day length is currently cosmetic in the scored horizon - the
  prompt's Critical caveat, still present.
- **No light-driven counterfactual lens exists.** `COUNTERFACTUAL_LENSES`
  (`src/farmbench/runner/lifecycle-drivers-environmental.ts`, ~1611-1624) has
  no photoperiod, vernalization, solar or day-length seam; the 120 published
  lenses cover soil, structure, herd, grade, power, market and other seams
  (`lat.md/validity-evidence.md#Counterfactual lens harness`). Without one,
  there is no priced evidence that light pacing is worth anything.
- **The reference year is unprofitable on every seed.** In
  `docs/reference/scripted-year-baseline.json`, all three attempts end with
  negative profit (roughly -23.0M, -27.5M and -16.6M cents from an opening NAV of
  ~35.1M cents), and `lat.md/validity-evidence.md` records that all three seeds
  are unprofitable for the lens harness. A profit-seeking agent starts from a
  losing scripted baseline, which makes any light-synchronisation edge harder to
  attribute.
- The solar input that paces winter wheat is itself phase-shifted in two ways
  (H1 day length, M5 solar envelope), so even the mechanism that exists is not
  trustworthy enough to price.

## Assessment of the edge

GDD is consequential; light is not yet. Priority order:

1. Fix the day-length calendar basis (H1) so photoperiod is physically right.
2. Make a light-sensitive crop harvestable in-year, or explicitly price winter
   wheat as a multi-year/cover asset (C1).
3. Add a photoperiod/vernalization counterfactual lens so the edge has a priced
   delta (C1).
4. Then wire solar for all response classes (M1) and expose the response class,
   critical day length and per-class factors (M2).
