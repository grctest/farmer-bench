# Stage 4 — Soil state and quality (field zones)

Verdict: **Fully functional** [source-verified].

- Per-zone soils use `createSoil`/texture helpers; nutrient, pH and lime math reach growth; soil-quality NAV 8,000¢/acre clamped 0.5–1.1 with compaction/deep/stone write-downs.
- Trace: `soil.ts`, `scoring.ts#computeNav`.
