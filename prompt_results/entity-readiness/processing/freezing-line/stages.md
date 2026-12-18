# Stages summary — freezing line

All cells **source-verified**; runtime behavior not re-probed. Profile: `src/farmbench/engine/value-added-processing.ts#PROCESSING_LINES.freezing` (`:106-128`) — 5,600,000¢ capital, 300 kg/day, 6 min/kg, 480¢/kg energy, 0.97 yield, 180-day shelf life, `frozen` grade, produce input, 1,500¢/kg.

| # | Stage | Public tool/action | Key engine symbol | Verdict | Findings |
|---|---|---|---|---|---|
| 1 | Identity and profile | `get_value_added_status` | `PROCESSING_LINES`, `MAX_PROCESSING_LINES=6` | Fully functional | — |
| 2 | Build and capital | `build_processing_line` | `buildProcessingLine:739-813` | Fully functional | — |
| 3 | Batch processing / lot mint | `process_value_added_batch` | `processValueAddedBatch:887-1190` | Partial | F-01, F-03, F-05 |
| 4 | Shelf life / spoilage | `dispose_expired_finished_good` | `advanceProcessingNight:1196-1305` | Fully functional | — |
| 5 | Sale gate / price authority | `sell_direct`, `sell_product` | `finishedGoodPriceCentsPerKg:206`, `finishedGoodSaleGate:625` | Fully functional | — |
| 6 | Postharvest interaction | `process_harvest_lot` → batch | `postharvestProduceGrade:107`, `:1120-1128` | Partial | F-01 |
| 7 | Observation and alerts | `get_value_added_status`, `get_observation` | `valueAddedAlerts:2229`, `observe-views:5074` | Fully functional | — |
| 8 | Failure modes / recovery | (rejection paths) | `NO_PROVENANCE:1037`, `UNKNOWN_ID:896/899` | Partial | F-02, F-03, F-05 |
| 9 | Profit / invariants / repeat | `get_nav_breakdown` | `computeNav:790`, `assertValueAddedState:958` | Not verifiable | — |

Per-stage detail: [stage-01-identity.md](stage-01-identity.md), [stage-02-build.md](stage-02-build.md), [stage-03-batch.md](stage-03-batch.md), [stage-04-spoilage.md](stage-04-spoilage.md), [stage-05-sale-gate.md](stage-05-sale-gate.md), [stage-06-postharvest.md](stage-06-postharvest.md), [stage-07-observation.md](stage-07-observation.md), [stage-08-failures.md](stage-08-failures.md), [stage-09-profit.md](stage-09-profit.md).
