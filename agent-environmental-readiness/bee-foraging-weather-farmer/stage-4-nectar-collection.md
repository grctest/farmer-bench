# Stage 4 — Nectar collection

The decisive question for the lens: does daily honey gain rise on optimal days and fall on bad ones, or is it a flat constant? It is genuinely weather-driven and settles into colony state — but only rain (and, narrowly, cold) suppress it; the agent cannot see the per-day gain or the reason in any read tool.

## What works

- `updateColony` (`src/farmbench/engine/bees.ts:183-208`) performs a real state mutation: `honeyKg = colony.honeyKg + nectarFlow × (population/10000) × (healthPct/100) × (forageWeather ?? 1)` (`:191-196`). The weather signal is a multiplicative factor on honey gain, not a notice.
- The apiary tick feeds that factor every phase. `createApiarySystem` (`bees.ts:595`, registered in `src/farmbench/engine/systems.ts:16,167-168`) computes `wx = weatherForRunDay({seed, climate: state.climate, yearIndex, day})` (`bees.ts:614-619`), calls `forageIndex({tMaxC, tMinC, windMs, precipMm, blooming})` (`bees.ts:737-743`), and passes both `nectarFlow` and `forageWeather` into `updateColony` (`bees.ts:744-760`). This is the wiring the prompt asks to verify: **forageIndex IS consulted by the daily simulation.**
- `nectarFlow` itself is bounded and catalog-driven: `(daily_nectar_flow_kg × placementFactor × bloomMultiplier) / 4` on nectar-season, queenright, non-rented colonies, else 0 (`bees.ts:744-753`; catalog values 0.08 kg/day, 1.15 near-bloom, days 60–240). `bloomMultiplier` comes from `bloomBonusForField` through the apiary seam (`bees.ts:714-736`).
- Practical consequence: a rainy day (>5 mm) in May–August gives `forageIndex = 0`, so honey gain is exactly 0; a dry optimal day (tMax 18–32 °C, no wind penalty) gives factor near 1 and the colony accrues honey. This is a real, settled difference in `colony.honeyKg` and in `valueCents` (recomputed at `bees.ts:935-940`).
- Weather-blocked dearth has a real feed countermeasure: `manageBeesFeed` (`src/farmbench/tools/livestock/registry-livestock-bees-actions.ts:207-...`) and `manageBeesWater` (`:343-...`) post reserves, and the apiary tick consumes honey first then syrup outside the nectar season (`bees.ts:861-885`) with a recomputed `beeFeedTicksRemaining` ETA (`:909-934`) that `apiaryAlerts` surfaces (`bees.ts:568-578`). [[lat.md/livestock#Livestock and apiary#Apiary]]

## What is broken or missing for an AI agent

- **No per-day nectar readout.** Neither `get_apiary_quality` (`foundation.ts:382-427`) nor `ApiaryObservation` (`observe.ts:213-225`) publishes today's `forageIndex`, `nectarFlowKg` or the honey delta. The agent sees `honeyKg` before and after a phase but cannot attribute it to weather without re-implementing `forageIndex` itself.
- **The gain is small and fixed in magnitude.** `daily_nectar_flow_kg = 0.08` per hive (`catalog/data/apiary/apiary.json`) over 181 nectar-season days is ≈14.5 kg per hive at perfect weather, before health/population/bloom factors. With a 20000 starting population and 80% health, the population/health product is 0.8, so roughly 11.6 kg/hive/year in the best case. Weather can only subtract from that ceiling; there is no strong "optimal day bonus" beyond the 1.0 factor, so timing harvest to good weather cannot create a large surplus.
- **Weather is irrelevant for rented/queenless/dead colonies.** `nectarFlow` is 0 for colonies committed to an active pollination contract (`bees.ts:620-624,744-749`) or not queenright. Those colonies still consume the tick's weather computation but gain nothing regardless of flyability.
- **The cold/hot semantics are not what the docs promise.** As detailed in [stage 3](stage-3-flight-gating.md), cold yields a 0.2 multiplier rather than zero and heat is unreachable; only rain >5 mm truly zeroes gain. Wind never falls below 0.88.
- **Dead helper again.** The `forageWeather` field on `BeeUpdate` (`bees.ts:178`) is only populated from `forageIndex`; `forageWeatherFactor` (`:437-461`) is never used, so anyone reading `bees.ts` alone might conclude a different, milder formula is live.

## How to fix

- Add `forageIndex`, `nectarFlowKg` and `honeyGainKgLastDay` to `ApiaryObservation` (`observe.ts:213-225`) and `apiaryQuality` (`foundation.ts:382-427`), populated from the same tick inputs (`bees.ts:614-619,737-760`), so the agent can see and explain the daily gain.
- Add a metamorphic/unit test asserting that the same colony state advances to strictly lower `honeyKg` on a >5 mm day than on a dry 25 °C day, and equal `honeyKg` when `forageIndex = 0` — this pins the weather→mutation contract.
- Calibrate `daily_nectar_flow_kg` (and the bloom/placement multipliers) against `CALIBRATED_APIARY.surplusHoneyLbPerHivePerYear` 55–75 lb (`src/farmbench/engine/calibrated-livestock.ts:283-294`); record the conversion so weather timing can move a meaningful share of annual honey.
- Remove `forageWeatherFactor` (`bees.ts:437-461`) or route it through the single live forage helper to eliminate the misleading duplicate.

## Evidence

Source-verified: `bees.ts:178,183-208,595-760,861-940,935-940`; `systems.ts:16,167-168`; `apiary-quality.ts:181-215`; `weather.ts:956-971`; `foundation.ts:382-427`; `observe.ts:213-225`; `calibrated-livestock.ts:283-294`; `catalog/data/apiary/apiary.json`; `registry-livestock-bees-actions.ts:207-...,343-...`. Runtime probe unavailable (environment EIO), see folder README.
