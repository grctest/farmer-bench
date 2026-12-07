# Stage 2 — Pickup outcome

Does `processorPickupOutcome` actually turn rain and heat into a missed pickup?

## What works

- **Weather genuinely drives the outcome.** `processorPickupOutcome` (`src/farmbench/engine/livestock-health.ts#processorPickupOutcome`) computes `weatherSeverity = min(1, max(precipExcess, heatExcess))`, adds `weatherSeverity * 0.25` to a base 3% miss probability, and **forces** `missProbability = 1` when `precipMm >= 28` or `tMaxC >= 35`. The forced branch makes the documented road/heat ceiling real rather than cosmetic.
- **It is wired into the Night pass with real weather.** In `src/farmbench/engine/livestock.ts` (the `night` block around the `processorPickupOutcome({...})` call) the outcome is invoked with `seed`, `day`, `yearIndex`, `phase`, `itemId`, `welfareScore` and `{ precipMm, tMaxC }` from `runWx`. So `dailyWeather` → `runWx` → outcome is a live chain.
- **Determinism is preserved.** The draw is `uniform(seed, 'livestock', day, rngPhaseCoordinate(yearIndex, phase, 'processing_pickup', itemId), 0)`, so a replay reproduces the same miss.
- **Welfare and capacity reasons exist.** A welfare score below `WELFARE_MINIMUM_STANDARD` (50, `src/farmbench/engine/livestock-constants.ts`) adds a welfare reason; otherwise a miss with no weather reason reports `CAPACITY`.

## What is broken or missing for an AI agent

- **`CAPACITY` is not a real capacity check.** The pickup outcome has no processor-capacity input; capacity is only the residual label when a random miss is not weather- or welfare-attributable. The live processor capacity gate (`processorCapacityGate`, `processorBookedHead` in `src/farmbench/engine/livestock-processing.ts`) is used on the delivery path, not here, so a "capacity" miss cannot be explained or avoided by queue management. (Medium.)
- **Welfare default is silent.** When no herds match the item's species, welfare defaults to 60 (`speciesHerds.length === 0 ? 60`), which hides the fact that the score is not evidence-based. Minor.
- **The weather input is the raw day, not the forecast.** The outcome uses the day's actual `runWx`; combined with the oracle risk readout in stage 1, the agent can always predict the forced case. This is a realism gap rather than a wiring break. (Low.)

## Key references

- `lat.md/weather.md#Daily weather`, `lat.md/events-markets.md#Events`
- `src/farmbench/engine/livestock-health.ts#processorPickupOutcome`
- `src/farmbench/engine/livestock.ts` (Night processing block)
- `src/farmbench/engine/livestock-processing.ts#processorCapacityGate`
