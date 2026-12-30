# 5. Profit — does a fixed-seed spike year settle a real loss?

## Scope and intent

The lens must change the one scored outcome. Per [[scoring#NAV and outcomes]]
the run is scored on year-end NAV; a seeded spike year should be measurably
worse than the same seed without the spike, through real settlement (not a
notice).

## What works

- **The loss reaches scored state, not just a notice.** In the paired seed-1
  probe ([probes/probe-profit.seed1.ts](probes/probe-profit.seed1.ts)) a corn
  stand on `F-001` (40 acres) is run from planting day 60 to the end of the
  summer spike window (day 186) twice: once normally and once with the seeded
  uplift cancelled (by lowering the persisted regime `temperatureDeltaC` by
  `uplift / severity` on spike days).
  - With spike: `stage: 'failed'`, `deathCause: 'heat'`, `cumulativeQuality:
    0.02`, grade `US No. 2`, one flowering hot day (day 136).
  - Counterfactual: `stage: 'vegetative'`, `cumulativeQuality: 0.6221`,
    grade `US No. 1`, zero hot days.
  - `computeNav`: `growingCrops` 0 vs 199,455 cents; total NAV
    22,063,700 vs 22,437,571 cents → **Δ −373,871 cents (−$3,738.71)**.
  - Indicative harvest value (200 bu/ac × quality × 40 ac × 460 c/bu less
    grade haircut): 72,128 vs 2,289,177 cents → **Δ −2,217,049 cents**
    (−$22,170.49).
- **The grade channel moves at settlement.** `grainTestWeightBand` +
  `harvestGradeForCrop` return `US No. 2` for the heat-killed stand (test
  weight 54.1) versus `US No. 1` at quality 0.62 (test weight 57.7), and the
  `US No. 2` grade haircut (`GRADE_DISCOUNTS` 0.02) is applied to the value.
- **No minting: the spike only reduces value.** The perturbation is in the
  temperature input; the payoff comes from the existing yield/grade paths.

## What is broken or missing

1. **No public counterfactual toggle.** There is no run-config or tool switch
   to disable the seeded spike for a fixed seed
   (`src/farmbench/engine/run-config.ts`). The probe had to invent the
   counterfactual by editing the persisted regime's temperature delta, which is
   not something an agent can do; so an agent cannot run an A/B test.
2. **The counterfactual is approximate.** Cancelling `tMax` exactly leaves
   `tMin` off by ~`0.1 × uplift` on spike days (because the regime and spike
   use different tMin shares: 0.5 vs 0.4). Any large-scale counterfactual audit
   should use a proper weather seam.
3. **No full-year dispatcher replay.** The 1 m grid costs ~1.2 s per tick
   (`runTick` with `createAgronomySystem` took ~47 s for 40 ticks), so the probe
   uses a grid-stripped agronomy+climate year and stops at day 186. A full
   1,460-tick dispatcher replay was not performed.
4. **The affected field's harvest settlement is not reached.** The spike kills
   the stand at day 143, so there is no harvested lot in the probe; the value
   loss is read from `computeNav`'s standing-crop bucket and an indicative
   yield × price, not a settled `manage_harvest` lot.
5. **The impact is asymmetric but opaque.** On seed 1 a single spike day pushes
   the local field to 38.4–40.4 °C, i.e. past corn's 38 °C kill threshold, so
   the year is a total loss rather than a graded haircut; the agent has no
   ex ante signal (see [01-orientation.md](01-orientation.md)) and no effective
   mitigation (see [03-crop-reach.md](03-crop-reach.md)).

## How to fix

- Add a `heatSpikeEnabled` / `weatherScenario` option to
  `RunConfigState` (and `createRun`), threaded through `heatSpikeUpliftC`, so a
  same-seed counterfactual is a first-class, replayable run.
- Surface a pre-season risk band (probability × uplift × crop threshold) in the
  observation so the agent can price the risk (e.g. choose a later-maturing
  variety, shift planting window, or insure).
- Give the agent at least one honest lever against a lethal spike (see
  [03-crop-reach.md](03-crop-reach.md)) or publish the loss as unavoidable.
- Run the full-year dispatcher replay in a follow-up audit now that the causal
  chain is confirmed.

## Evidence class

`runtime-probed` (`probes/probe-profit.seed1.ts`) + `source-verified`.
