# Verification

Evidence classes used in this audit:

- **source-verified** - read directly in the current tree at the named file/symbol/line.
- **committed-artifact** - declared scenario, lens or reference data, not re-executed.
- **not re-probed** - a runtime claim that was not executed.

## What was verified in source

- `engine/events.ts`: heat-dome catalog branch in `createEventSystem`, `hotDayStreak`, `heatDomeArmedForYear`, `heatDomeTriggerBand`, `heatDomeLiveBand`, `HEAT_DOME_REQUIRED_HOT_DAYS` (5), `HEAT_DOME_TRIGGER_TEMP_C` (32), `HEAT_DOME_MIN_DURATION_TICKS` (20), `compoundEventFactor`, `compoundLossFactor`, `activeHazardCount`, `armCatalogEvent`, campaign step mapping.
- `engine/calibrated-weather.ts`: `CALIBRATED_EXTREMES` heat-dome row, `extremeAnnualProbability`, `extremeEnabled`, `DEFAULT_ENABLED_EXTREME_PACK`, `extremeSeverityMidpoint`.
- `engine/events-breadth.ts`: `EVENT_MAGNITUDES.heat_dome`, `eventMagnitude`, `summarizeEventBreadth`.
- `engine/crop-kill-gates.ts` and `engine/agronomy.ts`: the `domeLossPerDay` path into `floweringHeatFactor`/`thermalQuality`, the per-crop heat kill, and the compound-factor application (whole-field).
- `engine/crop-zones.ts`: `domeLossPerDay` passes to zoned kill gates; no compound factor is threaded.
- `engine/phenology.ts`: per-tick quality sampling and the Night daily-quality average.
- `engine/weather.ts`: `dailyWeather`, `MONTHLY_NORMALS`, heat spike, `applyClimateRegime`/`applyClimateRegimeState`, `weatherForRunDay`/`weatherForStateRead`, `createClimateSystem`.
- `engine/observe-views.ts`, `engine/observe.ts`, `tools/registry/events.ts`: the `heatDome` observation block and the extreme-outlook payload.
- `engine/disaster-aid.ts`: `FORAGE_DISASTER_EVENTS`.
- `engine/state/invariants.ts`: notice-id uniqueness.
- `runner/lifecycle-drivers.ts`, `runner/scenario-library.ts`, `runner/lifecycle-drivers-environmental.ts`: the heat-dome driver, scenarios and counterfactual lens.
- Code searches over `src/` for `heat_dome|heatDome|HEAT_DOME`, `tMaxUpliftC|impactBandMidpoint`, `domeLossPerDay|livestockHeatMortality` confirm the absence of consumers.

## What was not verified

- No app, dispatcher, test suite or check chain was run (rerun rules). No live model provider.
- No fixed-seed 365-day run was executed, so no dome-vs-baseline NAV or profit delta was measured; the profit stage is reasoned from source plus committed artifact.
- The realized dome firing rate over seeds was not measured; only the mechanism was verified.
- Whether any particular seed (e.g. `--seed 1`) fires a dome was not re-probed. The prior audit reported it did not; that is consistent with the streak mechanism but unconfirmed here.
- Catalog values `heat_dome` magnitude/severity bands were read as declared, not validated against the calibration harness.

## Stale caveats re-checked

- "The strict `===5` gate is now `>=`" - confirmed: `hotDayStreak(...) >= HEAT_DOME_REQUIRED_HOT_DAYS`.
- "Per-crop flowering heat-kill is decoupled from the dome constant" - confirmed: `crop-kill-gates.ts` reads `FLOWERING_HEAT_RULES[heatGroup.crop].thresholdC` and `floweringHeatMinimumHotDays`.
- "Interval/severity publishing and public arming are live" - confirmed: `get_extreme_outlook` and `arm_disaster_campaign eventId`.
- "Severity/compounding do not reach crop stress" - partially stale: the compound factor does reach whole-field thermal stress (`agronomy.ts`); the severity *magnitude* still does not.
- "Profit is a proxy" - still true.
