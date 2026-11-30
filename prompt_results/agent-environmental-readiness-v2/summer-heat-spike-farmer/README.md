# summer-heat-spike-farmer — agentic readiness audit (v2, renewed 2026-11-30)

## Verdict

**Seeded spike temperature reaches flowering yield, livestock intake and worker injury through weatherForRunDay; the central notice-only suspicion stays resolved. Two gaps remain (1 Medium, 1 Low): the spike probability/band are unpublished and the plain forecast cannot show the spike, and the prompt's floweringHeatYieldFactor citation still drifts from its current owner.**

Evidence: **source-verified** (current `src/` / `lat.md` reads) and **committed-artifact** (checked-in runner/lens/baseline config). No live provider, no test suite and no runtime probe this pass; no files outside the assigned folder modified.

## Lens

One narrow environmental lens: a seeded summer heat spike adds several degrees to daily maximum and minimum temperature and reaches crops, livestock and worker safety

## Design docs read first

`lat.md/weather.md#Daily weather` — maximum and minimum temperature. `lat.md/weather.md#Climate regimes` — seeded extremes and probability. `lat.md/crops.md#Planting timing and weather losses` — flowering heat. `lat.md/community-welfare.md#Animal care` — livestock heat load. root `README.md`.

## Key source symbols (source-verified)

- weather.ts#HEAT_SPIKE_PROBABILITY=0.05 (:183), #dailyWeather, #climateRegimeForYear (:887), #cropCoefficient
- events.ts#HEAT_DOME_REQUIRED_HOT_DAYS, #activeHazardCount (:1099)
- agronomy.ts#floweringHeatYieldFactor (:117, called :1411); weather.ts#weatherForRunDay; livestock-tick.ts; labor-system.ts; observe-alerts.ts; scoring.ts#computeNav

## Stage documents

1. [Orientation](stage-1-orientation.md) · 2. [Trigger](stage-2-trigger.md) · 3. [Crop Reach](stage-3-crop-reach.md) · 4. [Animal Worker Reach](stage-4-animal-worker-reach.md) · 5. [Profit](stage-5-profit.md)

## Finding count: 2 (1 Medium, 1 Low); 1 resolved since the prior audit

1. **Medium** — Spike probability/band unpublished; plain forecast cannot see the spike.
2. **Low** — floweringHeatYieldFactor citation drifts.
- **Resolved:** Central notice-only suspicion: spike probability used only for a notice.

Full ranking, exact fixes and positive/negative regression scenarios: [findings-and-fixes.md](findings-and-fixes.md).
