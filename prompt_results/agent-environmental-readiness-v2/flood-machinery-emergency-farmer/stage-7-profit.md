# Stage 7 - Profit: does a fixed-seed year reward mitigation and punish neglect?

## What works (source-verified)

- The economics are real, not notice-only: containment costs 9,000c and stops a 22,000c
  per-window loss stream (up to four postings) plus per-event asset condition loss, while neglect
  accrues cash losses and NAV write-downs (`advanceIncidentsNight`, `applyFloodAssetExposure`,
  `scoring.ts`).
- A flood-exercising path exists: the `flood_response` lifecycle driver doubles
  `shockFrequencyMultiplier` (`src/farmbench/runner/lifecycle-drivers.ts`) and the
  `flood-response-year` scenario is registered in `scenario-library.ts`; a NAV-ratio band check
  (0.3-3, provisional) guards the driver result.
- The agent can arm a flood deterministically through the events tool (`armCatalogEvent`), so a
  fixed-seed year can include the loop even when the 0.08 draw misses.

## What is broken or missing

- **No counterfactual that responds vs neglects.** The `flood_response` driver runs the scripted
  crop-and-layer farm with a doubled shock rate; it does not respond to floods, and no test or
  reference asserts that a responding arm ends with higher NAV/cash than a neglect arm. The only
  paired lens for this prompt is a static machine-condition patch, not the emergency loop.
- **The flood may not happen.** At p=0.08 per year, a fixed-seed 365-day run often has no flood;
  the audit cannot claim the loop was exercised for a given seed without a run (not re-probed
  here).
- **Neglect is cheap after escalation.** Losses cap at four and asset exposure stops after
  escalation, so the punishment is bounded and front-loaded (FME-01).
- **Mitigation is overbroad and free in-window**, so the "reward" is larger than a realistic
  targeted response would be (FME-03).

## How to fix

1. Add a paired driver/test: same seed, one arm responds to every flood incident (targeted
   assets), one arm ignores it; assert the responding arm's terminal NAV and cash are higher and
   that the difference is bounded by the published costs.
2. Publish the flood probability and the armed-flood tool in the orientation so an agent can
   force exercise.
3. Remove the four-loss cap and the escalation exposure gate so neglect stays expensive
   (FME-01).
4. Scope mitigation to exposed assets and price it (FME-03).
