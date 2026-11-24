# Stage 3 — Recommendation

Variable-rate lime tons/acre from management zones.

## Intended behavior

`lat.md/precision-agronomy.md#Variable rate` promises a lime recommendation per zone.

## What works now (source-verified)

- **LIME-4 FIXED (partial):** `limeRecommendationTonsPerAcre` (`src/farmbench/engine/soil-variable-rate.ts:153-165`) is called by `limeRecommendationsByZone` (`:173-200`) from `buildVariableRatePersistence` (`:556-574`), emitting `RX-LIME-*` prescriptions in `t/ac`.
- **LIME-7 FIXED:** `get_management_zones` reads both zone seams (`src/farmbench/tools/registry/advanced-systems.ts:1629`).

## What is broken or missing now

- No read-only `recommend_lime` tool; buffer pH still a fallback.

## Exact fixes

1. Register `recommend_lime` returning `limeRecommendationsByZone` output with provenance.

*v3 fixed-seed probes were not re-run in v4; current state is source-verified.*
