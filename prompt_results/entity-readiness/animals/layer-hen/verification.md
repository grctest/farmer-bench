# Verification - laying hen (`layer`)

## What was done

- Read the prompt contract and the current design map: `lat.md/livestock.md`, `lat.md/livestock-systems.md`, `lat.md/nutrient-herd-detail.md`, `lat.md/weather.md`, `lat.md/catalog*.md`, `lat.md/scheduler.md`, `lat.md/marketing-channels.md`, `lat.md/events-markets.md`, `lat.md/finance.md`, `lat.md/tool-*.md` (relevant sections), root `README.md` and `CHANGELOG.md`.
- Traced the layer path source-first in `src/farmbench/catalog/animals.ts`, `catalog/data/animals/animals.json`, `tools/livestock/registry-livestock*.ts`, `tools/registry/{poultry,animal-care,manure,markets}.ts`, `engine/{livestock-tick,livestock-tick-helpers,livestock-detail-tick,livestock-ration,livestock-growth,livestock-cohorts,livestock-sale-gate,livestock-processing,livestock-health,livestock-disease,livestock-welfare,livestock-husbandry,poultry,care,routine-husbandry,species-husbandry,predation,observe,observe-views,observe-alerts,tick,ledger,scoring,zone-observability}.ts`, `engine/state/{invariants,invariants-livestock}.ts`.
- Grepped every named helper for live callers: `layerProductionFactor`, `advanceHatcheryNight`, `advanceLayerProgramNight`, `setIncubatorEggs`, `placeChicks`, `startForcedMolt`, `eggPremiumMultiplierFor`, `cullClassForHerd`, `withdrawalTicksRemaining`, `beddingStalenessPenaltyPerDay`, `predationRisk`, `layerFeedIndex`, `heatIntakeFactor`, `survivorsAfterDays`.

## Scenario parameters

| Field | Value |
|---|---|
| Seed | `farmer-seed-11` (chosen; no run performed) |
| Ruleset | `realism_v1` (`resolveRunConfig`) |
| Opening scenario | 60 purchased layers, coop + range housing |
| Horizon | 365 days, four ~91-day phases |
| Detail | `individual` (`resolveLivestockDetail`) |

## Explicitly not done

- No `bun test`, no full check chain, no `lat check` chain, no dispatcher probe, no benchmark run, no live model provider.
- No source, test, catalog, configuration or `lat.md/` change.
- No runtime behaviour is claimed. Every "works" statement is `source-verified` at the named symbol.

## Source arithmetic used

- Incubation 21 d + rearing 126 d = 147 d to first lay; 218 lay days remain in a 365-day run.
- Registered lay multiplier at 12 h light ~ `0.5 * 0.85 * 0.96 = 0.41`; at 14 h ~ `0.96`; molting `0.15`.
- Prime layer cull quote `2 kg * 75c/kg * 0.8 = 120c`; spent-hen quote floored at `150c`.

## Limits

- A source-only audit can prove a defect or an impossibility, not that a dispatcher path succeeds.
- Catalog prices (eggs 320c/dozen, spent hens 150c/head) are provisional low-confidence anchors, so no economic verdict rests on them alone.
- The 365-day horizon cannot reach the end of the 540-day calibrated layer horizon; that is a horizon note, not a runtime failure.
- Prior audit folders were not used to establish status; findings come from the current tree.
