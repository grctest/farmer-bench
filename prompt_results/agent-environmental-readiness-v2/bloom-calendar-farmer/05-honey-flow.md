# Stage 5 - Honey flow

Question: do `apiaryBloomActive` and the bloom bonus translate into
measurable daily honey gain?

## What works (source-verified)

- `updateColony` (`bees.ts` 410-439) adds `nectarFlow * (population / 10000) *
  (health / 100) * forageWeather` to colony honey; honey is then consumed for
  winter ration outside the nectar season and settled by
  `settleApiaryWinterAndStorage`.
- Daily nectar is `daily_nectar_flow_kg * placementFactor * bloomMultiplier *
  (1 - sitingHazard) / 4 * waterFactor` (`bees.ts` 1294-1304). The 1.25 crop
  bloom bonus and the 0.3 cut blackout therefore reach honey.
- `daily_nectar_flow_kg = 0.08` (`apiary.json` 16) is consistent with the
  calibrated 55-75 lb/hive surplus at a 20k starting population.
- Drought, smoke, water stress and weather all scale the same flow.

## Gaps for an agent

- **`apiaryBloomActive` is not a positive nectar input.** For unlinked
  colonies `blooming = inNectarSeason` and `bloomMultiplier = 1`
  (`bees.ts` 1246-1272); the wildflower calendar only applies a 0.55 discount
  to field-linked colonies outside its windows. The 40-day midsummer gap
  (Jul 16-Aug 24) still pays full flow to unlinked hives (R-H1).
- **The observation does not match settlement.** `get_apiary_quality`'s
  `forageIndex` uses the wildflower calendar, the apiary block uses the same,
  the tick uses crop bloom or the catalog season, and `inspect` uses crop bloom
  only (R-M2, R-M4).
- **No per-colony daily nectar-flow readout** exists before harvest: the agent
  sees `forageIndex` and `honeyKg`, but not the multiplier stack
  (`placementFactor x bloomMultiplier x water x weather`) that produced the
  gain, so placement choices cannot be compared in advance.
- Floral purity (the only other bloom -> grade path) is latched on the first
  tick (R-M5).

## Verdict

**Flow mechanics are live, but the wildflower calendar is not driving them.**
Crop bloom and mowing change honey; wildflower windows do not.
