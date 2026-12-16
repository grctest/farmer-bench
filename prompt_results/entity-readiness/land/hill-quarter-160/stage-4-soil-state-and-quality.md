# Stage 4 — Soil state and quality (`hill_quarter_160`)

Verdict: **Fully functional** [source-verified].

- `createSoil`, texture water-capacity helpers, nitrogen baselines, nutrient sufficiency/mass balance, lime and pH quality all reach growth.
- Soil-quality NAV: 8,000¢/acre with 0.5–1.1 clamp and compaction/deep/stone write-downs, so weak C ground can be improved by amendment.
- Trace: `src/farmbench/engine/soil.ts`, `scoring.ts#computeNav`.
