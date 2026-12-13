# Verification - beef cow-calf (`beef_cow_calf`)

## What was done

- Read the prompt contract and the current design map in `lat.md/` (livestock, livestock-systems, nutrient-herd-detail, weather, catalog, scheduler, marketing/events/finance, tool docs), plus root `README.md` and `CHANGELOG.md`.
- Traced source-first: `catalog/animals.ts`, `catalog/data/animals/animals.json`, `tools/livestock/registry-livestock{,-sales,-followups,-husbandry}.ts`, `tools/registry/{animal-care,markets,manure}.ts`, `engine/{livestock-tick,livestock-tick-helpers,livestock-breeding,livestock-genetics,livestock-nutrition,livestock-growth,livestock-cohorts,livestock-health,livestock-disease,livestock-welfare,livestock-husbandry,livestock-sale-gate,livestock-processing,grazing,housing-grazing,observe,observe-views,tick,ledger,scoring,zone-observability}.ts`, `engine/state/{invariants,invariants-livestock}.ts`.
- Grepped callers of the named helpers: `advanceHerdGestation`, `gestationLossProbability`, `thiConceptionPenalty`, `breedingReady`, `daysOpen`, `selectionIndex`, `inbreedingCoefficient`, `expressEpd`, `giveColostrum`, `COLOSTRUM_WINDOW_DAYS`, `weanFollowup`, `cullClassForHerd`, `livestockSaleGate`.

## Scenario parameters

| Field | Value |
|---|---|
| Seed | `farmer-seed-13` (chosen; no run) |
| Ruleset | `realism_v1` |
| Opening | 6 beef cows, pasture + hay barn |
| Horizon | 365 days (283-day gestation fits; 343-day interval leaves 22 days) |
| Detail | `individual` |

## Explicitly not done

- No tests, no full check chain, no dispatcher probe, no benchmark run, no live provider.
- No source/test/catalog/config/lat.md changes.
- No runtime behaviour claimed.

## Source arithmetic used

- 283-day gestation < 365-day horizon; 343-day interval < 365 (22 days slack); each spans about three 91-day phases.
- Calf curve at 180 days: progress 0.333, Gompertz share 0.684 -> about 387 kg; the flat 150,000c/head price ignores this.
- Prime/cull layer-style inversion is not used here; beef cull quote uses the state curve.

## Limits

- Source-only: defects/impossibilities can be proven; runtime success cannot.
- Beef-calf (150,000c) and cull-cow (140,000c) anchors are provisional low-confidence values.
- The fixed-seed calving-in-run question (C-F2 in prior notes) remains a verification limit: source arithmetic says it fits, but no run demonstrates it.
- Prior reports were not used to establish status.
