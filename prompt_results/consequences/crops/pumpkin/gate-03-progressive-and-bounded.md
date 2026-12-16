# Gate 3 — Progressive and bounded (pumpkin)

Verdict: **Pass (source-derived; not re-probed).**

- Holding decay progresses with elapsed time and clamps: `produceHoldingLoss` prices the catalog 7–14-day window (`short_term_holding_hours: 168-336` in `src/farmbench/catalog/data/grain-handling.json`) and caps total chill/heat/dry/wet loss at 85% (`src/farmbench/engine/crop-quality.ts`).
- Chilling injury is an explicit sub-10 °C share capped at 30% (`PUMPKIN_CHILLING_INJURY_MAX_C = 10`, `crop-quality.ts:789,832-840`).
- Frost injury is a bounded named share with a grade ceiling (`pumpkinFrostInjuryPct`, `crop-quality.ts:2166`; overlay 1116-1119).
- Storage aging runs nightly through `advanceStoredCropQuality` (callers `src/farmbench/engine/agronomy.ts:2196`, `src/farmbench/engine/market-system.ts:607`), cumulative loss capped at 0.95.

Evidence: source-verified.
