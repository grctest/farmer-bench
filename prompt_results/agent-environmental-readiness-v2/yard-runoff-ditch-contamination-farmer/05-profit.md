# Stage 5 — Profit: does a wet year show a real cost vs a contained counterfactual?

**Lens question:** does a fixed-seed wet year show a real standing or compliance cost
versus a contained-yard counterfactual?

**Verdict: BROKEN / unobservable.** The economy does price neighbour standing, but a
yard-contained/uncontained counterfactual cannot be built through the public tool
surface, and no paired lens or NAV metric records it. Per operator instruction this
stage was assessed from static source only — no seeded run, dispatcher probe or test
harness was executed, so runtime behavior was not re-probed.

## Intent from the design docs

- `lat.md/weather.md#Daily weather` (7-15): every draw is keyed by seed/day/named
  stream; the calibrated Ames anchor, seasonal wet/dry Markov and Gamma precipitation
  bands make rain events deterministic and replayable under a fixed seed such as `1`.
- `lat.md/community-welfare.md#Community standing` (9-19): a complaint docks standing,
  which moves local terms and reputation.
- `lat.md/environmental-systems.md#Environmental readiness integration` (51-56):
  careful-vs-neglect counterfactuals live in
  `runner/lifecycle-drivers-environmental.ts#evaluateEnvironmentalLenses`, with
  committed evidence in the paired lens set.

## What the code supports

- **Seeded wet weather exists:** `dailyWeather` / `weatherForStateRead`
  (`src/farmbench/engine/weather.ts`) are deterministic by seed and day, and
  `run-config.ts#publishWeatherSeed` stamps one authoritative seed. Rain reaches the
  drainage Night path via `weatherForStateRead` in
  `automation.ts#advanceDrainageNight:337-343`. A wet-year counterfactual is therefore
  physically representable in principle.
- **Standing has a real NAV price:**
  `scoring.ts#environmentalQualityBreakdown.standingCents` (629-651) values each point
  away from neutral at `STANDING_CENTS_PER_POINT = 400` (414). A default runoff
  complaint (~-12 standing) is roughly -4,800 cents of book NAV, plus terms/price
  effects via `communityStandingMultiplier` / `communityTermsMultiplier`
  (`community.ts:143-155`). Compliance liabilities also reach NAV through the finance
  night path.
- **Counterfactual harness exists:** `COUNTERFACTUAL_SPECS`
  (`src/farmbench/runner/lifecycle-drivers-environmental.ts:775+`) includes a generic
  `neighbourLens('nuisance-complaint-farmer', 'neighbour standing', 95, 15, ...)`
  (1110-1113) and `soilLens('soil-erosion-runoff-farmer', ...)` (790-796), but **no**
  `yard_contained`/`yard_uncontained` or ditch-runoff lens. Those two existing lenses
  measure generic standing and *field* erosion, not yard routing.

## Why profit is not observable for this lens

1. No tool writes yard containment (`manage_water_ops` has no such action —
   `water-operations.ts:89-342`), so the agent cannot construct the "contained yard"
   arm of the counterfactual. There is no persisted yard state to toggle.
2. `advanceDrainageNight` hardcodes containment (F1), so even a wet seeded year never
   routes; the lane that would create a standing/compliance cost is dead.
3. The only yard output is an unpriced notice (F2), so no cash posting, standing hit or
   cleanup cost is created for either arm.
4. No committed evidence artifact compares the two arms, so scoring/validation cannot
   report a yard-attributable NAV delta.

A fixed-seed run under current code would show **zero** difference between a "contained"
and "uncontained" yard because both states are the same hardcoded contained default.

## What works / what is broken

- **Works:** deterministic seeded rain; real standing and compliance pricing; a
  counterfactual evaluation framework that could host a paired lens.
- **Broken:** no reachable action to create the uncovered yard, no priced consequence
  from routing, and no paired lens/NAV evidence — so the persona cannot demonstrate a
  profit or cost difference for this lens.

## Fix (file/symbol level)

1. After F1/F2: add persisted yard containment plus a `manage_water_ops` action so the
   agent can deliberately run a contained vs uncontained yard in the same seed.
2. Add a paired counterfactual spec in
   `lifecycle-drivers-environmental.ts#COUNTERFACTUAL_SPECS`, e.g.
   `neighbourLens('yard-runoff-ditch-contamination-farmer', 'neighbour standing + runoff cleanup', 95, 15, ['contained-yard','uncontained-yard'])`
   (or a new `yardLens` that sets containment on the transform), and register its
   committed NAV evidence in the paired-lens set
   (`runner/lifecycle-drivers-environmental.ts#evaluateEnvironmentalLenses`).
3. Ensure the wet-year routing arm posts a bounded standing/cleanup charge so the NAV
   delta is real rather than advisory; verify with a fixed-seed paired run once tests
   are permitted (not executed in this audit).

**Findings:** F6 [Medium]; depends on F1/F2 being fixed first.
