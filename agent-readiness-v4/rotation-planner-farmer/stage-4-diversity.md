# Stage 4 — Diversity (rotation planner, v4)

Diversity scoring genuinely reaches crop quality in multi-year runs, but the agent cannot read the index.

**Works (F-10 FIXED).** `refinedRotationQualityFactor` is applied to field `managementQuality` on every field tick (`src/farmbench/engine/agronomy.ts:1002`, zone-aware at `:1006`) with `soilMemoryYieldFactor` at `:854`. The helpers live in `src/farmbench/engine/crop-quality.ts:275/304-305/508/533` and `field-history.ts:338/360`. This is the one functioning part of the strategy's edge.

**Still broken (F-03).** `rotationDiversityIndex` (`field-history.ts:120`) has no tool/observation caller, so the agent cannot compare a diverse series against a tight one before committing seed. Source-verified, runtime not re-probed for the v3 four-year corn vs diverse A/B.
