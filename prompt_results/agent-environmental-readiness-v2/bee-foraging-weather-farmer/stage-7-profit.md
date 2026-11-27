# Stage 7 — Profit

**Question:** does a fixed-seed 365-day year reward weather-aware placement/harvest and punish rain and wind?

**Status:** source-derived prediction; **no runtime probe was executed**, no provider invoked.

**Source-verified profit levers:**
- Reward: `manage_bees place` writes `placementFactor` from bloom geography (`registry-livestock-bees-actions.ts:159-167`); `forageIndex = 1` on optimal 18–32 °C dry calm days (`apiary-quality.ts:381-407`); `updateColony` multiplies gain by that index (`bees.ts:345-349`); `harvestCapacity` converts supers to a saleable lot (`registry-apiary-harvest.ts:153-166`); catalog `daily_nectar_flow_kg = 0.08` and season days 60–240 are live (`apiary.json:14-16`).
- Punish: driving rain (>5 mm in bloom) zeroes `forageIndex`; cold/hot/wind floor at 0.2; drought severity down to 0.3 (`apiary-quality.ts:102-104,395`); dearth beyond 28 ticks drains health/population (`bees.ts:1126-1135`).
- `pollinationFactor` reaches crop value through `canonicalPollinationFactor` at both flowering and harvest (`agronomy.ts:901`, `crop-completion.ts:2127`).

**Verdict:** The year is consequential and the agent can act on it (place near bloom, time harvest to flyable windows, feed during dearth). Grade, however, does not move with forage weather (stage 6), and the cited `pollinationForageWeather` is dead (stage 5), so two of the prompt's claimed levers are mis-specified rather than broken mechanics. No published bee-foraging counterfactual appears in `lat.md/environmental-systems.md`.

**Fix:** correct the poisoned citations, then add a `weather_timed_apiary` vs `naive_apiary` fixed-seed lens.
