# Verification - broiler (`broiler`)

## What was done

- Read the prompt contract and the current design map in `lat.md/` (livestock, livestock-systems, nutrient-herd-detail, weather, catalog, scheduler, marketing/events/finance, tool-catalog/plumbing/domains), plus root `README.md` and `CHANGELOG.md`.
- Traced source: `catalog/animals.ts`, `catalog/data/animals/animals.json`, `tools/livestock/registry-livestock{,-sales,-followups,-husbandry}.ts`, `tools/registry/{poultry,animal-care,manure,markets}.ts`, `engine/{livestock-tick,livestock-tick-helpers,livestock-ration,livestock-growth,livestock-health,livestock-cohorts,livestock-sale-gate,livestock-processing,livestock-disease,livestock-welfare,livestock-husbandry,poultry,species-husbandry,predation,observe,observe-views,tick,ledger,scoring,zone-observability}.ts`, `engine/state/{invariants,invariants-livestock}.ts`.
- Checked callers of `BROILER_PHASES`, `broilerPhaseForAge`, `meatChickenGrade`, `cohortGrowthPotentialKg`, `weightAtAgeKg`, `placeChicks`, `advanceLayerProgramNight`, `cattlePhaseGainFactor` (feedlot context), `livestockNavValueCents`.

## Scenario parameters

| Field | Value |
|---|---|
| Seed | `farmer-seed-12` (chosen; no run) |
| Ruleset | `realism_v1` |
| Opening | 300 day-old broiler chicks in a brooder pen |
| Horizon | 365 days (~5 batches at 63 d) |
| Detail | `individual` |

## Explicitly not done

- No tests, no full check chain, no dispatcher probe, no benchmark run, no live model provider.
- No source/test/catalog/config/lat.md changes.
- No runtime behaviour claimed; all statements are source-verified.

## Source arithmetic used

- 3.5 kg = 7.716 lb. Markets: `7.716 * 0.72 * 130 = 722c`; farm processing: `7.716 * 130 = 1,003c` (both pre-grade).
- 5 batches x 63 d = 315 d, inside 365.
- `weightAtAgeKg('broiler', 64)`: mature progress denominator `max(1, 63-63)=1` -> 4.2 kg.

## Limits

- Source-only: a defect or impossibility can be proven, runtime success cannot.
- The 130c/lb and 400c/head anchors are provisional low-confidence values.
- Prior audit folders were not used to establish status.
