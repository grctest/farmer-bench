# Stage verdict index

Static source audit (`source-verified`) on 2026-12-29. No stage was runtime-probed. "Functional" means the applicable gates pass at source level only.

| # | Stage | Verdict | Key evidence | Findings |
|---|---|---|---|---|
| 1 | Identity, catalog, discovery | Fully functional | `pumpkin.json`, `CROP_IDS`, `get_crop_guide`, produce handling profile | — |
| 2 | Site and soil | Partially functional | soil class, pH, trafficability, stone dock, rotation interval 2; apiary/hive risk visible | — |
| 3 | Nutrition | Partially functional | N/P/K uptake, `nitrogenFruitSetFactor`, lime staleness, denitrification; no pumpkin N credit | — |
| 4 | Weather and climate | Partially functional | GDD 10/32, 1,100, 12 °C gate, crusting/replant, flowering heat, frost; no disease/pest profile | M-02 |
| 5 | Management practices | Partially functional | 1.5 lb/ac, depth, calibration, PHI/REI, bee hazard, hand-labour crew gate; scouting gate skipped | M-02 |
| 6 | Planting calendar | Fully functional | May 10–Jun 10, optimum May 15–30, day-160 deadline, `FINAL_PLANTING_VOID_FACTOR` 0.7, replant | — |
| 7 | Growth and monitoring | Partially functional | stage ladder, GDD, predicted flowering, pollination status; pollination reaches value not whole-field tonnes | M-04 |
| 8 | Harvest timing | Partially functional | maturity gate, frost, frost-injury grade, shatter/frost; Oct 1–20 window advisory-only | M-01 |
| 9 | Harvest execution and grading | Partially functional | hand-harvest crew gate, labour cost, integer lb lot, nutrient export; produce moisture preview dock is wrong | M-03 |
| 10 | Sale economics by grade | Partially functional | `settledLotPriceCents`, `GRADE_DISCOUNTS`, every outlet; contract guide contradicts hard gate | H-01 |
| 11 | Storage cool-holding | Fully functional | 10–13 °C / 70–75% RH, 168–336 h, chilling injury < 10 °C, rot to price | — |
| 12 | Unsellable and failed output | Partially functional | refusal matrix, disposal path, hard stop; NO_CONTRACT refusal not persisted/disposable | H-01 |
| 13 | Profit, invariants, repeatability | Partially functional | ledger/NAV/invariants; no fixed-seed run, several helpers declaration-only | L-01 |

## Evidence-matrix legend

- **Exposed** — registry entry, domain, phase, exported schema.
- **Reachable** — state/domain/phase/capacity/inventory prerequisites.
- **Executed** — dispatcher → handler → engine mutation → scheduler/Night.
- **Effective** — persisted truth drives settlement/observation.
- **Observable** — status, alerts, next enabling tool.
- **Settled** — ledger, NAV, invariants, persistence.
- **Repeatable** — second season / guard paths / terminal state.
