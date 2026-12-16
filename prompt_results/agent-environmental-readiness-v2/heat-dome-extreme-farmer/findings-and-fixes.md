# Findings and fixes - heat dome

Severity-ranked, source-verified unless labelled otherwise. No runtime probe.

## High

### H1. The dawn dome cannot fire from weather on the audit seeds

- Evidence: `src/farmbench/engine/events.ts#createEventSystem` requires
  `hotDayStreak(...) >= HEAT_DOME_REQUIRED_HOT_DAYS` (5) at >= 32 C, while
  `src/farmbench/engine/weather.ts#MONTHLY_NORMALS` peaks at 30 C tMax in July
  with +-1 C jitter and a bounded offset. The prompt's caveat records that the
  dome does not fire on the audit seeds.
- Impact: the catalogued extreme is effectively absent unless the agent arms it
  explicitly; the persona cannot plan around it.
- Fix: add a seeded warm-tail/heat-wave component to `dailyWeather` (e.g. a
  multi-day event offset drawn on the `weather` stream) or a warm scenario, and
  add a band test asserting `hotDayStreak >= 5` and a realized dome on that
  scenario.

## Medium

### M1. The declared impact band never reaches crop stress

- Evidence: `src/farmbench/engine/agronomy.ts` lines 1627/1913/2168 read
  `activeDome.impactBandMidpoint` into telemetry and event data only; no
  quality, yield or grain-set term multiplies it.
  `CALIBRATED_EXTREMES` publishes `cornPollinationLossPerDay: [0.05, 0.1]`.
- Impact: severity is cosmetic; only the temperature uplift stresses the crop.
- Fix: apply `domeLossPerDay` to the flowering-stage quality product (or add it
  to `floweringHeatYieldFactor` as a dome term) and record the loss share.

### M2. `lat.md/weather.md` publishes the wrong hot-day requirement

- Evidence: `lat.md/weather.md#Daily weather` says
  `HEAT_DOME_REQUIRED_HOT_DAYS (1 day)`; `src/farmbench/engine/events.ts` line
  534 sets it to `5`.
- Impact: a reader (or agent-built plan) assumes the dome needs one hot day.
- Fix: correct the doc to 5 days and note the 32 C threshold and the July-only
  live band.

## Low

### L1. Two probability authorities for one hazard

- Evidence: `src/farmbench/catalog/data/events/events.json` heat_dome
  `annual_probability: 0.1667` versus
  `src/farmbench/engine/calibrated-weather.ts#extremeAnnualProbability('heat_dome')`
  = 1/6.
- Fix: derive the catalog value from the calibrated return interval (or assert
  equality at load).

### L2. Compounding uses one event's stale stamp

- Evidence: `#compoundLossFactor` reads the first active event's stamped
  `compoundFactor` rather than recomputing from the live overlap.
- Fix: recompute `compoundEventFactor(activeHazardCount(state))` at read time and
  keep the stamp only for replay stability.

### L3. July-only band is opt-in

- Evidence: `heatDomeLiveBand` is consulted only under
  `liveHazardTriggersEnabled` (`run-config.ts#liveHazardTriggersEnabledFor`).
- Fix: enable by default or publish the opt-in state on the trigger readout.

## Checked and working

- The dome is catalogued with a 6-year return interval and 1-in-6 seeded arming.
- The trigger is a real consecutive-day streak over seeded weather, `>=` the
  requirement, at Night only.
- The event raises tMax (5-9 C) and that uplift reaches heat stress, kill gates
  and drydown.
- `activeHazardCount`/`compoundEventFactor` bound compounding at 2x and it is
  consumed in the agronomy fold.
