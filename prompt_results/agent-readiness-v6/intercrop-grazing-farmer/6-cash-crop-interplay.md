# 60 Stage 6 — Cash-crop interplay

Gate verdict: **Partial** (source-verified).

| Tool/schema | Registration | Handler | Mutation | Night caller | State | Observation | Ledger/NAV | File:symbol | Class | Gate |
|---|---|---|---|---|---|---|---|---|---|---|
| (internal) `intercropFactor` | engine | profile competitionFactor if age ≤60 d else 1; exactly 1 with no seam | daily quality fold | agronomy tick | stand quality product | `qualityFactor` in status | yield→harvest value | `engine/intercropping.ts#intercropFactor:493`; `engine/agronomy.ts:1715` | source-verified | Pass |
| termination N/residue → soil | via stage 4 | flat profile N (55/70/25 kg/ha) via `applyNutrients`; residue 0.6×biomass | soil pools/residue | subsequent uptake `applyCropNutrientUptake` | soil N/residue | nutrient status | yield/lots | `engine/crop-nutrients.ts#applyCropNutrientUptake:192`; caller `agronomy.ts:1323` | source-verified | Partial |
| `cerealRyeImmobilizationPenaltyLbAc` | advisory calc only | MRTN recommendation adds 20–40 lb/ac back if termination <10 d before planting | none in settlement | none | none | recommendation readout | none | `engine/nutrient-recommendations.ts:237,629-642` | source-verified | Partial |
| standard cover path `coverCropNitrogenCredit(biomass)` | work-order till/terminate | biomass-based credit (different authority from companion flat profile) | soil | completion | soil | — | — | `engine/soil.ts#coverCropNitrogenCredit:942`; `engine/crop-operations.ts:1396-1401` | source-verified | Partial |

No caller can supply custom credit/forage (profiles closed, engine-priced) — verified. Composition mismatch: companion termination banks full flat N immediately even for cereal rye planted <10 d later; the immobilization penalty exists only in the advisory MRTN band, never in settlement (G60-6). Competition ends hard at day 60 even if companion still standing (by design, lat `crops.md:101`).
