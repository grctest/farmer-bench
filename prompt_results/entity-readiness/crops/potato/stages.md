# Stages summary

Overall verdict: **Partially functional** (source-verified; no runtime probe).
Economic result: **not verified**.

| # | Stage | Verdict | Key evidence |
|---|---|---|---|
| 1 | Identity, catalog, discovery | Partially functional | `potato` in `CROP_IDS`/catalog; 2,200 lb/ac; null final stand; 140-day deadline; cure temperature spec drift (F-02, F-07) |
| 2 | Site and soil | Functional (source) | soil class, pH, trafficability, compaction, stone, 3-yr rotation, mandatory plow |
| 3 | Nutrition | Functional (source) | N reference 200 lb/ac, uptake beta curves, N stress, denitrification, mass balance |
| 4 | Weather and climate | Functional (source) | 7.2/29 °C GDD, 1,350 °C-days, blight pressure, crusting, ET deficit, spray window |
| 5 | Management practices | Partially functional | crop-scoped planter + harvester enforced; digger-type bruise unreachable (F-05) |
| 6 | Planting calendar | Functional (source) | Mar 25–May 5, 7.2 °C gate, Apr 5–25 optimum, day-140 void 0.7, replant rebind |
| 7 | Growth and monitoring | Partially functional | stand advance + cure forecast live; persisted blight pressure not published (F-06) |
| 8 | Harvest timing | Partially functional | mature gate live; dated window advisory only, early-lift cap unreachable (F-03, F-04) |
| 9 | Harvest execution and grading | Functional (source) | `potato_harvester_2row`, grade/storability persisted, bruise, nutrient export |
| 10 | Sale economics by grade | Partially functional | shared `settledLotPriceCents`; contract gate contradicts guide (F-01) |
| 11 | Storage | Partially functional | cellar rot clock live; 13–16 °C cure penalised, cure is static (F-02) |
| 12 | Unsellable and failed output | Functional (source) | hard no-contract refusal, disposal cost path, no double-sale invariants |
| 13 | Profit, invariants, repeatability | Not verified | source reconciliation only; no fixed-seed probe |

Evidence class for every row: `source-verified`. Runtime probe: not performed.
