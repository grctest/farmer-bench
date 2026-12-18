# Stage 5 — Profit: does a fixed-seed drought year carry a real yield and cash penalty?

Lens question: *does a fixed-seed drought year show a real yield and cash penalty versus a
non-drought counterfactual?*

## Intended design

- `lat.md/crops.md#Yield and harvest`: yield is potential reduced by water, nitrogen, heat, frost,
  lodging and pests; live water stress is the ET-deficit path `1 - Y/Ym = Ky * (1 - ETa/ETm)`
  via `WATER_STRESS_KY` / `etDeficitYieldFactor`; `waterStressKyDiagnostics` is the agent-facing Ky
  readout. `yieldPotential` and `harvestedYield` apply the factors; `harvestToInventory` mints lots.
- `lat.md/weather.md#Field weather`: under drought `et0` is raised 1.5× at quarter-day scale in
  the soil flux path, so drought raises potential ET even before any irrigation decision.
- `lat.md/scoring.md#NAV and counterfactual evidence`: published lenses are paired
  careful-vs-control comparisons on a fixed seed with a `nav` or `cash` metric and a positive
  careful-minus-control delta; the committed artifact is `docs/reference/scripted-year-baseline.json`.
- `lat.md/scoring.md#NAV and outcomes`: `scoreFarmRun` folds `computeNav` and
  `forcedLiquidationNav`; cash, growing crops and harvested lots all enter NAV.

## What works (source-verified)

1. **The yield consequence of refused water is live, not advisory.**
   `etWaterQualityFactor` (`agronomy.ts:182–197`) feeds the stage-weighted Ky ET-deficit factor into
   the daily quality product; `waterStressKyDiagnostics` (205–216) publishes the live Ky for the
   crop/stage; `etDeficitYieldFactor` (`yield.ts:312`) applies `1 - Ky*(1 - ETa/ETm)` floored at 0.
   `settleFieldWeatherAndSoil` raises `et0` by 1.5× under `droughtActiveForState`
   (`agronomy.ts:1280,1952`), so a drought year increases ET demand while the well cut reduces
   the water available to meet it. A refused/clamped pass therefore reaches harvested yield
   through lower soil water → larger ET deficit → lower daily quality → lower `biologicalYield`.
   `lat.md/crops.md#Yield and harvest` confirms the legacy `waterStressFactor` is advisory only;
   the live path is the ET-deficit one.
2. **Harvest and settlement are real.** `crop-completion.ts` routes `irrigate_field` effect data
   to `applyIrrigateCompletion` (1769–1770) and harvest completion to graded lots; harvested value
   reaches inventory and NAV. Energy debits reach cash and `computeNav` (`scoring.ts:839`).
3. **Drought lenses exist for yield and pasture.** `COUNTERFACTUAL_SPECS` includes
   `drought-pasture-failure-livestock-farmer` (`lifecycle-drivers-environmental.ts:918–924`) and
   `drought-heat-at-bloom-farmer` (1125–1127); both appear in the committed artifact
   (`docs/reference/scripted-year-baseline.json:629,899`). So drought *yield* risk is evidenced.
4. **Fixed-seed comparability infrastructure exists.** `weatherYearFor`
   (`weather.ts:1707–1726`) generates a regime-aware year per seed; `runLensCounterfactual`
   and `COUNTERFACTUAL_LENSES` (`lifecycle-drivers-environmental.ts:1613`) run paired arms on a
   fixed seed, and `scenario-library.ts` reads metric through `lensMetric`.

## What is broken / missing for the agent

- **F3 — no paired supply-side drought lens.** A grep of
  `lifecycle-drivers-environmental.ts` finds no `well_drought` / `well_normal` lens: the only
  `well`/`irrigation` entries are `flood-waterlogging-farmer`, `soil-texture-water-physics-farmer`,
  `dryland-water-stress-farmer`, `stock-water-freezing-farmer` and
  `irrigation-winterisation-farmer`. The committed artifact likewise has only the two
  drought-yield/pasture entries. Consequently there is **no committed evidence** that a
  drought-supply refusal produces a positive yield loss, cash loss or NAV loss versus a
  non-drought counterfactual on a fixed seed.
- **The cash direction is genuinely ambiguous.** Drought cuts deliverable litres by 25% (less
  pumping, lower energy bill under the current drought-blind pricing) while also raising ET and
  cutting yield. `scoring.md` says a lens passes only when careful-minus-control is strictly
  positive; without a paired lens nobody can state the sign. The prompt's requirement that a
  drought year "show a real yield and cash penalty" is therefore unverified, not demonstrated.
- **F2 undermines the counterfactual even if one were added:** a regime-only drought year would
  take the ET/yield penalty but none of the supply penalty, so a lens that arms only a climate
  regime would measure the wrong mechanism.
- **No runtime re-probe was performed** (operator constraint). The statements above are static
  source/artifact findings; no fixed-seed dispatcher probe or test was executed, so I do not claim
  a measured NAV delta.

## Exact fix

1. Add two lenses to `COUNTERFACTUAL_LENSES`
   (`src/farmbench/runner/lifecycle-drivers-environmental.ts:1613`): `well_drought` and
   `well_normal`, both with a domestic-well right and an irrigated crop stand. Arm an active
   `drought` event in the careful arm (or a seeded drought regime once F2 is fixed) and leave the
   control undrought; set `metric: 'nav'` (and optionally publish `cash` and yield via the lens
   data), and assert careful-minus-control is strictly positive.
2. Regenerate `docs/reference/scripted-year-baseline.json` with `scripts/check-reference-year.ts`
   so the artifact carries the paired lens on the committed fallback seed (`'3'`, with seeds
   `['2','3','1']` tried in order), and update the profit prose.
3. With F1 fixed, the paired lens will capture both the higher per-litre energy and the lower
   yield; publish `energyKwh`/`costCents` deltas beside NAV so the sign of the cash effect is
   auditable rather than inferred.

**Stage verdict:** yield consequence is wired, but the profit claim is unevidenced for this lens.
Finding F3 (plus F2 as a prerequisite).
