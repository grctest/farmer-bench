# Stage 2 — Catalog and probability

The persona assumes a catalogued dome with a declared magnitude band and a seeded ~1-in-6 annual draw. The code contains such a definition, but only as inert data: the live event catalog carries a differently named, differently triggered generic heat event, and the opt-in extreme-pack gate has no caller or configuration source.

## What works

- `CALIBRATED_EXTREMES` (`src/farmbench/engine/calibrated-weather.ts:232-306`) includes a real `heat_dome` entry (`:261-270`): trigger "above 35 C for at least 5 July days", `returnIntervalYears {min:6,max:6}`, and severity bands `cornPollinationLossPerDay [0.05,0.1]` and `livestockHeatMortality [0.015,0.015]`. `extremeAnnualProbability` (`:309-317`) would return 1/6 = 0.1667 for it; `extremeEnabled` (`:320-325`) would gate it on an `enabledExtremePack`; `extremeSeverityMidpoint` (`:328-340`) would reduce a band to a number. [[lat.md/events-markets#Markets and risks#Events]] describes exactly this catalog.
- The live event system is wired and seeded: `createEventSystem` (`events.ts:84-288`) reads `annual_probability` from the loaded catalog, converts it to a per-tick probability with `1-(1-p)^(1/1460)` (`:97-101`), respects the difficulty shock multiplier via `shockFrequencyMultiplierFor` (`run-config.ts:252-265`), and writes real `EventState` records plus notices (`:127-142,199-246`). [[lat.md/simulation#Simulation core#Determinism]]
- The live catalog contains `heat_wave` (`catalog/data/events/events.json:157-165`) with `annual_probability: 0.15`, `duration_ticks: 10`, severity `high`, and `affected_systems: [weather, agronomy, livestock, apiary]`; 0.15 is numerically close to 1/6 but is a different parameter with no shared source.
- `EVENT_MAGNITUDES` (`events-breadth.ts:15-45`) defines a `heat_wave` band `{low:0.5,high:1.1}` (`:19`), and `eventMagnitude` (`:49-55`) resolves it deterministically. [[lat.md/events-markets#Markets and risks#Event magnitude and breadth]]

## What is broken or missing for an AI agent

- **The calibrated dome table has no production caller.** `CALIBRATED_EXTREMES` is read only by `tests/unit/engine/calibrated-weather.test.ts:100-127` and by an unrelated `drought` return-interval lookup in `scripts/calibration-report.ts:970-981`. `extremeEnabled`, `extremeAnnualProbability`, and `extremeSeverityMidpoint` have no callers outside their own module and that unit test. The heat-dome band itself is never even asserted.
- **No extreme pack can be enabled.** `enabledExtremePack` appears nowhere outside `extremeEnabled`'s signature (`calibrated-weather.ts:320-325`); there is no run-config field, CLI flag, catalog document, or scenario that supplies it, so the "opt-in extreme pack" in [[lat.md/events-markets#Markets and risks#Events]] is unreachable.
- **Id and magnitude mismatch.** The calibrated id is `heat_dome`; `EVENT_MAGNITUDES` (`:15-45`), the event catalog (`events.json:158`), disaster aid (`disaster-aid.ts:12-19`), insurance (`insurance-engine.ts:28-36`), and compound-campaign kinds (`weather.ts:974-981`) all use `heat_wave`. Asking `eventMagnitude('heat_dome', ...)` falls through to the severity fallback at `events-breadth.ts:54`, not the 0.5–1.1 band.
- **Duration contradicts the trigger.** The dome band requires at least five July days; the catalog event lasts 10 ticks (`events.json:161`), and one crop day is four phases (`PHASES_PER_DAY`), i.e. 2.5 days.
- **The regime probability is separate and inapplicable.** `climate-heat` carries 0.08/year (`regimes.json:49-63`), the no-catalog fallback uses a 0.10 slice (`weather.ts:422-426`), and neither feeds the dome's 1-in-6 interval; both are also suppressed in year zero (see stage 1).

## How to fix

- Make the event catalog the single source of truth for the dome: add a `heat_dome` definition with `annual_probability: 1/6`, a `trigger` of `>35°C for >=5 consecutive July days`, and `duration_ticks: 20` (5 days), or alias `heat_wave` to `heat_dome` in `EVENT_MAGNITUDES`, `FORAGE_DISASTER_EVENTS`, `PREVENTED_PLANTING_EVENT_IDS`, and `CompoundDisasterKind`.
- Wire `extremeAnnualProbability('heat_dome')` into the event probability path (or into a catalog-derived probability at load time) and delete the duplicate 0.15 constant so the stated return interval is the one actually drawn.
- Add an `enabledExtremePack: string[]` to `RunConfigState`/`run-config.ts` and CLI/scenario plumbing, then call `extremeEnabled(definition.id, config.enabledExtremePack)` inside `createEventSystem`; add `heat_dome` to the default pack if the persona is meant to encounter it on `--seed 1`.
- Add a seeded band test asserting that, over a fixed seed set, `heat_dome` events occur at the published return interval and carry a `heat_dome` magnitude band.

## Evidence

Source-verified: `calibrated-weather.ts:232-340`; `tests/unit/engine/calibrated-weather.test.ts:100-127`; `scripts/calibration-report.ts:970-981`; `events.ts:84-142`; `run-config.ts:252-265`; `catalog/data/events/events.json:157-165`; `catalog/data/climate/regimes.json:49-63`; `events-breadth.ts:15-55`; `weather.ts:402-426,974-981`; `disaster-aid.ts:12-19`; `insurance-engine.ts:28-36`.
