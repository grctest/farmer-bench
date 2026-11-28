# Stage 1 — Soil class orientation

The agent must see each field's soil class and implied yield ceiling before locking the crop plan.

**Design intent:** `lat.md/enterprise-economics.md#Varieties and soil grading` documents class ceilings; `lat.md/crops.md#Soil` documents grading, compaction, stones and lime; `lat.md/precision-agronomy.md#Variable rate` covers lime prescriptions.

**What works (source-verified):** `buildObservation` publishes `soilClass` (`observe-views.ts:1727`); `get_soil_report` (`tools/registry/observe.ts:1028-1060`) now publishes `soilClassYieldMultiplier`, `soilClassCeilingProvenance` and lime staleness — the provenance part of old M-2 is resolved in that tool.

**What is broken (source-verified, Medium):** the `buildObservation` field view still exposes only the bare `soilClass`, with no `soilClassMultiplier`, `evidenceStatus` or `review` (residual of old M-2, F-3). **Fix:** add multiplier and provenance to `FieldObservation` as already done in `get_soil_report`.

**Verdict:** class is visible; provenance is tool-specific, not universal.
