# Stage 1 — Soil class orientation

**Verdict: EXPOSED, REACHABLE, FUNCTIONAL.**

- `get_field_status` (`src/farmbench/tools/registry/observability.ts:435-`) reports `soilClass` (`src/farmbench/engine/observe-views.ts:1691`), `compaction`/`deepCompaction` (`:1650-1655`), `stoneLoad`, `stoneCeiling`, `stoneBruiseRiskPct`, `stoneAfterPick`, `stoneBruiseRiskAfterPickPct` (`:1692-1707`) and `limeStatus` (`:1831-1833`).
- The class-to-ceiling table lives in `catalog/data/realism/grading.json` and is read by `src/farmbench/engine/soil-grading.ts#buildSoilClassTable:47-58` into `SOIL_CLASS_YIELD_MULT` (`:61-62`), with fallback A+ 1.0 / A 0.97 / B+ 0.92 / B 0.85 / C 0.72 (`:21-27`). `soilClassYieldTableProvenance` (`:65-75`) marks the table `provisional` / `external-review-pending` — the observation does not carry that flag.
- Stone load is seeded from texture (`initialStoneLoadForTexture:147-163`), so an agent can plan around a known ceiling before the crop is locked.

Design intent: `lat.md/enterprise-economics.md#Varieties and soil grading`; `lat.md/precision-agronomy.md#Variable rate`.
