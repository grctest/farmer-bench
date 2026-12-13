# Verification - feedlot (`feedlot`)

## What was done

- Read the prompt contract and the current design map in `lat.md/` (livestock, livestock-systems, nutrient-herd-detail, weather, catalog, scheduler, marketing/events/finance, tool docs), plus root `README.md` and `CHANGELOG.md`.
- Traced source-first: `catalog/animals.ts`, `catalog/schemas.ts`, `catalog/data/animals/animals.json`, `tools/livestock/registry-livestock{,-sales,-followups,-husbandry}.ts`, `tools/registry/{animal-care,markets,manure}.ts`, `engine/{livestock-tick,livestock-tick-helpers,livestock-ration,livestock-growth,livestock-health,livestock-cohorts,livestock-sale-gate,livestock-processing,livestock-health,livestock-disease,livestock-welfare,livestock-husbandry,calibrated-livestock,manure-management,observe,tick,ledger,scoring,zone-observability}.ts`, `engine/state/{invariants,invariants-livestock}.ts`.
- Grepped callers of `cattlePhaseForAgeDays`, `cattlePhaseGainFactor`, `beefCarcassGradeForHerd`, `penConditionGainFactor`, `normalizeLivestockSpeciesId`, `ANIMAL_IDS`, `weightAtAgeKg`, `livestockNavValueCents`.

## Scenario parameters

| Field | Value |
|---|---|
| Seed | `farmer-seed-14` (chosen; no run) |
| Ruleset | `realism_v1` |
| Opening | 20 feeder cattle at 380 kg, pen + confinement barn |
| Horizon | 365 days (one 180-day finish + partial second) |
| Detail | `individual` |

## Explicitly not done

- No tests, no full check chain, no dispatcher probe, no benchmark run, no live provider.
- No source/test/catalog/config/lat.md changes.
- No runtime behaviour claimed.

## Source arithmetic used

- 650 kg = 1,433 lb. Markets: `1,433 * 0.62 * 210 = 186,577c`; farm outlet: `1,433 * 210 = 300,930c` (both pre-grade).
- Purchase age `max(180, ~43) = 180`; a 180-day finish ends at 360, so `cattlePhaseForAgeDays` = grower.
- `weightAtAgeKg('feedlot', 180) = 650` vs 380 kg placed.
- Best-case gain from 380 kg: `dailyGainCeilingKg` ~1.46 kg/day near 380 kg -> ~262 kg over 180 days (about 642 kg), vs the nominal 1.5 x 180 = 270 kg.

## Limits

- Source-only: defects/impossibilities can be proven; runtime success cannot.
- The 210c/lb and 120,000c/head anchors are provisional low-confidence values.
- Prior reports were not used to establish status; the "no mud/cold-pen authority" and "phase penalty dormant" claims were re-derived from current source (pen condition is live; phase penalty is live at Night).
