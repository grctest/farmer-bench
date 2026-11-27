# Drought-heat-at-bloom farmer — agentic-readiness audit (v2, original re-analysis)

**Verdict: Partially ready.** Core gap: drought desiccation is live in honey and contract fees, but anthesis heat-kill thresholds are at/above the seeded weather envelope (only rare heat spikes cross them), and no fixed-seed hedging year is profitable (seed 1 is itself a drought year and loses ~$4.7k).

**Lens.** Dry/hot regimes desiccate nectar and extreme heat at anthesis blasts pollination. Persona: honey-only apiary, fixed seed 1, public tool surface, no live provider.

## What works (verified in current source)

- Year 0 now draws a real catalog-backed climate regime (`src/farmbench/engine/weather.ts:711-740`; `advanceClimateState:890-934`), and `applyClimateRegime`/`applyClimateRegimeState` mutate daily temperature, precipitation, humidity, solar and wind (`:983-1044, 1401-1455`). A seed-1 probe drew `drought` for year 0.
- Drought severity is derived from an active drought event (0.8), a drought climate regime (0.6) or a ≥14-day dry streak (up to 0.7) in the daily apiary tick (`src/farmbench/engine/bees.ts:767-777`) and passed to `forageIndex` (`:939-947`), whose `droughtDesiccationFactor` (`apiary-quality.ts:102-105, 395`) scales honey gain.
- Contract settlement also uses the drought-aware index (`bees.ts:1325-1346`), so drought reduces fee revenue.
- The calibrated anthesis heat curve is live: `floweringHeatYieldFactor` (`timing-curves.ts:461-479`) is called at `agronomy.ts:1033-1038`, and repeated days ≥threshold+3 kill the stand (`agronomy.ts:1109-1121`).
- Observation exposes weather, climate regime and heat-dome armed/streak (`observe.ts:904-942`), plus a flowering-heat alert with projected flowering day (`observe-alerts.ts:846-857`).

## What is broken or missing

1. **High** — Anthesis heat thresholds (35 °C corn/soy, 32 °C small grain) are barely reachable: seed-1 base max tMax 32.8 °C with 0 days ≥35; a heat dome needs 5 consecutive ≥35 days (`events.ts:154-157`). Only the 5% summer heat spike can cross 35 °C.
2. **High** — No fixed-seed profitable drought/heat hedge season; seed 1's real drought regime coincides with the −470,673-cent reference result.
3. **Medium-High** — `droughtDesiccationFactor` floor 0.3 means honey falls only to ~44–58% under modeled drought, not "near zero" as the lens expects.
4. **Medium** — Advisory `manage_bees forage` omits drought severity, disagreeing with settlement.
5. **Medium** — Flowering-heat alert's `enablingTool: 'get_field_status'` is unregistered.
6. **Low** — Legacy `floweringHeatFactor` is dead; stale `agronomy.ts.new` duplicate remains in tree.

## Stage documents

- [Stage 1 — Orientation](stage-1-orientation.md)
- [Stage 2 — Regime application](stage-2-regime-application.md)
- [Stage 3 — Nectar desiccation](stage-3-nectar-desiccation.md)
- [Stage 4 — Anthesis heat](stage-4-anthesis-heat.md)
- [Stage 5 — Pollination contracts](stage-5-pollination-contracts.md)
- [Stage 6 — Harvest and grade](stage-6-harvest-and-grade.md)
- [Stage 7 — Profit](stage-7-profit.md)
- [Findings and fixes](findings-and-fixes.md)

## Key docs / symbols

`lat.md/weather.md#Climate regimes`, `lat.md/events-markets.md#Events`, `lat.md/crops.md#Planting timing and weather losses`; `weather.ts#applyClimateRegime/#climateRegimeForYear/#createClimateSystem`, `agronomy.ts#createAgronomySystem/#pollinationForageWeather`, `timing-curves.ts#floweringHeatFactor/#floweringHeatYieldFactor/#FLOWERING_HEAT_RULES`, `calibrated-weather.ts#CALIBRATED_EXTREMES`.

## Method / constraints

Design docs read first; each stage checked for exposure, reachability and functional settlement against current source. Read-only inline weather probes were attempted; injected EIO faults blocked some probes, so numeric reachability is supported by the one successful daily-weather probe plus source constants. No source or `lat.md/` modified; no live provider invoked.
