# Stage 7 - Profit

**Contract:** does a fixed-seed 365-day year make the regime baseline consequential, or is it a
cosmetic label?

**Result:** the regime is mechanically consequential - it shifts the season's weather, which moves yield, costs and risk - but a single 365-day run exercises at most one regime and one boundary, and the committed reference lens is a synthetic yield patch that never touches the regime. No runtime probe was run, so no profit claim is made.

## Source chain

- Fixed-seed year: `farmbench run --driver scripted_farm_year --seed 1` (`README.md:61-63`); the
  scripted year reference is unprofitable on seeds 1-3 (`README.md:3`,
  `docs/reference/scripted-year-baseline.json`). A two-year variant exists
  (`README.md:62`, `--years 2`).
- Regime-to-yield paths: shifted weather feeds GDD, water/heat/frost stress, disease pressure and
  harvest quality (`src/farmbench/engine/weather.ts:1988-2032`,
  `src/farmbench/engine/agronomy.ts`, `src/farmbench/engine/crop-zones.ts:1861-1972`).
- Costs: irrigation demand (`et0Mm`), heating/venting energy in protected structures, and work
  delays through the work window (`work-windows.ts`). Market prices are not regime-linked except
  through weather-driven events.
- Reference lens: `cropLens('multi-year-climate-regime-farmer', 'growing crops yield', 170, 60,
  ['stable-regime', 'adverse-regime'])` (`src/farmbench/runner/lifecycle-drivers-environmental.ts:879-882`),
  implemented by `cropTransform` (`:312-321`) and `pairedCropStand` (`:283-310`).

## What works

- A regime really changes the year's weather baseline (warm/dry, cool/wet, heat, cool), so a
  strategy that ignores it can be disadvantaged by water stress or disease.
- The agent can see the regime and its duration, so it can plan the remainder of the year.
- Multi-year durations and history are persisted, so a longer run (`--years 2`) would carry the regime
  across the boundary.

## What is broken or missing

1. **C-07 (new) - the reference lens is a proxy and never exercises a regime.** The lens only
   changes the first field's stand yield (170 vs 60 bu); it does not change the regime, the seed,
   the weather path, or any management. It is not marked `proxy: true`. The committed artifact shows
   `deltaCents: 1760000` for this lens on seed 3, consistent with the same stand transform used by
   other crop lenses. It cannot support a claim that regime-aware planning pays.
2. **The scored horizon cannot test multi-year persistence.** Year zero's regime lasts 1-5 years and
   a 365-day run ends at the first boundary at most, so the "sequence generator" edge is not
   measured in one scored year.
3. **No neglect-vs-plan comparison.** Nothing pairs a crop/planting plan chosen for the regime
   against a regime-blind plan on the same seed.
4. **The overall scripted year is unprofitable on all reference seeds**, so a regime-specific
   profit delta could not be isolated from the baseline even if the run were exercised.

## Fix

- Replace the `cropLens` regime entry with a paired regime lens: same seed and state, one arm plants a regime-appropriate crop/timing and one plants a fixed default, both through the real agronomy and work-order path; record yield, cost and NAV deltas. If that is too large, mark the current spec `proxy: true` and rename the seam.
- Add a two-year reference run so persistence and whiplash suppression are exercised before any profit claim.

## Regression scenarios

- **Positive:** the paired lens shows a non-zero NAV delta only when the regime differs between arms, and a drought-adapted plan beats a fixed plan in a drought seed while losing in a wet seed.
- **Negative:** with identical regimes both arms hash identically and the delta is 0; the neutral regime reproduces the current reference hashes.
