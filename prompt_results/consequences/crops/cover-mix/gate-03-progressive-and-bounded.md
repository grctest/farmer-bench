# Gate 3 — Progressive and bounded

Run identity: seed 1, standard, 730-day horizon. Runtime not re-probed.

| Mechanism | Bound | Evidence |
|---|---|---|
| Biomass used for N | `min(COVER_MIX_FULL_BIOMASS_KG_HA, forageKgHa)`, fraction 0–1 | `crop-operations.ts:1405`, `:1416` |
| N credit | `round(38 lb/ac · 1.12085 · biomassFraction)` | `crop-operations.ts:1425` |
| Weed suppression | seedbank ×0.85 (or residue-fate factor) | `crop-operations.ts:1457`, `soil.ts` residue factor |
| Competition | 0.6 for first 60 days, then 1 | `intercropping.ts:510` |
| Service credit | once per field-year watermark | `crop-operations.ts:1432`, `:1465` |
| Grazing residual | must leave ≥800 kg/ha | `intercropping.ts:102` |

All quantities are clamped and rounded. **Verdict: pass (source-verified).**
