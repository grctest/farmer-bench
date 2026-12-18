# Gate 3 — Progressive and bounded (`cover_mix`)

Verdict: **Partially pass** [source-verified]. Biomass and seedbank are clamped and progressive; the N and service credits are not proportional on two of four routes, and the largest forage value is created instantly at planting.

## Trace tuple

- **Public tool/action and schema**: `plant_intercrop`, `graze_cover_crop`, `terminate_intercrop`, `terminate_crop`.
- **Registration/availability predicate**: as Gate 1.
- **Handler**: `plantIntercrop`, `grazeCoverCrop`, `terminateIntercrop`, `applyCoverTermination`.
- **Engine mutation**: `forageKgHa`, `intercrop.grazing`, `weedSeedbank`, soil N, residue.
- **Scheduler/Night caller**: agronomy tick; scheduler completion loop.
- **Persisted state**: as Gate 2.
- **Observation/alert**: `get_intercrop_status` (`forageKgHa`, `qualityFactor`, `parasiteLoad`); `coverMix` field view (`forageKgHa`, `nitrogenCreditPotentialLbAc`).
- **Recovery action**: grazing (consumes), termination (banks), re-seed.
- **Buyer/disposal gate**: none.
- **Ledger/NAV settlement**: see Gate 9.
- **Exact source symbols**: `coverMixGddFraction`, `coverMixBiomassKgHa`, `COVER_MIX_FULL_BIOMASS_KG_HA`, `advanceWeedSeedbank`, `MIN_COVER_FORAGE_KG_HA`, `FORAGE_KG_PER_HEAD_DAY`, `MAX_GRAZING_RECORDS`, `INTERCROP_PROFILES`.
- **Evidence class**: source-verified.

## What is progressive and bounded

| Quantity | Rule | Bound |
|---|---|---|
| Cover biomass | `6178 × clamp(gddAccrued/gddTarget,0,1) × min(1, plantingFitness)`, zero on a failed stand [source-verified: `phenology.ts` 576-606] | 0–6,178 kg/ha |
| Grazing take | `min(available − 800, 25 × head × days)` [source-verified: `intercropping.ts` 323-335] | residual floor 800 kg/ha; `days` 1–30 |
| Grazing records | appended per bout [source-verified: `intercropping.ts` 337-339] | 8 per intercrop/field (`MAX_GRAZING_RECORDS`), reset when a new intercrop is planted |
| Weed seedbank | `clamp(current + (escaped?0.06:0.01)×days − (controlled?0.18:0) − (cover?0.05:0)×days, 0, 1)` at 1/4 day per tick [source-verified: `soil.ts` 1263-1280; `agronomy.ts` 1481-1492] | 0–1 |
| Whole-field cover N | `38 lb/ac × 1.12085 × biomassFraction` [source-verified: `crop-operations.ts` 1478-1491] | 0–42.59 kg/ha |
| Zoned cover N | `38 lb/ac × 1.12085 × zoneAcres / fieldAcres` per cover zone [source-verified: `crop-operations.ts` 1411-1444] | full per-zone credit, no biomass term |
| Intercrop termination N | fixed `profile.nitrogenCreditKgHa` = 43 kg/ha for `cover_mix` [source-verified: `intercropping.ts` 448-461] | constant |
| Service credit | flat `5,000¢/ac`, posted once per field-year [source-verified: `crop-operations.ts` 1527-1572] | flat |

## Failures

- **F-01 (Critical): forage is not progressive on the intercrop path.** `plantIntercrop` adds the full profile forage (6,178 kg/ha for `cover_mix`) immediately [`intercropping.ts` 193-194]; no GDD, age or establishment factor limits it. A graze the same day can consume 5,378 kg/ha, bounded only by the 800 kg/ha floor.
- **F-03 (High): N credit is proportional on one route and flat on the others.** The same terminated cover pays 0–42.6 kg/ha through `terminate_cover` whole-field, a full 42.6 kg/ha per zone through the zoned order, a full 42.6 kg/ha plus organic matter and compaction relief through harvest, and a fixed 43 kg/ha through `terminate_intercrop`.
- **F-04 (High): the service credit has no progress or quality term.** It posts for a failed or grazed-down stand at the same 5,000¢/ac as a full canopy [`crop-operations.ts` 1527-1572].
